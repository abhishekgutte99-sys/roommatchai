export type UserRole = 'seeking_room' | 'seeking_roommate';

export type ListingKind = 'room' | 'seeker';

export type RoomType = 'Private' | 'Shared' | 'Entire Flat';

export type MoveInTimeline = 'Immediate' | 'This Month' | 'Next Month';

export type GenderPreference = 'Any' | 'Female' | 'Male';

export type Occupation = 'Working Professional' | 'Student' | 'Founder / Freelancer';

export type CurrencyCode = 'INR' | 'USD';

export type ViewMode = 'grid' | 'cluster';

export type AppSection = 'discover' | 'saved' | 'messages' | 'settings';

export type LifestyleTag =
  | 'Veg'
  | 'Non-Veg'
  | 'Vegan'
  | 'Non-Smoker'
  | 'Smoker'
  | 'Early Bird'
  | 'Night Owl'
  | 'Pet-Friendly'
  | 'WFH'
  | 'Office'
  | 'Quiet'
  | 'Social';

export const ALL_LIFESTYLE_TAGS: LifestyleTag[] = [
  'Veg',
  'Non-Veg',
  'Vegan',
  'Non-Smoker',
  'Smoker',
  'Early Bird',
  'Night Owl',
  'Pet-Friendly',
  'WFH',
  'Office',
  'Quiet',
  'Social',
];

export const POPULAR_CITIES = ['Hyderabad', 'Bengaluru', 'Mumbai', 'New Delhi', 'Pune'];

export interface CompatibilityResult {
  id: string;
  score: number; // 0-100
  matchReasons: string[];
  potentialConflicts: string[];
  icebreaker: string;
  analyzedAt: string;
}

export interface Listing {
  id: string;
  kind: ListingKind;
  title: string;
  hostName: string;
  hostAge: number;
  hostGender: 'Female' | 'Male' | 'Non-Binary';
  verified: boolean;
  verifiedLabel?: 'Verified Professional' | 'Verified Student';
  occupation: Occupation;
  city: string;
  locality: string;
  landmark: string;
  coords: { lat: number; lng: number };
  monthlyRent: number; // Stored in INR
  deposit?: number; // Stored in INR (for rooms)
  roomType: RoomType;
  moveIn: MoveInTimeline;
  genderPreference: GenderPreference;
  lifestyleTags: LifestyleTag[];
  amenities: string[];
  description: string;
  imageUrl?: string; // Empty for typographic seeker cards
  createdAt: string;
  isSample?: boolean;
  // Private fields unlocked only after mutual connection acceptance
  privateContactNote?: string;
}

export interface UserProfile {
  name: string;
  role: UserRole;
  city: string;
  preferredLocality: string;
  maxBudget: number; // INR
  moveIn: MoveInTimeline;
  occupation: Occupation;
  gender: 'Female' | 'Male' | 'Non-Binary' | 'Prefer not to say';
  verified: boolean;
  lifestyleTags: LifestyleTag[];
  bio: string;
  currency: CurrencyCode;
  theme: 'light' | 'dark';
  searchRadiusKm: number;
}

export interface FilterState {
  query: string;
  city: string;
  locality: string;
  maxRent: number;
  radiusKm: number;
  moveIn: MoveInTimeline | '';
  roomType: RoomType | '';
  genderPreference: GenderPreference | '';
  lifestyleTags: LifestyleTag[];
  verifiedOnly: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them' | 'system';
  text: string;
  timestamp: string;
}

export type ConnectionStatus = 'none' | 'interest_sent' | 'accepted';

export interface Conversation {
  listingId: string;
  status: ConnectionStatus;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface ParsedSearchResponse {
  city: string;
  locality: string;
  maxRent: number;
  moveIn: string;
  roomType: string;
  genderPreference: string;
  lifestyleTags: string[];
  keywords: string[];
  summary: string;
}

export interface NegotiationSuggestion {
  label: string;
  message: string;
}
