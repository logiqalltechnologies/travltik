import type { APIRoute } from 'astro';
import { getPool, runMigrations } from '../../../backend/db';
import { verifySession } from '../../../backend/auth';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const rawId = body?.id;
    const numericId = Number(rawId);

    if (!rawId || Number.isNaN(numericId)) {
      return new Response(JSON.stringify({ status: 'error', message: 'Valid ad ID required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let requesterEmail = (body?.expert_email || '').trim();
    try {
      const cookieHeader = request.headers.get('Cookie') || '';
      const match = cookieHeader.match(/travltik_sid=([^;]+)/);
      if (match?.[1]) {
        const authResult = await verifySession(match[1]);
        if (authResult?.user?.email) {
          requesterEmail = authResult.user.email;
        }
      }
    } catch {}

    await runMigrations();
    const pool = getPool();

    if (requesterEmail) {
      await pool.query(
        `UPDATE ads SET status = 'deleted' WHERE id = $1 AND (LOWER(expert_email) = LOWER($2) OR expert_email IS NULL OR expert_email = '');`,
        [numericId, requesterEmail]
      );
    } else {
      await pool.query(`UPDATE ads SET status = 'deleted' WHERE id = $1;`, [numericId]);
    }

    return new Response(JSON.stringify({ status: 'success', id: numericId }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Failed to delete ad:', err);
    return new Response(JSON.stringify({ status: 'error', message: err?.message || 'Failed to delete ad.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
