/**
 * POST /api/book: booking request → email to the clinic via Resend.
 * Runs as a Vercel serverless function (the rest of the site is static).
 *
 * Env (Vercel → Settings → Environment Variables):
 *   RESEND_API_KEY      API key from resend.com
 *   BOOKING_EMAIL_TO    clinic inbox that receives requests
 *   BOOKING_EMAIL_FROM  verified sender, e.g. "UrLungDoctor <bookings@urlungdoctor.in>"
 *
 * Logs contain status codes only, never patient details.
 */
import type { APIRoute } from 'astro';
import { CONCERNS, LIMITS, PHONE_REGEX, TIMES } from '@/lib/booking';

export const prerender = false;

const clean = (v: FormDataEntryValue | null, max = 200) =>
  String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const isOneOf = (list: readonly string[], value: string) => list.includes(value);

/** Browsers send Origin with every POST, so a missing one is not our form. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  return origin !== null && URL.canParse(origin) && new URL(origin).host === new URL(request.url).host;
}

/** Reads the body, or returns null once it passes `max` bytes (Content-Length may be absent or wrong). */
async function readBody(request: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(request.headers.get('content-length')) > max) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (let r = await reader.read(); !r.done; r = await reader.read()) {
      size += r.value.byteLength;
      if (size > max) {
        await reader.cancel();
        return null;
      }
      chunks.push(r.value);
    }
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    body.set(c, offset);
    offset += c.byteLength;
  }
  return body;
}

/**
 * `startedAt` is set by the form's script, so it is empty without JavaScript.
 * When present it must be a real past time at least minFillMs before `sentAt`.
 * Both come from the visitor's clock, so a wrong device clock cannot cause a
 * real request to be dropped; without `sentAt` the server clock is used.
 */
function isTooFast(form: FormData): boolean {
  const raw = clean(form.get('startedAt'));
  if (!raw) return false;
  const startedAt = Number(raw);
  const now = Number(clean(form.get('sentAt'))) || Date.now();
  return !Number.isFinite(startedAt) || startedAt <= 0 || now - startedAt < LIMITS.minFillMs;
}

/**
 * Best-effort limit: each serverless instance has its own memory. The Vercel
 * Firewall rule described in README.md is the real limit.
 */
const sends = new Map<string, number[]>();
function isRateLimited(ip: string): boolean {
  const since = Date.now() - LIMITS.rateWindowMs;
  for (const [key, times] of sends) if (times[times.length - 1] <= since) sends.delete(key);
  const recent = (sends.get(ip) ?? []).filter((t) => t > since);
  if (recent.length >= LIMITS.rateMax) return true;
  sends.set(ip, [...recent, Date.now()]);
  return false;
}

export const POST: APIRoute = async (context) => {
  const { request } = context;
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const reply = (status: number, body: { ok: boolean; error?: string }, extra: Record<string, string> = {}) => {
    const headers = { 'Cache-Control': 'no-store', ...extra };
    if (wantsJson) return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });
    if (body.ok) return new Response(null, { status: 303, headers: { ...headers, Location: '/thanks' } });
    return new Response(
      `<!doctype html><html lang="en-IN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Request not sent</title><body style="font-family:system-ui;max-width:36rem;margin:4rem auto;padding:0 1rem;line-height:1.6"><h1>Request not sent</h1><p>${escapeHtml(body.error ?? 'Something went wrong.')}</p><p><a href="/contact#book">Go back to the form</a></p><p>For emergencies, call 108 or go to the nearest emergency department.</p></body></html>`,
      { status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } },
    );
  };

  if (!isSameOrigin(request)) return reply(403, { ok: false, error: 'Please use the form on our website.' });

  let form: FormData;
  try {
    const body = await readBody(request, LIMITS.bodyBytes);
    if (!body) return reply(413, { ok: false, error: 'The request is too large.' });
    form = await new Response(body, { headers: { 'Content-Type': request.headers.get('content-type') ?? '' } }).formData();
  } catch {
    return reply(400, { ok: false, error: 'Invalid form submission.' });
  }

  // Spam protection: honeypot filled, or submitted implausibly fast. Pretend success.
  if (clean(form.get('website')) || isTooFast(form)) return reply(200, { ok: true });

  const data = {
    name: clean(form.get('name'), LIMITS.name),
    phone: clean(form.get('phone')),
    concern: clean(form.get('concern')),
    preferredTime: clean(form.get('preferredTime')),
    consent: form.get('consent') === 'yes',
  };

  if (
    !data.name ||
    data.phone.length > LIMITS.phone ||
    !PHONE_REGEX.test(data.phone) ||
    !isOneOf(CONCERNS, data.concern) ||
    !isOneOf(TIMES, data.preferredTime)
  ) {
    return reply(422, { ok: false, error: 'Please fill in your name, a valid mobile number, your concern and a preferred time.' });
  }
  if (!data.consent) {
    return reply(422, { ok: false, error: 'Please give consent so the clinic can contact you.' });
  }

  const { RESEND_API_KEY, BOOKING_EMAIL_TO, BOOKING_EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !BOOKING_EMAIL_TO || !BOOKING_EMAIL_FROM) {
    console.error('[book] Email is not configured: set RESEND_API_KEY, BOOKING_EMAIL_TO, BOOKING_EMAIL_FROM');
    return reply(503, { ok: false, error: 'Online booking is not available right now. Please call or WhatsApp the clinic.' });
  }

  // Only complete requests count, so correcting a mistake never locks anyone out.
  let ip = 'unknown';
  try {
    ip = context.clientAddress;
  } catch {
    // The adapter throws when no address is available.
  }
  if (isRateLimited(ip)) {
    return reply(
      429,
      { ok: false, error: 'Too many requests from this connection. Please call or WhatsApp the clinic.' },
      { 'Retry-After': String(LIMITS.rateWindowMs / 1000) },
    );
  }

  const submitted = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  const rows: [string, string][] = [
    ['Name', data.name],
    ['Mobile', data.phone],
    ['Concern', data.concern],
    ['Preferred time', data.preferredTime],
    ['Consent to contact', 'Yes'],
    ['Submitted', `${submitted} IST`],
  ];
  const html = `<h2 style="font-family:Georgia,serif;color:#0F3D3E">New appointment request</h2>
<table cellpadding="6" style="border-collapse:collapse;font-family:system-ui,sans-serif">${rows
    .map(([k, v]) => `<tr><td style="color:#48524f">${k}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`)
    .join('')}</table>
<p style="font-family:system-ui,sans-serif;color:#48524f">Please call or WhatsApp the patient to confirm a slot.</p>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n');

  // 0 = the request never reached Resend.
  const status = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: BOOKING_EMAIL_FROM,
      to: BOOKING_EMAIL_TO.split(',').map((s) => s.trim()),
      subject: `Appointment request: ${data.name} (${data.concern})`,
      html,
      text,
    }),
  }).then((res) => (res.ok ? 200 : res.status), () => 0);
  if (status !== 200) {
    console.error('[book] Resend failed with status', status);
    return reply(502, { ok: false, error: 'The request could not be sent. Please call or WhatsApp the clinic.' });
  }

  return reply(200, { ok: true });
};

export const ALL: APIRoute = () => new Response('Method not allowed', { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } });
