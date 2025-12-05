import React, { useState } from 'react';
import { Book, ReadingOptionResult } from '../types';
import { findNearbyLibraries, findOnlineReadingOptions } from '../services/geminiService';
import { X, Globe, MapPin, Loader2, BookOpen, ExternalLink, Map } from 'lucide-react';
import ReactMarkdown from 'react-markdown'; // Assuming we handle markdown manually or use a simple renderer if package not avail, but here we will render text safely.

interface ReadingModalProps {
  book: Book;
  onClose: () => void;
}

export const ReadingModal: React.FC<ReadingModalProps> = ({ book, onClose }) => {
  const [mode, setMode] = useState<'selection' | 'online' | 'offline'>('selection');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReadingOptionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOnline = async () => {
    setMode('online');
    setLoading(true);
    setError(null);
    try {
      const res = await findOnlineReadingOptions(book.title, book.author);
      setResult(res);
    } catch (e) {
      setError("Failed to find online resources.");
    } finally {
      setLoading(false);
    }
  };

  const handleOffline = () => {
    setMode('offline');
    setLoading(true);
    setError(null);
    
    if (!navigator.geolocation) {
        setError("Geolocation is not supported by your browser.");
        setLoading(false);
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const res = await findNearbyLibraries(
                    book.title, 
                    position.coords.latitude, 
                    position.coords.longitude
                );
                setResult(res);
            } catch (e) {
                setError("Failed to locate nearby libraries.");
            } finally {
                setLoading(false);
            }
        },
        (err) => {
            setError("Location permission denied. Cannot find nearby libraries.");
            setLoading(false);
        }
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="animate-spin text-amber-500 mb-4" size={48} />
          <p className="text-slate-300 text-lg animate-pulse">
            {mode === 'online' ? "Scouring the digital archives..." : "Consulting the cartographers..."}
          </p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="text-center py-8">
            <p className="text-red-400 mb-4">{error}</p>
            <button onClick={() => setMode('selection')} className="text-slate-400 hover:text-white underline">Go Back</button>
        </div>
      );
    }

    if (result) {
      return (
        <div className="space-y-6">
            <div className="prose prose-invert prose-sm max-w-none text-slate-300">
                 {/* Simple text rendering handling newlines */}
                 {result.text.split('\n').map((line, i) => <p key={i} className="mb-2">{line}</p>)}
            </div>
            
            {result.chunks && result.chunks.length > 0 && (
                <div className="space-y-3">
                    <h4 className="text-sm font-bold text-amber-500 uppercase tracking-widest">
                        {mode === 'online' ? "Found Sources" : "Locations Detected"}
                    </h4>
                    <div className="grid gap-2">
                        {result.chunks.map((chunk, idx) => {
                             if (chunk.web) {
                                 return (
                                     <a key={idx} href={chunk.web.uri} target="_blank" rel="noopener noreferrer" 
                                        className="flex items-center gap-3 p-3 bg-slate-800 rounded-lg hover:bg-slate-700 border border-slate-700 hover:border-amber-500/50 transition-all">
                                         <Globe size={18} className="text-blue-400" />
                                         <div>
                                             <div className="font-semibold text-slate-200">{chunk.web.title}</div>
                                             <div className="text-xs text-slate-500 truncate">{chunk.web.uri}</div>
                                         </div>
                                         <ExternalLink size={14} className="ml-auto text-slate-500" />
                                     </a>
                                 )
                             }
                             if (chunk.maps) {
                                return (
                                    <a key={idx} href={chunk.maps.uri} target="_blank" rel="noopener noreferrer" 
                                       className="flex items-center gap-3 p-3 bg-slate-800 rounded-lg hover:bg-slate-700 border border-slate-700 hover:border-emerald-500/50 transition-all">
                                        <Map size={18} className="text-emerald-400" />
                                        <div>
                                            <div className="font-semibold text-slate-200">{chunk.maps.title}</div>
                                            <div className="text-xs text-slate-500">View on Google Maps</div>
                                        </div>
                                        <ExternalLink size={14} className="ml-auto text-slate-500" />
                                    </a>
                                )
                             }
                             return null;
                        })}
                    </div>
                </div>
            )}
            
            <button onClick={() => setMode('selection')} className="mt-4 text-sm text-slate-500 hover:text-amber-500 underline">
                Choose another method
            </button>
        </div>
      );
    }

    // Selection Mode
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
        <button 
            onClick={handleOnline}
            className="flex flex-col items-center justify-center p-8 bg-slate-800/50 hover:bg-indigo-900/20 border-2 border-slate-700 hover:border-indigo-500 rounded-xl transition-all group"
        >
            <div className="w-16 h-16 rounded-full bg-indigo-900/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Globe size={32} className="text-indigo-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-200 mb-2">Read Online</h3>
            <p className="text-sm text-center text-slate-400">Find digital copies, ebooks, and previews instantly.</p>
        </button>

        <button 
            onClick={handleOffline}
            className="flex flex-col items-center justify-center p-8 bg-slate-800/50 hover:bg-emerald-900/20 border-2 border-slate-700 hover:border-emerald-500 rounded-xl transition-all group"
        >
            <div className="w-16 h-16 rounded-full bg-emerald-900/30 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <MapPin size={32} className="text-emerald-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-200 mb-2">Find Nearby</h3>
            <p className="text-sm text-center text-slate-400">Locate physical copies at libraries and bookstores near you.</p>
        </button>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-slate-700">
            <div className="flex items-center gap-3">
                <BookOpen className="text-amber-500" />
                <div>
                    <h2 className="text-xl font-serif font-bold text-amber-50">How will you proceed?</h2>
                    <p className="text-sm text-slate-400">"{book.title}" awaits.</p>
                </div>
            </div>
            <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
                <X size={24} />
            </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
            {renderContent()}
        </div>
      </div>
    </div>
  );
};