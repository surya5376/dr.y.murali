import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LIMITS } from '@/lib/booking';
import { ALL, POST } from '@/pages/api/book';

const URL_ = 'https://urlungdoctor.in/api/book';
const valid = { name: 'Asha <b>Rao</b>', phone: '+91 98765 43210', concern: 'Asthma', preferredTime: 'Morning', consent: 'yes' };

let ip = 0;
const resend = vi.fn<typeof fetch>();
const log = vi.spyOn(console, 'error').mockImplementation(() => {});

type Options = { headers?: Record<string, string>; ip?: string; json?: boolean };
function send(fields: Record<string, string>, { headers = {}, ip: address = `10.0.0.${++ip}`, json = true }: Options = {}) {
  const request = new Request(URL_, {
    method: 'POST',
    body: new URLSearchParams(fields),
    headers: { origin: 'https://urlungdoctor.in', ...(json ? { accept: 'application/json' } : {}), ...headers },
  });
  return POST({ request, clientAddress: address } as Parameters<typeof POST>[0]) as Promise<Response>;
}
const without = (key: keyof typeof valid) => Object.fromEntries(Object.entries(valid).filter(([k]) => k !== key));

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 'test-key');
  vi.stubEnv('BOOKING_EMAIL_TO', 'a@example.com, b@example.com');
  vi.stubEnv('BOOKING_EMAIL_FROM', 'Test <t@example.com>');
  vi.stubGlobal('fetch', resend);
  resend.mockReset().mockImplementation(async () => new Response('{}'));
  log.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('emails a valid request', async () => {
  const res = await send(valid);
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(resend).toHaveBeenCalledOnce();
  const email = JSON.parse(String(resend.mock.calls[0][1]?.body));
  expect(email.to).toEqual(['a@example.com', 'b@example.com']);
  expect(email.html).toContain('Asha &lt;b&gt;Rao&lt;/b&gt;');
  expect(email.text).toContain('Mobile: +91 98765 43210');
});

it('accepts multipart bodies, as sent by the form script', async () => {
  const body = new FormData();
  for (const [k, v] of Object.entries(valid)) body.set(k, v);
  const request = new Request(URL_, { method: 'POST', body, headers: { origin: 'https://urlungdoctor.in', accept: 'application/json' } });
  const res = (await POST({ request, clientAddress: '10.1.0.1' } as Parameters<typeof POST>[0])) as Response;
  expect(res.status).toBe(200);
  expect(resend).toHaveBeenCalledOnce();
});

it('redirects to /thanks without JavaScript', async () => {
  const res = await send(valid, { json: false });
  expect(res.status).toBe(303);
  expect(res.headers.get('location')).toBe('/thanks');
  expect(res.headers.get('cache-control')).toBe('no-store');
});

it('shows an error page with the emergency number without JavaScript', async () => {
  const res = await send(without('name'), { json: false });
  expect(res.status).toBe(422);
  expect(await res.text()).toContain('call 108');
});

it.each(['name', 'phone', 'concern', 'preferredTime', 'consent'] as const)('rejects a missing %s', async (key) => {
  expect((await send(without(key))).status).toBe(422);
  expect(resend).not.toHaveBeenCalled();
});

it.each([
  ['phone', '12345'],
  ['phone', '1876543210'],
  ['concern', 'Buy cheap pills'],
  ['preferredTime', 'Midnight'],
  ['consent', 'no'],
])('rejects %s = %s', async (key, value) => {
  expect((await send({ ...valid, [key]: value })).status).toBe(422);
  expect(resend).not.toHaveBeenCalled();
});

it('pretends success when the honeypot is filled', async () => {
  const res = await send({ ...valid, website: 'https://spam.example' });
  expect(res.status).toBe(200);
  expect(resend).not.toHaveBeenCalled();
});

it.each([
  ['too fast', () => String(Date.now() - 500)],
  ['in the future', () => String(Date.now() + 60_000)],
  ['not a number', () => 'abc'],
  ['negative', () => '-5'],
])('pretends success when startedAt is %s', async (_, startedAt) => {
  const res = await send({ ...valid, startedAt: startedAt() });
  expect(await res.json()).toEqual({ ok: true });
  expect(resend).not.toHaveBeenCalled();
});

it('accepts an empty startedAt (no JavaScript) and a plausible one', async () => {
  await send({ ...valid, startedAt: '', sentAt: '' });
  await send({ ...valid, startedAt: String(Date.now() - 10_000) });
  expect(resend).toHaveBeenCalledTimes(2);
});

it('does not drop requests from a device whose clock is wrong', async () => {
  const ahead = Date.now() + 3_600_000;
  await send({ ...valid, startedAt: String(ahead), sentAt: String(ahead + 20_000) });
  expect(resend).toHaveBeenCalledOnce();
});

it.each(['https://evil.example', 'null', 'http://urlungdoctor.in.evil.example'])('rejects Origin %s', async (origin) => {
  expect((await send(valid, { headers: { origin } })).status).toBe(403);
  expect(resend).not.toHaveBeenCalled();
});

it('rejects a missing Origin', async () => {
  const request = new Request(URL_, { method: 'POST', body: new URLSearchParams(valid) });
  expect(((await POST({ request } as Parameters<typeof POST>[0])) as Response).status).toBe(403);
});

it('rejects oversized bodies, with or without Content-Length', async () => {
  const big = { ...valid, name: 'x'.repeat(LIMITS.bodyBytes) };
  expect((await send(big)).status).toBe(413);
  expect((await send(valid, { headers: { 'content-length': String(LIMITS.bodyBytes + 1) } })).status).toBe(413);
  expect(resend).not.toHaveBeenCalled();
});

it('rejects bodies that are not forms', async () => {
  expect((await send(valid, { headers: { 'content-type': 'application/json' } })).status).toBe(400);
});

it('returns 503 when email is not configured', async () => {
  vi.stubEnv('RESEND_API_KEY', '');
  expect((await send(valid)).status).toBe(503);
  expect(resend).not.toHaveBeenCalled();
});

it('returns 502 when Resend fails, and logs the status only', async () => {
  resend.mockImplementation(async () => new Response('invalid recipient 98765 43210', { status: 422 }));
  expect((await send(valid)).status).toBe(502);
  resend.mockRejectedValue(new Error('network: Asha'));
  expect((await send(valid)).status).toBe(502);
  expect(log.mock.calls).toEqual([
    ['[book] Resend failed with status', 422],
    ['[book] Resend failed with status', 0],
  ]);
});

it('limits each address, then lets it through after the window', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const from = { ip: '10.9.9.9' };
  for (let i = 0; i < LIMITS.rateMax; i++) expect((await send(valid, from)).status).toBe(200);
  const blocked = await send(valid, from);
  expect(blocked.status).toBe(429);
  expect(blocked.headers.get('retry-after')).toBe('600');
  expect((await send(valid, { ip: '10.9.9.8' })).status).toBe(200);
  vi.advanceTimersByTime(LIMITS.rateWindowMs + 1);
  expect((await send(valid, from)).status).toBe(200);
});

it('does not count invalid attempts towards the limit', async () => {
  const from = { ip: '10.9.9.7' };
  for (let i = 0; i < LIMITS.rateMax + 1; i++) await send(without('name'), from);
  expect((await send(valid, from)).status).toBe(200);
});

it('only allows POST', async () => {
  const res = (await ALL({} as Parameters<typeof ALL>[0])) as Response;
  expect(res.status).toBe(405);
  expect(res.headers.get('allow')).toBe('POST');
});
