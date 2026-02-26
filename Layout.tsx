
import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { BookOpen, Mic2, Settings, History, TreePine, PenTool, AlertOctagon, Sparkles, StickyNote, Highlighter, Menu, X, Calendar, CheckCircle2, Trophy, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { addCheckIn, getCheckInDates, getCheckInStreak, hasCheckedInToday } from '../services/storageService';

// --- Calendar Modal Component ---
const CalendarModal: React.FC<{ isOpen: boolean, onClose: () => void, checkedDates: string[] }> = ({ isOpen, onClose, checkedDates }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  if (!isOpen) return null;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
  
  const monthName = currentDate.toLocaleString('default', { month: 'long' });
  
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };
  
  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const isChecked = (day: number) => {
    const d = String(day).padStart(2, '0');
    const m = String(month + 1).padStart(2, '0');
    const dateStr = `${year}-${m}-${d}`;
    return checkedDates.includes(dateStr);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white rounded-[2rem] p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95 duration-200 border-4 border-sun-100" onClick={e => e.stopPropagation()}>
         
         {/* Header */}
         <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
               <Calendar className="w-6 h-6 text-sun-500" />
               打卡日历
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
               <X className="w-5 h-5" />
            </button>
         </div>

         {/* Month Nav */}
         <div className="flex items-center justify-between mb-4 bg-slate-50 p-2 rounded-xl">
            <button onClick={handlePrevMonth} className="p-1 hover:bg-white rounded-lg shadow-sm transition-colors text-slate-500">
               <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="font-bold text-slate-700">{year}年 {monthName}</span>
            <button onClick={handleNextMonth} className="p-1 hover:bg-white rounded-lg shadow-sm transition-colors text-slate-500">
               <ChevronRight className="w-5 h-5" />
            </button>
         </div>

         {/* Grid */}
         <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {['日','一','二','三','四','五','六'].map(d => (
               <div key={d} className="text-xs font-bold text-slate-400 py-1">{d}</div>
            ))}
         </div>
         
         <div className="grid grid-cols-7 gap-2">
            {/* Empty slots */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
               <div key={`empty-${i}`} />
            ))}
            
            {/* Days */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
               const day = i + 1;
               const checked = isChecked(day);
               const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();
               
               return (
                  <div 
                    key={day} 
                    className={`
                      aspect-square rounded-full flex items-center justify-center text-sm font-bold relative
                      ${checked 
                        ? 'bg-sun-400 text-white shadow-md shadow-sun-200' 
                        : isToday 
                           ? 'bg-slate-100 text-slate-600 border-2 border-sun-200'
                           : 'text-slate-500 hover:bg-slate-50'
                      }
                    `}
                  >
                     {day}
                     {checked && <Sparkles className="w-2 h-2 absolute -top-1 -right-1 text-yellow-200 animate-pulse" />}
                  </div>
               );
            })}
         </div>

         <div className="mt-6 text-center text-xs font-bold text-slate-400">
            Keep up the streak! 🔥
         </div>
      </div>
    </div>
  );
};


