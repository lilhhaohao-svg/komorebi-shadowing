

import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { getSavedWords, getSavedGrammar, getSavedMistakes, getSavedSentences, getSavedExplanations, removeWord, removeGrammar, removeMistake, removeSentence, removeExplanation, updateMistakeNotes } from '../services/storageService';
import { speakText } from '../services/ttsService';
import { SavedWord, SavedGrammar, SavedMistake, SavedSentence, SavedExplanation, StructureComponent } from '../types';
import { Trash2, Search, Book, GraduationCap, AlertOctagon, Save, RefreshCw, Volume2, Sparkles, Zap, ArrowRight, Dices, StickyNote, Highlighter, Layers, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SentenceDisplay from '../components/SentenceDisplay';

// --- Sub-component: Featured Vocab Card (Lucky Dip) ---
const FeaturedVocabCard: React.FC<{ words: SavedWord[] }> = ({ words }) => {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [colorTheme, setColorTheme] = useState(0);

  // Themes for variety
  const themes = [
    'bg-rose-100 text-rose-700 border-rose-200',
    'bg-blue-100 text-blue-700 border-blue-200',
    'bg-orange-100 text-orange-700 border-orange-200',
    'bg-purple-100 text-purple-700 border-purple-200',
    'bg-emerald-100 text-emerald-700 border-emerald-200',
  ];

  useEffect(() => {
    if (words.length > 0) {
      setIndex(Math.floor(Math.random() * words.length));
    }
  }, [words.length]);

  if (words.length === 0) return null;

  const current = words[index];

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (words.length <= 1) return;
    
    setAnimate(true);
    // Audio feedback on switch could go here
    setTimeout(() => {
      let nextIndex = index;
      while (nextIndex === index) {
        nextIndex = Math.floor(Math.random() * words.length);
      }
      setIndex(nextIndex);
      setColorTheme((prev) => (prev + 1) % themes.length);
      setAnimate(false);
    }, 200);
  };

  const playAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    speakText(current.surface);
  };

  return (
    <div 
      onClick={handleNext}
      className={`relative overflow-hidden rounded-[2.5rem] p-8 border-4 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-xl shadow-lg flex flex-col items-center justify-center min-h-[240px] select-none group ${themes[colorTheme]}`}
    >
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/20 rounded-full blur-2xl -translate-y-10 translate-x-10 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/5 rounded-full blur-xl translate-y-8 -translate-x-8 pointer-events-none"></div>

      <div className="absolute top-6 right-6 flex gap-2">
         <button onClick={playAudio} className="p-3 bg-white/60 hover:bg-white text-slate-700 rounded-full transition-all hover:scale-110 shadow-sm z-10">
            <Volume2 className="w-5 h-5" />
         </button>
         <div className="p-3 bg-white/60 text-slate-400 rounded-full">
            <RefreshCw className="w-5 h-5" />
         </div>
      </div>

      <div className={`text-center transition-all duration-200 ${animate ? 'scale-75 opacity-0 rotate-6' : 'scale-100 opacity-100 rotate-0'}`}>
        <div className="inline-block px-3 py-1 bg-white/50 rounded-full text-xs font-black uppercase tracking-widest mb-4 backdrop-blur-sm">
           Random Pick
        </div>
        <h2 className="text-6xl font-black font-jp mb-2 drop-shadow-sm tracking-tight">{current.surface}</h2>
        <p className="text-2xl font-bold opacity-80 mb-6 font-sans">[{current.reading}]</p>
        
        <div className="bg-white/80 backdrop-blur-md px-6 py-3 rounded-2xl inline-block shadow-sm border border-white/50 max-w-md">
          <p className="text-lg font-bold text-slate-800">{current.meaning}</p>
        </div>
      </div>
      
      <p className="absolute bottom-6 text-[10px] font-bold opacity-40 uppercase tracking-widest flex items-center gap-1">
         <Dices className="w-3 h-3" /> Tap to shuffle
      </p>
    </div>
  );
};

