import type {
  CompatibilityResult,
  Listing,
  NegotiationSuggestion,
  ParsedSearchResponse,
  UserProfile,
} from '../types';

export class AiServiceError extends Error {
  code?: string;
  status?: number;
  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
    this.status = status;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AiServiceError(
      'Network error contacting the RoomMatch AI server. Please check your connection.',
      'NETWORK_ERROR',
      0
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errObj = payload as { error?: string; code?: string } | null;
    throw new AiServiceError(
      errObj?.error || 'The AI service returned an unexpected error. Please try again.',
      errObj?.code,
      response.status
    );
  }

  return payload as T;
}

export async function parseNaturalLanguageSearch(query: string): Promise<ParsedSearchResponse> {
  return postJson<ParsedSearchResponse>('/api/ai/parse-search', { query });
}

export async function analyzeCompatibility(
  userProfile: UserProfile & { searchQuery?: string },
  listings: Listing[]
): Promise<CompatibilityResult[]> {
  if (listings.length === 0) return [];
  const data = await postJson<{
    results: Array<{
      id: string;
      score: number;
      matchReasons: string[];
      potentialConflicts: string[];
      icebreaker: string;
    }>;
  }>('/api/ai/compatibility', { userProfile, listings });

  const analyzedAt = new Date().toISOString();
  return (data.results ?? []).map((item) => ({
    id: item.id,
    score: Math.max(0, Math.min(100, Math.round(Number(item.score) || 0))),
    matchReasons: Array.isArray(item.matchReasons) ? item.matchReasons.slice(0, 3) : [],
    potentialConflicts: Array.isArray(item.potentialConflicts) ? item.potentialConflicts.slice(0, 2) : [],
    icebreaker: String(item.icebreaker ?? '').trim(),
    analyzedAt,
  }));
}

export async function generateAiBio(input: {
  role: string;
  occupation: string;
  city: string;
  locality: string;
  lifestyleTags: string[];
  roomType?: string;
  budget?: number;
  notes?: string;
}): Promise<string> {
  const data = await postJson<{ bio: string }>('/api/ai/write-bio', input);
  return String(data.bio ?? '').trim();
}

export async function generateNegotiationSuggestions(input: {
  listingTitle: string;
  locality: string;
  monthlyRent: number;
  topic: string;
  recentMessages: Array<{ sender: string; text: string }>;
}): Promise<NegotiationSuggestion[]> {
  const data = await postJson<{ suggestions: NegotiationSuggestion[] }>('/api/ai/negotiate', input);
  return Array.isArray(data.suggestions) ? data.suggestions : [];
}

export async function checkAiHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, aiConfigured: false };
    return (await res.json()) as { ok: boolean; aiConfigured: boolean };
  } catch {
    return { ok: false, aiConfigured: false };
  }
}
