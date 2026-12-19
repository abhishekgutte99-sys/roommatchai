import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleGeminiError(res: Response, err: unknown, fallbackMessage: string) {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 502;

  let message = fallbackMessage;
  let code = 'GEMINI_ERROR';

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || status === 401 || status === 403) {
    message = 'Gemini API key is missing or invalid. Please check your key in Settings > Secrets.';
    code = 'API_KEY_INVALID';
  } else if (raw.includes('RESOURCE_EXHAUSTED') || status === 429) {
    message = 'AI rate limit reached right now. Please wait a moment and try again.';
    code = 'RATE_LIMITED';
  } else if (raw.includes('NOT_FOUND') || status === 404) {
    message = 'The configured AI model is unavailable right now.';
    code = 'MODEL_NOT_FOUND';
  }

  console.error('[Gemini API error]', raw);
  return res.status(status >= 400 && status < 600 ? status : 502).json({ error: message, code });
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Lightweight health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(getAiClient()) });
  });

  // 1. AI Natural Language Search -> structured filters
  app.post('/api/ai/parse-search', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please verify your key in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!query || query.length > 400) {
      return res.status(400).json({ error: 'Please enter a valid search description (under 400 characters).' });
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You parse natural-language flatmate and roommate search queries into structured filters for an Indian urban housing app. ' +
          'Extract only constraints clearly implied by the query. Leave unknown fields empty or null. ' +
          'Allowed lifestyle tags strictly from: "Veg", "Non-Veg", "Vegan", "Non-Smoker", "Smoker", "Early Bird", "Night Owl", "Pet-Friendly", "WFH", "Office", "Quiet", "Social". ' +
          'Allowed moveIn strictly from: "Immediate", "This Month", "Next Month", or "". ' +
          'Allowed roomType strictly from: "Private", "Shared", "Entire Flat", or "". ' +
          'Allowed genderPreference strictly from: "Any", "Female", "Male", or "". ' +
          'Normalize Indian rupee shorthand (e.g., 10k -> 10000, ₹15,000 -> 15000). Map nearby landmarks/IT corridors to the right locality or city when obvious (e.g., Gachibowli -> Hyderabad, Indiranagar/Koramangala -> Bengaluru, Bandra -> Mumbai, Hauz Khas -> New Delhi).',
        input: query,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              city: { type: 'string' },
              locality: { type: 'string' },
              maxRent: { type: 'number' },
              moveIn: { type: 'string' },
              roomType: { type: 'string' },
              genderPreference: { type: 'string' },
              lifestyleTags: { type: 'array', items: { type: 'string' } },
              keywords: { type: 'array', items: { type: 'string' } },
              summary: { type: 'string', description: 'One concise human sentence describing the applied filters.' },
            },
            required: ['city', 'locality', 'maxRent', 'moveIn', 'roomType', 'genderPreference', 'lifestyleTags', 'keywords', 'summary'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Received an empty response from the AI service.' });
      }
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'Could not parse your search right now. Please try again.');
    }
  });

  // 2. AI Compatibility Engine -> batch or single listing match score + reasons + conflicts + icebreaker
  app.post('/api/ai/compatibility', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please verify your key in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const userProfile = req.body?.userProfile;
    const listings = Array.isArray(req.body?.listings) ? req.body.listings.slice(0, 12) : [];

    if (!userProfile || listings.length === 0) {
      return res.status(400).json({ error: 'User profile and at least one listing are required.' });
    }

    const compactUser = {
      name: String(userProfile.name ?? 'User').slice(0, 60),
      role: String(userProfile.role ?? ''),
      city: String(userProfile.city ?? ''),
      preferredLocality: String(userProfile.preferredLocality ?? ''),
      maxBudget: Number(userProfile.maxBudget) || 0,
      moveIn: String(userProfile.moveIn ?? ''),
      occupation: String(userProfile.occupation ?? ''),
      gender: String(userProfile.gender ?? ''),
      lifestyleTags: Array.isArray(userProfile.lifestyleTags) ? userProfile.lifestyleTags.slice(0, 12) : [],
      bio: String(userProfile.bio ?? '').slice(0, 280),
      searchQuery: String(userProfile.searchQuery ?? '').slice(0, 200),
    };

    const compactListings = listings.map((l: Record<string, unknown>) => ({
      id: String(l.id ?? ''),
      title: String(l.title ?? '').slice(0, 90),
      kind: String(l.kind ?? ''),
      city: String(l.city ?? ''),
      locality: String(l.locality ?? ''),
      monthlyRent: Number(l.monthlyRent) || 0,
      moveIn: String(l.moveIn ?? ''),
      roomType: String(l.roomType ?? ''),
      genderPreference: String(l.genderPreference ?? ''),
      occupation: String(l.occupation ?? ''),
      lifestyleTags: Array.isArray(l.lifestyleTags) ? l.lifestyleTags.slice(0, 12) : [],
      description: String(l.description ?? '').slice(0, 240),
    }));

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are a candid, practical flatmate compatibility analyst. Score how well each listing/profile fits the user on a realistic 0-100 scale based on locality match, budget alignment, move-in timeline, gender preference compatibility, diet/smoking habits, sleep schedule, WFH vs office rhythm, and social vs quiet vibe. ' +
          'Be honest: conflicting smoking or diet or over-budget rent should lower the score noticeably (below 65 when major conflicts exist). ' +
          'For each item, return: score (integer 0-100), matchReasons (2 to 3 concise, specific bullet points, under 12 words each), potentialConflicts (1 to 2 practical things to discuss before moving in, under 14 words each), and icebreaker (one warm, natural, non-generic opening message under 25 words referencing concrete shared details).',
        input: JSON.stringify({ user: compactUser, candidates: compactListings }),
        generation_config: { thinking_level: 'medium' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              results: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    score: { type: 'integer' },
                    matchReasons: { type: 'array', items: { type: 'string' } },
                    potentialConflicts: { type: 'array', items: { type: 'string' } },
                    icebreaker: { type: 'string' },
                  },
                  required: ['id', 'score', 'matchReasons', 'potentialConflicts', 'icebreaker'],
                },
              },
            },
            required: ['results'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Received an empty compatibility response.' });
      }
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'Could not calculate compatibility scores right now.');
    }
  });

  // 3. AI Bio Writer for Profile / Listing creation wizard
  app.post('/api/ai/write-bio', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please verify your key in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const { role, occupation, city, locality, lifestyleTags, roomType, budget, notes } = req.body ?? {};
    const prompt = JSON.stringify({
      role: String(role ?? 'seeker'),
      occupation: String(occupation ?? 'Working Professional'),
      city: String(city ?? ''),
      locality: String(locality ?? ''),
      lifestyleTags: Array.isArray(lifestyleTags) ? lifestyleTags.slice(0, 12) : [],
      roomType: String(roomType ?? ''),
      budget: Number(budget) || 0,
      notes: String(notes ?? '').slice(0, 200),
    });

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'Write a warm, grounded, honest "About Me" or listing intro paragraph (45 to 70 words) in first person for a roommate finder app. Avoid clichés, buzzwords, emojis, or exclamation overload. Reflect the supplied tags, routine, and locality naturally.',
        input: prompt,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              bio: { type: 'string' },
            },
            required: ['bio'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Received an empty bio draft.' });
      }
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'Could not draft a bio right now.');
    }
  });

  // 4. AI Negotiation Helper for In-App Chat Drawer
  app.post('/api/ai/negotiate', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please verify your key in Settings > Secrets.',
        code: 'MISSING_API_KEY',
      });
    }

    const { listingTitle, locality, monthlyRent, topic, recentMessages } = req.body ?? {};
    const prompt = JSON.stringify({
      listingTitle: String(listingTitle ?? '').slice(0, 100),
      locality: String(locality ?? '').slice(0, 80),
      monthlyRent: Number(monthlyRent) || 0,
      topic: String(topic ?? 'utilities, maid charges, and house rules').slice(0, 140),
      recentMessages: Array.isArray(recentMessages) ? recentMessages.slice(-4) : [],
    });

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'Generate exactly 3 polite, concise, natural message drafts a flatmate seeker or host can send directly in chat to clarify the requested topic (electricity split, maid/cook charges, house rules, deposit terms, or visit timing). Keep each message under 30 words, respectful, and ready to send with no placeholders.',
        input: prompt,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              suggestions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string', description: '2-3 word label like Utilities split' },
                    message: { type: 'string' },
                  },
                  required: ['label', 'message'],
                },
              },
            },
            required: ['suggestions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Received an empty suggestion response.' });
      }
      const parsed = JSON.parse(rawText);
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err, 'Could not generate message suggestions right now.');
    }
  });

  // Vite middleware in dev, static dist in prod
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist', 'index.html'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RoomMatch AI server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
