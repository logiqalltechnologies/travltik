import type { APIRoute } from 'astro';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getPool, runMigrations } from '../../../backend/db';

export const prerender = false;
export const config = { api: { bodyParser: false } };

function getEnvVar(name: string): string {
  if (process.env[name]) return process.env[name]!;
  if ((import.meta as any).env?.[name]) return (import.meta as any).env[name];
  try {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf-8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const [key, ...rest] = trimmed.split('=');
          if (key.trim() === name) {
            return rest.join('=').trim().replace(/^['"]|['"]$/g, '');
          }
        }
      }
    }
  } catch {}
  return '';
}

async function getRawBody(request: Request): Promise<Buffer> {
  const arrayBuffer = await request.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function updateEscrowStatus(refId: string, status: string, txnId: string) {
  try {
    await runMigrations();
    const pool = getPool();
    await pool.query('BEGIN');

    if (refId) {
      let numericBookingId = /^\d+$/.test(String(refId)) ? parseInt(String(refId), 10) : 0;

      // Update matching payment order record by order_id or numeric booking_id
      const orderUpdate = await pool.query(
        `UPDATE payment_orders
         SET status = $1, payment_id = COALESCE(NULLIF($2, ''), payment_id)
         WHERE order_id = $3 OR ($4 > 0 AND booking_id = $4)
         RETURNING booking_id`,
        [status, txnId, String(refId), numericBookingId]
      );

      if (!numericBookingId && orderUpdate.rows[0]?.booking_id) {
        numericBookingId = Number(orderUpdate.rows[0].booking_id) || 0;
      }

      if (numericBookingId > 0) {
        await pool.query(
          `UPDATE bookings
           SET status = $1,
               details = COALESCE(details, '') || CASE WHEN $2 <> '' THEN ' | Txn: ' || $2 ELSE '' END
           WHERE id = $3`,
          [status === 'HELD_IN_ESCROW' ? 'confirmed' : status, txnId, numericBookingId]
        );
      }
    }

    await pool.query('COMMIT');
  } catch (err) {
    try {
      const pool = getPool();
      await pool.query('ROLLBACK');
    } catch (_) {}
    console.error('[escrow webhook] DB transaction failed:', err);
  }
}

export const POST: APIRoute = async ({ request }) => {
  const secret = getEnvVar('RAZORPAY_WEBHOOK_SECRET') || getEnvVar('RAZORPAY_KEY_SECRET');
  if (!secret) {
    return new Response(
      JSON.stringify({ error: 'Webhook secret not configured' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const rawBody = await getRawBody(request);
  const signature = request.headers.get('x-razorpay-signature') || '';

  if (!signature) {
    return new Response(
      JSON.stringify({ error: 'Missing signature' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  if (signature !== expectedSignature) {
    return new Response(
      JSON.stringify({ error: 'Invalid signature' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const payload = JSON.parse(rawBody.toString());

  if (payload.event === 'payment.captured') {
    const bookingId = payload.payload?.payment?.entity?.notes?.booking_id || payload.payload?.payment?.entity?.order_id;
    const txnId = payload.payload?.payment?.entity?.id || '';
    if (bookingId) {
      await updateEscrowStatus(bookingId, 'HELD_IN_ESCROW', txnId);
    }
  } else if (payload.event === 'refund.processed') {
    const bookingId = payload.payload?.payment?.entity?.notes?.booking_id || payload.payload?.payment?.entity?.order_id;
    const txnId = payload.payload?.payment?.entity?.id || '';
    if (bookingId) {
      await updateEscrowStatus(bookingId, 'REFUNDED', txnId);
    }
  }

  return new Response(JSON.stringify({ status: 'ok', received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
