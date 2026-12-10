import type { APIRoute } from 'astro';
import { getPool, runMigrations } from '../../../backend/db';
import { verifySession } from '../../../backend/auth';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json().catch(() => ({}));
    const rawId = body?.id;
    const numericId = Number(rawId);

    const {
      title,
      company,
      category,
      cover_photo,
      description,
      expert_email,
      country,
      price,
      ad_type,
      contact_phone,
      hashtags
    } = body;

    if (!rawId || Number.isNaN(numericId)) {
      return new Response(JSON.stringify({ status: 'error', message: 'Valid ad ID required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!title || !category || !description) {
      return new Response(JSON.stringify({ status: 'error', message: 'Title, category, and description are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let resolvedEmail = (expert_email || '').trim();
    try {
      const cookieHeader = request.headers.get('Cookie') || '';
      const match = cookieHeader.match(/travltik_sid=([^;]+)/);
      if (match?.[1]) {
        const authResult = await verifySession(match[1]);
        if (authResult?.user?.email) {
          resolvedEmail = authResult.user.email;
        }
      }
    } catch {}

    await runMigrations();
    const pool = getPool();

    const params = [
      title,
      company || 'Verified Immigration Agency',
      category,
      cover_photo || '',
      description,
      country || '',
      price || 'FREE',
      ad_type || 'free',
      contact_phone || '',
      JSON.stringify(Array.isArray(hashtags) ? hashtags : []),
      numericId
    ];

    const result = resolvedEmail
      ? await pool.query(
          `UPDATE ads
           SET title = $1, company = $2, category = $3, cover_photo = $4, description = $5,
               country = $6, price = $7, ad_type = $8, contact_phone = $9, hashtags = $10
           WHERE id = $11 AND (LOWER(expert_email) = LOWER($12) OR expert_email IS NULL OR expert_email = '')
           RETURNING *;`,
          [...params, resolvedEmail]
        )
      : await pool.query(
          `UPDATE ads
           SET title = $1, company = $2, category = $3, cover_photo = $4, description = $5,
               country = $6, price = $7, ad_type = $8, contact_phone = $9, hashtags = $10
           WHERE id = $11
           RETURNING *;`,
          params
        );

    if (!result.rows.length) {
      return new Response(JSON.stringify({ status: 'error', message: 'Ad not found or unauthorized.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({
      status: 'success',
      message: 'Classified ad updated successfully!',
      ad: result.rows[0]
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err: any) {
    console.error('Failed to update ad:', err);
    return new Response(JSON.stringify({
      status: 'error',
      message: err?.message || 'Failed to update ad.'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
