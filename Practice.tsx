
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { generateGrammarExercises, checkGrammarAnswer } from '../services/geminiService';
import { GrammarExercise, CheckResult, PuzzleSegment } from '../types';
import { Loader2, ArrowRight, CheckCircle2, AlertCircle, Sparkles, Flame, Puzzle, Gamepad2, Sword, MessagesSquare, Undo2, User, Bot, HelpCircle } from 'lucide-react';

interface LocationState {
  sourceType?: 'grammar' | 'sentence';
  grammarForm?: string;
  grammarFunction?: string;
  contextSentenceOriginal?: string;
  contextSentenceMeaning?: string;
}

type GameMode = 'menu' | 'puzzle' | 'rpg';

const Practice: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState;

  // --- Global State ---
  const [gameMode, setGameMode] = useState<GameMode>('menu');
  const [exercises, setExercises] = useState<GrammarExercise[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [streak, setStreak] = useState(0);
  const [showResult, setShowResult] = useState<CheckResult | null>(null);

  // --- Puzzle State ---
  const [userSegments, setUserSegments] = useState<PuzzleSegment[]>([]);
  const [bankSegments, setBankSegments] = useState<PuzzleSegment[]>([]);

  // --- RPG State ---
  const [rpgInput, setRpgInput] = useState('');
  const [rpgHistory, setRpgHistory] = useState<{role: 'user' | 'sensei', text: string}[]>([]);

  // Initialize
  useEffect(() => {
    // If state is completely missing (e.g. user refreshed on practice page), redirect logic could go here
    if (!state) {
        // Handled in render
    }
  }, [state]);

  // --- Puzzle Initialization Effect ---
  // This ensures that whenever the currentIdx or gameMode changes, the puzzle segments are re-initialized from the exercise.
  // This fixes the issue where switching levels didn't update the segments.
  useEffect(() => {
    if (gameMode === 'puzzle' && exercises.length > 0) {
      const currentEx = exercises[currentIdx];
      if (currentEx && currentEx.puzzleSegments) {
        // Create a copy and sort to shuffle
        const shuffled = [...currentEx.puzzleSegments].sort(() => Math.random() - 0.5);
        setBankSegments(shuffled);
        setUserSegments([]);
      }
    }
  }, [currentIdx, gameMode, exercises]);

  const startGame = async (mode: 'puzzle' | 'rpg') => {
    // Determine what we are practicing.
    const targetLabel = state?.grammarForm || (state?.contextSentenceOriginal ? "Sentence Structure" : null);

    if (!targetLabel) {
        alert("没有找到可练习的内容，请先从影子跟读或笔记本选择一个目标。");
        return;
    }
    
    setIsLoading(true);
    setGameMode(mode);
    setExercises([]);
    setCurrentIdx(0);
    setStreak(0);
    setShowResult(null);

    try {
      const generated = await generateGrammarExercises(
        state.grammarForm || "Sentence Structure", 
        state.grammarFunction || "General practice based on the context sentence.", 
        mode,
        state.contextSentenceOriginal,
        state.contextSentenceMeaning
      );
      setExercises(generated);
      
      // Init first RPG history
      if (mode === 'rpg' && generated.length > 0 && generated[0].scenario) {
        setRpgHistory([{ role: 'sensei', text: generated[0].scenario.mission }]);
        setRpgInput('');
      }

    } catch (e) {
      console.error(e);
      alert("生成题目失败，请重试");
      setGameMode('menu');
    } finally {
      setIsLoading(false);
    }
  };

  // --- Puzzle Logic ---
  const handleSegmentClick = (segment: PuzzleSegment, from: 'bank' | 'user') => {
    if (from === 'bank') {
      setBankSegments(prev => prev.filter(s => s.id !== segment.id));
      setUserSegments(prev => [...prev, segment]);
    } else {
      setUserSegments(prev => prev.filter(s => s.id !== segment.id));
      setBankSegments(prev => [...prev, segment]);
    }
  };

  const checkPuzzle = () => {
    const currentEx = exercises[currentIdx];
    const userString = userSegments.map(s => s.text).join('');
    
    // Normalize spaces for comparison
    const isCorrect = userString.replace(/\s/g, '') === currentEx.referenceAnswer.replace(/\s/g, '');
    
    if (isCorrect) {
      setStreak(prev => prev + 1);
      setShowResult({ score: 10, feedback: "完美！结构完全正确！", corrected: currentEx.referenceAnswer });
    } else {
      setStreak(0);
      setShowResult({ score: 4, feedback: "顺序好像不太对哦。", corrected: currentEx.referenceAnswer });
    }
  };

  // --- RPG Logic ---
  const checkRPG = async () => {
    if (!rpgInput.trim()) return;
    
    // Optimistic UI
    setRpgHistory(prev => [...prev, { role: 'user', text: rpgInput }]);
    setIsLoading(true);

    const result = await checkGrammarAnswer(
      rpgInput,
      exercises[currentIdx].targetGrammar,
      exercises[currentIdx].referenceAnswer
    );

    setIsLoading(false);
    setShowResult(result);
    
    // Formatted "Evaluation Report"
    let responseText = "";
    if (result.score >= 8) {
       setStreak(prev => prev + 1);
       responseText = `✨ 表现不错！(Score: ${result.score}/10)\n\n📝 **点评**:\n${result.feedback}`;
    } else {
       setStreak(0);
       responseText = `🤔 再接再厉 (Score: ${result.score}/10)\n\n📝 **分析**:\n${result.feedback}\n\n💡 **参考范例**:\n「${result.corrected || exercises[currentIdx].referenceAnswer}」`;
    }
    
    setRpgHistory(prev => [...prev, { role: 'sensei', text: responseText }]);
  };

  const handlePeekAnswer = () => {
     setRpgHistory(prev => [...prev, { 
         role: 'sensei', 
         text: `🤫 悄悄告诉你参考答案：\n「${exercises[currentIdx].referenceAnswer}」` 
     }]);
  };

  const nextLevel = () => {
    if (currentIdx < exercises.length - 1) {
      const nextIdx = currentIdx + 1;
      setCurrentIdx(nextIdx); // This triggers useEffect for puzzle refresh
      setShowResult(null);
      
      if (gameMode === 'rpg') {
         setRpgInput('');
         const nextEx = exercises[nextIdx];
         if (nextEx.scenario) {
            setRpgHistory([{ role: 'sensei', text: nextEx.scenario.mission }]);
         }
      }
    } else {
      navigate(-1); // Back to menu
    }
  };

  // --- Rendering ---

  if (!state) return (
     <Layout>
        <div className="flex flex-col items-center justify-center h-[80vh] text-slate-400">
           <Gamepad2 className="w-16 h-16 mb-4 opacity-20" />
           <p>请先从影子跟读或笔记本选择一个内容开始练习。</p>
           <button onClick={() => navigate('/')} className="mt-4 px-6 py-2 bg-slate-100 rounded-full text-slate-600 font-bold hover:bg-slate-200 transition-colors">
              返回首页
           </button>
        </div>
     </Layout>
  );
  
  const targetDisplay = state.grammarForm ? `Grammar: ${state.grammarForm}` : `Target: Sentence Structure`;

  // 1. Menu Screen
  if (gameMode === 'menu') {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto py-10 animate-in fade-in slide-in-from-bottom-4">
           <h1 className="text-4xl font-black text-slate-800 mb-2 text-center">日语道场</h1>
           <p className="text-slate-500 text-center mb-2 font-medium">选择你的修炼道路</p>
           <div className="text-center mb-12">
              <span className="inline-block px-4 py-1 bg-forest-100 text-forest-700 rounded-full text-sm font-bold border border-forest-200">
                 {targetDisplay}
              </span>
           </div>

           <div className="grid md:grid-cols-2 gap-8">
              {/* Puzzle Card */}
              <div 
                onClick={() => startGame('puzzle')}
                className="group relative bg-white rounded-[2.5rem] p-8 border-4 border-slate-100 hover:border-blue-200 shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer overflow-hidden"
              >
                 <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50 rounded-full blur-3xl -translate-y-10 translate-x-10 group-hover:bg-blue-100 transition-colors"></div>
                 <div className="relative z-10 flex flex-col items-center text-center">
                    <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                       <Puzzle className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800 mb-2">拼图特训</h2>
                    <p className="text-slate-500 font-medium">无需打字！拖拽气泡重组句子，强化语感与结构。</p>
                    <div className="mt-6 px-6 py-2 bg-blue-600 text-white rounded-full font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0">
                       Start Puzzle
                    </div>
                 </div>
              </div>

              {/* RPG Card */}
              <div 
                onClick={() => startGame('rpg')}
                className="group relative bg-white rounded-[2.5rem] p-8 border-4 border-slate-100 hover:border-rose-200 shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer overflow-hidden"
              >
                 <div className="absolute top-0 right-0 w-40 h-40 bg-rose-50 rounded-full blur-3xl -translate-y-10 translate-x-10 group-hover:bg-rose-100 transition-colors"></div>
                 <div className="relative z-10 flex flex-col items-center text-center">
                    <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                       <Sword className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-black text-slate-800 mb-2">剧场模式</h2>
                    <p className="text-slate-500 font-medium">身临其境！在特定场景中完成对话任务，挑战应变能力。</p>
                    <div className="mt-6 px-6 py-2 bg-rose-600 text-white rounded-full font-bold text-sm opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0">
                       Enter RPG
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </Layout>
    );
  }

  // Loading State
  if (isLoading && exercises.length === 0) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center h-[80vh]">
           <div className="relative">
             <div className="absolute inset-0 bg-forest-200 rounded-full blur-xl animate-pulse"></div>
             <Loader2 className="w-16 h-16 text-forest-600 animate-spin relative z-10" />
           </div>
           <p className="mt-8 text-xl font-black text-slate-700">正在布置道场...</p>
           <p className="text-slate-400 font-bold mt-2">AI Sensei is preparing your {gameMode === 'puzzle' ? 'puzzles' : 'scenario'}...</p>
        </div>
      </Layout>
    );
  }

  const currentExercise = exercises[currentIdx];

  // 2. Puzzle Game View
  if (gameMode === 'puzzle') {
    return (
      <Layout>
         <div className="max-w-3xl mx-auto pb-20">
            {/* Header / Stats */}
            <div className="flex justify-between items-center mb-8">
               <button onClick={() => setGameMode('menu')} className="p-2 bg-white rounded-xl shadow-sm hover:bg-slate-50 text-slate-400">
                  <Undo2 className="w-5 h-5" />
               </button>
               
               <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100">
                  <Flame className={`w-5 h-5 ${streak > 2 ? 'text-orange-500 fill-orange-500 animate-bounce' : 'text-slate-300'}`} />
                  <span className="font-black text-slate-700">Combo: {streak}</span>
               </div>
            </div>

            {/* Puzzle Board */}
            <div className="bg-white rounded-[2rem] border-4 border-blue-50 shadow-xl overflow-hidden min-h-[500px] flex flex-col">
               
               {/* Question / Target */}
               <div className="p-8 bg-blue-50/50 border-b border-blue-100 text-center">
                  <span className="inline-block px-3 py-1 bg-blue-100 text-blue-600 rounded-full text-xs font-black uppercase tracking-widest mb-3">
                     Translate this
                  </span>
                  <h2 className="text-2xl font-bold text-slate-800">{currentExercise.questionCn}</h2>
               </div>

               {/* Game Area */}
               <div className="flex-1 p-8 flex flex-col justify-center gap-12">
                  
                  {/* Drop Zone (User Answer) */}
                  <div className="min-h-[80px] bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-wrap items-center gap-3 p-4 justify-center transition-all">
                     {userSegments.length === 0 && (
                        <span className="text-slate-300 font-bold select-none">点击下方气泡组装句子</span>
                     )}
                     {userSegments.map((seg) => (
                        <button 
                           key={seg.id}
                           onClick={() => !showResult && handleSegmentClick(seg, 'user')}
                           className="bg-white border-b-4 border-blue-200 text-slate-700 px-4 py-3 rounded-xl font-bold shadow-sm hover:-translate-y-1 active:translate-y-0 transition-all font-jp text-lg animate-in zoom-in-50 duration-200"
                        >
                           {seg.text}
                        </button>
                     ))}
                  </div>

                  {/* Bank Zone */}
                  <div className="flex flex-wrap items-center justify-center gap-4">
                     {bankSegments.map((seg) => (
                        <button 
                           key={seg.id}
                           onClick={() => handleSegmentClick(seg, 'bank')}
                           className="bg-blue-500 border-b-4 border-blue-700 text-white px-5 py-3 rounded-xl font-bold shadow-lg hover:shadow-xl hover:-translate-y-1 active:translate-y-0 active:border-b-0 transition-all font-jp text-lg"
                        >
                           {seg.text}
                        </button>
                     ))}
                  </div>
               </div>

               {/* Feedback Overlay */}
               {showResult && (
                  <div className={`p-6 ${showResult.score >= 8 ? 'bg-green-50' : 'bg-red-50'} border-t border-slate-100 flex items-center justify-between animate-in slide-in-from-bottom`}>
                     <div>
                        <div className="flex items-center gap-2 font-black text-lg mb-1">
                           {showResult.score >= 8 ? <CheckCircle2 className="text-green-500" /> : <AlertCircle className="text-red-500" />}
                           <span className={showResult.score >= 8 ? 'text-green-700' : 'text-red-700'}>{showResult.feedback}</span>
                        </div>
                        <div className="text-slate-500 font-jp">{showResult.corrected}</div>
                     </div>
                     <button onClick={nextLevel} className="px-6 py-3 bg-slate-800 text-white rounded-xl font-bold hover:scale-105 transition-transform flex items-center gap-2">
                        Next <ArrowRight className="w-4 h-4" />
                     </button>
                  </div>
               )}

               {/* Action Bar (Check) */}
               {!showResult && (
                  <div className="p-6 border-t border-slate-100 flex justify-center">
                     <button 
                        onClick={checkPuzzle}
                        disabled={userSegments.length === 0}
                        className="w-full max-w-sm py-4 bg-blue-600 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-2xl font-black text-xl shadow-lg shadow-blue-200 hover:shadow-xl hover:-translate-y-1 transition-all"
                     >
                        CHECK!
                     </button>
                  </div>
               )}
            </div>
         </div>
      </Layout>
    );
  }

  // 3. RPG Game View
  if (gameMode === 'rpg') {
   return (
      <Layout>
         <div className="max-w-2xl mx-auto pb-24 relative">
            
            {/* Top Bar */}
            <div className="flex justify-between items-center mb-6 sticky top-0 z-20 bg-[#f8fafc]/90 backdrop-blur-sm py-2">
               <button onClick={() => setGameMode('menu')} className="p-2 bg-white rounded-xl shadow-sm text-slate-400">
                  <Undo2 className="w-5 h-5" />
               </button>
               <div className="bg-rose-100 text-rose-600 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest">
                  Scenario {currentIdx + 1}
               </div>
               <div className="flex items-center gap-1">
                  <Flame className={`w-5 h-5 ${streak > 0 ? 'text-orange-500 fill-orange-500' : 'text-slate-300'}`} />
                  <span className="font-bold text-slate-700">{streak}</span>
               </div>
            </div>

            {/* Scenario Card (Context) */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-rose-100 mb-6 flex gap-4 items-start">
               <div className="p-3 bg-rose-50 text-rose-500 rounded-2xl shrink-0">
                  <MessagesSquare className="w-6 h-6" />
               </div>
               <div>
                  <h3 className="font-bold text-slate-800 text-lg mb-1">Current Mission</h3>
                  <p className="text-slate-600 leading-relaxed">{currentExercise.questionCn}</p>
               </div>
            </div>

            {/* NEW: Mission Toolkit (Hints) */}
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 mb-6">
                <div className="flex items-center gap-2 mb-3">
                   <Sparkles className="w-5 h-5 text-yellow-500 fill-yellow-200" />
                   <h3 className="font-bold text-slate-700">锦囊妙计 (Mission Toolkit)</h3>
                </div>
                
                <div className="flex flex-wrap gap-2 mb-3">
                   <div className="px-3 py-1 bg-forest-50 text-forest-700 rounded-lg text-sm font-bold border border-forest-100">
                      🎯 目标语法: <span className="font-jp">{currentExercise.targetGrammar || '自由造句'}</span>
                   </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                   {currentExercise.requiredWords?.map((w, i) => (
                      <div key={i} className="px-3 py-1 bg-slate-50 text-slate-600 rounded-lg text-sm border border-slate-200 flex items-baseline gap-1">
                         <span className="font-jp font-bold text-slate-800">{w.surface}</span>
                         <span className="text-xs text-slate-400">{w.reading}</span>
                      </div>
                   ))}
                   {(!currentExercise.requiredWords || currentExercise.requiredWords.length === 0) && (
                      <span className="text-sm text-slate-400 italic">No keyword hints for this level.</span>
                   )}
                </div>
            </div>

            {/* Chat History */}
            <div className="space-y-6 mb-32">
               {rpgHistory.map((msg, i) => (
                  <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-in slide-in-from-bottom-2`}>
                     {/* Avatar */}
                     <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 ${msg.role === 'user' ? 'bg-blue-100 border-blue-200 text-blue-600' : 'bg-rose-100 border-rose-200 text-rose-600'}`}>
                        {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                     </div>
                     
                     {/* Bubble */}
                     <div className={`p-4 rounded-2xl max-w-[85%] text-lg font-medium shadow-sm whitespace-pre-wrap ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none'}`}>
                        {msg.text}
                     </div>
                  </div>
               ))}
               
               {isLoading && (
                  <div className="flex gap-4">
                     <div className="w-10 h-10 rounded-full bg-rose-100 border-2 border-rose-200 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-rose-600" />
                     </div>
                     <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 flex gap-1 items-center">
                        <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></span>
                        <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce delay-100"></span>
                        <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce delay-200"></span>
                     </div>
                  </div>
               )}
            </div>

            {/* Input Area (Fixed Bottom) */}
            <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-slate-200 p-4 pb-8 z-30">
               <div className="max-w-2xl mx-auto">
                  {!showResult ? (
                     <div className="flex gap-3">
                        <input 
                           type="text"
                           value={rpgInput}
                           onChange={(e) => setRpgInput(e.target.value)}
                           onKeyDown={(e) => e.key === 'Enter' && checkRPG()}
                           placeholder="Type your Japanese response..."
                           className="flex-1 bg-slate-100 border-none rounded-xl px-4 py-3 font-bold text-slate-700 focus:ring-2 focus:ring-rose-400 focus:bg-white transition-all font-jp"
                           autoFocus
                        />
                        <button
                           onClick={handlePeekAnswer}
                           className="p-3 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                           title="偷看答案 (Peek Answer)"
                        >
                           <HelpCircle className="w-6 h-6" />
                        </button>
                        <button 
                           onClick={checkRPG}
                           disabled={!rpgInput.trim() || isLoading}
                           className="bg-rose-600 hover:bg-rose-700 text-white px-6 rounded-xl font-bold transition-transform active:scale-95 disabled:opacity-50"
                        >
                           Send
                        </button>
                     </div>
                  ) : (
                     <button 
                        onClick={nextLevel}
                        className="w-full bg-slate-800 text-white py-4 rounded-xl font-bold text-lg hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
                     >
                        Continue Journey <ArrowRight className="w-5 h-5" />
                     </button>
                  )}
               </div>
            </div>

         </div>
      </Layout>
   );
  }

  return null;
};

export default Practice;
