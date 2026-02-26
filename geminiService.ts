
import { GoogleGenAI, Type, Schema, Chat } from "@google/genai";
import { AnalyzedSentence, GrammarExercise, CheckResult, ConstructionExplanation } from "../types";

// Helper to get client
const getAiClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing in environment variables");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// --- Schema definitions for Gemini ---

const wordSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    surface: { type: Type.STRING, description: "The dictionary form of the word (e.g. 移る)." },
    reading: { type: Type.STRING },
    pos: { type: Type.STRING },
    meaning: { type: Type.STRING },
    contextMatch: { type: Type.STRING, description: "The exact substring in the sentence." },
    example: {
      type: Type.OBJECT,
      properties: {
        jp: { type: Type.STRING },
        cn: { type: Type.STRING },
      },
      required: ["jp", "cn"],
    },
  },
  required: ["surface", "reading", "pos", "meaning", "example", "contextMatch"],
};

const grammarSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    form: { type: Type.STRING },
    location: { type: Type.STRING },
    function: { type: Type.STRING },
    example: {
      type: Type.OBJECT,
      properties: {
        jp: { type: Type.STRING },
        cn: { type: Type.STRING },
      },
      required: ["jp", "cn"],
    },
  },
  required: ["id", "form", "location", "function", "example"],
};

const tokenSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    surface: { type: Type.STRING },
    reading: { type: Type.STRING },
  },
  required: ["surface"],
};

const structureTokenSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    surface: { type: Type.STRING },
    reading: { type: Type.STRING },
    pos: { type: Type.STRING },
    meaning: { type: Type.STRING },
    role: { type: Type.STRING, description: "One of: content, function, structure" },
  },
  required: ["surface", "reading", "pos", "meaning", "role"],
};

const structureComponentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    text: { type: Type.STRING, description: "The Japanese text segment" },
    label: { type: Type.STRING, description: "The grammatical role (e.g. 主语, 谓语)" },
    role: { type: Type.STRING, description: "One of: subject, predicate, object, modifier, other" }
  },
  required: ["text", "label", "role"]
};

const sentenceSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    original: { type: Type.STRING },
    translation: { type: Type.STRING },
    literalTranslation: { type: Type.STRING },
    tokens: { type: Type.ARRAY, items: tokenSchema },
    words: { type: Type.ARRAY, items: wordSchema },
    grammar: { type: Type.ARRAY, items: grammarSchema },
    structure: {
      type: Type.OBJECT,
      properties: {
        tokens: { type: Type.ARRAY, items: structureTokenSchema },
        explanation: { type: Type.STRING },
        components: {
          type: Type.ARRAY,
          items: structureComponentSchema,
          description: "Breakdown of the sentence into grammatical components (subject, predicate, object, etc.)"
        }
      },
      required: ["tokens", "explanation", "components"],
    },
  },
  required: ["id", "original", "translation", "literalTranslation", "tokens", "words", "grammar", "structure"],
};

const analysisResponseSchema: Schema = {
  type: Type.ARRAY,
  items: sentenceSchema,
};

// --- Analysis Function ---

