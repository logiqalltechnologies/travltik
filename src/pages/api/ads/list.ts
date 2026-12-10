import type { APIRoute } from 'astro';
import { getReadPool, runMigrations } from '../../../backend/db';
import { verifySession } from '../../../backend/auth';

export const prerender = false;

export const GET: APIRoute = async ({ url, request }) => {
  try {
    await runMigrations();
    const pool = getReadPool();
    let expertEmail = (url.searchParams.get('expertEmail') || '').trim();
    const mineOnly = url.searchParams.get('mine') === '1';

    if (!expertEmail && mineOnly) {
      try {
        const cookieHeader = request.headers.get('Cookie') || '';
        const match = cookieHeader.match(/travltik_sid=([^;]+)/);
        if (match?.[1]) {
          const authResult = await verifySession(match[1]);
          if (authResult?.user?.email) {
            expertEmail = authResult.user.email;
          }
        }
      } catch {}
    }

    const result = expertEmail
      ? await pool.query(
          `SELECT * FROM ads WHERE LOWER(expert_email) = LOWER($1) AND (status IS NULL OR status != 'deleted') ORDER BY id DESC LIMIT 50;`,
          [expertEmail]
        )
      : mineOnly
      ? { rows: [] }
      : await pool.query(
          `SELECT * FROM ads WHERE (status IS NULL OR status != 'deleted') ORDER BY id DESC LIMIT 50;`
        );
    return new Response(JSON.stringify({ status: 'success', ads: result.rows }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ status: 'error', ads: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
