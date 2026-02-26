
import React, { useState, useEffect, useRef } from 'react';
import { Play, Loader2, Star, Check, Sparkles, Layers, Type, PenTool, Pause, RotateCcw, Eye, EyeOff, MessageCircleQuestion, Volume2, MoveRight, Zap, Trophy, Quote, ArrowRight, X, Clock, Calendar, RefreshCw, Music2, Bookmark, Save, Radio, Waves, CloudRain, Coffee, Activity, Heart, Droplets } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SentenceDisplay from '../components/SentenceDisplay';
import { analyzeArticleText, explainTextSelection } from '../services/geminiService';
import { saveArticle, getSettings, saveWord, saveGrammar, getArticleById, getArticles, getSavedWords, saveSentence, saveExplanation, getSavedGrammar, getSavedSentences } from '../services/storageService';
import { speakText, cancelSpeech } from '../services/ttsService';
import { AnalyzedSentence, Article, WordDefinition, GrammarPoint, SavedWord, SavedGrammar, Token, StructureComponent, SavedSentence, SavedExplanation } from '../types';

// --- Sub-component: Manga Onomatopoeia Card ---
const ONOMATOPOEIA_LIST = [
  { word: 'ドキドキ', reading: 'Doki Doki', meaning: '心跳加速 (紧张/心动)', color: 'bg-rose-100 text-rose-600', border: 'border-rose-200' },
  { word: 'もふもふ', reading: 'Mofu Mofu', meaning: '软绵绵 (好想摸)', color: 'bg-orange-100 text-orange-600', border: 'border-orange-200' },
  { word: 'ペコペコ', reading: 'Peko Peko', meaning: '肚子饿扁了', color: 'bg-blue-100 text-blue-600', border: 'border-blue-200' },
  { word: 'キラキラ', reading: 'Kira Kira', meaning: '闪闪发光', color: 'bg-yellow-100 text-yellow-600', border: 'border-yellow-200' },
  { word: 'シーン', reading: 'Shi-n', meaning: '鸦雀无声 (尴尬)', color: 'bg-slate-100 text-slate-600', border: 'border-slate-200' },
  { word: 'ワクワク', reading: 'Waku Waku', meaning: '兴奋期待', color: 'bg-green-100 text-green-600', border: 'border-green-200' },
  { word: 'ニコニコ', reading: 'Niko Niko', meaning: '笑眯眯', color: 'bg-pink-100 text-pink-600', border: 'border-pink-200' },
  { word: 'イライラ', reading: 'Ira Ira', meaning: '焦躁不安', color: 'bg-purple-100 text-purple-600', border: 'border-purple-200' },
];

const MangaSoundCard: React.FC = () => {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(false);
  const item = ONOMATOPOEIA_LIST[index];

  useEffect(() => {
    // Random initial
    setIndex(Math.floor(Math.random() * ONOMATOPOEIA_LIST.length));
  }, []);

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setAnimate(true);
    setTimeout(() => {
      setIndex((prev) => (prev + 1) % ONOMATOPOEIA_LIST.length);
      setAnimate(false);
    }, 200);
  };

  const handlePlaySound = (e: React.MouseEvent) => {
    e.stopPropagation();
    speakText(item.word);
  };

  return (
    <div 
      className={`col-span-1 row-span-2 rounded-[2rem] p-6 relative border-2 group transition-all duration-300 overflow-hidden flex flex-col items-center justify-center text-center ${item.color} ${item.border} hover:scale-[1.02] cursor-pointer`}
      onClick={handleNext}
    >
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#888_1px,transparent_1px)] [background-size:16px_16px]"></div>
      
      <div className="absolute top-4 right-4 flex gap-2">
         <button onClick={handlePlaySound} className="p-2 bg-white/50 hover:bg-white rounded-full transition-colors z-10">
            <Volume2 className="w-4 h-4" />
         </button>
         <button onClick={handleNext} className="p-2 bg-white/50 hover:bg-white rounded-full transition-colors z-10">
            <RefreshCw className="w-4 h-4" />
         </button>
      </div>

      <div className="mb-2 inline-block px-3 py-1 bg-white/60 rounded-full text-xs font-black uppercase tracking-widest backdrop-blur-sm">
        拟声词
      </div>

      <div className={`transition-all duration-200 transform ${animate ? 'scale-50 opacity-0 rotate-12' : 'scale-100 opacity-100 rotate-0'}`}>
        <h2 className="text-5xl font-black font-jp mb-2 drop-shadow-sm tracking-tighter" style={{ textShadow: '2px 2px 0px rgba(255,255,255,0.5)' }}>
          {item.word}
        </h2>
        <p className="text-xl font-bold opacity-80 mb-4 font-sans">{item.reading}</p>
        
        <div className="bg-white/80 backdrop-blur-sm px-4 py-2 rounded-xl inline-block shadow-sm border border-white/50">
          <p className="text-sm font-bold text-slate-700">{item.meaning}</p>
        </div>
      </div>
      
      <p className="text-[10px] font-bold opacity-40 absolute bottom-4 uppercase tracking-widest">Tap to shuffle</p>
    </div>
  );
};

