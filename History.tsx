import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { getArticles } from '../services/storageService';
import { Article } from '../types';
import { Clock, BookOpen, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const History: React.FC = () => {
  const [articles, setArticles] = useState<Article[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    setArticles(getArticles());
  }, []);

  const handleSelect = (article: Article) => {
    navigate(`/?id=${article.id}`);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
         <h1 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
           <Clock className="text-forest-600" /> 历史记录
         </h1>
         
         <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
           {articles.length === 0 ? (
             <div className="p-12 text-center text-slate-400">
               <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-20" />
               <p>暂无分析记录。</p>
             </div>
           ) : (
             <div className="divide-y divide-slate-100">
               {articles.map(article => (
                 <div 
                   key={article.id} 
                   className="p-6 hover:bg-slate-50 transition-colors cursor-pointer group flex items-center justify-between"
                   onClick={() => handleSelect(article)}
                 >
                    <div>
                      <h3 className="font-bold text-lg text-forest-900 mb-1 group-hover:text-forest-600 transition-colors">
                        {article.title}
                      </h3>
                      <div className="flex gap-4 text-sm text-slate-500">
                        <span>{new Date(article.dateAdded).toLocaleDateString('zh-CN')}</span>
                        <span>{article.analyzedSentences.length} 个句子</span>
                      </div>
                      <p className="mt-2 text-slate-400 text-sm line-clamp-1 italic">
                        {article.rawContent.substring(0, 80)}...
                      </p>
                    </div>
                    <ChevronRight className="text-slate-300 group-hover:text-forest-400 transition-colors" />
                 </div>
               ))}
             </div>
           )}
         </div>
      </div>
    </Layout>
  );
};

export default History;