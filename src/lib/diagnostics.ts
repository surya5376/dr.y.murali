import { site } from '@/data/site';
import { REVIEW_MODE } from '@/lib/env';

/** Confirmed diagnostics always; unconfirmed ones only in review mode. */
export const visibleDiagnostics = () => site.diagnostics.filter((d) => d.confirmed || REVIEW_MODE);
export const diagnosticById = (id: string) => site.diagnostics.find((d) => d.id === id);
