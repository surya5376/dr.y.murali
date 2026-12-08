/** /llms.txt: plain-text summary for AI assistants. Confirmed facts and published pages only. */
import type { APIRoute } from 'astro';
import { site } from '@/data/site';
import { addressLines } from '@/lib/contact';
import { getConditions, getPublishedPosts } from '@/lib/content';
import { has } from '@/lib/pending';

export const GET: APIRoute = async () => {
  const { brand, clinic, doctor, seo } = site;
  const conditions = (await getConditions()).filter((c) => c.published);
  const posts = await getPublishedPosts();
  const link = (label: string, path: string, note: string) => `- [${label}](${new URL(path, site.url).href}): ${note}`;
  const fact = (label: string, value: unknown, text = String(value)) => (has(value) ? [`- ${label}: ${text}`] : []);

  const lines = [
    `# ${brand}`,
    '',
    `> ${seo.defaultDescription}`,
    '',
    ...fact('Doctor', doctor.displayName, `${doctor.displayName}, ${doctor.role} (${doctor.qualifications.map((q) => q.degree).join(', ')})`),
    ...fact('Address', clinic.address.building, addressLines().join(', ')),
    ...fact('Phone', clinic.phone),
    ...fact('Email', clinic.email),
    ...fact('Languages', doctor.languages, doctor.languages.join(', ')),
    '- Emergency: 108',
    '',
    '## Pages',
    '',
    link('Home', '/', 'overview, common questions and appointment requests'),
    link('About', '/about', `profile of ${doctor.displayName}`),
    link('Services', '/services', 'consultations and lung tests'),
    link('Contact', '/contact', 'directions, phone, WhatsApp and appointment requests'),
    link('Privacy', '/privacy', 'how personal information is handled'),
    link('Disclaimer', '/disclaimer', 'limits of the information on this website'),
    ...(conditions.length ? ['', '## Conditions', '', ...conditions.map(({ entry }) => link(entry.data.name, `/conditions/${entry.id}`, entry.data.summary))] : []),
    ...(posts.length ? ['', '## Articles', '', ...posts.map((p) => link(p.data.title, `/blog/${p.id}`, p.data.description))] : []),
    '',
    '## Disclaimer',
    '',
    'Content is for general education and does not replace a consultation with a qualified doctor. For emergencies in India, call 108 or go to the nearest emergency department.',
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
