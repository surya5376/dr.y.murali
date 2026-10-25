/**
 * Review mode: dev server, Vercel preview deploys, or SHOW_DRAFTS=true.
 * In review mode, draft medical content is rendered (with a banner) and
 * missing facts appear as "content pending" chips. Production hides both.
 */
export const REVIEW_MODE: boolean =
  import.meta.env.DEV ||
  process.env.VERCEL_ENV === 'preview' ||
  process.env.SHOW_DRAFTS === 'true';
