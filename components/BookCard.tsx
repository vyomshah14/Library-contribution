import React, { useEffect, useState } from 'react';
import { Book } from '../types';
import { Heart, CheckCircle, Clock, Loader2, Sparkles, Quote } from 'lucide-react';
import { generateCoverImage } from '../services/geminiService';

interface BookCardProps {
  book: Book;
  onMoveTo: (book: Book, list: 'favorites' | 'reading' | 'read') => void;
  onStartJourney: (book: Book) => void;
  lists: {
    isFavorite: boolean;
    isReading: boolean;
    isRead: boolean;
  };
}

const DifficultyBadge: React.FC<{ level: string }> = ({ level }) => {
  let colorClass = "bg-gray-700 text-gray-200";
  if (level === 'Light') colorClass = "bg-emerald-900/50 text-emerald-200 border-emerald-700";
  if (level === 'Moderate') colorClass = "bg-blue-900/50 text-blue-200 border-blue-700";
  if (level === 'Complex') colorClass = "bg-purple-900/50 text-purple-200 border-purple-700";
  if (level === 'Challenging') colorClass = "bg-rose-900/50 text-rose-200 border-rose-700";

  return (
    <span className={`text-[10px] md:text-xs px-2 py-1 rounded-full border ${colorClass} uppercase tracking-wider font-semibold whitespace-nowrap`}>
      {level}
    </span>
  );
};

export const BookCard: React.FC<BookCardProps> = ({ book, onMoveTo, onStartJourney, lists }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(book.coverImage || null);
  const [loadingImage, setLoadingImage] = useState(!book.coverImage);

  useEffect(() => {
    let isMounted = true;
    if (!book.coverImage && isMounted) {
      setLoadingImage(true);
      generateCoverImage(book.title, book.author).then((url) => {
        if (isMounted) {
          setImageUrl(url);
          setLoadingImage(false);
          // Ideally update global state here too to cache it
          book.coverImage = url || undefined; 
        }
      });
    } else {
      setLoadingImage(false);
    }
    return () => { isMounted = false; };
  }, [book.title, book.author, book.coverImage]);

  return (
    <div className="group relative bg-slate-900/60 backdrop-blur-md border border-slate-700 rounded-xl overflow-hidden hover:border-amber-500/50 transition-all duration-500 shadow-xl hover:shadow-2xl flex flex-col md:flex-row">
      {/* Visual Spine/Cover Area - Enlarged for better visibility */}
      <div className="w-full md:w-56 h-80 md:h-auto flex-shrink-0 relative overflow-hidden bg-slate-950 flex items-center justify-center">
        {loadingImage ? (
           <div className="flex flex-col items-center justify-center p-4 text-center z-10">
             <Loader2 className="animate-spin text-amber-500 mb-3" size={32} />
             <span className="text-[10px] text-amber-500/80 uppercase tracking-widest font-medium">Generating Art...</span>
           </div>
        ) : (
          <img 
            src={imageUrl || `https://picsum.photos/seed/${book.title.length}/300/450`} 
            alt={book.title} 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
          />
        )}
        {/* Overlay gradient for text readability if needed, though mostly image here */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-slate-900/20" />
      </div>

      {/* Content Area */}
      <div className="p-6 md:p-8 flex flex-col flex-grow relative">
        <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
          <div>
            <h3 className="text-2xl md:text-3xl font-serif text-amber-50 font-bold leading-tight group-hover:text-amber-400 transition-colors drop-shadow-lg">
              {book.title}
            </h3>
            <p className="text-base text-slate-400 font-medium italic mt-1">by {book.author}</p>
          </div>
          <DifficultyBadge level={book.difficulty} />
        </div>

        {/* Highlighted Reason Section - The user's request */}
        <div className="mb-6 bg-gradient-to-r from-amber-900/20 to-transparent border-l-4 border-amber-500 pl-4 py-2 rounded-r-lg">
            <div className="flex items-center gap-2 mb-1">
                <Quote size={14} className="text-amber-500 transform scale-x-[-1]" />
                <span className="text-xs text-amber-500 font-bold uppercase tracking-widest">Why This Fits You</span>
            </div>
            <p className="text-slate-200 italic leading-relaxed text-sm">
                "{book.reason}"
            </p>
        </div>
        
        <p className="text-slate-400 text-sm md:text-base leading-relaxed mb-6 line-clamp-4 md:line-clamp-none">
          {book.summary}
        </p>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3 mt-auto pt-6 border-t border-slate-700/50">
          <button 
            onClick={() => onStartJourney(book)}
            className="flex-grow md:flex-grow-0 px-6 py-3 rounded-lg bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-amber-500/20 group-hover:translate-y-[-2px]"
          >
            <Sparkles size={18} />
            Start Journey
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button 
              onClick={() => onMoveTo(book, 'favorites')}
              className={`p-3 rounded-lg transition-colors flex items-center gap-2 ${
                lists.isFavorite ? 'bg-rose-900/40 text-rose-400 border border-rose-900' : 'bg-slate-800 text-slate-400 hover:text-rose-400 hover:bg-slate-700 border border-slate-700'
              }`}
              title="Add to Favorites"
            >
              <Heart size={20} fill={lists.isFavorite ? "currentColor" : "none"} />
            </button>
            
            <button 
              onClick={() => onMoveTo(book, 'reading')}
              className={`p-3 rounded-lg transition-colors flex items-center gap-2 ${
                lists.isReading ? 'bg-indigo-900/40 text-indigo-400 border border-indigo-900' : 'bg-slate-800 text-slate-400 hover:text-indigo-400 hover:bg-slate-700 border border-slate-700'
              }`}
              title="Mark as Reading"
            >
              <Clock size={20} />
            </button>

             <button 
              onClick={() => onMoveTo(book, 'read')}
              className={`p-3 rounded-lg transition-colors flex items-center gap-2 ${
                lists.isRead ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-900' : 'bg-slate-800 text-slate-400 hover:text-emerald-400 hover:bg-slate-700 border border-slate-700'
              }`}
              title="Mark as Read"
            >
              <CheckCircle size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};