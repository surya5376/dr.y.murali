/**
 * Small progressive enhancements shared by every page (~1.5 KB gzipped).
 * Everything here is optional: the site is fully readable without it.
 */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* Analytics events: <a data-track="call_click"> */
type Win = Window & { plausible?: (e: string, o?: object) => void; gtag?: (...a: unknown[]) => void };
export function track(event: string, props?: Record<string, string>) {
  const w = window as Win;
  w.plausible?.(event, props ? { props } : undefined);
  w.gtag?.('event', event, props);
}
document.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-track]');
  if (el?.dataset.track) track(el.dataset.track, { path: location.pathname });
});

/* Section reveals: once per element */
const reveals = document.querySelectorAll<HTMLElement>('.reveal');
if (reduceMotion || !('IntersectionObserver' in window)) {
  reveals.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  reveals.forEach((el) => io.observe(el));
}

/* Header compaction fallback where scroll-driven animations are unsupported */
if (!CSS.supports('animation-timeline: scroll()')) {
  const header = document.querySelector('[data-header]');
  let ticking = false;
  const update = () => {
    header?.classList.toggle('is-compact', scrollY > 80);
    ticking = false;
  };
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}

/* Mobile menu: the popover works without JS; this mirrors its state on the button */
const menuButton = document.querySelector('[data-menu-open]');
menuButton?.setAttribute('aria-expanded', 'false');
document.getElementById('site-menu')?.addEventListener('toggle', (e) =>
  menuButton?.setAttribute('aria-expanded', String((e as ToggleEvent).newState === 'open')),
);

/* Close the mobile menu when one of its links is followed */
document.querySelectorAll<HTMLAnchorElement>('[popover] a').forEach((a) =>
  a.addEventListener('click', () => (a.closest('[popover]') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.()),
);

/* Card cursor highlight: desktop pointers only */
if (finePointer && !reduceMotion) {
  document.addEventListener('pointermove', (e) => {
    const card = (e.target as Element).closest<HTMLElement>('.card-glow');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
}

/* Lazy map: inject the iframe only when its frame scrolls into view */
document.querySelectorAll<HTMLElement>('[data-lazy-map]').forEach((frame) => {
  const load = () => {
    if (frame.querySelector('iframe')) return;
    const iframe = document.createElement('iframe');
    iframe.src = frame.dataset.lazyMap!;
    iframe.title = frame.dataset.title ?? 'Map';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.setAttribute('allowfullscreen', '');
    frame.appendChild(iframe);
    frame.classList.add('is-loaded');
  };
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { load(); io.disconnect(); }
  }, { rootMargin: '200px' });
  io.observe(frame);
  frame.querySelector('button')?.addEventListener('click', load);
});

/* Story rail (homepage): show after the hero, highlight the chapter in view */
const rail = document.querySelector<HTMLElement>('[data-story-rail]');
if (rail) {
  const links = new Map(
    [...rail.querySelectorAll<HTMLAnchorElement>('[data-rail-link]')].map((a) => [a.dataset.railLink!, a]),
  );
  const setCurrent = (id: string) => {
    links.forEach((a, key) => (key === id ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
  };
  // A chapter is "current" when it crosses the middle band of the viewport.
  const chapterIo = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && links.has(e.target.id)) setCurrent(e.target.id);
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll<HTMLElement>('[data-chapter]').forEach((s) => chapterIo.observe(s));

  const hero = document.querySelector('.hero');
  if (hero) {
    new IntersectionObserver(([e]) => rail.classList.toggle('is-visible', !e.isIntersecting), { rootMargin: '-50% 0px 0px 0px' }).observe(hero);
  } else {
    rail.classList.add('is-visible');
  }
}
