
import { Article, SavedGrammar, SavedMistake, SavedWord, Settings, SavedSentence, SavedExplanation } from "../types";

const KEYS = {
  ARTICLES: 'komorebi_articles',
  VOCAB: 'komorebi_vocab',
  GRAMMAR: 'komorebi_grammar',
  MISTAKES: 'komorebi_mistakes',
  SENTENCES: 'komorebi_sentences',
  EXPLANATIONS: 'komorebi_explanations',
  SETTINGS: 'komorebi_settings',
  CHECKINS: 'komorebi_checkins',
};

// --- Articles ---
export const getArticles = (): Article[] => {
  const data = localStorage.getItem(KEYS.ARTICLES);
  return data ? JSON.parse(data) : [];
};

export const saveArticle = (article: Article): void => {
  const articles = getArticles();
  // Check if exists, update if so, else prepend
  const existingIndex = articles.findIndex(a => a.id === article.id);
  if (existingIndex >= 0) {
    articles[existingIndex] = article;
  } else {
    articles.unshift(article);
  }
  localStorage.setItem(KEYS.ARTICLES, JSON.stringify(articles));
};

export const getArticleById = (id: string): Article | undefined => {
  return getArticles().find(a => a.id === id);
};

// --- Vocabulary ---
export const getSavedWords = (): SavedWord[] => {
  const data = localStorage.getItem(KEYS.VOCAB);
  return data ? JSON.parse(data) : [];
};

export const saveWord = (word: SavedWord): void => {
  const words = getSavedWords();
  // Simple check to avoid exact duplicates based on surface + meaning
  if (!words.some(w => w.surface === word.surface && w.meaning === word.meaning)) {
    words.unshift(word);
    localStorage.setItem(KEYS.VOCAB, JSON.stringify(words));
  }
};

export const removeWord = (id: string): void => {
  const words = getSavedWords().filter(w => w.id !== id);
  localStorage.setItem(KEYS.VOCAB, JSON.stringify(words));
};

// --- Grammar ---
export const getSavedGrammar = (): SavedGrammar[] => {
  const data = localStorage.getItem(KEYS.GRAMMAR);
  return data ? JSON.parse(data) : [];
};

export const saveGrammar = (grammar: SavedGrammar): void => {
  const grammars = getSavedGrammar();
  if (!grammars.some(g => g.form === grammar.form && g.function === grammar.function)) {
    grammars.unshift(grammar);
    localStorage.setItem(KEYS.GRAMMAR, JSON.stringify(grammars));
  }
};

export const removeGrammar = (id: string): void => {
  const grammars = getSavedGrammar().filter(g => g.id !== id);
  localStorage.setItem(KEYS.GRAMMAR, JSON.stringify(grammars));
};

// --- Sentences (Whole Card) ---
export const getSavedSentences = (): SavedSentence[] => {
  const data = localStorage.getItem(KEYS.SENTENCES);
  return data ? JSON.parse(data) : [];
};

export const saveSentence = (sentence: SavedSentence): void => {
  const sentences = getSavedSentences();
  // Avoid duplicate sentences from same article
  if (!sentences.some(s => s.original === sentence.original && s.sourceArticleTitle === sentence.sourceArticleTitle)) {
    sentences.unshift(sentence);
    localStorage.setItem(KEYS.SENTENCES, JSON.stringify(sentences));
  }
};

export const removeSentence = (saveId: string): void => {
  const sentences = getSavedSentences().filter(s => s.saveId !== saveId);
  localStorage.setItem(KEYS.SENTENCES, JSON.stringify(sentences));
};

// --- Explanations (Selection Notes) ---
export const getSavedExplanations = (): SavedExplanation[] => {
  const data = localStorage.getItem(KEYS.EXPLANATIONS);
  return data ? JSON.parse(data) : [];
};

export const saveExplanation = (explanation: SavedExplanation): void => {
  const explanations = getSavedExplanations();
  explanations.unshift(explanation);
  localStorage.setItem(KEYS.EXPLANATIONS, JSON.stringify(explanations));
};

export const removeExplanation = (id: string): void => {
  const explanations = getSavedExplanations().filter(e => e.id !== id);
  localStorage.setItem(KEYS.EXPLANATIONS, JSON.stringify(explanations));
};


// --- Mistakes ---
export const getSavedMistakes = (): SavedMistake[] => {
  const data = localStorage.getItem(KEYS.MISTAKES);
  return data ? JSON.parse(data) : [];
};

export const saveMistake = (mistake: SavedMistake): void => {
  const mistakes = getSavedMistakes();
  mistakes.unshift(mistake);
  localStorage.setItem(KEYS.MISTAKES, JSON.stringify(mistakes));
};

export const updateMistakeNotes = (id: string, newNotes: string): void => {
  const mistakes = getSavedMistakes();
  const index = mistakes.findIndex(m => m.id === id);
  if (index >= 0) {
    mistakes[index].notes = newNotes;
    localStorage.setItem(KEYS.MISTAKES, JSON.stringify(mistakes));
  }
};