// --- Sub-component: Study Stats Card (Progress) ---
const StudyStatsCard: React.FC<{ stats: { totalWords: number, totalGrammar: number, totalSentences: number } }> = ({ stats }) => {
  // Simple gamification: Score = Words + Grammar*2 + Sentences*3
  const score = stats.totalWords + (stats.totalGrammar * 2) + (stats.totalSentences * 3);
  
  // Level Calculation: Each level requires 50 points more
  const levelThreshold = 50;
  const currentLevel = Math.floor(score / levelThreshold) + 1;
  const progressPercent = Math.min(100, ((score % levelThreshold) / levelThreshold) * 100);

  return (
    <div className="bg-white rounded-[2rem] p-5 border border-slate-100 shadow-sm flex flex-col justify-between group hover:border-forest-200 transition-all select-none h-full">
       <div className="flex justify-between items-start mb-2">
          <div>
             <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">当前等级</span>
             <h3 className="text-2xl font-black text-forest-600">Lv.{currentLevel}</h3>
          </div>
          <div className="p-2 bg-forest-50 text-forest-500 rounded-xl">
             <Activity className="w-5 h-5" />
          </div>
       </div>

       {/* Progress Bar */}
       <div className="w-full bg-slate-100 h-2 rounded-full mb-1 overflow-hidden">
          <div className="bg-forest-400 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${progressPercent}%` }}></div>
       </div>
       <div className="text-[10px] text-right text-slate-400 font-bold mb-3">
          Next Lv: {levelThreshold - (score % levelThreshold)} pts
       </div>

       {/* Mini Stats Grid */}
       <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 group-hover:bg-blue-50 group-hover:border-blue-100 transition-colors">
             <div className="text-[10px] text-slate-400 font-bold mb-1 group-hover:text-blue-400">单词</div>
             <div className="text-lg font-black text-slate-700">{stats.totalWords}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 group-hover:bg-purple-50 group-hover:border-purple-100 transition-colors">
             <div className="text-[10px] text-slate-400 font-bold mb-1 group-hover:text-purple-400">语法</div>
             <div className="text-lg font-black text-slate-700">{stats.totalGrammar}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 group-hover:bg-orange-50 group-hover:border-orange-100 transition-colors">
             <div className="text-[10px] text-slate-400 font-bold mb-1 group-hover:text-orange-400">句子</div>
             <div className="text-lg font-black text-slate-700">{stats.totalSentences}</div>
          </div>
       </div>
    </div>
  );
};

// --- Sub-component: Pixel Bonsai (Interactive) ---
const PixelBonsaiCard: React.FC<{ wordCount: number }> = ({ wordCount }) => {
  const [isWatering, setIsWatering] = useState(false);
  const [hearts, setHearts] = useState<{id: number, left: number}[]>([]);

  // Determine Growth Stage
  let stage = 1;
  let label = "小豆苗";
  if (wordCount >= 50) { stage = 4; label = "传说樱花"; }
  else if (wordCount >= 20) { stage = 3; label = "翠绿松柏"; }
  else if (wordCount >= 5) { stage = 2; label = "成长树苗"; }

  const handleWater = () => {
    if (isWatering) return;
    setIsWatering(true);
    
    // Add hearts
    const newHearts = Array.from({length: 3}).map((_, i) => ({
      id: Date.now() + i,
      left: 20 + Math.random() * 60
    }));
    setHearts(newHearts);

    setTimeout(() => {
      setIsWatering(false);
      setHearts([]);
    }, 2000);
  };

  // Pixel Art SVGs (Simple blocks)
  const renderPlant = () => {
    // Basic pixel art logic: each rect is a "pixel"
    // Using SVG shape-rendering="crispEdges"
    const pot = (
      <g>
        <rect x="30" y="80" width="40" height="20" fill="#8d6e63" />
        <rect x="26" y="76" width="48" height="4" fill="#5d4037" />
        <rect x="34" y="84" width="32" height="12" fill="#a1887f" />
      </g>
    );

    if (stage === 1) { // Sprout
      return (
        <svg viewBox="0 0 100 100" className={`w-32 h-32 ${isWatering ? 'animate-bounce-gentle' : ''}`} shapeRendering="crispEdges">
          {pot}
          <rect x="48" y="70" width="4" height="10" fill="#a5d6a7" />
          <rect x="44" y="66" width="4" height="4" fill="#4caf50" />
          <rect x="52" y="66" width="4" height="4" fill="#4caf50" />
        </svg>
      );
    } 
    if (stage === 2) { // Sapling
       return (
        <svg viewBox="0 0 100 100" className={`w-32 h-32 ${isWatering ? 'animate-bounce-gentle' : ''}`} shapeRendering="crispEdges">
          {pot}
          <rect x="48" y="60" width="4" height="20" fill="#795548" />
          {/* Leaves */}
          <rect x="40" y="52" width="20" height="12" fill="#4caf50" />
          <rect x="44" y="48" width="12" height="4" fill="#66bb6a" />
          <rect x="36" y="56" width="4" height="4" fill="#2e7d32" />
          <rect x="60" y="56" width="4" height="4" fill="#2e7d32" />
        </svg>
      );
    }
    if (stage === 3) { // Pine
       return (
        <svg viewBox="0 0 100 100" className={`w-32 h-32 ${isWatering ? 'animate-bounce-gentle' : ''}`} shapeRendering="crispEdges">
          {pot}
          {/* Trunk */}
          <rect x="46" y="50" width="8" height="30" fill="#5d4037" />
          <rect x="42" y="60" width="4" height="8" fill="#5d4037" />
          {/* Foliage */}
          <rect x="30" y="40" width="40" height="20" fill="#2e7d32" />
          <rect x="35" y="30" width="30" height="10" fill="#388e3c" />
          <rect x="40" y="20" width="20" height="10" fill="#4caf50" />
        </svg>
      );
    }
    // Stage 4 Sakura
    return (
        <svg viewBox="0 0 100 100" className={`w-32 h-32 ${isWatering ? 'animate-bounce-gentle' : ''}`} shapeRendering="crispEdges">
          {pot}
           {/* Trunk */}
           <rect x="46" y="50" width="8" height="30" fill="#5d4037" />
           <rect x="54" y="55" width="8" height="4" fill="#5d4037" />
           {/* Sakura Foliage */}
           <rect x="25" y="35" width="50" height="25" fill="#f48fb1" />
           <rect x="35" y="25" width="30" height="10" fill="#f8bbd0" />
           <rect x="30" y="45" width="10" height="10" fill="#ec407a" />
           <rect x="60" y="40" width="10" height="10" fill="#ec407a" />
           {/* Falling Petals */}
           <rect x="20" y="70" width="4" height="4" fill="#f8bbd0" className="animate-pulse" />
           <rect x="80" y="80" width="4" height="4" fill="#f8bbd0" className="animate-pulse delay-700" />
        </svg>
    );
  };

  return (
    <div 
      onClick={handleWater}
      className="bg-[#f0f9ff] text-slate-700 rounded-[2rem] p-4 border border-slate-200 shadow-sm flex flex-col items-center justify-between group relative overflow-hidden cursor-pointer hover:shadow-md transition-all select-none h-full"
    >
        {/* Sky Background */}
        <div className="absolute top-4 left-4 w-8 h-2 bg-white rounded-full opacity-50"></div>
        <div className="absolute top-8 right-6 w-12 h-3 bg-white rounded-full opacity-60"></div>

        {/* Level Badge */}
        <div className="absolute top-4 left-4 z-10 bg-white/80 backdrop-blur-sm px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider text-slate-500 border border-white">
           Lv.{stage} {label}
        </div>

        {/* The Plant */}
        <div className="mt-4 relative z-0">
           {renderPlant()}
        </div>

        {/* Watering Can Animation */}
        {isWatering && (
          <div className="absolute top-10 right-10 z-20 animate-bounce">
             <div className="text-4xl">🚿</div>
             <div className="absolute -bottom-4 left-2 text-blue-400 animate-ping">💧</div>
          </div>
        )}

        {/* Hearts */}
        {hearts.map(h => (
           <div 
             key={h.id} 
             className="absolute bottom-20 text-rose-400 animate-float text-xl z-20" 
             style={{ left: `${h.left}%` }}
           >
             ❤
           </div>
        ))}

        <div className="w-full text-center z-10">
           <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">已收集单词</p>
           <p className="text-2xl font-black text-slate-700">{wordCount}</p>
        </div>
        
        {/* Click Hint */}
        <div className="absolute bottom-2 right-4 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-blue-400">
           点击浇水
        </div>
    </div>
  );
};


