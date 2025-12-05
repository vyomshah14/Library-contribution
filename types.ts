
export interface Book {
  id: string; // generated unique id
  title: string;
  author: string;
  summary: string;
  difficulty: 'Light' | 'Moderate' | 'Complex' | 'Challenging';
  reason: string; // Why it matches
  coverColor?: string; // For UI aesthetics
  coverImage?: string; // Base64 generated image
}

export interface UserProfile {
  uid?: string;
  name: string;
  email?: string;
  personality: string;
  interests: string;
  role: 'user' | 'admin';
  createdAt?: any;
}

export enum Tab {
  MATCHES = 'Matches',
  FAVORITES = 'Favorites',
  READING = 'Reading Now',
  READ = 'Read History',
  ADMIN = 'Patron Registry',
}

export interface AppState {
  step: 'auth' | 'profile_setup' | 'assessment' | 'loading' | 'dashboard';
  user: UserProfile;
  authUser?: any; // Firebase user
  recommendations: Book[];
  favorites: Book[];
  readingList: Book[]; // "Reading Now"
  readHistory: Book[];
  activeTab: Tab;
  error?: string;
  readingModalBook?: Book | null;
  allUsers: UserProfile[]; // For admin view
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
    placeId?: string;
  };
}

export interface ReadingOptionResult {
  text: string;
  chunks: GroundingChunk[];
}