const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Check-in State
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [streak, setStreak] = useState(0);
  const [showCalendar, setShowCalendar] = useState(false);
  const [checkInDates, setCheckInDates] = useState<string[]>([]);
  const [triggerConfetti, setTriggerConfetti] = useState(false);

  useEffect(() => {
    setIsCheckedIn(hasCheckedInToday());
    setStreak(getCheckInStreak());
    setCheckInDates(getCheckInDates());
  }, []);

  const handleCheckIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isCheckedIn) {
      const res = addCheckIn();
      if (res.success) {
        setIsCheckedIn(true);
        setStreak(res.streak);
        setCheckInDates(getCheckInDates());
        setTriggerConfetti(true);
        setTimeout(() => setTriggerConfetti(false), 2000);
      }
    } else {
       // If already checked in, show calendar
       setShowCalendar(true);
    }
  };

  const navItems = [
    { to: '/', icon: Mic2, label: '影子跟读' },
    { to: '/chat', icon: MessageCircle, label: 'AI 会话' },
    { to: '/vocab', icon: BookOpen, label: '单词本' },
    { to: '/grammar', icon: TreePine, label: '语法笔记' },
    { to: '/sentences', icon: StickyNote, label: '句库' },
    { to: '/explanations', icon: Highlighter, label: '灵感笔记' },
    { to: '/mistakes', icon: AlertOctagon, label: '错题本' },
    { to: '/practice', icon: PenTool, label: '练习模式' },
    { to: '/history', icon: History, label: '历史记录' },
    { to: '/settings', icon: Settings, label: '设置' },
  ];

  return (
    <div className="flex h-screen bg-[#f8fafc] text-slate-700 overflow-hidden font-sans selection:bg-sun-200">
      
      {/* Whimsical Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 opacity-60">
        <div className="absolute top-0 left-0 w-96 h-96 bg-forest-100 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-sun-100 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-32 left-20 w-96 h-96 bg-lavender-100 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
      </div>

      {/* Mobile Toggle Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-3 bg-white/80 backdrop-blur-md shadow-lg rounded-full text-forest-600 border border-white/50 active:scale-95 transition-transform"
          aria-label="Toggle Menu"
        >
          {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Overlay Backdrop */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Responsive Drawer */}
      <aside 
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-72 p-4 flex flex-col
          transition-transform duration-300 ease-[cubic-bezier(0.33,1,0.68,1)]
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <div className="bg-white/80 backdrop-blur-xl h-full rounded-3xl shadow-lg shadow-slate-200/50 border border-white/50 flex flex-col overflow-hidden">
          
          {/* Brand */}
          <div className="h-24 flex items-center px-8 shrink-0">
            <div className="bg-gradient-to-br from-forest-400 to-forest-600 p-3 rounded-2xl shadow-lg shadow-forest-200 text-white transform -rotate-6">
              <TreePine className="w-7 h-7" />
            </div>
            <div className="ml-4">
              <span className="block font-extrabold text-xl tracking-tight text-forest-800">Komorebi</span>
              <span className="block text-xs font-bold text-forest-500 uppercase tracking-widest">日语伴读</span>
            </div>
          </div>
          
          {/* Navigation */}
          <nav className="flex-1 py-4 flex flex-col gap-2 px-4 overflow-y-auto custom-scrollbar">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setIsSidebarOpen(false)} // Close menu on mobile click
                className={({ isActive }) =>
                  `relative flex items-center p-3.5 rounded-2xl transition-all duration-300 group shrink-0 ${
                    isActive
                      ? 'bg-forest-50 text-forest-700 shadow-sm font-bold'
                      : 'text-slate-500 hover:bg-white hover:text-forest-600 hover:shadow-md hover:-translate-y-0.5'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className={`absolute left-0 w-1 h-8 bg-forest-500 rounded-r-full transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-0 -translate-x-2'}`} />
                    <item.icon className={`w-6 h-6 shrink-0 z-10 ${isActive ? 'fill-forest-200 text-forest-600' : 'text-slate-400 group-hover:text-forest-500'}`} />
                    <span className="ml-4 z-10">{item.label}</span>
                    {isActive && <Sparkles className="w-4 h-4 ml-auto text-forest-300 animate-pulse" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Footer Interactive Check-in */}
          <div className="p-6 mt-auto shrink-0 z-20">
             <div 
               onClick={handleCheckIn}
               className={`
                 relative overflow-hidden rounded-2xl p-4 border shadow-sm group cursor-pointer transition-all duration-300 select-none
                 ${isCheckedIn 
                    ? 'bg-gradient-to-br from-sun-50 to-white border-sun-200' 
                    : 'bg-white border-slate-200 hover:border-forest-300 hover:shadow-md active:scale-95'}
               `}
             >
                {/* Confetti Effect (Simple CSS animation trigger) */}
                {triggerConfetti && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-full h-full absolute animate-ping bg-sun-100 opacity-50 rounded-full"></div>
                    <Sparkles className="w-8 h-8 text-sun-500 animate-spin" />
                  </div>
                )}

                <div className="absolute -right-2 -bottom-2 opacity-50 transform rotate-12 group-hover:rotate-0 transition-transform duration-500">
                  {isCheckedIn 
                    ? <Trophy className="w-16 h-16 text-sun-200" />
                    : <Calendar className="w-16 h-16 text-slate-100 group-hover:text-forest-100" />
                  }
                </div>
                
                <p className={`text-xs font-bold uppercase mb-1 flex items-center gap-1 ${isCheckedIn ? 'text-sun-600' : 'text-slate-400'}`}>
                  {isCheckedIn ? '已打卡 Checked In' : '每日打卡 Check In'}
                  {isCheckedIn && <CheckCircle2 className="w-3 h-3" />}
                </p>
                
                <div className="flex items-baseline gap-1 relative z-10">
                   <span className={`text-3xl font-black ${isCheckedIn ? 'text-sun-500' : 'text-slate-700'}`}>
                     {streak}
                   </span>
                   <span className={`text-xs font-bold ${isCheckedIn ? 'text-sun-400' : 'text-slate-400'}`}>
                     {isCheckedIn ? 'Days Streak! 🔥' : '点击打卡'}
                   </span>
                </div>
                
                {isCheckedIn && (
                   <div className="mt-2 text-[10px] font-bold text-sun-400 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                     <Calendar className="w-3 h-3" /> 点击查看日历
                   </div>
                )}
             </div>
          </div>
        </div>
      </aside>

      <CalendarModal 
         isOpen={showCalendar} 
         onClose={() => setShowCalendar(false)} 
         checkedDates={checkInDates}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto relative z-10 w-full scroll-smooth">
        {/* Added padding-top for mobile to account for the fixed menu button */}
        <div className="container mx-auto p-4 lg:p-8 max-w-6xl min-h-full pt-20 lg:pt-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