// --- Sub-component: Ambience Card (White Noise) ---
const AmbienceCard: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [mode, setMode] = useState<'brown' | 'pink'>('brown'); // Brown (Deep), Pink (Rain)
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    return () => stopAudio();
  }, []);

  const stopAudio = () => {
    if (sourceRef.current) {
        try { sourceRef.current.stop(); } catch(e){}
        sourceRef.current.disconnect();
        sourceRef.current = null;
    }
    setIsPlaying(false);
  };

  const playAudio = () => {
     const Ctx = window.AudioContext || (window as any).webkitAudioContext;
     if (!contextRef.current) contextRef.current = new Ctx();
     const ctx = contextRef.current;
     
     // Stop existing if any
     if (sourceRef.current) stopAudio();

     const bufferSize = ctx.sampleRate * 2; 
     const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
     const data = buffer.getChannelData(0);
     
     let lastOut = 0;
     for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (mode === 'brown') {
            // Brown noise (approx)
            lastOut = (lastOut + (0.02 * white)) / 1.02;
            data[i] = lastOut * 3.5; 
        } else {
            // Pink noise (approx)
            const b0 = 0.99886 * lastOut + white * 0.0555179;
            data[i] = b0 * 4; 
            lastOut = b0;
        }
        data[i] *= 0.15; // Volume scaling
     }

     const source = ctx.createBufferSource();
     source.buffer = buffer;
     source.loop = true;
     
     const gain = ctx.createGain();
     gain.gain.setValueAtTime(0, ctx.currentTime);
     gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 1);

     source.connect(gain);
     gain.connect(ctx.destination);
     source.start();
     
     sourceRef.current = source;
     setIsPlaying(true);
  };

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isPlaying) stopAudio();
    else playAudio();
  };

  const toggleMode = (e: React.MouseEvent) => {
      e.stopPropagation();
      const newMode = mode === 'brown' ? 'pink' : 'brown';
      setMode(newMode);
      if (isPlaying) {
         // Restart with new mode
         stopAudio();
         setTimeout(() => {
           // We need to trigger play with new mode. 
           // Since setMode is async, we can't just call playAudio immediately if it reads state.
           // However, playAudio reads `mode` from closure? No, from state.
           // Force a quick update cycle or use ref for instant switch.
           // For simplicity in this demo: just stop. User taps again.
         }, 50);
      }
  };

  return (
    <div 
      onClick={togglePlay}
      className={`rounded-[2rem] p-6 border transition-all duration-300 relative overflow-hidden group flex flex-col justify-between cursor-pointer select-none h-full ${isPlaying ? 'bg-slate-800 text-white border-slate-700 shadow-inner' : 'bg-white text-slate-700 border-slate-100 hover:border-slate-300 hover:shadow-md'}`}
    >
        {/* Visuals */}
        <div className="flex justify-between items-start z-10 relative">
            <div className={`p-3 rounded-2xl transition-colors ${isPlaying ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-400'}`}>
                {mode === 'brown' ? <Waves className="w-6 h-6" /> : <CloudRain className="w-6 h-6" />}
            </div>
            <button 
                onClick={toggleMode} 
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border z-20 transition-colors ${isPlaying ? 'border-white/20 text-slate-300 hover:bg-white/10' : 'border-slate-200 text-slate-400 hover:bg-slate-50'}`}
            >
                {mode === 'brown' ? 'Deep' : 'Rain'}
            </button>
        </div>
        
        <div className="z-10 mt-4 relative">
             <h3 className="font-black text-xl mb-1">{isPlaying ? 'Focusing...' : '白噪音'}</h3>
             <p className={`text-sm font-bold transition-colors ${isPlaying ? 'text-slate-400' : 'text-slate-300'}`}>
                {isPlaying ? '点击暂停' : '点击播放专注音'}
             </p>
        </div>

        {/* Play Button Overlay */}
        <div className={`absolute inset-0 z-20 flex items-center justify-center transition-all duration-300 ${isPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
             <div className="bg-white text-slate-800 rounded-full p-4 shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                 {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
             </div>
        </div>

        {/* Animated Background for Playing */}
        {isPlaying && (
            <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
                 <div className="flex items-end justify-center gap-1 h-full w-full pb-0 px-4">
                    {[...Array(8)].map((_,i) => (
                        <div key={i} className="w-3 bg-white rounded-t-sm animate-bounce-gentle" style={{ height: `${30 + Math.random()*50}%`, animationDuration: `${0.8 + Math.random()}s`, animationDelay: `${i * 0.1}s` }}></div>
                    ))}
                 </div>
            </div>
        )}
    </div>
  );
}

