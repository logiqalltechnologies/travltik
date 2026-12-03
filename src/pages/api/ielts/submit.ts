import type { APIRoute } from 'astro';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { getPool } from '../../../backend/db';
import { ensureIeltsSchema } from '../../../backend/ielts-db';

export const prerender = false;

function getGeminiApiKey(): string | undefined {
  let key = (import.meta?.env?.GEMINI_API_KEY as string | undefined)?.trim();
  if (key) return key;
  key = (process.env.GEMINI_API_KEY as string | undefined)?.trim();
  if (key) return key;
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      const match = content.match(/^GEMINI_API_KEY\s*=\s*(.*)$/m);
      if (match) return match[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch {}
  return undefined;
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const attemptId = String(body?.attemptId || '').trim();
    const answers = Array.isArray(body?.answers) ? body.answers : [];

    if (!attemptId) {
      return new Response(JSON.stringify({ error: 'Missing attemptId' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const pool = getPool();
    await ensureIeltsSchema(pool);

    // 1. Save answers
    for (const ans of answers) {
      if (!ans?.questionId) continue;
      await pool.query(
        `INSERT INTO ielts_answers (attempt_id, question_id, user_answer)
         VALUES ($1, $2, $3)`,
        [attemptId, ans.questionId, String(ans.userAnswer ?? '')]
      );
    }

    // 2. Fetch questions for scoring
    const questionIds = answers.map((a: any) => a.questionId).filter(Boolean);
    let dbQuestions: any[] = [];
    if (questionIds.length > 0) {
      const qRes = await pool.query(
        `SELECT id, question_text AS "questionText", correct_answer AS "correctAnswer", question_type AS "questionType"
         FROM ielts_questions
         WHERE id = ANY($1::uuid[])`,
        [questionIds]
      );
      dbQuestions = qRes.rows;
    }

    let correctCount = 0;
    let objectiveTotal = 0;
    const writingEssays: { question: string; answer: string }[] = [];

    // 3. Objective Scoring + collect essays
    for (const ans of answers) {
      const q = dbQuestions.find(item => item.id === ans.questionId);
      if (!q) continue;
      if (q.questionType === 'mcq' || q.questionType === 'fill_blank') {
        objectiveTotal++;
        if (q.correctAnswer && String(q.correctAnswer).toLowerCase().trim() === String(ans.userAnswer ?? '').toLowerCase().trim()) {
          correctCount++;
        }
      } else if (q.questionType === 'essay') {
        writingEssays.push({ question: q.questionText, answer: String(ans.userAnswer ?? '') });
      }
    }

    // 4. AI Scoring (Writing) using Gemini
    let aiScore: any = null;
    const apiKey = getGeminiApiKey();
    if (writingEssays.length > 0 && apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `You are a certified IELTS Writing examiner. Evaluate the following IELTS Writing response strictly on the official 0-9 Band scale (in 0.5 increments) for Task Achievement/Response, Coherence & Cohesion, Lexical Resource, and Grammatical Range & Accuracy.

Prompt:
${writingEssays[0].question}

Candidate Response:
${writingEssays[0].answer || '(No response provided)'}

Return ONLY valid JSON with these exact keys:
{
  "overallBand": number,
  "taskAchievement": number,
  "coherence": number,
  "lexicalResource": number,
  "grammar": number,
  "feedback": "2-4 sentences of specific, constructive examiner feedback"
}`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: { responseMimeType: 'application/json' }
        });
        const rawText = response.text?.trim() || '';
        if (rawText) {
          aiScore = JSON.parse(rawText);
        }
      } catch (aiErr) {
        console.warn('[IELTS Submit API] Gemini scoring error:', aiErr);
      }
    }

    const scorePayload = {
      correctCount,
      objectiveTotal,
      total: answers.length,
      aiScore
    };

    // 5. Update attempt
    await pool.query(
      `UPDATE ielts_attempts
       SET status = 'completed', score = $1::jsonb, completed_at = NOW()
       WHERE id = $2`,
      [JSON.stringify(scorePayload), attemptId]
    );

    return new Response(JSON.stringify({ success: true, score: scorePayload }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('[IELTS Submit API] Error:', err);
    return new Response(JSON.stringify({ error: err?.message || 'Failed to submit test' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
