/**
 * POST /api/book: booking request → email to the clinic via Resend.
 * Runs as a Vercel serverless function (the rest of the site is static).
 *
 * Env (Vercel → Settings → Environment Variables):
 *   RESEND_API_KEY      API key from resend.com
 *   BOOKING_EMAIL_TO    clinic inbox that receives requests
 *   BOOKING_EMAIL_FROM  verified sender, e.g. "UrLungDoctor <bookings@urlungdoctor.in>"
 */
import type { APIRoute } from 'astro';

export const prerender = false;

const PHONE = /^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;
const MIN_FILL_MS = 2500;

const clean = (v: FormDataEntryValue | null, max = 200) =>
  String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const POST: APIRoute = async ({ request, redirect }) => {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const reply = (status: number, body: { ok: boolean; error?: string }) =>
    wantsJson
      ? new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
      : body.ok
        ? redirect('/thanks', 303)
        : new Response(
            `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Request not sent</title><body style="font-family:system-ui;max-width:36rem;margin:4rem auto;padding:0 1rem;line-height:1.6"><h1>Request not sent</h1><p>${escapeHtml(body.error ?? 'Something went wrong.')}</p><p><a href="/contact#book">Go back to the form</a></p><p>For emergencies, call 108 or go to the nearest emergency department.</p></body>`,
            { status, headers: { 'content-type': 'text/html; charset=utf-8' } },
          );

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(400, { ok: false, error: 'Invalid form submission.' });
  }

  // Spam protection: honeypot filled, or submitted implausibly fast. Pretend success.
  const startedAt = Number(form.get('startedAt'));
  if (clean(form.get('website')) || (startedAt && Date.now() - startedAt < MIN_FILL_MS)) {
    return reply(200, { ok: true });
  }

  const data = {
    name: clean(form.get('name'), 80),
    phone: clean(form.get('phone'), 20),
    concern: clean(form.get('concern'), 80),
    preferredTime: clean(form.get('preferredTime'), 40),
    consent: form.get('consent') === 'yes',
  };

  if (!data.name || !PHONE.test(data.phone) || !data.concern || !data.preferredTime) {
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

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: BOOKING_EMAIL_FROM,
        to: BOOKING_EMAIL_TO.split(',').map((s) => s.trim()),
        subject: `Appointment request: ${data.name} (${data.concern})`,
        html,
        text,
      }),
    });
    if (!res.ok) {
      console.error('[book] Resend error', res.status, await res.text());
      return reply(502, { ok: false, error: 'The request could not be sent. Please call or WhatsApp the clinic.' });
    }
  } catch (err) {
    console.error('[book] Network error', err);
    return reply(502, { ok: false, error: 'The request could not be sent. Please call or WhatsApp the clinic.' });
  }

  return reply(200, { ok: true });
};

export const ALL: APIRoute = () => new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