// --- Sub-component for individual Sentence Card ---

interface SentenceCardProps {
  sentence: AnalyzedSentence;
  onSaveWord: (word: WordDefinition) => void;
  onSaveGrammar: (grammar: GrammarPoint) => void;
  onSaveSentence: (sentence: AnalyzedSentence) => void;
  onSaveExplanation: (selection: string, explanation: {explanation: string, role: string}) => void;
  onPractice: (sentence: AnalyzedSentence) => void;
  playbackSpeed: number;
  voiceURI: string | null;
  showFurigana: boolean;
  index: number;
}

const SentenceCard: React.FC<SentenceCardProps> = ({ 
  sentence, 
  onSaveWord, 
  onSaveGrammar,
  onSaveSentence,
  onSaveExplanation,
  onPractice,
  playbackSpeed,
  voiceURI,
  showFurigana,
  index
}) => {
  const [activeWord, setActiveWord] = useState<WordDefinition | null>(null);
  const [expandedGrammarId, setExpandedGrammarId] = useState<string | null>(null);
  
  // Audio State
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); 

  // Selection Explanation State
  const [selectedText, setSelectedText] = useState<string | null>(null);
  const [selectionExplanation, setSelectionExplanation] = useState<{explanation: string, role: string} | null>(null);
  const [isExplainingSelection, setIsExplainingSelection] = useState(false);

  const totalLength = sentence.original.length;

  const handlePlay = (startOffset = 0) => {
    setIsPlaying(true);
    if (startOffset === 0) setProgress(0);

    const textToSpeak = sentence.original.substring(startOffset);

    speakText(
      textToSpeak, 
      playbackSpeed, 
      voiceURI,
      (charIndex) => {
        const absoluteIndex = startOffset + charIndex;
        const percent = (absoluteIndex / totalLength) * 100;
        setProgress(Math.min(percent, 100));
      },
      () => {
        setIsPlaying(false);
        setProgress(100);
      }
    );
  };

  const handleStop = () => {
    cancelSpeech();
    setIsPlaying(false);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newPercent = parseFloat(e.target.value);
    setProgress(newPercent);
    const charIndex = Math.floor((newPercent / 100) * totalLength);
    handlePlay(charIndex);
  };

  const togglePlay = () => {
    if (isPlaying) {
      handleStop();
    } else {
      if (progress >= 100) {
        handlePlay(0);
      } else {
        const charIndex = Math.floor((progress / 100) * totalLength);
        handlePlay(charIndex);
      }
    }
  };

  const handleTokenClick = (token: Token) => {
    setSelectionExplanation(null);
    setSelectedText(null);

    let found = sentence.words.find(w => w.contextMatch === token.surface);
    if (!found) found = sentence.words.find(w => w.surface === token.surface);
    if (!found) found = sentence.words.find(w => (w.contextMatch && w.contextMatch.includes(token.surface)) || (w.surface.includes(token.surface)));

    if (found) {
      setActiveWord(found);
    } else {
      setActiveWord(null);
    }
  };

  const handleTextSelected = (text: string) => {
    if (text.length > 0) {
      setSelectedText(text);
      setActiveWord(null); 
      setSelectionExplanation(null);
    }
  };

  const handleExplainSelection = async () => {
    if (!selectedText) return;
    setIsExplainingSelection(true);
    const result = await explainTextSelection(sentence.original, selectedText);
    setSelectionExplanation(result);
    setIsExplainingSelection(false);
  };

  const activeGrammar = sentence.grammar.find(g => g.id === expandedGrammarId);

  // Helper for component colors (More playful palette)
  const getComponentStyle = (role: StructureComponent['role']) => {
    const r = role.toLowerCase();
    if (r.includes('subject') || r === '主语') return 'bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200';
    if (r.includes('predicate') || r === '谓语') return 'bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200';
    if (r.includes('object') || r === '宾语') return 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200';
    if (r.includes('modifier') || r === '状语' || r === '定语') return 'bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200';
  };

  return (
    <div className="relative group">
      {/* Decorative Index Number */}
      <div className="absolute -left-3 -top-3 w-8 h-8 bg-forest-500 text-white rounded-xl shadow-lg shadow-forest-200 flex items-center justify-center font-black text-sm z-10 rotate-[-10deg] group-hover:rotate-0 transition-transform">
        {index + 1}
      </div>

      <div className="bg-white rounded-3xl shadow-[0_4px_20px_-2px_rgba(0,0,0,0.05)] border border-slate-100/50 p-6 md:p-8 flex flex-col gap-6 transition-all hover:shadow-[0_8px_30px_-5px_rgba(0,0,0,0.08)] hover:-translate-y-1 relative overflow-hidden">
        
        {/* Background Blob decoration */}
        <div className="absolute -right-10 -top-10 w-32 h-32 bg-forest-50/50 rounded-full blur-2xl pointer-events-none"></div>

        {/* Save Sentence Button (Whole Card) */}
        <button 
          onClick={() => onSaveSentence(sentence)}
          className="absolute top-6 right-6 p-2 bg-slate-50 hover:bg-sun-50 text-slate-300 hover:text-sun-500 rounded-full transition-all hover:scale-110 z-20 group/save"
          title="收藏整个句子卡片"
        >
          <Bookmark className="w-5 h-5 fill-current" />
        </button>

        {/* 1. Top Row: Sentence + Controls */}
        <div className="flex flex-col gap-5 z-10">
          {/* Sentence Text with Selection Handling */}
          <div className="flex-1 relative">
             <SentenceDisplay 
               tokens={sentence.tokens} 
               textSize="lg" 
               isActive={true}
               onTokenClick={handleTokenClick}
               showFurigana={showFurigana}
               onTextSelected={handleTextSelected}
             />
             
             {/* Selection Popover */}
             {selectedText && (
               <div className="absolute z-30 top-full left-0 mt-3 bg-slate-800 text-white p-4 rounded-2xl shadow-xl animate-in fade-in zoom-in-95 max-w-sm border border-slate-700">
                 <div className="flex items-center justify-between gap-3 mb-3">
                   <span className="font-bold text-lg text-sun-400 border-b border-slate-600 pb-0.5">"{selectedText}"</span>
                   <button onClick={() => setSelectedText(null)} className="text-slate-400 hover:text-white p-1 hover:bg-slate-700 rounded-full transition-colors">✕</button>
                 </div>
                 
                 {!selectionExplanation ? (
                   <button 
                     onClick={handleExplainSelection}
                     className="w-full bg-forest-500 hover:bg-forest-400 text-white text-sm font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-forest-900/20"
                   >
                     {isExplainingSelection ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 fill-current" />}
                     解析这个片段
                   </button>
                 ) : (
                   <div className="text-sm leading-relaxed">
                     <div className="flex justify-between items-start mb-2">
                        <span className="inline-block px-2 py-1 bg-forest-900 rounded-lg text-[10px] font-bold uppercase text-forest-300 tracking-wider">
                            {selectionExplanation.role}
                        </span>
                        {/* Save Explanation Button */}
                        <button 
                          onClick={() => onSaveExplanation(selectedText, selectionExplanation)}
                          className="text-slate-400 hover:text-sun-400 transition-colors"
                          title="收藏这条笔记"
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>
                     </div>
                     <p className="text-slate-200">{selectionExplanation.explanation}</p>
                   </div>
                 )}
               </div>
             )}
          </div>

          {/* Audio Player Bar - Playful style */}
          <div className="flex items-center gap-4 bg-paper-50 p-3 rounded-2xl border border-paper-200 shadow-inner">
            <button 
              onClick={togglePlay}
              className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center transition-all duration-300 transform active:scale-90 ${
                isPlaying 
                  ? 'bg-sun-100 text-sun-600 ring-2 ring-sun-200' 
                  : 'bg-forest-500 text-white shadow-lg shadow-forest-200 hover:bg-forest-400'
              }`}
            >
               {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 ml-1 fill-current" />}
            </button>

            {/* Progress Slider */}
            <div className="flex-1 relative h-3 bg-slate-200 rounded-full overflow-hidden cursor-pointer group">
              <input 
                type="range"
                min="0"
                max="100"
                step="0.1"
                value={progress}
                onChange={handleSeek}
                className="absolute w-full h-full opacity-0 z-10 cursor-pointer"
              />
              <div 
                className="h-full bg-forest-400 rounded-full transition-all duration-100" 
                style={{ width: `${progress}%` }} 
              />
              <div className="absolute top-0 left-0 w-full h-full opacity-0 group-hover:opacity-20 bg-black transition-opacity" />
            </div>
            
            <button 
              onClick={() => { handleStop(); setProgress(0); }}
              className="p-3 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/50 transition-colors"
              title="重播"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 2. Word Detail Panel (Floating Card) */}
        <div className={`transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] overflow-hidden ${activeWord ? 'max-h-[500px] opacity-100 translate-y-0' : 'max-h-0 opacity-0 -translate-y-4'}`}>
          {activeWord && (
            <div className="bg-gradient-to-br from-lavender-50 to-white rounded-2xl border border-lavender-100 p-5 relative shadow-sm">
              <button 
                onClick={() => onSaveWord(activeWord)}
                className="absolute top-3 right-3 p-2 text-lavender-400 hover:text-sun-500 hover:bg-sun-50 rounded-full transition-all hover:rotate-12 hover:scale-110"
                title="收藏单词"
              >
                <Star className="w-6 h-6" />
              </button>
              
              <div className="flex items-baseline gap-3 mb-2">
                <span className="text-2xl font-black text-slate-800">{activeWord.surface}</span>
                <span className="text-base font-bold text-lavender-600">[{activeWord.reading}]</span>
                <span className="text-xs px-2 py-1 bg-white border border-lavender-200 rounded-md text-lavender-500 font-bold uppercase tracking-wider">{activeWord.pos}</span>
              </div>
              
              <p className="text-slate-700 font-bold text-lg mb-4">{activeWord.meaning}</p>
              
              <div className="flex gap-3 bg-white/60 p-3 rounded-xl border border-white/50">
                <div className="w-1 rounded-full bg-lavender-300 shrink-0"></div>
                <div>
                  <p className="jp-text text-slate-800 font-medium mb-1">{activeWord.example.jp}</p>
                  <p className="text-sm text-slate-500">{activeWord.example.cn}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. Grammar Chips Row */}
        {sentence.grammar.length > 0 && (
          <div>
            <div className="flex flex-wrap gap-2 items-center mb-3">
               <div className="w-8 h-8 rounded-full bg-forest-50 flex items-center justify-center text-forest-400">
                  <Sparkles className="w-4 h-4" />
               </div>
               {sentence.grammar.map(g => (
                 <button
                   key={g.id}
                   onClick={() => setExpandedGrammarId(expandedGrammarId === g.id ? null : g.id)}
                   className={`px-4 py-1.5 text-sm font-bold rounded-full border-2 transition-all active:scale-95 ${
                     expandedGrammarId === g.id 
                       ? 'bg-forest-500 text-white border-forest-500 shadow-lg shadow-forest-200' 
                       : 'bg-white text-slate-600 border-slate-200 hover:border-forest-300 hover:text-forest-600'
                   }`}
                 >
                   {g.form}
                 </button>
               ))}
               
               <button
                 onClick={() => onPractice(sentence)}
                 className="ml-auto flex items-center gap-2 px-4 py-1.5 text-xs font-bold text-forest-600 bg-forest-50 hover:bg-forest-100 rounded-full transition-colors"
               >
                 <PenTool className="w-3 h-3" /> 造句练习
               </button>
            </div>

            {/* 4. Grammar Detail Panel */}
            {activeGrammar && (
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 relative animate-in fade-in zoom-in-95 duration-200 shadow-inner">
                 <button 
                  onClick={() => onSaveGrammar(activeGrammar)}
                  className="absolute top-4 right-4 p-2 text-slate-400 hover:text-sun-500 hover:bg-sun-50 rounded-full transition-all hover:scale-110"
                >
                  <Star className="w-5 h-5" />
                </button>

                <div className="flex gap-6">
                  <div className="flex-1">
                     <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">语法解析</h4>
                     <p className="font-jp text-2xl font-bold text-forest-700 mb-1">{activeGrammar.form}</p>
                     <p className="text-slate-700 font-medium leading-relaxed">{activeGrammar.function}</p>
                  </div>
                </div>

                <div className="mt-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                   <p className="jp-text text-slate-800 font-medium text-lg mb-1">{activeGrammar.example.jp}</p>
                   <p className="text-sm text-slate-400">{activeGrammar.example.cn}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. Structure Breakdown (Visual) */}
        <div className="pt-5 border-t border-dashed border-slate-200">
          <div className="flex items-start gap-4 mb-2">
             <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-400 mt-1 shrink-0">
               <Layers className="w-4 h-4" />
             </div>
             <div className="flex-1">
               <div className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">句子结构图</div>
               
               {/* Visual Components Row - Colorful Blocks */}
               {sentence.structure.components && sentence.structure.components.length > 0 ? (
                  <div className="flex flex-wrap gap-2 items-stretch">
                    {sentence.structure.components.map((comp, i) => (
                      <div 
                        key={i} 
                        className={`rounded-xl border-2 px-3 py-2 flex flex-col justify-between min-w-[70px] transition-transform hover:-translate-y-0.5 hover:shadow-md cursor-default ${getComponentStyle(comp.role)}`}
                      >
                        <span className="text-[10px] font-black uppercase opacity-60 mb-1 tracking-wider">{comp.label}</span>
                        <span className="text-base font-jp font-bold leading-tight">{comp.text}</span>
                      </div>
                    ))}
                  </div>
               ) : (
                  <div className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                    {sentence.structure.explanation}
                  </div>
               )}
             </div>
          </div>
        </div>

        {/* 6. Translations (Stacked Look) */}
        <div className="relative mt-2 group/trans">
           <div className="absolute inset-0 bg-sun-100 rounded-2xl transform rotate-1 group-hover/trans:rotate-2 transition-transform"></div>
           <div className="relative bg-white rounded-2xl p-5 border-2 border-sun-100">
              <div className="mb-3 pb-3 border-b border-dashed border-slate-100">
                 <span className="text-[10px] uppercase font-black text-slate-400 tracking-widest mb-1 block">直译</span>
                 <p className="text-slate-600 text-sm font-medium">{sentence.literalTranslation || "正在加载直译..."}</p>
              </div>
              <div>
                 <span className="text-[10px] uppercase font-black text-sun-500 tracking-widest mb-1 block">意译</span>
                 <p className="text-slate-800 font-bold text-lg">{sentence.translation}</p>
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};


// --- Main Page Component ---

const Shadowing: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // State
  const [isInputModalOpen, setIsInputModalOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [articleTitle, setArticleTitle] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentArticle, setCurrentArticle] = useState<Article | null>(null);
  
  // Dashboard Data
  const [stats, setStats] = useState({ totalArticles: 0, totalWords: 0, totalGrammar: 0, totalSentences: 0 });
  const [recentArticle, setRecentArticle] = useState<Article | null>(null);
  
  // Settings
  const [playbackSpeed, setPlaybackSpeed] = useState(0.5); 
  const [voiceURI, setVoiceURI] = useState<string | null>(null);
  const [showFurigana, setShowFurigana] = useState(true);
  
  // Feedback
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    const s = getSettings();
    setPlaybackSpeed(s.speed);
    setVoiceURI(s.voiceURI);
    
    // Load Stats for Dashboard
    const articles = getArticles();
    const words = getSavedWords();
    const grammar = getSavedGrammar();
    const sentences = getSavedSentences();
    setStats({
      totalArticles: articles.length,
      totalWords: words.length,
      totalGrammar: grammar.length,
      totalSentences: sentences.length
    });
    if (articles.length > 0) {
      setRecentArticle(articles[0]);
    }
  }, []);

  // Load article from URL
  useEffect(() => {
    const articleId = searchParams.get('id');
    if (articleId) {
      const savedArticle = getArticleById(articleId);
      if (savedArticle) {
        setCurrentArticle(savedArticle);
        setInputText(savedArticle.rawContent);
        setArticleTitle(savedArticle.title);
        setIsInputModalOpen(false); // Close modal if URL loaded
      }
    } else {
      setCurrentArticle(null);
      setInputText('');
      setArticleTitle('');
    }
  }, [searchParams]);

  // Handlers
  const handleNewArticle = () => {
    setCurrentArticle(null);
    setInputText('');
    setArticleTitle('');
    setSearchParams({});
    setIsInputModalOpen(true);
  };

  const handleAnalyze = async () => {
    if (!inputText.trim()) return;
    setIsAnalyzing(true);
    try {
      const sentences = await analyzeArticleText(inputText);
      const newArticle: Article = {
        id: uuidv4(),
        title: articleTitle || '无标题文章',
        rawContent: inputText,
        analyzedSentences: sentences,
        dateAdded: new Date().toISOString(),
      };
      
      setCurrentArticle(newArticle);
      saveArticle(newArticle);
      setSearchParams({ id: newArticle.id });
      setIsInputModalOpen(false); // Close modal on success
    } catch (error) {
      alert("分析失败，请检查API Key或稍后重试。");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const showFeedback = (msg: string) => {
    setSavedFeedback(msg);
    setTimeout(() => setSavedFeedback(null), 2000);
  };

  const handleSaveWord = (word: WordDefinition, sentenceOriginal: string) => {
    if (!currentArticle) return;
    const toSave: SavedWord = {
      ...word,
      id: uuidv4(),
      sourceArticleId: currentArticle.id,
      sourceArticleTitle: currentArticle.title,
      sourceSentence: sentenceOriginal,
      dateAdded: new Date().toISOString(),
    };
    saveWord(toSave);
    showFeedback(`已收藏 "${word.surface}"`);
  };

  const handleSaveGrammar = (grammar: GrammarPoint, sentenceOriginal: string) => {
    if (!currentArticle) return;
    const toSave: SavedGrammar = {
      ...grammar,
      sourceArticleId: currentArticle.id,
      sourceArticleTitle: currentArticle.title,
      sourceSentence: sentenceOriginal,
      dateAdded: new Date().toISOString(),
    };
    saveGrammar(toSave);
    showFeedback(`已收藏语法 "${grammar.form}"`);
  };

  const handleSaveSentence = (sentence: AnalyzedSentence) => {
    if (!currentArticle) return;
    const toSave: SavedSentence = {
        ...sentence,
        saveId: uuidv4(),
        sourceArticleTitle: currentArticle.title,
        dateAdded: new Date().toISOString(),
    };
    saveSentence(toSave);
    showFeedback(`已收藏整个句子`);
  };

  const handleSaveExplanation = (selection: string, explanation: {explanation: string, role: string}) => {
     if (!currentArticle) return;
     // Handled in onCardSaveExplanation wrapper
  };

  // Wrapper for the card to provide context
  const onCardSaveExplanation = (sentenceOriginal: string, selection: string, explanation: {explanation: string, role: string}) => {
      if (!currentArticle) return;
      const toSave: SavedExplanation = {
          id: uuidv4(),
          text: selection,
          explanation: explanation.explanation,
          role: explanation.role,
          sourceSentence: sentenceOriginal,
          sourceArticleTitle: currentArticle.title,
          dateAdded: new Date().toISOString()
      };
      saveExplanation(toSave);
      showFeedback(`已收藏笔记 "${selection}"`);
  };

  const handlePractice = (sentence: AnalyzedSentence) => {
    // We pass the first grammar point if available as a hint/default,
    // but we also pass the full sentence info so the practice page can fallback 
    // to "Sentence Structure" practice if no specific grammar is set.
    const primaryGrammar = sentence.grammar.length > 0 ? sentence.grammar[0] : null;

    navigate('/practice', {
      state: {
        sourceType: 'sentence',
        grammarForm: primaryGrammar ? primaryGrammar.form : null,
        grammarFunction: primaryGrammar ? primaryGrammar.function : null,
        contextSentenceOriginal: sentence.original,
        contextSentenceMeaning: sentence.translation
      }
    });
  };

  const handleResumeRecent = () => {
    if (recentArticle) {
      navigate(`/?id=${recentArticle.id}`);
    }
  };

  // Stop any playing audio when unmounting
  useEffect(() => {
    return () => {
      cancelSpeech();
    };
  }, []);

  return (
    <Layout>
      <div className="flex flex-col gap-8 max-w-4xl mx-auto pb-32">
        
        {/* State 1: Dashboard (No Active Article) */}
        {!currentArticle ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
             
             {/* Header Greeting */}
             <div className="flex items-end justify-between mb-8">
               <div>
                 <h1 className="text-4xl font-black text-forest-800 tracking-tight mb-2">
                   你好，学习者！ <span className="inline-block animate-bounce-gentle">👋</span>
                 </h1>
                 <p className="text-slate-500 font-medium">准备好今天的日语提升了吗？</p>
               </div>
               <div className="hidden md:block text-right">
                  <div className="text-sm font-bold text-slate-400 uppercase tracking-widest">{new Date().toLocaleDateString('zh-CN', { weekday: 'long' })}</div>
                  <div className="text-2xl font-black text-slate-700">{new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}</div>
               </div>
             </div>

             {/* Bento Grid Layout */}
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[minmax(140px,auto)]">
                
                {/* 1. Primary Action: New Session (Large Card) */}
                <div 
                  onClick={handleNewArticle}
                  className="col-span-1 md:col-span-2 row-span-2 bg-forest-500 text-white rounded-[2rem] p-8 relative overflow-hidden group cursor-pointer shadow-lg shadow-forest-200 hover:shadow-xl hover:scale-[1.02] transition-all duration-300"
                >
                   <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-10 -translate-y-10 group-hover:bg-white/20 transition-colors"></div>
                   <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full blur-2xl transform -translate-x-10 translate-y-10"></div>
                   
                   <div className="relative z-10 h-full flex flex-col justify-between">
                      <div className="bg-white/20 w-12 h-12 rounded-2xl flex items-center justify-center backdrop-blur-md mb-4">
                        <Zap className="w-6 h-6 text-white fill-white" />
                      </div>
                      <div>
                        <h2 className="text-3xl font-black mb-2">开始新练习</h2>
                        <p className="text-forest-100 font-medium max-w-sm">解析一篇新文章，自动拆解语法结构，开始跟读训练。</p>
                      </div>
                      <div className="mt-6 flex items-center gap-2 font-bold text-lg group-hover:translate-x-2 transition-transform">
                        立即开始 <ArrowRight className="w-5 h-5" />
                      </div>
                   </div>
                </div>

                {/* 2. Manga Onomatopoeia Card */}
                <MangaSoundCard />

                {/* 3. Study Stats Card (Progress Hub) */}
                <StudyStatsCard stats={stats} />

                {/* 4. Pixel Bonsai Card */}
                <PixelBonsaiCard wordCount={stats.totalWords} />

                {/* 5. Ambience Card (White Noise) */}
                <AmbienceCard />

             </div>
          </div>
        ) : (
          /* State 2: Active Study View (Existing Article View) */
          <>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 border-b border-slate-200 pb-6 gap-6 animate-in fade-in">
              <div>
                 <h1 className="text-3xl font-extrabold text-forest-900 mb-2 leading-tight">{currentArticle.title}</h1>
                 <div className="flex items-center gap-3">
                   <span className="px-3 py-1 bg-slate-100 rounded-full text-xs font-bold text-slate-500">
                     {new Date(currentArticle.dateAdded).toLocaleDateString()}
                   </span>
                   <span className="px-3 py-1 bg-forest-100 rounded-full text-xs font-bold text-forest-600">
                     {currentArticle.analyzedSentences.length} 个句子
                   </span>
                 </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-2xl shadow-sm border border-slate-100">
                {/* Furigana Toggle */}
                <button
                  onClick={() => setShowFurigana(!showFurigana)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                    showFurigana ? 'bg-forest-500 text-white shadow-md shadow-forest-200' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
                  }`}
                >
                  {showFurigana ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  <span className="hidden sm:inline">假名</span>
                </button>

                <div className="w-px h-6 bg-slate-200 mx-1"></div>

                {/* Speed Toggle */}
                <div className="flex items-center gap-1">
                   <Volume2 className="w-4 h-4 text-slate-400" />
                   {[0.5, 0.8, 1.0].map(speed => (
                     <button
                       key={speed}
                       onClick={() => setPlaybackSpeed(speed)}
                       className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${playbackSpeed === speed ? 'bg-sun-100 text-sun-700' : 'text-slate-400 hover:bg-slate-50'}`}
                     >
                       {speed}x
                     </button>
                   ))}
                </div>

                <div className="w-px h-6 bg-slate-200 mx-1"></div>

                <button 
                  onClick={handleNewArticle}
                  className="px-4 py-2.5 text-slate-500 hover:text-forest-600 font-bold text-sm flex items-center gap-2 transition-colors rounded-xl hover:bg-slate-50"
                >
                  <PenTool className="w-4 h-4" />
                  <span className="hidden sm:inline">新文章</span>
                </button>
              </div>
            </div>

            {/* Hint Box */}
            <div className="bg-gradient-to-r from-forest-50 to-white border border-forest-100 rounded-2xl p-4 flex items-start gap-4 shadow-sm animate-in slide-in-from-top-2">
              <div className="bg-white p-2 rounded-full shadow-sm text-forest-500">
                <MessageCircleQuestion className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-forest-800 block mb-1">交互式学习提示</span>
                <p className="text-sm text-slate-600">
                  点击单词可查看释义。选中句子中的任意部分（如助词或短语），可以获得 AI 的针对性解释。
                </p>
              </div>
            </div>

            {/* List of Sentence Cards */}
            <div className="space-y-10">
              {currentArticle.analyzedSentences.map((sentence, index) => (
                <SentenceCard 
                  key={sentence.id} 
                  index={index}
                  sentence={sentence}
                  playbackSpeed={playbackSpeed}
                  voiceURI={voiceURI}
                  onSaveWord={(w) => handleSaveWord(w, sentence.original)}
                  onSaveGrammar={(g) => handleSaveGrammar(g, sentence.original)}
                  onSaveSentence={handleSaveSentence}
                  onSaveExplanation={(sel, expl) => onCardSaveExplanation(sentence.original, sel, expl)}
                  onPractice={handlePractice}
                  showFurigana={showFurigana}
                />
              ))}
            </div>
            
            <div className="h-20 flex items-center justify-center text-slate-300 font-bold text-sm uppercase tracking-widest">
              End of Article
            </div>
          </>
        )}

        {/* --- MODAL: New Article Input --- */}
        {isInputModalOpen && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
              <div 
                className="bg-white rounded-[2rem] w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
                onClick={(e) => e.stopPropagation()}
              >
                 {/* Modal Header */}
                 <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <div className="flex items-center gap-3">
                       <div className="p-2 bg-forest-100 text-forest-600 rounded-xl">
                          <Type className="w-6 h-6" />
                       </div>
                       <div>
                         <h2 className="text-xl font-black text-slate-800">文章解析</h2>
                         <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">开始新会话</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => setIsInputModalOpen(false)}
                      className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                 </div>

                 {/* Modal Content */}
                 <div className="p-6 overflow-y-auto flex-1 space-y-6">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-500 uppercase tracking-wider ml-1">标题</label>
                      <input
                        type="text"
                        placeholder="例如：NHK新闻..."
                        className="w-full p-4 rounded-xl border-2 border-slate-100 focus:border-forest-400 focus:ring-4 focus:ring-forest-50 focus:outline-none bg-slate-50/50 text-lg font-bold text-slate-700 transition-all placeholder:font-normal"
                        value={articleTitle}
                        onChange={(e) => setArticleTitle(e.target.value)}
                        autoFocus
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-slate-500 uppercase tracking-wider ml-1">内容</label>
                      <textarea
                        className="w-full p-5 h-64 rounded-xl border-2 border-slate-100 focus:border-forest-400 focus:ring-4 focus:ring-forest-100 focus:outline-none bg-slate-50/50 resize-none font-jp text-lg leading-relaxed text-slate-700 transition-all"
                        placeholder="在此粘贴日语文本..."
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                      />
                    </div>
                 </div>

                 {/* Modal Footer */}
                 <div className="p-6 border-t border-slate-100 bg-slate-50">
                    <button
                      onClick={handleAnalyze}
                      disabled={isAnalyzing || !inputText.trim()}
                      className="w-full py-4 bg-gradient-to-r from-forest-500 to-forest-600 hover:from-forest-400 hover:to-forest-500 text-white rounded-xl font-black text-lg transition-all hover:shadow-xl hover:shadow-forest-200 hover:-translate-y-0.5 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                    >
                      {isAnalyzing ? (
                        <>
                          <Loader2 className="animate-spin mr-3 w-5 h-5" /> 正在分析结构...
                        </>
                      ) : (
                        <>
                          <Sparkles className="mr-2 w-5 h-5 fill-white/20" /> 解析并开始跟读
                        </>
                      )}
                    </button>
                 </div>
              </div>
           </div>
        )}

        {/* Global Toast Feedback */}
        {savedFeedback && (
          <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-slate-800 text-white px-8 py-4 rounded-2xl shadow-2xl text-base font-bold flex items-center gap-3 animate-in fade-in slide-in-from-bottom-8 z-50">
            <div className="bg-forest-500 rounded-full p-1">
              <Check className="w-4 h-4 text-white" />
            </div>
            {savedFeedback}
          </div>
        )}

      </div>
    </Layout>
  );
};

export default Shadowing;
