import type { APIRoute } from 'astro';
import { getPool, getReadPool, runMigrations } from '../../../backend/db';
import { verifySession } from '../../../backend/auth';
import { computeRecommendationPercent, getNumericExpertId } from '../../../lib/recommendations';

export const prerender = false;

async function resolveTravellerIdentity(request: Request, body?: any, url?: URL): Promise<{ identifier: string; email: string | null }> {
  try {
    const cookieHeader = request.headers.get('Cookie') || '';
    const match = cookieHeader.match(/travltik_sid=([^;]+)/);
    if (match?.[1]) {
      const auth = await verifySession(match[1]);
      if (auth?.user?.email) {
        const email = String(auth.user.email).trim().toLowerCase();
        return { identifier: `email:${email}`, email };
      }
      if (auth?.user?.id) {
        return { identifier: `user:${auth.type || 'traveller'}:${auth.user.id}`, email: null };
      }
    }
  } catch {}

  const bodyEmail = String(body?.travellerEmail || url?.searchParams.get('email') || '').trim().toLowerCase();
  if (bodyEmail && bodyEmail.includes('@')) {
    return { identifier: `email:${bodyEmail}`, email: bodyEmail };
  }

  const visitorId = String(body?.visitorId || url?.searchParams.get('visitorId') || '').trim();
  if (visitorId) {
    return { identifier: `visitor:${visitorId.slice(0, 120)}`, email: null };
  }

  const forwarded = request.headers.get('x-forwarded-for') || request.headers.get('cf-connecting-ip') || 'anonymous';
  return { identifier: `anon:${forwarded.split(',')[0].trim()}`, email: null };
}

async function fetchStats(expertId: number, identifier: string) {
  const pool = getReadPool();
  const [recRes, negRes, selfRes] = await Promise.all([
    pool.query('SELECT COUNT(*)::int AS cnt FROM expert_recommendations WHERE expert_id = $1', [expertId]),
    pool.query('SELECT COUNT(*)::int AS cnt FROM reviews WHERE expert_id = $1 AND rating <= 2', [expertId]).catch(() => ({ rows: [{ cnt: 0 }] })),
    identifier
      ? pool.query('SELECT 1 FROM expert_recommendations WHERE expert_id = $1 AND traveller_identifier = $2 LIMIT 1', [expertId, identifier])
      : Promise.resolve({ rows: [] })
  ]);

  const recommendCount = Number(recRes.rows?.[0]?.cnt || 0);
  const negativeCount = Number(negRes.rows?.[0]?.cnt || 0);
  const recommendationPercent = computeRecommendationPercent(recommendCount, negativeCount);
  const hasRecommended = (selfRes.rows?.length || 0) > 0;

  return { recommendCount, recommendationPercent, hasRecommended };
}

export const GET: APIRoute = async ({ request, url }) => {
  try {
    const expertId = getNumericExpertId(url.searchParams.get('expertId') || '');
    if (!expertId) {
      return new Response(JSON.stringify({ status: 'success', recommendCount: 0, recommendationPercent: 0, hasRecommended: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      });
    }

    await runMigrations();
    const { identifier } = await resolveTravellerIdentity(request, undefined, url);
    const stats = await fetchStats(expertId, identifier);

    return new Response(JSON.stringify({ status: 'success', ...stats }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ status: 'error', message: err?.message || 'Failed to load recommendations' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const expertId = getNumericExpertId(body?.expertId || '');
    if (!expertId) {
      return new Response(JSON.stringify({ status: 'error', message: 'Valid service provider ID is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    await runMigrations();
    const pool = getPool();
    const { identifier, email } = await resolveTravellerIdentity(request, body);

    const existing = await pool.query(
      'SELECT id FROM expert_recommendations WHERE expert_id = $1 AND traveller_identifier = $2 LIMIT 1',
      [expertId, identifier]
    );

    if (existing.rows.length > 0) {
      await pool.query(
        'DELETE FROM expert_recommendations WHERE expert_id = $1 AND traveller_identifier = $2',
        [expertId, identifier]
      );
    } else {
      await pool.query(
        `INSERT INTO expert_recommendations (expert_id, traveller_identifier, traveller_email)
         VALUES ($1, $2, $3)
         ON CONFLICT (expert_id, traveller_identifier) DO NOTHING`,
        [expertId, identifier, email]
      );
    }

    const stats = await fetchStats(expertId, identifier);

    return new Response(JSON.stringify({ status: 'success', ...stats }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ status: 'error', message: err?.message || 'Failed to update recommendation' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
