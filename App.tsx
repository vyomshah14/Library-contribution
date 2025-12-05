
import React, { useState, useEffect } from 'react';
import { AppState, Book, Tab, UserProfile } from './types';
import { getBookRecommendations } from './services/geminiService';
import { BookCard } from './components/BookCard';
import { Navigation } from './components/Navigation';
import { ReadingModal } from './components/ReadingModal';
import { auth, createUserDocument, getUserDocument, getAllUsers } from './services/firebase';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { Sparkles, ArrowRight, Loader2, BookOpen, Check, Key, LogOut, Lock, User, Shield, Mail, Calendar, Library } from 'lucide-react';

const PERSONALITY_TRAITS = [
  "The Dreamer", "The Realist", "The Skeptic", "The Romantic",
  "The Analyst", "The Explorer", "The Philosopher", "The Artist",
  "Introverted Thinker", "Chaotic Good", "Meticulous Planner", "Seeker of Truth"
];

const INTEREST_TOPICS = [
  "History", "Philosophy", "Psychology", "Science Fiction",
  "Fantasy", "True Crime", "Biography", "Self-Improvement",
  "Art & Design", "Technology", "Politics", "Classic Literature",
  "Quantum Physics", "Cyberpunk", "Existentialism", "Horror",
  "Poetry", "Economics", "Sociology", "Nature",
  "Mystery", "Thriller", "Romance", "Graphic Novels"
];