export const analyzeArticleText = async (text: string): Promise<AnalyzedSentence[]> => {
  const ai = getAiClient();
  
  // Truncate text if too long to avoid timeout/token limits
  const truncatedText = text.length > 2000 ? text.substring(0, 2000) : text;

  const prompt = `
  Analyze this Japanese news text for a Chinese student.
  
  1. Split text into sentences.
  2. For each sentence, provide:
     - Translations (Natural & Literal).
     - Tokens (for furigana).
     - Vocabulary (Word definitions).
     - Grammar points.
     - **Structure Analysis**:
       - 'explanation': Brief Chinese summary.
       - 'components': Break the sentence into visual blocks.
         * Role 'subject': Topic (wa) or Subject (ga).
         * Role 'predicate': Main Verb/Adjective at the end.
         * Role 'object': Direct objects (o).
         * Role 'modifier': Time, place, adverbs, clauses.
         * Role 'other': Connectors, particles not attached to above.

  Text:
  "${truncatedText}"
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisResponseSchema,
        systemInstruction: "You are a helpful Japanese tutor. Output strictly in Simplified Chinese JSON.",
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AnalyzedSentence[];
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Analysis Error:", error);
    throw error;
  }
};

// --- Exercise Generation ---

const exerciseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    questionCn: { type: Type.STRING },
    requiredWords: { 
      type: Type.ARRAY, 
      items: {
        type: Type.OBJECT,
        properties: {
          surface: { type: Type.STRING },
          reading: { type: Type.STRING },
        },
        required: ["surface", "reading"]
      }
    },
    referenceAnswer: { type: Type.STRING },
    targetGrammar: { type: Type.STRING },
    // Puzzle Mode
    puzzleSegments: {
      type: Type.ARRAY,
      nullable: true,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          text: { type: Type.STRING },
        },
        required: ["id", "text"]
      }
    },
    // RPG Mode
    scenario: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        context: { type: Type.STRING },
        role: { type: Type.STRING },
        mission: { type: Type.STRING },
        senseiMood: { type: Type.STRING },
      },
      required: ["context", "role", "mission", "senseiMood"]
    }
  },
  required: ["questionCn", "requiredWords", "referenceAnswer"],
};

const exerciseResponseSchema: Schema = {
  type: Type.ARRAY,
  items: exerciseSchema,
};

export const generateGrammarExercises = async (
  grammarForm: string, 
  explanation: string, 
  mode: 'normal' | 'puzzle' | 'rpg' = 'normal',
  contextOriginal?: string,
  contextMeaning?: string
): Promise<GrammarExercise[]> => {
  const ai = getAiClient();

  let prompt = "";

  if (mode === 'puzzle') {
    prompt = `
      Create 3 DISTINCT and UNIQUE Puzzle-style Japanese exercises.
      Target Focus: "${grammarForm || 'General Sentence Structure'}".
      ${contextOriginal ? `Context Sentence: "${contextOriginal}" (Meaning: ${contextMeaning})` : ''}

      Instructions:
      1. If Context Sentence is provided above, the FIRST exercise MUST be that exact sentence broken into shuffled 'puzzleSegments' (bunsetsu).
      2. The other 2 exercises MUST be completely DIFFERENT sentences to ensure variety. Do not repeat the context sentence.
      3. The other 2 sentences should use similar grammar or structure to the context sentence (if provided) or the target focus.
      4. 'questionCn' should be the Chinese translation of the sentence to be assembled.
      
      Output JSON array.
    `;
  } else if (mode === 'rpg') {
    prompt = `
      Create 3 RPG Scenario exercises.
      Target Focus: "${grammarForm || 'General Sentence Structure'}".
      ${contextOriginal ? `Context Sentence: "${contextOriginal}" (Meaning: ${contextMeaning})` : ''}

      Instructions:
      1. Define a funny/dramatic 'scenario' (context, user's role, mission).
      2. If Context Sentence is provided, create scenarios where the user needs to say something similar in meaning (paraphrase) or uses the same structure/grammar in a new situation.
      3. **CRITICAL**: Provide 2-3 specific Japanese vocabulary words ('requiredWords') that the user SHOULD use to solve this mission.
      4. **CRITICAL**: Explicitly state the 'targetGrammar' (e.g. '〜てもいい', 'polite form') the user must use.
      5. The 'referenceAnswer' is a natural, correct Japanese sentence solving the scenario using the hints.
      6. 'questionCn' is the scenario description for the user.
      
      Output JSON array.
    `;
  } else {
    prompt = `
      Create 3 grammar exercises for: "${grammarForm || 'Japanese Sentence Structure'}".
      Explanation: ${explanation}
      Level: N3/N2.
      Output JSON array.
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: exerciseResponseSchema,
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Exercise Gen Error:", error);
    return [];
  }
};

