/**
 * Booking rules shared by the form (BookingForm.astro) and the API
 * (src/pages/api/book.ts), so both always accept the same values.
 */

/** "Main concern" options. The first six match the condition names in src/content/conditions. */
export const CONCERNS = [
  'Asthma',
  'COPD',
  'Sleep apnea',
  'Tuberculosis',
  'Lung infections',
  'Breathlessness',
  'Long-lasting cough',
  'Abnormal chest X-ray or CT',
  'Something else',
] as const;

export const TIMES = ['Morning', 'Afternoon', 'Evening', 'Any time'] as const;

/**
 * Indian mobile number, optional +91. Also used as the input's `pattern`, which
 * browsers compile with the `v` flag: a hyphen inside [] must stay escaped.
 */
export const PHONE_PATTERN = String.raw`(\+?91[\s\-]?)?[6-9]\d{4}[\s\-]?\d{5}`;
export const PHONE_REGEX = new RegExp(`^${PHONE_PATTERN}$`);

export const LIMITS = {
  name: 80,
  phone: 20,
  /** Largest accepted request body. */
  bodyBytes: 10 * 1024,
  /** Submissions faster than this are treated as bots. */
  minFillMs: 2500,
  /** Requests per IP address in each window. */
  rateMax: 5,
  rateWindowMs: 10 * 60 * 1000,
} as const;
