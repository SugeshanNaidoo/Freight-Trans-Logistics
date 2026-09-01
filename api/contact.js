/**
 * Freight Trans Logistics — Contact Form API
 * Vercel Serverless Function  /api/contact
 *
 * Environment variables required (set in Vercel dashboard → Settings → Environment Variables):
 *
 *   SMTP_HOST       e.g.  smtp.gmail.com          (or smtp.office365.com for Outlook)
 *   SMTP_PORT       e.g.  465  (SSL) or 587 (TLS)
 *   SMTP_SECURE     e.g.  true  (for port 465) or false (for 587 with STARTTLS)
 *   SMTP_USER       e.g.  operations@freighttrans.co.za
 *   SMTP_PASS       App password / SMTP password (never your login password)
 *   MAIL_TO         e.g.  ritesh@freighttrans.co.za,operations@freighttrans.co.za
 *   MAIL_FROM       e.g.  "FTL Website <noreply@freighttrans.co.za>"
 *
 * Gmail quick-start:
 *   1. Enable 2-Step Verification on the Google account
 *   2. Go to myaccount.google.com → Security → App Passwords
 *   3. Generate an App Password for "Mail"
 *   4. Set SMTP_HOST=smtp.gmail.com  SMTP_PORT=465  SMTP_SECURE=true
 *      SMTP_USER=your@gmail.com  SMTP_PASS=the-16-char-app-password
 */

const nodemailer = require('nodemailer');

// Maps the <select> values on contact.html to human-readable labels
const SERVICE_LABELS = {
  'road-freight':      'Road Freight',
  'warehousing':       'Warehousing & Storage',
  'project-logistics': 'Project Logistics',
  'packing':           'Packing & Crating',
  'other':             'Other / Not Sure',
};

// ── helpers ──────────────────────────────────────────────────────────────────

function sanitise(str, maxLen = 500) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function buildHtml(data) {
  const row = (label, val) =>
    val
      ? `<tr>
           <td style="padding:10px 16px;font-weight:600;color:#1A2636;white-space:nowrap;width:160px;border-bottom:1px solid #E4E7EB;">${label}</td>
           <td style="padding:10px 16px;color:#475569;border-bottom:1px solid #E4E7EB;">${val}</td>
         </tr>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width"/></head>
<body style="margin:0;padding:0;background:#F6F7F9;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="max-width:620px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.09);">

    <!-- Header -->
    <div style="background:#0F1A26;padding:32px 40px;display:flex;align-items:center;gap:16px;">
      <div style="background:#C0272D;border-radius:8px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
        <span style="color:#fff;font-size:1.2rem;font-weight:900;letter-spacing:-1px;">FTL</span>
      </div>
      <div>
        <div style="color:#fff;font-size:1rem;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">Freight Trans Logistics</div>
        <div style="color:#E8A020;font-size:0.65rem;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;">New Website Enquiry</div>
      </div>
    </div>

    <!-- Alert strip -->
    <div style="background:#C0272D;padding:12px 40px;">
      <p style="margin:0;color:#fff;font-size:0.82rem;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;">
        📋 &nbsp;New enquiry received — ${new Date().toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'short' })} SAST
      </p>
    </div>

    <!-- Table -->
    <div style="padding:24px 40px 8px;">
      <table style="width:100%;border-collapse:collapse;font-size:0.94rem;">
        ${row('Name',        `${data.firstName} ${data.lastName}`.trim())}
        ${row('Email',       `<a href="mailto:${data.email}" style="color:#C0272D;">${data.email}</a>`)}
        ${row('Phone',       data.phone ? `<a href="tel:${data.phone}" style="color:#C0272D;">${data.phone}</a>` : '')}
        ${row('Company',     data.company)}
        ${row('Service',     data.service)}
      </table>
    </div>

    <!-- Message -->
    <div style="padding:16px 40px 32px;">
      <div style="font-size:0.75rem;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#94A3B8;margin-bottom:10px;">Message</div>
      <div style="background:#F6F7F9;border-left:4px solid #C0272D;border-radius:6px;padding:20px 24px;font-size:0.95rem;color:#1A2636;line-height:1.75;white-space:pre-wrap;">${data.message}</div>
    </div>

    <!-- Footer -->
    <div style="background:#F6F7F9;padding:20px 40px;border-top:1px solid #E4E7EB;">
      <p style="margin:0;font-size:0.78rem;color:#94A3B8;">
        Sent from the Freight Trans Logistics website contact form. 
        Reply directly to this email to respond to ${data.firstName}.
      </p>
    </div>
  </div>
</body>
</html>`;
}

function buildText(data) {
  return [
    'NEW WEBSITE ENQUIRY — Freight Trans Logistics',
    '='.repeat(52),
    '',
    `Name:    ${data.firstName} ${data.lastName}`.trim(),
    `Email:   ${data.email}`,
    data.phone   ? `Phone:   ${data.phone}`   : null,
    data.company ? `Company: ${data.company}` : null,
    data.service ? `Service: ${data.service}` : null,
    '',
    'Message:',
    '-'.repeat(40),
    data.message,
    '-'.repeat(40),
    '',
    `Received: ${new Date().toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg' })} SAST`,
  ]
    .filter(l => l !== null)
    .join('\n');
}

// ── auto-reply HTML ───────────────────────────────────────────────────────────