export const generateExercisesFromSentence = async (originalSentence: string, grammarPoints: string[]): Promise<GrammarExercise[]> => {
  const ai = getAiClient();

  const prompt = `
    Create 3 exercises based on grammar from: "${originalSentence}".
    Focus on: ${grammarPoints.join(', ')}.
    Output JSON format with 3 items.
    Each item must have 'questionCn', 'requiredWords' (array of {surface, reading}), 'referenceAnswer', 'targetGrammar'.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: exerciseResponseSchema,
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    return [];
  } catch (error) {
    console.error("Sentence Exercise Gen Error:", error);
    return []; // Return empty array to handle gracefully in UI
  }
};

// --- Check Answer ---

export const checkGrammarAnswer = async (
  userAnswer: string,
  targetGrammar: string | undefined,
  referenceAnswer: string
): Promise<CheckResult> => {
  const ai = getAiClient();

  const prompt = `
    Act as a strict but helpful Japanese Sensei.
    Evaluate the student's RPG response.
    Target Grammar: "${targetGrammar}"
    Reference Answer (Model): "${referenceAnswer}"
    Student Answer: "${userAnswer}"
    
    Respond in JSON: 
    { 
      "score": 0-10, 
      "analysis": "Detailed Chinese feedback. Point out grammar mistakes, unnatural phrasing, nuance differences, and vocabulary usage. Be specific.", 
      "corrected": "The most natural, native-level Japanese sentence the student SHOULD have said." 
    }
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.INTEGER },
      analysis: { type: Type.STRING },
      corrected: { type: Type.STRING, nullable: true },
    },
    required: ["score", "analysis", "corrected"],
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });
    
    if (response.text) {
      const json = JSON.parse(response.text);
      return {
        score: json.score,
        feedback: json.analysis,
        corrected: json.corrected
      };
    }
    return { score: 0, feedback: "Error" };
  } catch (e) {
    return { score: 0, feedback: "无法连接到 AI 老师。" };
  }
};

// --- Construction Explanation ---

export const explainSentenceConstruction = async (
  questionCn: string,
  referenceAnswer: string,
  targetGrammar: string | undefined
): Promise<ConstructionExplanation> => {
  const ai = getAiClient();

  const prompt = `
    Explain how to build this Japanese sentence for a Chinese student.
    Q: ${questionCn}
    A: ${referenceAnswer}
    Grammar: ${targetGrammar}
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      pattern: { type: Type.STRING },
      steps: { type: Type.ARRAY, items: { type: Type.STRING } },
      nuance: { type: Type.STRING },
    },
    required: ["pattern", "steps", "nuance"],
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("No response");
  } catch (e) {
    return { pattern: "Error", steps: [], nuance: "" };
  }
};

// --- Text Selection Explanation ---

export const explainTextSelection = async (
  fullSentence: string,
  selectedText: string
): Promise<{ explanation: string; role: string }> => {
  const ai = getAiClient();
  
  const prompt = `
    Explain selection: "${selectedText}" in sentence: "${fullSentence}".
    Output JSON: { "explanation": "Chinese explanation", "role": "Particle/Word/Grammar" }
  `;
  
  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      explanation: { type: Type.STRING },
      role: { type: Type.STRING },
    },
    required: ["explanation", "role"]
  };
  
  try {
     const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      }
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("No response");
  } catch (e) {
    return { explanation: "分析失败。", role: "Error" };
  }
};

// --- Context-Aware Chat Session ---

export interface ChatCorrection {
  original: string;
  corrected: string;
  explanation: string;
}

export interface ChatResponse {
  reply: string;
  correction?: ChatCorrection | null;
}

export const createChatSession = (articleTitle: string, articleContent: string) => {
  const ai = getAiClient();
  
  // Truncate if extremely long to leave context window space
  const context = articleContent.substring(0, 5000);

  const systemPrompt = `
    You are a friendly Japanese conversation partner (Kaiwa Mate).
    Your goal is to discuss the following article with the user in Japanese.
    Article Title: "${articleTitle}"
    Article Content: "${context}"

    Rules:
    1. Speak naturally in Japanese (polite or casual depending on user).
    2. Ask questions to check the user's understanding of the article.
    3. Encourage the user to express their opinion.
    4. **CRITICAL**: You must output responses in JSON format.
       - 'reply': Your natural response to the conversation.
       - 'correction': If the user's PREVIOUS message had grammatical errors or unnatural phrasing, provide a correction object. If their Japanese was perfect, this should be null.
       
    The JSON structure MUST be:
    {
      "reply": "string",
      "correction": {
        "original": "string (what user said)",
        "corrected": "string (better native phrasing)",
        "explanation": "string (chinese explanation of error)"
      } | null
    }
  `;

  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
    }
  });

  return chat;
};

export const sendChatMessage = async (chat: Chat, message: string): Promise<ChatResponse> => {
  try {
    const result = await chat.sendMessage(message);
    const text = result.text;
    if (text) {
      return JSON.parse(text) as ChatResponse;
    }
    throw new Error("Empty response");
  } catch (error) {
    console.error("Chat Error:", error);
    return { reply: "申し訳ありません、エラーが発生しました。(Connection Error)", correction: null };
  }
};
