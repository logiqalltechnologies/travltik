import type { APIRoute } from 'astro';
import { getPool } from '../../../backend/db';
import { verifySession } from '../../../backend/auth';
import { ensureIeltsSchema } from '../../../backend/ielts-db';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const token = cookies.get('travltik_sid')?.value;
    const auth = token ? await verifySession(token) : null;
    if (!auth?.user) {
      return new Response(JSON.stringify({ error: 'Please sign in to start a mock test.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const body = await request.json();
    const testId = String(body?.testId || '').trim();
    if (!testId) {
      return new Response(JSON.stringify({ error: 'Missing testId' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const pool = getPool();
    await ensureIeltsSchema(pool);

    const testRes = await pool.query(
      `SELECT id, title, type, section, duration_minutes AS "durationMinutes", created_at AS "createdAt"
       FROM ielts_tests WHERE id = $1 LIMIT 1`,
      [testId]
    );
    if (testRes.rows.length === 0) {
      return new Response(JSON.stringify({ error: 'Test not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const userId = String(auth.user.id || auth.user.email || 'user');
    const attemptRes = await pool.query(
      `INSERT INTO ielts_attempts (user_id, test_id)
       VALUES ($1, $2)
       RETURNING id`,
      [userId, testId]
    );

    const questionsRes = await pool.query(
      `SELECT id, test_id AS "testId", question_text AS "questionText", passage_text AS "passageText",
              audio_url AS "audioUrl", options, question_type AS "questionType"
       FROM ielts_questions
       WHERE test_id = $1`,
      [testId]
    );

    return new Response(
      JSON.stringify({
        attemptId: attemptRes.rows[0].id,
        test: testRes.rows[0],
        questions: questionsRes.rows
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[IELTS Start API] Error:', err);
    return new Response(JSON.stringify({ error: err?.message || 'Failed to start test' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
