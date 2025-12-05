
import React from 'react';
import { Tab } from '../types';
import { BookCopy, Heart, Glasses, BookOpenCheck, Users } from 'lucide-react';

interface NavigationProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  counts: {
    matches: number;
    favorites: number;
    reading: number;
    read: number;
  };
  userRole: 'user' | 'admin';
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onTabChange, counts, userRole }) => {
  const tabs = [
    { id: Tab.MATCHES, icon: BookCopy, label: "Matches" },
    { id: Tab.FAVORITES, icon: Heart, label: "Favorites" },
    { id: Tab.READING, icon: Glasses, label: "Reading" },
    { id: Tab.READ, icon: BookOpenCheck, label: "Archive" },
  ];

  if (userRole === 'admin') {
    tabs.push({ id: Tab.ADMIN, icon: Users, label: "Registry" });
  }

  return (
    <nav className="sticky top-0 z-10 backdrop-blur-md bg-slate-900/80 border-b border-slate-700 shadow-xl">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            // Determine count based on tab ID
            let count = 0;
            if (tab.id === Tab.MATCHES) count = counts.matches;
            if (tab.id === Tab.FAVORITES) count = counts.favorites;
            if (tab.id === Tab.READING) count = counts.reading;
            if (tab.id === Tab.READ) count = counts.read;
            // Admin tab doesn't show a count bubble usually, or could show total users if passed

            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`
                  flex items-center gap-2 px-4 py-4 border-b-2 transition-all whitespace-nowrap outline-none
                  ${isActive 
                    ? 'border-amber-500 text-amber-500' 
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-600'}
                `}
              >
                <Icon size={18} />
                <span className="font-medium">{tab.label}</span>
                {count > 0 && (
                  <span className={`text-xs ml-1 px-1.5 py-0.5 rounded-full ${isActive ? 'bg-amber-500/20' : 'bg-slate-700'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