// --- Sub-component: Featured Grammar Card ---
const FeaturedGrammarCard: React.FC<{ grammars: SavedGrammar[] }> = ({ grammars }) => {
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (grammars.length > 0) {
      setIndex(Math.floor(Math.random() * grammars.length));
    }
  }, [grammars.length]);

  if (grammars.length === 0) return null;
  const current = grammars[index];

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (grammars.length <= 1) return;
    setAnimate(true);
    setFlipped(false);
    setTimeout(() => {
      let nextIndex = index;
      while (nextIndex === index) {
        nextIndex = Math.floor(Math.random() * grammars.length);
      }
      setIndex(nextIndex);
      setAnimate(false);
    }, 200);
  };

  return (
    <div 
      onClick={handleNext}
      className="relative overflow-hidden rounded-[2.5rem] p-8 border-4 border-forest-200 bg-forest-100 text-forest-800 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-xl shadow-lg min-h-[240px] flex flex-col select-none group"
    >
       <div className="absolute top-0 right-0 w-64 h-64 bg-white/20 rounded-full blur-3xl translate-x-10 -translate-y-20 pointer-events-none"></div>

       <div className="absolute top-6 right-6">
         <div className="p-3 bg-white/60 text-forest-400 rounded-full">
            <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
         </div>
       </div>

       <div className={`flex-1 flex flex-col items-center justify-center text-center transition-all duration-200 ${animate ? 'translate-x-10 opacity-0' : 'translate-x-0 opacity-100'}`}>
          <div className="inline-block px-3 py-1 bg-white/50 rounded-full text-xs font-black uppercase tracking-widest mb-4 backdrop-blur-sm text-forest-600">
             Grammar Focus
          </div>
          
          <h2 className="text-4xl md:text-5xl font-black font-jp mb-4 drop-shadow-sm text-forest-900 leading-tight">
            {current.form}
          </h2>

          <div 
             className="relative group/flip"
             onClick={(e) => { e.stopPropagation(); setFlipped(!flipped); }}
          >
             <div className={`bg-white/80 backdrop-blur-md px-8 py-4 rounded-2xl shadow-sm border border-white/50 cursor-help transition-all duration-300 ${flipped ? 'bg-forest-500 text-white border-forest-500' : ''}`}>
               <p className={`text-lg font-bold ${flipped ? 'text-white' : 'text-slate-700'}`}>
                 {flipped ? current.function : "点击查看用法含义 👀"}
               </p>
             </div>
          </div>
       </div>
    </div>
  );
};