export const removeMistake = (id: string): void => {
  const mistakes = getSavedMistakes().filter(m => m.id !== id);
  localStorage.setItem(KEYS.MISTAKES, JSON.stringify(mistakes));
};


// --- Settings ---
const DEFAULT_SETTINGS: Settings = {
  voiceURI: null,
  speed: 0.5, // Changed from 0.8 to 0.5
  fontSize: 'base',
};

export const getSettings = (): Settings => {
  const data = localStorage.getItem(KEYS.SETTINGS);
  return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
};

export const saveSettings = (settings: Settings): void => {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
};

// --- Daily Check-ins ---

// Helper to get local date string YYYY-MM-DD
const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getCheckInDates = (): string[] => {
  const data = localStorage.getItem(KEYS.CHECKINS);
  return data ? JSON.parse(data) : [];
};

export const addCheckIn = (): { success: boolean, streak: number } => {
  const dates = getCheckInDates();
  const today = getTodayString();
  
  if (!dates.includes(today)) {
    dates.push(today);
    dates.sort(); // Keep sorted
    localStorage.setItem(KEYS.CHECKINS, JSON.stringify(dates));
    return { success: true, streak: calculateStreak(dates) };
  }
  return { success: false, streak: calculateStreak(dates) };
};

export const hasCheckedInToday = (): boolean => {
  const dates = getCheckInDates();
  return dates.includes(getTodayString());
};

export const getCheckInStreak = (): number => {
  const dates = getCheckInDates();
  return calculateStreak(dates);
};

// Logic to calculate consecutive days
const calculateStreak = (dates: string[]): number => {
  if (dates.length === 0) return 0;
  
  const uniqueDates = Array.from(new Set(dates)).sort();
  const today = new Date(getTodayString());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const todayStr = getTodayString();
  const yesterdayStr = yesterday.toISOString().split('T')[0]; // Simple ISO split for yesterday calc
  
  // Need to handle localized string format consistency, but assuming getTodayString format is consistent
  // Let's use simple Day difference logic
  
  let streak = 0;
  let currentDateToCheck = today;
  
  // Check if today is present
  const lastDateStr = uniqueDates[uniqueDates.length - 1];
  
  // If user hasn't checked in today, we check if they checked in yesterday to maintain streak
  // But strictly, streak counts up to the *last connected* check-in.
  
  for (let i = uniqueDates.length - 1; i >= 0; i--) {
     const d = new Date(uniqueDates[i]);
     // Reset time for comparison
     d.setHours(0,0,0,0);
     currentDateToCheck.setHours(0,0,0,0);
     
     const diffTime = Math.abs(currentDateToCheck.getTime() - d.getTime());
     const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
     
     if (diffDays === 0) {
       streak++;
       // Move target back one day
       currentDateToCheck.setDate(currentDateToCheck.getDate() - 1);
     } else if (diffDays === 1 && streak === 0 && lastDateStr !== getTodayString()) {
       // Allow streak to continue if we are looking at yesterday and today hasn't been checked yet
       // BUT, the function logic is simpler: count backwards from the last valid entry.
       // Actually, standard logic: 
       // If last entry is today: streak includes today.
       // If last entry is yesterday: streak is valid but doesn't include today yet (visuals might differ).
       // If last entry is older: streak broken.
       
       // Let's stick to: Count backwards from Today. 
       // If Today missing, check Yesterday. If Yesterday missing -> Streak 0.
     } else {
        // Gap found
        break;
     }
  }
  
  // Re-implementation for robustness:
  // 1. Check if Today is in list. 
  // 2. If yes, streak starts at 1, check yesterday.
  // 3. If no, check if Yesterday is in list.
  // 4. If yes, streak starts at 1 (representing yesterday's streak), check day before yesterday.
  // 5. If no, streak is 0.
  
  const set = new Set(dates);
  let count = 0;
  let checkDate = new Date(); // Today
  
  // If today is NOT checked in, but yesterday IS, the streak is still "alive" pending today's action.
  // However, usually "Current Streak" implies "Active Streak ending today".
  // Let's show the number of consecutive days ending today OR yesterday.
  
  if (set.has(formatDate(checkDate))) {
      count++;
      checkDate.setDate(checkDate.getDate() - 1);
  } else {
      // Today not checked. Check yesterday.
      checkDate.setDate(checkDate.getDate() - 1);
      if (!set.has(formatDate(checkDate))) {
          return 0; // Streak broken
      }
      // Yesterday exists, so count it
      count++;
      checkDate.setDate(checkDate.getDate() - 1);
  }
  
  // Now loop back
  while (true) {
      if (set.has(formatDate(checkDate))) {
          count++;
          checkDate.setDate(checkDate.getDate() - 1);
      } else {
          break;
      }
  }
  
  return count;
};

const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
