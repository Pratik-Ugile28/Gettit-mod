import { GoogleGenerativeAI } from '@google/generative-ai';
import { reddit } from '@devvit/web/server';
import type { Comment, Post } from '@devvit/web/server';
import type { T3 } from '@devvit/shared-types/tid.js';


const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

//Cache with TTL (10 minutes) to prevent stale results and memory leaks
const CACHE_TTL_MS = 10 * 60 * 1000;
const analysisCache = new Map<string, { result: ThreadAnalysisResult; expiresAt: number }>();

export type ThreadAnalysisProps = {
  postId: T3;
};

export type ThreadAnalysisResult = {
  success: true;
  postTitle: string;
  totalComments: number;
  summary: string;
  topics: string[];
  risk: 'LOW' | 'MEDIUM' | 'HIGH';
  concerns: string[];
  recommendation: string;
  flaggedTerms: string[];
};

export type ThreadAnalysisFailure = {
  success: false;
  message: string;
};

export type AnalyzeThreadReturn = ThreadAnalysisResult | ThreadAnalysisFailure;

const VALID_RISK_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;
type RiskLevel = typeof VALID_RISK_LEVELS[number];

function isValidRisk(value: string): value is RiskLevel {
  return VALID_RISK_LEVELS.includes(value.toUpperCase() as RiskLevel);
}

async function* getAllCommentsInThread(
  comment: Comment,
  collected: { count: number },
  limit: number
): AsyncGenerator<Comment> {
  if (collected.count >= limit) return;

  yield comment;
  collected.count++;

  if (collected.count >= limit) return;

  const replies = await comment.replies.all();
  for (const reply of replies) {
    if (collected.count >= limit) return;
    yield* getAllCommentsInThread(reply, collected, limit);
  }
}

async function getTopComments(post: Post, limit: number): Promise<Comment[]> {
  const comments: Comment[] = [];
  const collected = { count: 0 };
  const topLevel = await post.comments.all();

  for (const comment of topLevel) {
    if (collected.count >= limit) break;
    for await (const c of getAllCommentsInThread(comment, collected, limit)) {
      comments.push(c);
    }
  }

  return comments;
}

//Gemini JSON mode response shape
type GeminiJsonResponse = {
  summary: string;
  topics: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  concerns: string;
  recommendation: string;
  flaggedTerms: string;
};

function truncate(text: string, maxLen: number): string {
  return text.length > maxLen ? text.slice(0, maxLen - 1) + '…' : text;
}

function parseList(value: string): string[] {
  return value
    .split(',')
    .map(s => s.trim())
    .filter(s => s && s.toLowerCase() !== 'none' && s.toLowerCase() !== 'n/a');
}

export async function analyzeThread(props: ThreadAnalysisProps): Promise<AnalyzeThreadReturn> {
  try {
    console.log('Starting AI thread analysis for', props.postId);

    // FIX #4: Check cache with TTL expiry
    const cached = analysisCache.get(props.postId);
    if (cached && Date.now() < cached.expiresAt) {
      console.log('Using cached analysis.');
      return cached.result;
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-3.1-flash-lite' });

    const post = await reddit.getPostById(props.postId);


    const comments = await getTopComments(post, 15);
    const totalComments = comments.length;


    const discussionText = comments.length > 0
      ? comments
          .map(c => c.body)
          .filter((body): body is string => typeof body === 'string' && body.trim().length > 0)
          .join('\n---\n')
      : 'No comments available.';


    const prompt = `You are a Reddit moderation AI. Analyze this post and its comments.

Rules:
- summary: neutral, max 10 words
- topics: up to 3 short tags, comma-separated
- riskLevel: must be exactly LOW, MEDIUM, or HIGH
- concerns: max 10 words, comma-separated phrases
- recommendation: one clear action, max 10 words
- flaggedTerms: specific harmful words only, comma-separated, or "None"

POST TITLE: ${post.title}

COMMENTS:
${discussionText}`;

    console.log('Sending request to Gemini...');

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        topP: 0.8,
        maxOutputTokens: 512,
        
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object' as any,
          properties: {
            summary:        { type: 'string' },
            topics:         { type: 'string' },
            riskLevel:      { type: 'string', enum: ['LOW', 'MEDIUM', 'HIGH'] },
            concerns:       { type: 'string' },
            recommendation: { type: 'string' },
            flaggedTerms:   { type: 'string' },
          },
          required: ['summary', 'topics', 'riskLevel', 'concerns', 'recommendation', 'flaggedTerms'],
        } as any,
      },
    });

    const rawText = result.response.text();
console.log('\n========== GEMINI RESPONSE ==========\n', rawText, '\n=====================================\n');


const jsonStart = rawText.indexOf('{');
const jsonEnd = rawText.lastIndexOf('}');

if (jsonStart === -1 || jsonEnd === -1) {
  throw new Error('No JSON found in Gemini response');
}

const cleanJson = rawText.slice(jsonStart, jsonEnd + 1);
const parsed: GeminiJsonResponse = JSON.parse(cleanJson);
console.log('Parsed JSON:', parsed);

const rawRisk = parsed.riskLevel?.toUpperCase().trim();
const risk: RiskLevel = isValidRisk(rawRisk) ? rawRisk as RiskLevel : 'LOW';

    const analysisResult: ThreadAnalysisResult = {
      success: true,
      postTitle: post.title,
      totalComments,
      summary:        truncate(parsed.summary        ?? 'No summary available', 80),
      topics:         parseList(parsed.topics        ?? ''),
      risk,
      concerns:       parseList(parsed.concerns      ?? ''),
      recommendation: truncate(parsed.recommendation ?? 'No recommendation available', 80),
      flaggedTerms:   parseList(parsed.flaggedTerms  ?? ''),
    };

    
    analysisCache.set(props.postId, {
      result: analysisResult,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    console.log('AI analysis completed successfully.');
    return analysisResult;

  } catch (error) {
    console.error('Gemini Analysis Error:', error);
    return { success: false, message: 'Failed to analyze thread.' };
  }
}