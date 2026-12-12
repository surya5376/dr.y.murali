/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  UrLungDoctor: every clinic fact lives in this file.
 *
 *  RULES
 *  • Never invent facts. Unknown values use a `TODO_…` string, `null`, or `[]`.
 *  • Anything still `TODO_…` / null / [] is hidden on the production site and
 *    shown as a dashed "content pending" chip in dev and preview builds.
 *  • Copy marked `draft: true` is wording proposed by the developer and must be
 *    approved by Dr. Murali. Run `npm run todos` for the full outstanding list.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type Hours = { days: string; open: string; close: string; note?: string };
/** `short` is the footer label; it falls back to `name`. */
export type Diagnostic = { id: string; name: string; short?: string; summary: string; confirmed: boolean };
export type GalleryPhoto = { file: string; alt: string; pending: boolean };

export const site = {
  brand: 'UrLungDoctor',
  url: 'https://urlungdoctor.in',
  locale: 'en-IN',
  /** Shown as a small notice bar. Set to null once the clinic is open. */
<<<<<<< HEAD
  announcement: null as string | null,
=======
  announcement: 'Consultations begin in December 2026.' as string | null,
  /** Last day to show the notice, 'YYYY-MM-DD' (India time). Builds after this day drop it and print a warning. */
  announcementUntil: null as string | null,

  seo: {
    /** Homepage and fallback meta description (120–165 characters). */
    defaultDescription:
      'Dr. Y. Murali, pulmonologist at Srikara Hospital, Madeenaguda, Hyderabad. Care for asthma, COPD, cough, sleep apnea and TB. Book a consultation online.',
  },
  /** Google Search Console: the `content` value of its HTML meta tag. Not needed if the domain is verified by DNS. */
  verification: { google: null as string | null },
  /** Areas patients usually come from (structured data only). */
  serviceAreas: ['Madeenaguda', 'Miyapur', 'Chanda Nagar', 'Hitec City', 'Gachibowli', 'Hyderabad'],
>>>>>>> 3aafbe5e0b7a03325f73b5c637d6d03c8ebd0d8e

  doctor: {
    displayName: 'Dr. Y. Murali',
    /** The brief also mentions "Yelchuri Murali". Confirm the exact spelling, then set it here. */
    fullName: 'TODO_FULL_NAME',
    role: 'Consultant Pulmonologist',
    specialty: 'Pulmonology',
    specialtyLine: 'Pulmonologist & Respiratory Specialist',
    department: 'Department of Pulmonology & Respiratory Medicine',
    /** Confirm exact degree titles as printed on certificates (e.g. "MD (Pulmonary Medicine)"). */
    qualifications: [
      { degree: 'MBBS', institution: 'TODO_MBBS_INSTITUTION', year: 'TODO_MBBS_YEAR' },
      { degree: 'MD Pulmonology', institution: 'TODO_MD_INSTITUTION', year: 'TODO_MD_YEAR' },
    ],
    /** Additional fellowships / certifications. Only add confirmed items. */
    additionalTraining: [] as string[],
    registration: {
      council: 'TODO_MEDICAL_COUNCIL', // e.g. Telangana State Medical Council (confirm)
      number: 'TODO_REGISTRATION_NUMBER',
    },
    /** Number of years in practice. Leave null unless the doctor provides it. */
    yearsOfPractice: null as number | null,
    /** Consultation languages. */
    languages: ['Telugu', 'English', 'Hindi'] as string[],
    /** Previous positions, only confirmed ones: { role, place, years } */
    experience: [] as { role: string; place: string; years?: string }[],
    /** Short philosophy, three lines. Approved. */
    philosophy: {
      draft: false,
      lines: [
        'Listen first, and explain what your lungs are doing in plain words.',
        'Order tests only when they will change the plan.',
        'Leave every visit with a clear next step you understand.',
      ],
    },
    /** Profile paragraphs, shown on the homepage About section and /about. */
    bio: [
      'Practicing at Srikara Hospital in Mythri Nagar, Madeenaguda, Hyderabad. Dr. Y. Murali provides comprehensive clinical evaluation and continuous management for complex airway disorders, chronic cough, interstitial lung disease, and respiratory infections with an emphasis on physiological diagnostic precision and patient-centered communication.',
    ],
  },

  clinic: {
    name: 'UrLungDoctor',
    hospital: 'Srikara Hospital',
    address: {
      building: 'Srikara Hospital',
      street: '222, Mythri Nagar, Phase II',
      area: 'Hafeezpet',
      locality: 'Madeenaguda',
      city: 'Hyderabad',
      region: 'Telangana',
      postalCode: '500049',
      country: 'IN',
    },
    /** Exact coordinates of the hospital entrance, from Google Maps. */
    geo: { lat: null as number | null, lng: null as number | null },
    /** Use full international format, e.g. '+91 98xxx xxxxx' */
    phone: '+91 81792 93235',
    /** WhatsApp number in international format without + or spaces, e.g. '9198xxxxxxxx' */
    whatsapp: '918179293235',
    email: 'urlungdoctor@gmail.com',
    /** Consultation hours. Leave empty until confirmed. Example: { days: 'Mon–Sat', open: '10:00', close: '14:00' } */
    hours: [] as Hours[],
    acceptsAppointments: true,
    /** true only if walk-ins are accepted; null = unknown (hidden) */
    walkIns: null as boolean | null,
    /** Consultation fee. Leave TODO unless the doctor wants it published. */
    fee: 'TODO_FEE',
    mapQuery: 'Srikara Hospital, Mythri Nagar, Madeenaguda, Hyderabad',
    /** Short landmark / parking note for /contact. */
    directionsNote: 'TODO_DIRECTIONS_NOTE',
  },

  hero: {
    draft: false,
    eyebrow: 'Pulmonologist · Madeenaguda, Hyderabad',
    /** Each array item renders as one masked line in the hero. */
    headline: ['Every breath', 'tells a story.', 'Let’s listen to yours.'],
    subhead:
      'A cough that won’t settle. Stairs that feel steeper than before. Nights without real rest. Dr. Y. Murali helps you understand what your lungs are telling you, and what to do next.',
  },

  /**
   * Homepage story: each section is a chapter of the patient's journey, told in
   * the patient's voice. Approved copy.
   * Symptom items link to a published article (`href`) or a condition page (`condition`).
   */
  story: {
    draft: false,
    /** Short labels for the chapter rail on wide screens. Keys match section ids. */
    rail: [
      { id: 'symptoms', label: 'Your symptoms' },
      { id: 'about', label: 'Meet your doctor' },
      { id: 'visit', label: 'Your visit' },
      { id: 'conditions', label: 'Finding the cause' },
      { id: 'why', label: 'Our promise' },
      { id: 'faq', label: 'Your questions' },
      { id: 'book', label: 'First step' },
      { id: 'location', label: 'Finding us' },
    ],
    chapters: {
      symptoms: {
        eyebrow: 'Where it begins',
        title: 'Does any of this sound familiar?',
        lead: 'Most people come to see us after living with a symptom for weeks, hoping it would pass on its own. These are the words we hear most often.',
      },
      about: {
        eyebrow: 'Meet your doctor',
        lead: 'The first thing you need is someone who listens properly, and then explains clearly.',
      },
      visit: {
        eyebrow: 'Your first visit',
        title: 'What happens when you walk in',
        lead: 'No rush and no surprises. Here is your visit, step by step, from the first call to a clear plan.',
      },
      conditions: {
        eyebrow: 'Finding the cause',
        title: 'Putting a name to what you feel',
        lead: 'Breathing symptoms usually point to one of a few common conditions. Understanding yours is the first step to feeling better.',
      },
      why: {
        eyebrow: 'Our promise',
        title: 'What you can count on, every visit',
        lead: 'Feeling unwell is stressful enough. These are the things we make sure of, every time.',
      },
      faq: {
        eyebrow: 'Your questions',
        title: 'Questions patients often ask',
        lead: 'If you are still unsure, you are not alone. Here are honest answers to the questions we hear most.',
      },
      book: {
        eyebrow: 'Take the first step',
        title: 'Ready to breathe easier?',
        lead: 'Send a request and the clinic will call you to confirm a time. Or reach us directly, whichever feels easier.',
      },
      location: {
        eyebrow: 'Finding us',
        lead: 'When you are ready, here is where to find us and how to get in touch.',
      },
    },
    symptoms: [
      {
        icon: 'wind',
        quote: 'My cough just won’t go away.',
        body: 'A cough that lasts more than three weeks deserves a check, even if you otherwise feel well.',
        href: '/blog/cough-longer-than-three-weeks',
      },
      {
        icon: 'activity',
        quote: 'I get out of breath on the stairs.',
        body: 'Breathlessness that is new, or slowly getting worse, has a cause worth finding.',
        condition: 'breathlessness',
      },
      {
        icon: 'heart-pulse',
        quote: 'My chest feels tight and I wheeze at night.',
        body: 'Wheezing and chest tightness that come and go can be signs of asthma, which can usually be well controlled.',
        condition: 'asthma',
      },
      {
        icon: 'moon',
        quote: 'I snore loudly and wake up exhausted.',
        body: 'Loud snoring with daytime sleepiness can point to sleep apnea, which affects both sleep and health.',
        href: '/blog/snoring-and-sleep-apnea',
      },
      {
        icon: 'shield-plus',
        quote: 'I’ve smoked for years and my breath is getting shorter.',
        body: 'Long-term smoke or dust exposure can slowly narrow the airways. Breathing tests show how your lungs are coping.',
        condition: 'copd',
      },
      {
        icon: 'thermometer',
        quote: 'My chest infections keep coming back.',
        body: 'Repeated infections can be a sign of an underlying lung problem that needs a closer look.',
        condition: 'lung-infections',
      },
    ],
    /** Closing line under the symptoms, leading into the next chapter. */
    bridge: 'Recognise yourself here? You don’t have to wait for it to get worse.',
  },

  /** Six condition pages. Content lives in src/content/conditions/<slug>.md */
  conditionOrder: ['asthma', 'copd', 'sleep-apnea', 'tuberculosis', 'lung-infections', 'breathlessness'],

  /** Diagnostics and procedures. Only items with confirmed: true appear on the production site. */
  diagnostics: [
    {
      id: 'pft',
      name: 'Pulmonary function tests (PFT) and spirometry',
      short: 'Lung Function Tests (PFT)',
      summary: 'Breathing tests that measure how much air your lungs hold and how quickly you can move it.',
      confirmed: true,
    },
    {
      id: 'xray',
      name: 'Chest X-ray review',
      short: 'Chest X-ray Review',
      summary: 'Careful review of new or previous chest X-rays, explained alongside your symptoms.',
      confirmed: true,
    },
    {
      id: 'sleep-study',
      name: 'Sleep study (polysomnography)',
      short: 'Sleep Study',
      summary: 'Overnight monitoring of breathing and oxygen levels for suspected sleep apnea.',
      confirmed: true,
    },
    {
      id: 'bronchoscopy',
      name: 'Bronchoscopy',
      short: 'Bronchoscopy',
      summary: 'A thin camera examination of the airways, used for selected diagnoses.',
      confirmed: true,
    },
    {
      id: 'ct-review',
      name: 'CT chest review',
      short: 'CT Chest Review',
      summary: 'Interpretation of CT scans of the chest in the context of your history.',
      confirmed: true,
    },
    {
      id: 'abg',
      name: 'Pulse oximetry and arterial blood gas',
      short: 'Pulse Oximetry & ABG',
      summary: 'Measuring oxygen and carbon dioxide levels in the blood.',
      confirmed: true,
    },
    {
      id: 'inhaler-technique',
      name: 'Inhaler technique review',
      short: 'Inhaler Technique Review',
      summary: 'Checking and correcting how inhalers are used, so each dose reaches the lungs.',
      confirmed: true,
    },
  ] as Diagnostic[],

  /** "How a visit works". Approved copy. */
  visitSteps: {
    draft: false,
    steps: [
      {
        title: 'Book',
        body: 'Request a time online, on WhatsApp or by phone. The clinic confirms your slot.',
      },
      {
        title: 'Assessment',
        body: 'An unhurried history and examination. Bring previous reports, X-rays and your current medicines.',
      },
      {
        title: 'Tests if needed',
        body: 'Breathing tests or imaging only when they will help answer a specific question.',
      },
      {
        title: 'Clear plan',
        body: 'You leave knowing the likely diagnosis, the treatment, and when to follow up.',
      },
    ],
  },

  /** "Why this clinic". Approved copy. */
  pillars: {
    draft: false,
    items: [
      {
        title: 'Clear explanation',
        body: 'Your results and options are explained in plain language, with time for questions.',
      },
      {
        title: 'Timely care',
        body: 'Appointments are scheduled to keep waiting short, and follow-ups are planned in advance.',
      },
      {
        title: 'Honest pricing',
        body: 'Consultation and test charges are shared before anything is done.',
      },
    ],
  },

  /** Homepage FAQ (also emitted as FAQPage schema). Approved. */
  faq: {
    draft: false,
    items: [
      {
        q: 'When should I see a pulmonologist?',
        a: 'Consider seeing a lung specialist if you have a cough or breathlessness that is not settling, wheezing, chest tightness, loud snoring with daytime sleepiness, coughing up blood, or an abnormal chest X-ray. Your family doctor may also refer you for a specialist opinion.',
      },
      {
        q: 'My cough has lasted more than three weeks. Should I be concerned?',
        a: 'A cough lasting longer than three weeks should be checked by a doctor. Common causes include asthma, post-nasal drip, acid reflux and lingering infection, and in India tuberculosis must also be ruled out. Seek care sooner if you notice blood in sputum, weight loss, fever or night sweats.',
      },
      {
        q: 'What is the difference between asthma and COPD?',
        a: 'Both narrow the airways. Asthma often starts earlier in life, comes and goes with triggers, and usually improves well with treatment. COPD typically develops after years of exposure to smoke or dust and causes more persistent breathlessness. Breathing tests help tell them apart, and some people have features of both.',
      },
      {
        q: 'Do I need a sleep study?',
        a: 'A sleep study may be advised if you snore loudly, someone has noticed pauses in your breathing at night, or you feel very sleepy during the day despite enough sleep. The doctor will first assess your symptoms and decide whether a study is useful.',
      },
      {
        q: 'What should I bring to my first visit?',
        a: 'Bring previous prescriptions, a list of current medicines (including inhalers), any X-rays or CT scans with their reports, recent blood tests, and discharge summaries if you have been admitted before.',
      },
      {
        q: 'Do I need a referral to book?',
        a: 'No referral is needed. You can book directly. If another doctor has referred you, please bring their letter.',
      },
      {
        q: 'Is a breathing test (spirometry) painful?',
        a: 'No. You breathe into a mouthpiece, sometimes with a deep breath and a fast, hard blow out. It can be tiring for a moment but is not painful. You may be asked to pause some inhalers before the test.',
      },
    ],
  },

  /**
   * Photos. Drop real images into src/assets/photos/ using these filenames
   * (JPG or PNG, at least the listed size) and set pending: false.
   */
  photos: {
    portrait: { file: 'doctor-portrait.jpg', width: 1024, height: 1280, alt: 'Dr. Y. Murali, consultant pulmonologist, in a white coat with a stethoscope', pending: false },
    aboutPortrait: { file: 'doctor-at-desk.jpg', width: 880, height: 1100, alt: 'Portrait of Dr. Y. Murali at the clinic', pending: false },
  },
  gallery: [
    { file: 'clinic-1.jpg', alt: 'TODO_ALT_CLINIC_RECEPTION', pending: true },
    { file: 'clinic-2.jpg', alt: 'TODO_ALT_CONSULTATION_ROOM', pending: true },
    { file: 'clinic-3.jpg', alt: 'TODO_ALT_PFT_LAB', pending: true },
    { file: 'clinic-4.jpg', alt: 'TODO_ALT_HOSPITAL_ENTRANCE', pending: true },
    { file: 'clinic-5.jpg', alt: 'TODO_ALT_WAITING_AREA', pending: true },
  ] as GalleryPhoto[],

  /** Analytics: set ONE of these to enable. Events are already wired. */
  analytics: {
    plausibleDomain: null as string | null, // e.g. 'urlungdoctor.in'
    ga4Id: null as string | null, // e.g. 'G-XXXXXXXXXX'
  },

  /** Short line under the logo in the footer. */
  footerBlurb:
    'Consultations for lung and breathing conditions with Dr. Y. Murali, Consultant Pulmonologist at Srikara Hospital, Madeenaguda, Hyderabad.',

  /** Profile links. Each icon appears in the footer only once its URL is filled in. */
  social: {
    googleBusinessProfile: 'TODO_GBP_URL',
    facebook: null as string | null,
    instagram: 'https://www.instagram.com/urlungdoctor/' as string | null,
    youtube: null as string | null,
    x: null as string | null,
  },
} as const;

export type Site = typeof site;
