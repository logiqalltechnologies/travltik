import type { APIRoute } from 'astro';
import crypto from 'crypto';
import { getPool, runMigrations } from '../../../backend/db';
import { sendEmail } from '../../../lib/resend';
import { checkRateLimit, getIpFromRequest, rateLimitErrorResponse } from '../../../lib/rate-limit';

export const prerender = false;

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function maskEmailAddress(email: string): string {
  const [emailName = '', emailDomain = ''] = String(email).trim().split('@');
  if (!emailName || !emailDomain) return '';

  let maskedLocal = '';
  if (emailName.length <= 2) {
    maskedLocal = `${emailName.charAt(0)}***`;
  } else if (emailName.length <= 5) {
    maskedLocal = `${emailName.slice(0, 2)}***${emailName.charAt(emailName.length - 1)}`;
  } else {
    const visiblePrefix = Math.min(5, emailName.length - 2);
    maskedLocal = `${emailName.slice(0, visiblePrefix)}****${emailName.charAt(emailName.length - 1)}`;
  }

  const dotIdx = emailDomain.indexOf('.');
  let maskedDomain = emailDomain;
  if (dotIdx > 1) {
    maskedDomain = `${emailDomain.charAt(0)}***${emailDomain.slice(dotIdx)}`;
  } else if (emailDomain.length > 1) {
    maskedDomain = `${emailDomain.charAt(0)}***`;
  }

  return `${maskedLocal}@${maskedDomain}`;
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const ip = getIpFromRequest(request);
    const rl = checkRateLimit(`recover-email:${ip}`, { max: 6, windowMs: 15 * 60 * 1000 });
    if (!rl.allowed) return rateLimitErrorResponse(rl.resetAt);

    const body = await request.json().catch(() => ({}));
    const rawName = String(body?.name || '').trim().replace(/\s+/g, ' ');
    const rawCode = String(body?.countryCode || '').replace(/\D/g, '');
    const rawPhone = String(body?.phone || '').trim();
    const localDigits = rawPhone.replace(/\D/g, '');
    const combinedDigits = rawPhone.startsWith('+')
      ? localDigits
      : (rawCode && localDigits && !localDigits.startsWith(rawCode) ? `${rawCode}${localDigits}` : localDigits);

    if (!rawName || !rawPhone) {
      return new Response(JSON.stringify({ error: 'Name and Phone are required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (localDigits.length < 6) {
      return new Response(JSON.stringify({ error: 'Please enter a valid registered phone number.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const phoneLast10 = localDigits.length >= 10 ? localDigits.slice(-10) : combinedDigits.slice(-10);

    await runMigrations();
    const pool = getPool();

    let foundUser: { email: string; displayName: string } | null = null;
    const nameTokens = rawName.split(/\s+/).filter(t => t.length >= 2);
    const primaryToken = nameTokens[0] || rawName;

    // 1. Check Seekers table by name (exact or substring match) and normalized phone digits
    const seekerRes = await pool.query(
      `SELECT first_name, last_name, email
       FROM seekers
       WHERE (
         LOWER(REGEXP_REPLACE(TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))), '\\s+', ' ', 'g')) = LOWER($1)
         OR LOWER(TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) ILIKE '%' || LOWER($1) || '%'
         OR LOWER(COALESCE(first_name, '')) ILIKE '%' || LOWER($5) || '%'
       )
       AND (
         REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g') IN ($2, $3)
         OR (LENGTH($4) >= 6 AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), LENGTH($4)) = $4)
       )
       LIMIT 1`,
      [rawName, combinedDigits, localDigits, phoneLast10, primaryToken]
    );

    if (seekerRes.rows.length > 0 && seekerRes.rows[0].email) {
      const row = seekerRes.rows[0];
      const fullName = `${row.first_name || ''} ${row.last_name || ''}`.trim() || rawName;
      foundUser = { email: String(row.email).trim(), displayName: fullName };
    } else {
      // 2. Check Experts table by full_name / business_name substring & normalized contact_number / business_phone
      const expertRes = await pool.query(
        `SELECT full_name, business_name, email
         FROM experts
         WHERE (
           LOWER(REGEXP_REPLACE(TRIM(COALESCE(full_name, '')), '\\s+', ' ', 'g')) ILIKE '%' || LOWER($1) || '%'
           OR LOWER(REGEXP_REPLACE(TRIM(COALESCE(business_name, '')), '\\s+', ' ', 'g')) ILIKE '%' || LOWER($1) || '%'
           OR LOWER(COALESCE(full_name, '')) ILIKE '%' || LOWER($5) || '%'
           OR LOWER(COALESCE(business_name, '')) ILIKE '%' || LOWER($5) || '%'
         )
         AND (
           REGEXP_REPLACE(COALESCE(contact_number, ''), '[^0-9]', '', 'g') IN ($2, $3)
           OR REGEXP_REPLACE(COALESCE(business_phone, ''), '[^0-9]', '', 'g') IN ($2, $3)
           OR (LENGTH($4) >= 6 AND RIGHT(REGEXP_REPLACE(COALESCE(contact_number, ''), '[^0-9]', '', 'g'), LENGTH($4)) = $4)
           OR (LENGTH($4) >= 6 AND RIGHT(REGEXP_REPLACE(COALESCE(business_phone, ''), '[^0-9]', '', 'g'), LENGTH($4)) = $4)
         )
         LIMIT 1`,
        [rawName, combinedDigits, localDigits, phoneLast10, primaryToken]
      );

      if (expertRes.rows.length > 0 && expertRes.rows[0].email) {
        const row = expertRes.rows[0];
        const fullName = String(row.business_name || row.full_name || rawName).trim();
        foundUser = { email: String(row.email).trim(), displayName: fullName };
      } else {
        // 3. Check Channel Partners table as well
        try {
          const cpRes = await pool.query(
            `SELECT name, email
             FROM channel_partners
             WHERE (
               LOWER(COALESCE(name, '')) ILIKE '%' || LOWER($1) || '%'
               OR LOWER(COALESCE(name, '')) ILIKE '%' || LOWER($5) || '%'
             )
             AND (
               REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g') IN ($2, $3)
               OR (LENGTH($4) >= 6 AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '[^0-9]', '', 'g'), LENGTH($4)) = $4)
             )
             LIMIT 1`,
            [rawName, combinedDigits, localDigits, phoneLast10, primaryToken]
          );
          if (cpRes.rows.length > 0 && cpRes.rows[0].email) {
            foundUser = {
              email: String(cpRes.rows[0].email).trim(),
              displayName: String(cpRes.rows[0].name || rawName).trim(),
            };
          }
        } catch (cpErr) {}
      }
    }

    if (!foundUser) {
      return new Response(
        JSON.stringify({
          success: false,
          found: false,
          error: 'Email not found in our database. Please check your name and phone number.',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 3. Mask email (e.g. rahul@gmail.com -> r***l@gmail.com)
    const maskedEmail = maskEmailAddress(foundUser.email);

    // 4. Generate secure recovery token & store hash in password_resets
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await pool.query(
      'INSERT INTO password_resets (email, token_hash, expires_at, used) VALUES ($1, $2, $3, false)',
      [foundUser.email.toLowerCase(), tokenHash, expiresAt]
    );

    const origin = new URL(request.url).origin;
    const recoveryLink = `${origin}/login?resetToken=${encodeURIComponent(rawToken)}`;

    // 5. Send Email via Resend
    const safeName = escapeHtml(foundUser.displayName);
    const safeEmail = escapeHtml(foundUser.email);
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 28px 24px; background: #faf8fd; border-radius: 20px; border: 1px solid #eee3fc;">
        <div style="background: #ffffff; border-radius: 16px; padding: 28px; border: 1px solid #eceaf4;">
          <h2 style="margin: 0 0 12px; color: #1b1233; font-size: 20px;">Hi ${safeName},</h2>
          <p style="margin: 0 0 14px; color: #475569; font-size: 14px; line-height: 1.6;">
            We received a request to recover your registered email address for your Abroad Zen account.
          </p>
          <div style="background: #f7f2fe; border: 1px solid #dccaf7; border-radius: 12px; padding: 14px 16px; margin: 16px 0;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #6b34b3; font-weight: 700;">Registered Email</div>
            <div style="font-size: 15px; font-weight: 700; color: #1b1233; margin-top: 4px;">${safeEmail}</div>
          </div>
          <p style="margin: 0 0 18px; color: #475569; font-size: 14px; line-height: 1.6;">
            Click the button below to continue signing in to your Abroad Zen account:
          </p>
          <a href="${recoveryLink}" style="background: linear-gradient(135deg, #6b34b3 0%, #430f7a 100%); color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 12px; display: inline-block; font-weight: 700; font-size: 14px;">
            Sign In to Abroad Zen
          </a>
          <p style="margin: 22px 0 0; color: #94a3b8; font-size: 12px; line-height: 1.5;">
            If you didn't request this, you can safely ignore this email.
          </p>
        </div>
      </div>
    `;

    const sendResult = await sendEmail({
      to: foundUser.email,
      subject: 'Recover your Abroad Zen Account',
      html,
      text: `Hi ${foundUser.displayName}, your registered Abroad Zen email is ${foundUser.email}. Sign in at: ${recoveryLink}`,
      emailType: 'account_recovery',
    });

    try {
      await pool.query(
        `INSERT INTO email_logs (email, type, status, provider, provider_id, error_message, created_at)
         VALUES ($1, $2, $3, 'resend', $4, $5, NOW())`,
        [
          foundUser.email,
          'account_recovery',
          sendResult.success ? 'sent' : 'failed',
          sendResult.data?.id || null,
          sendResult.success ? null : sendResult.error || 'Unknown error',
        ]
      );
    } catch (logErr) {
      console.warn('[recover-email] email_logs insert warning:', logErr);
    }

    if (!sendResult.success) {
      const lowerEmail = foundUser.email.toLowerCase();
      const isReservedTestDomain =
        lowerEmail.endsWith('@example.com') ||
        lowerEmail.endsWith('@example.org') ||
        lowerEmail.endsWith('@testdomain.com');
      if (isReservedTestDomain) {
        return new Response(
          JSON.stringify({
            success: true,
            found: true,
            maskedEmail,
            matchedName: foundUser.displayName,
            message: 'Account matched in database (seed test domain cannot receive external Resend emails).',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: 'Failed to send recovery email. Please try again shortly.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        found: true,
        maskedEmail,
        matchedName: foundUser.displayName,
        message: 'Recovery email sent successfully!',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('[recover-email] Unexpected error:', error?.message || error);
    return new Response(JSON.stringify({ error: 'Failed to process account recovery request.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
