
import React, { useState, useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import { getArticles, getSavedWords } from '../services/storageService';
import { createChatSession, sendChatMessage, ChatResponse } from '../services/geminiService';
import { Article, SavedWord } from '../types';
import { MessageCircle, Send, User, Bot, Sparkles, BookOpen, ChevronRight, RefreshCw, X, Lightbulb, CheckCircle2 } from 'lucide-react';
import { Chat } from "@google/genai";

// Types for local state
interface Message {
  id: string;
  role: 'user' | 'ai';
  text: string;
  correction?: ChatResponse['correction']; // Attach correction to the USER message it corrects, or the AI reply?
  // Logic: AI reply contains correction for previous User message. 
  // We will display the correction on the User message bubble.
}

const ChatPage: React.FC = () => {
  // Mode: 'selection' (pick article) or 'chat' (active)
  const [mode, setMode] = useState<'selection' | 'chat'>('selection');
  
  // Data
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [articleVocab, setArticleVocab] = useState<SavedWord[]>([]);
  
  // Chat State
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Cheat Sheet UI
  const [showCheatSheet, setShowCheatSheet] = useState(false); // Mobile toggle
  const [usedVocabIds, setUsedVocabIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Load articles sorted by date
    const all = getArticles();
    setArticles(all);
  }, []);

  useEffect(() => {
    // Scroll to bottom
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStartChat = (article: Article) => {
    setSelectedArticle(article);
    
    // Filter vocab for this article
    const allVocab = getSavedWords();
    const relatedVocab = allVocab.filter(w => w.sourceArticleId === article.id);
    setArticleVocab(relatedVocab);
    
    // Init Session
    const session = createChatSession(article.title, article.rawContent);
    setChatSession(session);
    
    // Initial AI Message (Hidden trigger or just UI state?)
    // Let's manually add a welcome message without calling API to save tokens, 
    // or call API with "Start conversation".
    // Let's pretend AI starts.
    setMessages([
      {
        id: 'init',
        role: 'ai',
        text: `こんにちは！「${article.title}」について話しましょう。この記事で一番印象に残ったことは何ですか？ (你好！让我们来聊聊这篇文章吧。你印象最深的是什么？)`
      }
    ]);
    
    setMode('chat');
  };

  const handleSend = async () => {
    if (!input.trim() || !chatSession) return;
    
    const userText = input;
    const userMsgId = Date.now().toString();
    
    // Check if user used any cheat sheet words
    articleVocab.forEach(w => {
       if (userText.includes(w.surface)) {
          setUsedVocabIds(prev => new Set(prev).add(w.id));
       }
    });

    // Optimistic Update
    setMessages(prev => [
      ...prev,
      { id: userMsgId, role: 'user', text: userText }
    ]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await sendChatMessage(chatSession, userText);
      
      // Update User Message with Correction if exists
      if (response.correction) {
        setMessages(prev => prev.map(m => 
          m.id === userMsgId ? { ...m, correction: response.correction } : m
        ));
      }

      // Add AI Response
      setMessages(prev => [
        ...prev,
        { id: Date.now().toString(), role: 'ai', text: response.reply }
      ]);
      
    } catch (e) {
       // Error state
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // --- SELECTION VIEW ---
  if (mode === 'selection') {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto py-8 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-3 mb-8">
             <div className="p-3 bg-indigo-100 text-indigo-600 rounded-2xl">
                <MessageCircle className="w-8 h-8" />
             </div>
             <div>
                <h1 className="text-3xl font-black text-slate-800">AI 会话伴侣 (Kaiwa Mate)</h1>
                <p className="text-slate-500 font-bold mt-1">选择一篇学过的文章，开始你的日语对话练习。</p>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {articles.length === 0 ? (
               <div className="col-span-full py-12 text-center bg-white rounded-3xl border border-slate-100 shadow-sm">
                  <p className="text-slate-400 font-bold">还没有学习过的文章哦，快去“影子跟读”添加一篇吧！</p>
               </div>
             ) : (
               articles.map(article => (
                 <div 
                   key={article.id}
                   onClick={() => handleStartChat(article)}
                   className="bg-white p-6 rounded-[2rem] border-2 border-slate-100 hover:border-indigo-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer group flex flex-col h-full"
                 >
                    <div className="flex-1">
                      <h3 className="text-xl font-black text-slate-800 mb-2 line-clamp-2 leading-tight group-hover:text-indigo-600 transition-colors">
                        {article.title}
                      </h3>
                      <p className="text-sm text-slate-400 font-medium mb-4">
                        {new Date(article.dateAdded).toLocaleDateString()}
                      </p>
                      <p className="text-slate-500 text-sm line-clamp-3 bg-slate-50 p-3 rounded-xl">
                        {article.rawContent}
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-50">
                       <span className="text-xs font-black text-indigo-400 uppercase tracking-widest">Start Chat</span>
                       <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center group-hover:bg-indigo-500 group-hover:text-white transition-all">
                          <ChevronRight className="w-5 h-5" />
                       </div>
                    </div>
                 </div>
               ))
             )}
          </div>
        </div>
      </Layout>
    );
  }

  // --- CHAT VIEW ---
  return (
    <Layout>
      <div className="flex h-[calc(100vh-140px)] gap-6 relative">
         
         {/* Main Chat Area */}
         <div className="flex-1 flex flex-col bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden relative z-10">
            
            {/* Chat Header */}
            <div className="p-4 bg-white/80 backdrop-blur-md border-b border-slate-100 flex justify-between items-center z-20 absolute top-0 left-0 right-0">
               <div className="flex items-center gap-3">
                  <button onClick={() => setMode('selection')} className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors">
                     <ChevronRight className="w-5 h-5 rotate-180" />
                  </button>
                  <div className="flex flex-col">
                     <span className="font-black text-slate-800 text-sm md:text-base line-clamp-1 max-w-[200px] md:max-w-md">
                        {selectedArticle?.title}
                     </span>
                     <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
                        AI Online
                     </span>
                  </div>
               </div>
               
               {/* Mobile Cheat Sheet Toggle */}
               <button 
                 className="md:hidden p-2 text-indigo-500 bg-indigo-50 rounded-full"
                 onClick={() => setShowCheatSheet(!showCheatSheet)}
               >
                  <BookOpen className="w-5 h-5" />
               </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 pt-20 space-y-6 bg-slate-50/50">
               {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-3 md:gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-in slide-in-from-bottom-2 duration-300`}>
                     {/* Avatar */}
                     <div className={`w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shrink-0 border-2 ${msg.role === 'user' ? 'bg-indigo-100 border-indigo-200 text-indigo-600' : 'bg-emerald-100 border-emerald-200 text-emerald-600'}`}>
                        {msg.role === 'user' ? <User className="w-4 h-4 md:w-5 md:h-5" /> : <Bot className="w-4 h-4 md:w-5 md:h-5" />}
                     </div>

                     {/* Bubble Container */}
                     <div className={`flex flex-col gap-2 max-w-[85%] md:max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        
                        {/* Bubble */}
                        <div className={`p-3 md:p-4 rounded-2xl text-base md:text-lg font-medium shadow-sm leading-relaxed whitespace-pre-wrap ${
                           msg.role === 'user' 
                             ? 'bg-indigo-600 text-white rounded-tr-none' 
                             : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
                        }`}>
                           {msg.text}
                        </div>

                        {/* Correction Widget (Attached to User Message) */}
                        {msg.correction && (
                           <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 text-sm w-full animate-in fade-in slide-in-from-top-2">
                              <div className="flex items-center gap-2 mb-2 text-orange-600 font-bold uppercase text-[10px] tracking-widest">
                                 <Lightbulb className="w-3 h-3" /> Native Check
                              </div>
                              <div className="flex flex-col gap-1">
                                 <span className="line-through text-slate-400 text-xs decoration-orange-300">{msg.correction.original}</span>
                                 <span className="text-orange-700 font-bold flex items-center gap-2">
                                    <ChevronRight className="w-3 h-3" /> {msg.correction.corrected}
                                 </span>
                                 <p className="text-slate-500 text-xs mt-1 border-t border-orange-100 pt-1">
                                    {msg.correction.explanation}
                                 </p>
                              </div>
                           </div>
                        )}
                     </div>
                  </div>
               ))}
               
               {isLoading && (
                  <div className="flex gap-4 animate-pulse">
                     <div className="w-10 h-10 rounded-full bg-emerald-100 border-2 border-emerald-200 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-emerald-600" />
                     </div>
                     <div className="bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-slate-200 flex gap-1 items-center">
                        <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></span>
                        <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce delay-100"></span>
                        <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce delay-200"></span>
                     </div>
                  </div>
               )}
               <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-slate-100">
               <div className="flex gap-2 relative">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="输入日语消息... (Enter 发送)"
                    className="flex-1 bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 pr-12 font-medium text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50 transition-all resize-none h-[60px] max-h-[120px]"
                  />
                  <button 
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                    className="absolute right-2 top-2 bottom-2 aspect-square bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl flex items-center justify-center transition-all active:scale-95 shadow-lg shadow-indigo-200"
                  >
                     <Send className="w-5 h-5" />
                  </button>
               </div>
            </div>
         </div>

         {/* Cheat Sheet (Sidebar/Drawer) */}
         <div className={`
            fixed inset-y-0 right-0 w-80 bg-white shadow-2xl z-50 transform transition-transform duration-300 p-6 flex flex-col border-l border-slate-100
            md:relative md:transform-none md:w-72 md:bg-transparent md:shadow-none md:border-none md:p-0 md:z-0
            ${showCheatSheet ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
         `}>
             <div className="flex items-center justify-between mb-4 md:hidden">
                <h3 className="font-black text-slate-800 text-lg">Cheat Sheet</h3>
                <button onClick={() => setShowCheatSheet(false)} className="p-2 text-slate-400">
                   <X className="w-5 h-5" />
                </button>
             </div>

             <div className="bg-white rounded-[2rem] border border-slate-200 p-5 h-full flex flex-col shadow-sm">
                <div className="flex items-center gap-2 mb-4 text-indigo-600 border-b border-indigo-50 pb-3">
                   <Sparkles className="w-5 h-5 fill-current" />
                   <h3 className="font-black text-slate-700">相关词汇</h3>
                </div>
                
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3">
                   {articleVocab.length === 0 ? (
                      <p className="text-slate-400 text-sm text-center py-4">这篇文章没有收藏的单词哦。</p>
                   ) : (
                      articleVocab.map(w => {
                         const isUsed = usedVocabIds.has(w.id);
                         return (
                            <div key={w.id} className={`p-3 rounded-xl border transition-all ${isUsed ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-100 hover:border-indigo-200'}`}>
                               <div className="flex justify-between items-start mb-1">
                                  <span className={`font-black text-lg ${isUsed ? 'text-green-700' : 'text-slate-700'}`}>{w.surface}</span>
                                  {isUsed && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                               </div>
                               <div className="text-xs text-slate-500 font-bold mb-1">[{w.reading}]</div>
                               <div className="text-xs text-slate-400">{w.meaning}</div>
                            </div>
                         )
                      })
                   )}
                </div>
                
                {/* Stats Footer */}
                <div className="mt-4 pt-4 border-t border-slate-100 text-center">
                   <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">本次会话使用词汇</span>
                   <span className="text-2xl font-black text-indigo-600">{usedVocabIds.size}</span>
                   <span className="text-slate-400 text-sm"> / {articleVocab.length}</span>
                </div>
             </div>
         </div>

      </div>
    </Layout>
  );
};

export default ChatPage;