function buildAutoReplyHtml(firstName) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width"/></head>
<body style="margin:0;padding:0;background:#F6F7F9;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="max-width:580px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.09);">
    <div style="background:#0F1A26;padding:32px 40px;">
      <div style="color:#fff;font-size:1rem;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">Freight Trans Logistics</div>
      <div style="color:#E8A020;font-size:0.65rem;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;">(PTY) LTD</div>
    </div>
    <div style="padding:36px 40px;">
      <h2 style="font-size:1.4rem;color:#1A2636;margin:0 0 16px;font-weight:800;">Thanks for getting in touch, ${firstName}!</h2>
      <p style="color:#475569;line-height:1.78;margin:0 0 16px;">We've received your enquiry and one of our logistics consultants will get back to you <strong>as soon as possible</strong>.</p>
      <p style="color:#475569;line-height:1.78;margin:0 0 28px;">If you have an urgent requirement, please don't hesitate to reach us directly:</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <a href="tel:0860018017" style="display:inline-block;background:#C0272D;color:#fff;padding:12px 24px;border-radius:8px;font-weight:700;font-size:0.85rem;letter-spacing:0.06em;text-decoration:none;text-transform:uppercase;">📞 086 001 8017</a>
        <a href="https://wa.me/27664784067" style="display:inline-block;background:#25D366;color:#fff;padding:12px 24px;border-radius:8px;font-weight:700;font-size:0.85rem;letter-spacing:0.06em;text-decoration:none;text-transform:uppercase;">💬 WhatsApp Us</a>
      </div>
    </div>
    <div style="background:#F6F7F9;padding:20px 40px;border-top:1px solid #E4E7EB;">
      <p style="margin:0;font-size:0.78rem;color:#94A3B8;">Freight Trans Logistics (PTY) LTD &nbsp;|&nbsp; Sandton &amp; Mt Edgecombe &nbsp;|&nbsp; operations@freighttrans.co.za</p>
    </div>
  </div>
</body>
</html>`;
}

// ── handler ───────────────────────────────────────────────────────────────────

module.exports = async function handler(req, res) {
  // Only allow this endpoint to be called from our own site.
  // ALLOWED_ORIGIN accepts a comma-separated list and overrides the defaults
  // below; set it in the Vercel dashboard if the domain ever changes.
  const allowedOrigins = (process.env.ALLOWED_ORIGIN
    ? process.env.ALLOWED_ORIGIN.split(',')
    : [
        'https://freighttranslogistics.co.za',
        'https://www.freighttranslogistics.co.za',
      ]
  ).map(o => o.trim()).filter(Boolean);

  const origin = req.headers.origin;

  // Whichever of apex/www the site ends up served from will match, and Vercel
  // preview deployments (*.vercel.app) are allowed so the form is testable
  // before the domain is pointed.
  const isAllowed = !!origin && (
    allowedOrigins.includes(origin) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)
  );

  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  // ── Parse & validate ──────────────────────────────────────────────────────
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const data = {
    firstName: sanitise(body.firstName, 80),
    lastName:  sanitise(body.lastName,  80),
    email:     sanitise(body.email,     120),
    phone:     sanitise(body.phone,     40),
    company:   sanitise(body.company,   120),
    service:   SERVICE_LABELS[sanitise(body.service, 80)] || sanitise(body.service, 80),
    message:   sanitise(body.message,   2000),
  };

  // Honeypot — a real person never fills in the hidden "website" field.
  // Return 200 so bots can't tell they were rejected.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return res.status(200).json({ ok: true });
  }

  if (!data.firstName || !data.email || !data.message) {
    return res.status(400).json({ ok: false, error: 'Missing required fields: firstName, email, message' });
  }

  const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRx.test(data.email)) {
    return res.status(400).json({ ok: false, error: 'Invalid email address' });
  }

  // ── SMTP config from env ──────────────────────────────────────────────────
  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    MAIL_TO   = 'operations@freighttrans.co.za',
    MAIL_FROM = '"FTL Website" <noreply@freighttrans.co.za>',
  } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.error('Missing SMTP environment variables');
    return res.status(500).json({ ok: false, error: 'Mail service not configured' });
  }

  const transporter = nodemailer.createTransport({
    host:   SMTP_HOST,
    port:   parseInt(SMTP_PORT || '465', 10),
    secure: SMTP_SECURE !== 'false',          // true for 465, false for 587
    auth:   { user: SMTP_USER, pass: SMTP_PASS },
    // Certificate verification stays ON. Only set SMTP_ALLOW_SELF_SIGNED=true
    // if your mail host genuinely uses a self-signed certificate.
    tls:    { rejectUnauthorized: process.env.SMTP_ALLOW_SELF_SIGNED !== 'true' },
  });

  // ── Send notification to FTL ──────────────────────────────────────────────
  try {
    await transporter.sendMail({
      from:     MAIL_FROM,
      to:       MAIL_TO,
      replyTo:  `${data.firstName} ${data.lastName} <${data.email}>`.trim(),
      subject:  `New Enquiry — ${data.firstName} ${data.lastName} (${data.service || 'General'})`,
      html:     buildHtml(data),
      text:     buildText(data),
    });

    // ── Auto-reply to sender ────────────────────────────────────────────────
    try {
      await transporter.sendMail({
        from:    MAIL_FROM,
        to:      `${data.firstName} ${data.lastName} <${data.email}>`.trim(),
        subject: `We've received your enquiry — Freight Trans Logistics`,
        html:    buildAutoReplyHtml(data.firstName),
        text:    `Hi ${data.firstName},\n\nThank you for contacting Freight Trans Logistics. We'll get back to you as soon as possible.\n\nUrgent? Call us: 086 001 8017 or WhatsApp: +27 66 478 4067\n\nBest regards,\nFreight Trans Logistics (PTY) LTD`,
      });
    } catch (autoReplyErr) {
      // Auto-reply failure is non-fatal — log but don't fail the request
      console.warn('Auto-reply failed:', autoReplyErr.message);
    }

    return res.status(200).json({ ok: true });

  } catch (err) {
    console.error('Mail send error:', err);
    return res.status(500).json({ ok: false, error: 'Failed to send email' });
  }
};