// --- Helper for Saved Sentence Display ---
const SavedSentenceItem: React.FC<{ sentence: SavedSentence, onDelete: () => void }> = ({ sentence, onDelete }) => {
  const [showFurigana, setShowFurigana] = useState(true);

  const getComponentStyle = (role: StructureComponent['role']) => {
    const r = role.toLowerCase();
    if (r.includes('subject') || r === '主语') return 'bg-blue-100 text-blue-700 border-blue-200';
    if (r.includes('predicate') || r === '谓语') return 'bg-rose-100 text-rose-700 border-rose-200';
    if (r.includes('object') || r === '宾语') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (r.includes('modifier') || r === '状语' || r === '定语') return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const playAudio = () => {
    speakText(sentence.original, 0.8);
  };

  return (
     <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-lg transition-all group relative">
        <button onClick={onDelete} className="absolute top-4 right-4 p-2 rounded-full hover:bg-red-50 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all z-10">
           <Trash2 className="w-4 h-4" />
        </button>

        {/* Source info */}
        <div className="flex items-center gap-2 mb-4 text-xs font-bold text-slate-400 uppercase tracking-widest">
           <span className="truncate max-w-[200px]">{sentence.sourceArticleTitle}</span>
           <span className="w-1 h-1 rounded-full bg-slate-300"></span>
           <span>{new Date(sentence.dateAdded).toLocaleDateString()}</span>
        </div>

        {/* Text Display */}
        <div className="mb-4 pr-8 cursor-pointer" onClick={() => setShowFurigana(!showFurigana)}>
           <SentenceDisplay 
              tokens={sentence.tokens} 
              showFurigana={showFurigana} 
              textSize="base"
           />
        </div>

        {/* Audio Button */}
        <button onClick={playAudio} className="inline-flex items-center gap-2 text-forest-600 font-bold text-xs bg-forest-50 px-3 py-1.5 rounded-full hover:bg-forest-100 transition-colors mb-4">
           <Volume2 className="w-3 h-3" /> 播放
        </button>

        {/* Grammar Chips */}
        {sentence.grammar.length > 0 && (
           <div className="flex flex-wrap gap-2 mb-4">
              {sentence.grammar.map(g => (
                 <span key={g.id} className="px-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600">
                    {g.form}
                 </span>
              ))}
           </div>
        )}

        {/* Structure Blocks */}
        {sentence.structure.components && (
           <div className="flex flex-wrap gap-2 items-stretch pt-4 border-t border-dashed border-slate-100">
             {sentence.structure.components.map((comp, i) => (
                <div key={i} className={`rounded-lg border px-2 py-1 text-xs ${getComponentStyle(comp.role)}`}>
                   <span className="block opacity-60 text-[10px] font-black uppercase mb-0.5">{comp.label}</span>
                   <span className="font-jp font-bold">{comp.text}</span>
                </div>
             ))}
           </div>
        )}
        
        {/* Translation */}
        <div className="mt-4 bg-slate-50 p-3 rounded-xl">
           <p className="text-slate-700 font-bold text-sm">{sentence.translation}</p>
        </div>
     </div>
  );
};


const Notebooks: React.FC<{ type: 'vocab' | 'grammar' | 'mistakes' | 'sentences' | 'explanations' }> = ({ type }) => {
  const navigate = useNavigate();
  
  // Common State
  const [filter, setFilter] = useState('');
  
  // Specific Data
  const [words, setWords] = useState<SavedWord[]>([]);
  const [grammars, setGrammars] = useState<SavedGrammar[]>([]);
  const [mistakes, setMistakes] = useState<SavedMistake[]>([]);
  const [sentences, setSentences] = useState<SavedSentence[]>([]);
  const [explanations, setExplanations] = useState<SavedExplanation[]>([]);
  
  // Edit State for Mistakes
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteContent, setNoteContent] = useState('');

  useEffect(() => {
    if (type === 'vocab') setWords(getSavedWords());
    else if (type === 'grammar') setGrammars(getSavedGrammar());
    else if (type === 'mistakes') setMistakes(getSavedMistakes());
    else if (type === 'sentences') setSentences(getSavedSentences());
    else if (type === 'explanations') setExplanations(getSavedExplanations());
  }, [type]);

  const handleDelete = (id: string) => {
    if (type === 'vocab') {
      removeWord(id);
      setWords(prev => prev.filter(w => w.id !== id));
    } else if (type === 'grammar') {
      removeGrammar(id);
      setGrammars(prev => prev.filter(g => g.id !== id));
    } else if (type === 'mistakes') {
      removeMistake(id);
      setMistakes(prev => prev.filter(m => m.id !== id));
    } else if (type === 'sentences') {
      removeSentence(id);
      setSentences(prev => prev.filter(s => s.saveId !== id));
    } else if (type === 'explanations') {
      removeExplanation(id);
      setExplanations(prev => prev.filter(e => e.id !== id));
    }
  };

  const handleStartPractice = (grammar: SavedGrammar) => {
    navigate('/practice', {
      state: {
        sourceType: 'grammar',
        grammarForm: grammar.form,
        grammarFunction: grammar.function
      }
    });
  };
  
  // Mistake Note Editing Handlers
  const startEditing = (mistake: SavedMistake) => {
    setEditingNoteId(mistake.id);
    setNoteContent(mistake.notes);
  };
  
  const saveNote = (id: string) => {
    updateMistakeNotes(id, noteContent);
    setMistakes(prev => prev.map(m => m.id === id ? { ...m, notes: noteContent } : m));
    setEditingNoteId(null);
  };

  // Filter Logic
  const filteredWords = words.filter(w => 
    w.surface.includes(filter) || w.reading.includes(filter) || w.meaning.includes(filter)
  );
  
  const filteredGrammar = grammars.filter(g =>
    g.form.includes(filter) || g.function.includes(filter)
  );
  
  const filteredMistakes = mistakes.filter(m => 
    m.questionCn.includes(filter) || m.targetGrammar.includes(filter)
  );

  const filteredSentences = sentences.filter(s =>
    s.original.includes(filter) || s.translation.includes(filter)
  );

  const filteredExplanations = explanations.filter(e =>
    e.text.includes(filter) || e.explanation.includes(filter)
  );

  const getTitle = () => {
    switch(type) {
      case 'vocab': return '单词本';
      case 'grammar': return '语法笔记';
      case 'mistakes': return '错题本';
      case 'sentences': return '收藏句库';
      case 'explanations': return '灵感笔记';
    }
  };
  
  const getIcon = () => {
    switch(type) {
      case 'vocab': return <Book className="w-6 h-6" />;
      case 'grammar': return <GraduationCap className="w-6 h-6" />;
      case 'mistakes': return <AlertOctagon className="w-6 h-6" />;
      case 'sentences': return <StickyNote className="w-6 h-6" />;
      case 'explanations': return <Highlighter className="w-6 h-6" />;
    }
  };

  // Determine grid columns based on type
  const gridCols = type === 'sentences' ? 'grid-cols-1 md:grid-cols-2' : 
                   type === 'mistakes' ? 'lg:grid-cols-2' : 
                   'md:grid-cols-2 lg:grid-cols-3';

  return (
    <Layout>
      <div className="flex flex-col h-full gap-8 max-w-5xl mx-auto">
        
        {/* Interactive Feature Area (Flashcards) */}
        <div className="animate-in fade-in slide-in-from-top-6 duration-500">
          {type === 'vocab' && words.length > 0 && (
            <FeaturedVocabCard words={words} />
          )}
          {type === 'grammar' && grammars.length > 0 && (
            <FeaturedGrammarCard grammars={grammars} />
          )}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white/50 backdrop-blur-sm p-2 rounded-2xl">
          <div className="flex items-center gap-3 px-2">
             <div className={`p-2 rounded-xl bg-white shadow-sm text-slate-700`}>
               {getIcon()}
             </div>
             <h1 className="text-xl font-black text-slate-700 tracking-tight">
               {getTitle()} <span className="text-slate-400 text-sm font-bold ml-1">
                  ({type === 'vocab' ? words.length : 
                    type === 'grammar' ? grammars.length : 
                    type === 'sentences' ? sentences.length :
                    type === 'explanations' ? explanations.length :
                    mistakes.length})
               </span>
             </h1>
          </div>
          
          <div className="relative w-full md:w-72">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text"
              placeholder="搜索笔记..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border-none shadow-sm focus:outline-none focus:ring-2 focus:ring-forest-300 bg-white font-bold text-slate-600 placeholder:font-medium placeholder:text-slate-300"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        </div>

        {/* Grid Content */}
        <div className={`grid grid-cols-1 ${gridCols} gap-6 pb-20`}>
          
          {/* Empty States */}
          {((type === 'vocab' && words.length === 0) || 
            (type === 'grammar' && grammars.length === 0) ||
            (type === 'mistakes' && mistakes.length === 0) ||
            (type === 'sentences' && sentences.length === 0) ||
            (type === 'explanations' && explanations.length === 0)) && (
             <div className="col-span-full py-12 text-center flex flex-col items-center opacity-60">
               <div className="bg-slate-100 p-6 rounded-full mb-4">
                 <Sparkles className="w-12 h-12 text-slate-300" />
               </div>
               <p className="text-xl font-bold text-slate-500">空空如也...</p>
               <p className="text-sm text-slate-400 mt-2">快去影子跟读页面添加一些内容吧！</p>
             </div>
          )}

          {type === 'vocab' && (
             filteredWords.map(word => (
               <div key={word.id} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 hover:shadow-lg hover:-translate-y-1 transition-all group relative flex flex-col">
                 <button onClick={() => handleDelete(word.id)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-red-50 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                   <Trash2 className="w-4 h-4" />
                 </button>
                 <div className="mb-2 pr-8">
                   <h3 className="text-2xl font-black text-slate-800 inline-block mr-2">{word.surface}</h3>
                   <span className="text-sm font-bold text-forest-600">[{word.reading}]</span>
                 </div>
                 <div className="inline-block self-start px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-500 mb-3">{word.pos}</div>
                 <p className="text-slate-700 font-bold mb-4 flex-1">{word.meaning}</p>
                 
                 <div className="text-sm text-slate-500 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                   <p className="mb-1 text-slate-800 font-medium jp-text">{word.example.jp}</p>
                   <p className="text-xs text-slate-400 font-bold">{word.example.cn}</p>
                 </div>
                 
                 <div className="mt-4 pt-3 border-t border-slate-50 flex justify-between text-[10px] font-bold uppercase text-slate-300">
                    <span className="truncate max-w-[150px]" title={word.sourceArticleTitle}>{word.sourceArticleTitle}</span>
                    <span>{new Date(word.dateAdded).toLocaleDateString()}</span>
                 </div>
               </div>
             ))
          )}
          
          {type === 'grammar' && (
             filteredGrammar.map(grammar => (
               <div key={grammar.id} className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 hover:shadow-lg hover:-translate-y-1 transition-all group relative flex flex-col">
                 <button onClick={() => handleDelete(grammar.id)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-red-50 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                   <Trash2 className="w-4 h-4" />
                 </button>
                 
                 <h3 className="text-lg font-black text-forest-700 mb-3 px-3 py-1.5 bg-forest-50 inline-block rounded-xl border border-forest-100">{grammar.form}</h3>
                 <p className="text-slate-700 mb-5 flex-1 font-medium leading-relaxed">{grammar.function}</p>
                 
                 <div className="text-sm text-slate-500 bg-slate-50 p-4 rounded-2xl border-l-4 border-forest-300 mb-4 shadow-sm">
                   <p className="mb-1 text-slate-800 jp-text font-bold">{grammar.example.jp}</p>
                   <p className="text-xs text-slate-400">{grammar.example.cn}</p>
                 </div>

                 <button 
                   onClick={() => handleStartPractice(grammar)}
                   className="w-full py-3 bg-forest-600 text-white rounded-xl font-bold hover:bg-forest-700 transition-all active:scale-95 flex items-center justify-center gap-2 mb-3 shadow-lg shadow-forest-200"
                 >
                    <GraduationCap className="w-4 h-4" /> 练习
                 </button>
                 
                 <div className="border-t border-slate-50 pt-2 flex justify-between text-[10px] font-bold uppercase text-slate-300">
                    <span className="truncate max-w-[150px]">{grammar.sourceArticleTitle}</span>
                    <span>{new Date(grammar.dateAdded).toLocaleDateString()}</span>
                 </div>
               </div>
             ))
          )}

          {/* New: Sentences Notebook */}
          {type === 'sentences' && (
             filteredSentences.map(sentence => (
                <SavedSentenceItem 
                   key={sentence.saveId} 
                   sentence={sentence} 
                   onDelete={() => handleDelete(sentence.saveId)} 
                />
             ))
          )}

          {/* New: Explanations Notebook */}
          {type === 'explanations' && (
             filteredExplanations.map(exp => (
               <div key={exp.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:shadow-lg transition-all group relative flex flex-col">
                 <button onClick={() => handleDelete(exp.id)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-red-50 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                   <Trash2 className="w-4 h-4" />
                 </button>
                 
                 <div className="mb-4">
                    <span className="inline-block px-2 py-1 bg-forest-50 text-forest-600 rounded-lg text-xs font-black uppercase tracking-wider mb-2">
                       {exp.role}
                    </span>
                    <h3 className="text-2xl font-black font-jp text-slate-800 border-b-2 border-forest-100 inline-block pb-1">{exp.text}</h3>
                 </div>
                 
                 <div className="bg-slate-50 p-4 rounded-2xl text-slate-700 font-medium leading-relaxed mb-4 flex-1">
                    {exp.explanation}
                 </div>

                 <div className="text-xs text-slate-400 bg-slate-50/50 p-2 rounded-lg truncate">
                    来源: {exp.sourceSentence}
                 </div>
               </div>
             ))
          )}
          
          {type === 'mistakes' && (
             filteredMistakes.map(mistake => (
               <div key={mistake.id} className="bg-white p-6 rounded-3xl shadow-sm border border-red-100 hover:shadow-lg hover:-translate-y-1 transition-all relative group">
                 <button onClick={() => handleDelete(mistake.id)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-red-50 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                   <Trash2 className="w-4 h-4" />
                 </button>
                 
                 <div className="flex items-center gap-2 mb-4">
                   <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-lg text-xs font-black">{mistake.targetGrammar}</span>
                   <span className="text-xs text-red-400 font-bold bg-red-50 px-2 py-1 rounded-lg">Score: {mistake.score}/10</span>
                 </div>
                 
                 <div className="mb-4">
                    <p className="text-xs text-slate-400 font-black uppercase tracking-wider mb-1">题目</p>
                    <p className="text-slate-800 font-bold text-lg">{mistake.questionCn}</p>
                 </div>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                   <div className="bg-red-50/50 p-3 rounded-xl border border-red-100">
                     <p className="text-[10px] text-red-400 font-black mb-1 uppercase">我的回答</p>
                     <p className="text-slate-800 jp-text font-medium">{mistake.userSentence}</p>
                   </div>
                   <div className="bg-green-50/50 p-3 rounded-xl border border-green-100">
                     <p className="text-[10px] text-green-600 font-black mb-1 uppercase">正确答案</p>
                     <p className="text-slate-800 jp-text font-medium">{mistake.correctedSentence}</p>
                   </div>
                 </div>
                 
                 <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                   <div className="flex justify-between items-center mb-2">
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">错题笔记</span>
                     {editingNoteId === mistake.id ? (
                       <button onClick={() => saveNote(mistake.id)} className="text-forest-600 hover:text-forest-700 p-2 bg-forest-100 rounded-lg transition-colors">
                         <Save className="w-4 h-4" />
                       </button>
                     ) : (
                       <button onClick={() => startEditing(mistake)} className="text-slate-400 hover:text-forest-600 text-xs font-bold hover:bg-white p-1 rounded transition-colors">
                         编辑
                       </button>
                     )}
                   </div>
                   
                   {editingNoteId === mistake.id ? (
                     <textarea 
                       className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 text-sm text-slate-700 min-h-[100px] focus:outline-none focus:border-forest-400 focus:ring-4 focus:ring-forest-50 transition-all font-medium"
                       value={noteContent}
                       onChange={(e) => setNoteContent(e.target.value)}
                       autoFocus
                     />
                   ) : (
                     <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{mistake.notes}</p>
                   )}
                 </div>
                 
                 <div className="mt-4 pt-2 border-t border-slate-50 text-right text-[10px] font-bold text-slate-300 uppercase">
                    Added: {new Date(mistake.dateAdded).toLocaleDateString()}
                 </div>
               </div>
             ))
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Notebooks;