const App: React.FC = () => {
  // API Key Management State
  const [checkingKey, setCheckingKey] = useState(true);
  const [hasApiKey, setHasApiKey] = useState(false);

  // App State
  const [state, setState] = useState<AppState>({
    step: 'auth', // Start at auth
    user: { name: '', personality: '', interests: '', role: 'user' },
    recommendations: [],
    favorites: [],
    readingList: [],
    readHistory: [],
    activeTab: Tab.MATCHES,
    error: undefined,
    readingModalBook: null,
    authUser: undefined,
    allUsers: []
  });

  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'user' | 'admin'>('user');
  const [authLoading, setAuthLoading] = useState(false);

  // Initial Checks: API Key & Firebase Auth
  useEffect(() => {
    const checkKey = async () => {
      try {
        if (window.aistudio && window.aistudio.hasSelectedApiKey) {
          const has = await window.aistudio.hasSelectedApiKey();
          setHasApiKey(has);
        } else {
          setHasApiKey(true);
        }
      } catch (e) {
        console.error("Failed to check API key status", e);
        setHasApiKey(false);
      } finally {
        setCheckingKey(false);
      }
    };

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Fetch user role and details from Firestore
        let userData: Partial<UserProfile> = {};
        try {
          const docData = await getUserDocument(firebaseUser.uid);
          if (docData) {
            userData = docData as Partial<UserProfile>;
          }
          
          // Ensure email is synced to storage for Admin visibility if it's missing or updated
          if (firebaseUser.email && (!userData.email || userData.email !== firebaseUser.email)) {
             await createUserDocument(firebaseUser.uid, { email: firebaseUser.email });
             userData.email = firebaseUser.email;
          }

        } catch (e) {
          console.error("Failed to load user profile", e);
        }

        setState(prev => ({ 
          ...prev, 
          authUser: firebaseUser, 
          user: { ...prev.user, ...userData, email: firebaseUser.email || '' }, // Merge firestore data and auth email
          step: prev.step === 'auth' ? 'profile_setup' : prev.step 
        }));
      } else {
        setState(prev => ({ ...prev, authUser: undefined, step: 'auth', user: { ...prev.user, role: 'user' } }));
      }
    });

    checkKey();
    return () => unsubscribe();
  }, []);

  // Fetch all users if admin tab is active
  useEffect(() => {
    if (state.activeTab === Tab.ADMIN && state.user.role === 'admin') {
      getAllUsers().then(users => {
        setState(prev => ({ ...prev, allUsers: users }));
      });
    }
  }, [state.activeTab, state.user.role]);

  const handleApiKeySelect = async () => {
    if (window.aistudio && window.aistudio.openSelectKey) {
      try {
        await window.aistudio.openSelectKey();
        setHasApiKey(true);
      } catch (e) {
        console.error("Key selection failed", e);
      }
    }
  };

  // Auth Handlers
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setState(prev => ({ ...prev, error: undefined }));

    try {
      if (isSignUp) {
        // Create Authentication User
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        
        // Save Role and Email to Firestore
        await createUserDocument(userCredential.user.uid, {
          role: selectedRole,
          email: email,
          createdAt: new Date().toISOString()
        });
        
        // Update local state role immediately so UI reflects it
        setState(prev => ({ 
            ...prev, 
            user: { ...prev.user, role: selectedRole, email: email }
        }));

      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      // onAuthStateChanged will handle navigation
    } catch (err: any) {
      let msg = "Authentication failed.";
      if (err.code === 'auth/invalid-credential') msg = "Invalid email or password.";
      if (err.code === 'auth/email-already-in-use') msg = "Email already in use.";
      if (err.code === 'auth/weak-password') msg = "Password should be at least 6 characters.";
      setState(prev => ({ ...prev, error: msg }));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setState(prev => ({ 
      ...prev, 
      user: { name: '', personality: '', interests: '', role: 'user' }, 
      recommendations: [],
      step: 'auth' 
    }));
  };

  // Profile/Input Handlers
  const handleUserUpdate = (field: keyof UserProfile, value: string) => {
    setState(prev => ({ ...prev, user: { ...prev.user, [field]: value } }));
  };

  const toggleSelection = (field: 'personality' | 'interests', item: string) => {
    const currentStr = state.user[field];
    const currentArr = currentStr ? currentStr.split(', ').filter(Boolean) : [];
    
    let newArr;
    if (currentArr.includes(item)) {
        newArr = currentArr.filter(i => i !== item);
    } else {
        newArr = [...currentArr, item];
    }
    
    handleUserUpdate(field, newArr.join(', '));
  };

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (state.user.name.trim()) {
      setState(prev => ({ ...prev, step: 'assessment' }));
      // Optional: Update name in firestore here if we wanted to persist it
      if (state.authUser) {
         createUserDocument(state.authUser.uid, { name: state.user.name });
      }
    }
  };

  const handleAssessmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!state.user.personality || !state.user.interests) {
        setState(prev => ({ ...prev, error: "Please select at least one option for both categories." }));
        return;
    }

    // Persist assessment to Firestore
    if (state.authUser) {
      createUserDocument(state.authUser.uid, { 
        personality: state.user.personality,
        interests: state.user.interests
      });
    }

    setState(prev => ({ ...prev, step: 'loading', error: undefined }));
    
    try {
      const recommendations = await getBookRecommendations(state.user);
      setState(prev => ({ 
        ...prev, 
        step: 'dashboard', 
        recommendations 
      }));
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        step: 'assessment', 
        error: err.message || "Something went wrong. Please try again." 
      }));
    }
  };

  const toggleBookList = (book: Book, listName: 'favorites' | 'reading' | 'read') => {
    setState(prev => {
      let listKey: keyof AppState;
      switch (listName) {
        case 'favorites': listKey = 'favorites'; break;
        case 'reading': listKey = 'readingList'; break;
        case 'read': listKey = 'readHistory'; break;
        default: return prev;
      }

      const currentList = prev[listKey] as Book[];
      const exists = currentList.find(b => b.id === book.id);
      
      let newList;
      if (exists) {
        newList = currentList.filter(b => b.id !== book.id);
      } else {
        newList = [...currentList, book];
      }

      return { ...prev, [listKey]: newList };
    });
  };

  const handleStartJourney = (book: Book) => {
      toggleBookList(book, 'reading');
      setState(prev => ({ ...prev, readingModalBook: book }));
  };

  const closeReadingModal = () => {
      setState(prev => ({ ...prev, readingModalBook: null }));
  };

  // Render Helpers
  const renderConnectKey = () => (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4">
      <div className="max-w-md w-full bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 p-8 rounded-2xl shadow-2xl text-center">
        <div className="flex justify-center mb-6 text-amber-500">
          <Key size={48} />
        </div>
        <h1 className="text-3xl font-serif text-amber-50 mb-3">Authentication</h1>
        <p className="text-slate-400 mb-6 font-light">
          To generate high-quality, personalized book covers and access the full library, please connect your API key.
        </p>
        
        <button 
          onClick={handleApiKeySelect}
          className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold py-3 rounded-lg shadow-lg transform hover:scale-[1.02] transition-all flex items-center justify-center gap-2 mb-6"
        >
          <Sparkles size={18} />
          Connect with Google AI
        </button>

        <div className="text-xs text-slate-500 border-t border-slate-700 pt-4">
          <p className="mb-1">Requires a project with billing enabled for image generation.</p>
          <a 
            href="https://ai.google.dev/gemini-api/docs/billing" 
            target="_blank" 
            rel="noopener noreferrer"
            className="text-amber-500/80 hover:text-amber-500 underline"
          >
            View Billing Documentation
          </a>
        </div>
      </div>
    </div>
  );

  const renderAuth = () => (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4">
      <div className="max-w-md w-full bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 p-8 rounded-2xl shadow-2xl">
        
        {/* Top Level Role Toggle */}
        <div className="flex p-1 bg-slate-800/80 rounded-xl mb-8 border border-slate-700">
            <button
                onClick={() => setSelectedRole('user')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${
                    selectedRole === 'user' 
                    ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-lg' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
            >
                <User size={16} /> Reader
            </button>
             <button
                onClick={() => setSelectedRole('admin')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${
                    selectedRole === 'admin' 
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg' 
                    : 'text-slate-400 hover:text-slate-200'
                }`}
            >
                <Shield size={16} /> Librarian
            </button>
        </div>

        <div className={`flex justify-center mb-6 transition-colors ${selectedRole === 'admin' ? 'text-indigo-500' : 'text-amber-500'}`}>
            {selectedRole === 'admin' ? <Library size={48} /> : <Lock size={48} />}
        </div>
        
        <h1 className="text-4xl font-serif text-center text-amber-50 mb-2">
          {isSignUp 
            ? (selectedRole === 'admin' ? "Librarian Oath" : "Join the Library") 
            : (selectedRole === 'admin' ? "Staff Access" : "Member Login")
          }
        </h1>
        <p className="text-center text-slate-400 mb-8 font-light">
          {isSignUp 
            ? (selectedRole === 'admin' ? "Register as a custodian of knowledge." : "Start your intellectual journey.")
            : (selectedRole === 'admin' ? "Secure login for authorized personnel." : "Access your personal archives.")
          }
        </p>
        
        {state.error && (
            <div className="mb-6 p-3 bg-red-900/30 border border-red-800 rounded text-red-200 text-sm text-center">
                {state.error}
            </div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 uppercase tracking-wide">Email Address</label>
            <input
              type="email"
              required
              placeholder={selectedRole === 'admin' ? "admin@library.io" : "reader@example.com"}
              className={`w-full bg-slate-800/50 border rounded-lg px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                  selectedRole === 'admin' 
                  ? 'border-slate-600 focus:border-indigo-500 focus:ring-indigo-500' 
                  : 'border-slate-600 focus:border-amber-500 focus:ring-amber-500'
              }`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 uppercase tracking-wide">Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              className={`w-full bg-slate-800/50 border rounded-lg px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all ${
                  selectedRole === 'admin' 
                  ? 'border-slate-600 focus:border-indigo-500 focus:ring-indigo-500' 
                  : 'border-slate-600 focus:border-amber-500 focus:ring-amber-500'
              }`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button 
            type="submit"
            disabled={authLoading}
            className={`w-full font-bold py-3 rounded-lg shadow-lg transform hover:scale-[1.02] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-white ${
                selectedRole === 'admin'
                ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600'
                : 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600'
            }`}
          >
            {authLoading ? <Loader2 className="animate-spin" size={20} /> : (
                isSignUp 
                ? (selectedRole === 'admin' ? 'Register Staff' : 'Create Library Card') 
                : (selectedRole === 'admin' ? 'Access Registry' : 'Enter the Library')
            )}
            {!authLoading && <ArrowRight size={18} />}
          </button>
        </form>

        <div className="mt-6 text-center">
            <button 
                onClick={() => setIsSignUp(!isSignUp)}
                className={`text-sm transition-colors underline ${
                    selectedRole === 'admin' ? 'text-slate-400 hover:text-indigo-400' : 'text-slate-400 hover:text-amber-500'
                }`}
            >
                {isSignUp ? "Already have a card? Sign In" : "New here? Create an account"}
            </button>
        </div>
      </div>
    </div>
  );

  const renderProfileSetup = () => (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4">
      <div className="max-w-md w-full bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 p-8 rounded-2xl shadow-2xl">
        <div className="flex justify-center mb-6 text-amber-500">
            <BookOpen size={48} />
        </div>
        <h1 className="text-4xl font-serif text-center text-amber-50 mb-2">The Libraraiyan</h1>
        <p className="text-center text-slate-400 mb-8 font-light">
           Welcome, {state.user.role === 'admin' ? 'Librarian' : 'Reader'}. <br/>
           How should we address you?
        </p>
        
        <form onSubmit={handleProfileSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2 uppercase tracking-wide">Your Name / Alias</label>
            <input
              type="text"
              required
              placeholder="e.g. The Curious Reader"
              className="w-full bg-slate-800/50 border border-slate-600 rounded-lg px-4 py-3 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
              value={state.user.name}
              onChange={(e) => handleUserUpdate('name', e.target.value)}
            />
          </div>
          <button 
            type="submit"
            className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-bold py-3 rounded-lg shadow-lg transform hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
          >
            Begin Assessment <ArrowRight size={18} />
          </button>
        </form>
        <button onClick={handleLogout} className="mt-4 w-full text-xs text-slate-500 hover:text-slate-300">
            Sign out
        </button>
      </div>
    </div>
  );

  const renderAssessment = () => (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-8">
      <div className="max-w-3xl w-full bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 p-8 rounded-2xl shadow-2xl animate-fade-in-up relative">
        <button 
            onClick={handleLogout} 
            className="absolute top-4 right-4 text-slate-500 hover:text-slate-300"
            title="Logout"
        >
            <LogOut size={20} />
        </button>

        <h2 className="text-3xl font-serif text-amber-50 mb-2">Welcome, {state.user.name}.</h2>
        <p className="text-slate-400 mb-8">To find your perfect match, simply select the traits and topics that resonate with you.</p>
        
        {state.error && (
            <div className="mb-6 p-4 bg-red-900/30 border border-red-800 rounded-lg text-red-200 text-sm">
                {state.error}
            </div>
        )}

        <form onSubmit={handleAssessmentSubmit} className="space-y-8">
          {/* Personality Section */}
          <div>
            <label className="block text-sm font-bold text-amber-500 mb-4 uppercase tracking-widest">
                Personality Matrix (Select all that apply)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {PERSONALITY_TRAITS.map(trait => {
                    const isSelected = state.user.personality.includes(trait);
                    return (
                        <button
                            key={trait}
                            type="button"
                            onClick={() => toggleSelection('personality', trait)}
                            className={`
                                text-sm p-3 rounded-lg border transition-all text-left flex items-start justify-between group relative overflow-hidden
                                ${isSelected 
                                    ? 'bg-amber-900/40 border-amber-500 text-amber-100 shadow-amber-900/20 shadow-lg' 
                                    : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                                }
                            `}
                        >
                            <span className="relative z-10">{trait}</span>
                            {isSelected && <Check size={16} className="text-amber-500 mt-0.5 relative z-10" />}
                            {isSelected && <div className="absolute inset-0 bg-gradient-to-r from-amber-600/10 to-transparent" />}
                        </button>
                    )
                })}
            </div>
          </div>
          
          {/* Interests Section */}
          <div>
            <label className="block text-sm font-bold text-amber-500 mb-4 uppercase tracking-widest">
                Intellectual Curiosities (Select interests)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {INTEREST_TOPICS.map(topic => {
                    const isSelected = state.user.interests.includes(topic);
                    return (
                        <button
                            key={topic}
                            type="button"
                            onClick={() => toggleSelection('interests', topic)}
                            className={`
                                text-sm p-3 rounded-lg border transition-all text-left flex items-start justify-between group relative overflow-hidden
                                ${isSelected 
                                    ? 'bg-indigo-900/40 border-indigo-500 text-indigo-100 shadow-indigo-900/20 shadow-lg' 
                                    : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                                }
                            `}
                        >
                            <span className="relative z-10">{topic}</span>
                            {isSelected && <Check size={16} className="text-indigo-400 mt-0.5 relative z-10" />}
                            {isSelected && <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/10 to-transparent" />}
                        </button>
                    )
                })}
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-gradient-to-r from-indigo-700 to-purple-800 hover:from-indigo-600 hover:to-purple-700 text-white font-bold py-4 rounded-lg shadow-lg transform hover:scale-[1.01] transition-all flex items-center justify-center gap-2 mt-8 text-lg"
          >
            <Sparkles size={20} />
            Consult the Oracle
          </button>
        </form>
      </div>
    </div>
  );

  const renderLoading = () => (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-amber-500">
      <Loader2 size={64} className="animate-spin mb-6" />
      <h2 className="text-2xl font-serif text-slate-200 animate-pulse">Analyzing your psyche...</h2>
      <p className="text-slate-500 mt-2">Curating the shelves based on your profile.</p>
    </div>
  );

  const renderAdminView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {state.allUsers.length === 0 ? (
        <div className="col-span-full text-center py-20 border-2 border-dashed border-slate-800 rounded-xl">
           <p className="text-slate-500 text-lg">No patrons found in the registry.</p>
        </div>
      ) : (
        state.allUsers.map((u, idx) => (
          <div key={idx} className="bg-slate-900/60 border border-slate-700 rounded-xl p-6 relative overflow-hidden group hover:border-indigo-500/50 transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-50">
               {u.role === 'admin' ? <Shield className="text-amber-500" size={40} /> : <User className="text-slate-700" size={40} />}
            </div>
            
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-4">
                <h3 className="text-xl font-serif text-slate-200 font-bold">{u.name || "Anonymous Patron"}</h3>
                {u.role === 'admin' && (
                  <span className="text-[10px] uppercase font-bold bg-amber-900/50 text-amber-500 px-2 py-0.5 rounded border border-amber-800">Librarian</span>
                )}
              </div>
              
              <div className="mb-4 bg-slate-950/50 rounded-lg p-3 border border-slate-800">
                 <p className="text-[10px] uppercase text-slate-500 font-bold mb-1 flex items-center gap-1">
                    <Mail size={12} /> Login Address
                 </p>
                 <p className="text-sm text-indigo-300 font-mono truncate tracking-wide">
                    {u.email || "No registered address"}
                 </p>
              </div>

              {u.createdAt && (
                <div className="flex items-center gap-2 text-slate-600 text-xs mb-4">
                  <Calendar size={12} />
                  <span>Joined: {new Date(u.createdAt).toLocaleDateString()}</span>
                </div>
              )}

              <div className="space-y-3">
                <div>
                   <p className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-1">Traits</p>
                   <p className="text-sm text-slate-300 leading-snug line-clamp-2">{u.personality || "None selected"}</p>
                </div>
                <div>
                   <p className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-1">Interests</p>
                   <p className="text-sm text-slate-300 leading-snug line-clamp-2">{u.interests || "None selected"}</p>
                </div>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );

  const renderDashboard = () => {
    let booksToDisplay: Book[] = [];
    let emptyMessage = "";
    let isBooksView = true;

    switch (state.activeTab) {
      case Tab.MATCHES:
        booksToDisplay = state.recommendations;
        emptyMessage = "No matches found.";
        break;
      case Tab.FAVORITES:
        booksToDisplay = state.favorites;
        emptyMessage = "Your collection of favorites is empty.";
        break;
      case Tab.READING:
        booksToDisplay = state.readingList;
        emptyMessage = "You aren't currently reading anything.";
        break;
      case Tab.READ:
        booksToDisplay = state.readHistory;
        emptyMessage = "Your archive of read books is empty.";
        break;
      case Tab.ADMIN:
        isBooksView = false;
        break;
    }

    return (
      <div className="min-h-screen bg-slate-950 pb-12">
        <Navigation 
          activeTab={state.activeTab}
          onTabChange={(tab) => setState(prev => ({ ...prev, activeTab: tab }))}
          counts={{
            matches: state.recommendations.length,
            favorites: state.favorites.length,
            reading: state.readingList.length,
            read: state.readHistory.length
          }}
          userRole={state.user.role}
        />

        <header className="max-w-4xl mx-auto px-4 py-8 flex items-center justify-between">
            <div>
                <h1 className="text-3xl font-serif text-amber-50 font-bold">
                    {state.activeTab}
                </h1>
                <p className="text-slate-400 mt-1">
                    {state.activeTab === Tab.MATCHES && `Curated specially for ${state.user.name}`}
                    {state.activeTab === Tab.FAVORITES && "Books you hold dear"}
                    {state.activeTab === Tab.READING && "Your current journeys"}
                    {state.activeTab === Tab.READ && "Knowledge you have acquired"}
                    {state.activeTab === Tab.ADMIN && "Official Library Patron Records"}
                </p>
            </div>
            <div className="flex items-center gap-3">
              {state.user.role === 'admin' && (
                <div className="px-3 py-1 bg-amber-900/50 border border-amber-600/50 rounded-full text-amber-400 text-xs font-bold uppercase tracking-widest flex items-center gap-1">
                  <Shield size={12} /> Librarian Mode
                </div>
              )}
              <button 
                  onClick={handleLogout}
                  className="text-slate-500 hover:text-rose-500 p-2 rounded-lg hover:bg-slate-800 transition-colors"
                  title="Sign Out"
              >
                  <LogOut size={20} />
              </button>
            </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 flex flex-col gap-6">
          {!isBooksView ? renderAdminView() : (
            booksToDisplay.length === 0 ? (
              <div className="text-center py-20 border-2 border-dashed border-slate-800 rounded-xl">
                <p className="text-slate-500 text-lg">{emptyMessage}</p>
              </div>
            ) : (
              booksToDisplay.map(book => (
                <BookCard 
                  key={book.id} 
                  book={book} 
                  onMoveTo={toggleBookList}
                  onStartJourney={handleStartJourney}
                  lists={{
                      isFavorite: state.favorites.some(b => b.id === book.id),
                      isReading: state.readingList.some(b => b.id === book.id),
                      isRead: state.readHistory.some(b => b.id === book.id)
                  }}
                />
              ))
            )
          )}
        </main>

        {state.readingModalBook && (
            <ReadingModal 
                book={state.readingModalBook} 
                onClose={closeReadingModal} 
            />
        )}
      </div>
    );
  };

  // Main Render Flow
  if (checkingKey) {
      return (
          <div className="min-h-screen flex items-center justify-center bg-slate-950">
              <Loader2 className="animate-spin text-slate-500" />
          </div>
      );
  }

  if (!hasApiKey) {
      return renderConnectKey();
  }

  switch (state.step) {
    case 'auth': return renderAuth();
    case 'profile_setup': return renderProfileSetup();
    case 'assessment': return renderAssessment();
    case 'loading': return renderLoading();
    case 'dashboard': return renderDashboard();
    default: return renderAuth();
  }
};

export default App;
