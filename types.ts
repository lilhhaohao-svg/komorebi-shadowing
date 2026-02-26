

// Data Models

export interface Token {
  surface: string;
  reading?: string; // Empty if no reading needed (e.g. hiragana, punctuation)
}

export interface WordDefinition {
  surface: string;
  reading: string;
  pos: string; // Part of speech
  meaning: string; // Chinese
  contextMatch?: string; // The exact form in the sentence (e.g. "うつって" for "移る")
  example: {
    jp: string;
    cn: string;
  };
}

export interface GrammarPoint {
  id: string; // Unique ID (e.g., generated UUID)
  form: string; // The exact form in sentence
  location: string; // Where in the sentence
  function: string; // Chinese explanation
  example: {
    jp: string;
    cn: string;
  };
}

export interface StructureComponent {
  text: string;
  label: string; // e.g. "主语", "谓语"
  role: 'subject' | 'predicate' | 'object' | 'modifier' | 'other' | string;
}

export interface SentenceStructure {
  tokens: {
    surface: string;
    reading: string;
    pos: string;
    meaning: string;
    role: 'content' | 'function' | 'structure' | string;
  }[];
  explanation: string; // Chinese structural breakdown
  components?: StructureComponent[]; // Visual breakdown blocks
}

export interface AnalyzedSentence {
  id: string;
  original: string;
  tokens: Token[]; // For display with furigana
  translation: string; // Natural Chinese translation (意译)
  literalTranslation: string; // Literal Chinese translation (直译)
  words: WordDefinition[];
  grammar: GrammarPoint[];
  structure: SentenceStructure;
}

export interface Article {
  id: string;
  title: string;
  rawContent: string;
  analyzedSentences: AnalyzedSentence[];
  dateAdded: string; // ISO string
}

// Storage Models (Notebooks)

export interface SavedWord extends WordDefinition {
  id: string;
  sourceArticleId: string;
  sourceArticleTitle: string;
  sourceSentence: string;
  dateAdded: string;
}

export interface SavedGrammar extends GrammarPoint {
  id: string; // Ensure unique ID for storage
  sourceArticleId: string;
  sourceArticleTitle: string;
  sourceSentence: string;
  dateAdded: string;
}

// New: Saved Sentence (The whole card)
export interface SavedSentence extends AnalyzedSentence {
  saveId: string; // Unique ID for the saved instance
  sourceArticleTitle: string;
  dateAdded: string;
  note?: string;
}

// New: Saved Explanation (The selection popup)
export interface SavedExplanation {
  id: string;
  text: string; // The selected text
  explanation: string;
  role: string;
  sourceSentence: string;
  sourceArticleTitle: string;
  dateAdded: string;
}

export interface SavedMistake {
  id: string;
  targetGrammar: string;
  questionCn: string;
  userSentence: string;
  correctedSentence: string; // Or reference answer if user was totally wrong
  score: number;
  notes: string; // Editable field for user manual entry
  dateAdded: string;
}

// Practice Models

export interface ExerciseHint {
  surface: string;
  reading: string;
}

export interface PuzzleSegment {
  id: string;
  text: string;
}

export interface RPGScenario {
  context: string;
  role: string;
  mission: string;
  senseiMood: 'happy' | 'angry' | 'neutral' | 'shocked';
}

export interface GrammarExercise {
  questionCn: string;
  requiredWords: ExerciseHint[]; // Updated to include reading
  referenceAnswer: string;
  targetGrammar?: string; // The specific grammar point being practiced
  
  // Game Mode Extensions
  puzzleSegments?: PuzzleSegment[]; // For Puzzle Mode
  scenario?: RPGScenario; // For RPG Mode
}

export interface CheckResult {
  score: number; // 0-10
  feedback: string;
  corrected?: string;
}

export interface ConstructionExplanation {
  pattern: string; // "Start with the pattern: X to Y"
  steps: string[]; // ["Place subject here", "Change verb to TE-form"]
  nuance: string; // "We use this instead of X because..."
}

export interface Settings {
  voiceURI: string | null;
  speed: number;
  fontSize: 'sm' | 'base' | 'lg';
}