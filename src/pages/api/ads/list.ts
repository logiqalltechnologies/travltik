import type { APIRoute } from 'astro';
import { getReadPool, runMigrations } from '../../../backend/db';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  try {
    await runMigrations();
    const pool = getReadPool();
    const expertEmail = (url.searchParams.get('expertEmail') || '').trim();
    const result = expertEmail
      ? await pool.query(
          `SELECT * FROM ads WHERE LOWER(expert_email) = LOWER($1) AND (status IS NULL OR status != 'deleted') ORDER BY id DESC LIMIT 50;`,
          [expertEmail]
        )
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
