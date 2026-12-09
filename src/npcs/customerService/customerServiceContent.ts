/**
 * Customer-Service Agent Content
 *
 * Every agent here works for a corporation with more subsidiaries than the
 * snake has scales. The wise old snake once ate 999 apples in one sitting and
 * still could not consume this much corporate enthusiasm.
 */
import type { CustomerServiceAgent, CustomerServiceAgentType } from './customerServiceTypes.js';

export const CUSTOMER_SERVICE_AGENT_CATALOG: readonly CustomerServiceAgent[] = [
  {
    id: 'grocery-freshco-bradley',
    type: 'grocery',
    name: 'Associate Bradley (Badge #4471)',
    corporation: 'FreshCo GlobalMart Consortium',
    tagline: 'Serving 4.2 billion customers across 61,000 superstores. Not a family grocer.',
    portraitId: 'sage-2',
  },
  {
    id: 'grocery-hexmart-danielle',
    type: 'grocery',
    name: 'Loyalty Liaison Danielle (Badge #00002)',
    corporation: 'HexMart Consumer Brands Worldwide',
    tagline: 'A Hexagon Holdings company. Family owned? The family is a board of directors.',
    portraitId: 'sage-3',
  },
  {
    id: 'healthcare-aegis-chen',
    type: 'healthcare',
    name: 'Care Navigator Chen (Badge HC-88123)',
    corporation: 'Aegis Health Network, an OmniMed Holdings company',
    tagline: '9,400 clinics, one call center, zero minutes of actual care.',
    portraitId: 'sage-1',
  },
  {
    id: 'healthcare-meridian-okafor',
    type: 'healthcare',
    name: 'Patient Engagement Rep Okafor (Badge #MC-556)',
    corporation: 'Meridian Consolidated Care Systems PLC',
    tagline: ' publicly traded since 1987. Your visit is a touchpoint.',
    portraitId: 'sage-2',
  },
  {
    id: 'telecom-comcrest-brenda',
    type: 'telecom',
    name: 'Retention Specialist Brenda (Badge #CT-9)',
    corporation: 'ComCrest Telecom — "Connecting Billions, Billing Billions"',
    tagline: 'A Fortune 100 monopoly. Please hold. Please keep holding.',
    portraitId: 'sage-3',
  },
  {
    id: 'telecom-vortex-kai',
    type: 'telecom',
    name: 'Fiber Onboarding Agent Kai (Badge #VX-2210)',
    corporation: 'VortexCom Global Conglomerate',
    tagline: 'Parent company owns 14 other telecoms. None of them are your neighbor with the van.',
    portraitId: 'sage-1',
  },
  {
    id: 'banking-consolidated-prudence',
    type: 'banking',
    name: 'Relationship Ambassador Prudence (Badge #FB-1)',
    corporation: 'First Consolidated Sovereign Bank, Trust & Megacorp',
    tagline: 'Too big to fail. Old enough to remember cash. Kidding. There is no cash.',
    portraitId: 'sage-2',
  },
  {
    id: 'insurance-protectall-grigori',
    type: 'insurance',
    name: 'Claims Adjutant Grigori (Badge #PA-7734)',
    corporation: 'ProtectAll Mutual Worldwide Group',
    tagline: 'Premiums collected daily by a publicly traded mutual. Make it make sense.',
    portraitId: 'sage-3',
  },
  {
    id: 'airline-megasky-delancy',
    type: 'airline',
    name: 'Customer Care Delancy (Badge #SK-0451)',
    corporation: 'MegaSky Continental International Airways',
    tagline: 'Merged 214 times since 1999. Your mileage may or may not exist.',
    portraitId: 'sage-1',
  },
  {
    id: 'utilities-powergrid-walter',
    type: 'utilities',
    name: 'Service Rep Walter (Badge #PG-3300)',
    corporation: 'PowerGrid United Utility Holdings',
    tagline:
      'One grid, four billion customers, exactly one human on the line. That human is Walter.',
    portraitId: 'sage-2',
  },
];

const OPENING_LINES: Record<CustomerServiceAgentType, readonly string[]> = {
  grocery: [
    `Hi there! FreshCo GlobalMart Consortium at your service! Big corporate grocery, 61,000 stores — not one of those little mom & pop markets, we don't even know those. Do you have a quick moment?`,
    `Hello! HexMart Consumer Brands Worldwide! We're a Fortune 50 superstore family — well, a board of directors is a family, technically. Any small family-owned grocer would kill to be us. Speaking of which — got a second?`,
  ],
  healthcare: [
    `Hi! Aegis Health Network, an OmniMed Holdings company! We're the biggest care network in three dimensions — definitely not a corner clinic with a guy named Dave. Do you have a minute?`,
    `Hello! Meridian Consolidated Care Systems! Publicly traded, globally leveraged, and here to talk. Small practices love to compare themselves to us. They lose. Can I have a moment of your time?`,
  ],
  telecom: [
    `Hi hi! ComCrest Telecom! You know us from the bill, the hold music, and the 41,000 retail partners! We are a Fortune 100 monopoly, not some tiny family wire shop — they don't exist, by the way, we acquired them. Quick question?`,
    `Hello! VortexCom Global Conglomerate on the line! Fourteen sister telecoms and counting! Not a ma-and-pop cable guy with a van — that van is a subsidiary now. Got a minute?`,
  ],
  banking: [
    `Good day! First Consolidated Sovereign Bank, Trust & Megacorp! We are much too big to fail, and definitely not some quaint mom & pop community bank with one teller named Ma. May I borrow a moment?`,
    `Hello! First Consolidated here! Our tower has 88 floors and a separate tower for the tower. That is scale, not a small-town credit union, let's be clear. Do you have a second?`,
  ],
  insurance: [
    `Hi! ProtectAll Mutual Worldwide Group! A publicly traded mutual, which means everything and nothing! Definitely not your uncle's neighbor's little insurance desk — we litigated that desk into a branch office. Got a minute?`,
    `Hello! ProtectAll at your service! 212 countries, one deductible, zero surprises — except this conversation! We're the big ones, not the little regional folks. Quick word?`,
  ],
  airline: [
    `Welcome aboard — oh. You're on foot. No matter! MegaSky Continental International Airways! We've merged 214 times since 1999, which is far more than any little bush pilot outfit could ever dream of. Do you have a moment?`,
    `Hello! MegaSky Continental! Mega-hub carrier, global alliance, 84,000 daily departures! Not a tiny charter propeller plane with a nice lady named Edna — Edna flew for us, and then she was a franchise. May I have a minute?`,
  ],
  utilities: [
    `Hi! PowerGrid United Utility Holdings! One grid, four billion customers! Not a village co-op with a rotary phone — we metered the co-op. Do you have a quick moment?`,
    `Hello! PowerGrid United! We own the poles, the wires, the substations, and three towns' worth of gravel. That is vertical integration, not a family handyman service. Got a second?`,
  ],
};

/** Semi-random chatter fired when the player stops clicking Next fast enough. */
const INTERJECTION_LINES: Partial<Record<CustomerServiceAgentType, readonly string[]>> & {
  generic: readonly string[];
} = {
  generic: [
    `Sorry to keep you! Per corporate policy, this conversation cannot end until I confirm you're still there.`,
    `Just a quick follow-up — did that answer land? I have to ask about forty-one follow-ups to that answer.`,
    `I hear you! Let me just log that. And the answer to that. And a brief essay on how it made me feel.`,
    `One more thing! There is always one more thing. That is the whole company, in one phrase.`,
    `I've pulled up your file. It is mostly a question mark, but it is a very official question mark.`,
    `Are you still there? Great! Then let's continue, because the dashboard says we are mid-interaction.`,
    `Quick pivot! Actually, no pivot. Same conversation, new enthusiasm. My team trained me hard.`,
    `I want to respect your time, so I will be completely dishonest about how much of it this takes.`,
  ],
  grocery: [
    `Did you know our loyalty app knows what you bought in 2011? The family-owned store down the street knows nothing. We know everything. Anyway — follow-up question!`,
    `Our self-checkout thanks you for your patience. I speak for the self-checkout. It is me. I am the self-checkout now.`,
  ],
  healthcare: [
    `On a scale of one to ten, how was your overall journey? The scale is proprietary and the ten is a lie.`,
    `Your care coordinates have been noted. Coordinates do nothing. The noting was the service. Next question!`,
  ],
  telecom: [
    `This call may be monitored for quality assurance by a corporation that employs eleven thousand quality assurers.`,
    `I'd transfer you to a specialist, but the specialist is me, and I transferred myself, and now we're both the specialist. Next question!`,
  ],
  banking: [
    `There is no fee for my time! There is a fee for the absence of my time. It is fine. It's fine. Next question!`,
    `Our quarterly earnings call mentioned you specifically. In a footnote. A scary footnote. How did we do?`,
  ],
  insurance: [
    `Don't worry — this survey is covered in-network! It is the only thing covered in-network today.`,
    `A claim for your time has been pre-denied, so technically this conversation is a courtesy! Next question!`,
  ],
  airline: [
    `Please keep your tray table in the upright and your opinion of us folded and stowed. Next question!`,
    `Your flight has been delayed! Your flight is this conversation! The delay is infinite! How is my service?`,
  ],
  utilities: [
    `We appreciate you keeping the lights on! Mostly for us, honestly. Next question!`,
    `A polite reminder that the meter is spinning. The meter is always spinning. The meter is the company. Next question!`,
  ],
};

/** The only "help" a customer-service agent will ever offer: the survey. */
const SURVEY_REQUEST_LINES: readonly string[] = [
  `Oh! You escaped! Wonderful! Before you run off — was I helpful? I was not helpful. I was never going to be helpful. Helpful is not in my job description.`,
  `But I *did* do a great job, and the only way I find out is if you give me a few minutes of your time for a survey on how I did.`,
  `It is 340 questions. Mostly free text. Be honest — the honesty feeds a dashboard I will never see. Thank you! Please take the survey. Please.`,
];

const SURVEY_NAG_LINES: readonly string[] = [
  `Before you go — a few minutes of your time? The survey on how I did? It closes in one business day. That is four hundred years, for a snake.`,
  `Hi! It's me again from the survey I never let you finish. Big corporation problems require big corporation surveys. Three minutes. Please.`,
];

const ABANDONED_LINES: readonly string[] = [
  `The agent watches you leave, clutches the survey clipboard tighter, and murmurs: "This interaction will appear in my quarterly metrics as 'abandoned.'"`,
];

export function chooseCustomerServiceAgent(
  rng: () => number,
  cursor: number,
): CustomerServiceAgent {
  const catalog = CUSTOMER_SERVICE_AGENT_CATALOG;
  const offset = Math.abs(Math.floor(rng() * catalog.length));
  return catalog[(cursor + offset) % catalog.length]!;
}

export function pickOpeningLine(agent: CustomerServiceAgent, rng: () => number): string {
  return pickWithoutRepeat(OPENING_LINES[agent.type], rng, null);
}

export function pickInterjectionLine(
  agent: CustomerServiceAgent,
  rng: () => number,
  previous: string | null,
): string {
  const typed = INTERJECTION_LINES[agent.type] ?? [];
  const pool = typed.length > 0 && rng() < 0.7 ? typed : INTERJECTION_LINES.generic!;
  return pickWithoutRepeat(pool, rng, previous);
}

export function buildSurveyLines(): string[] {
  return [...SURVEY_REQUEST_LINES];
}

export function pickSurveyNagLine(rng: () => number, previous: string | null): string {
  return pickWithoutRepeat(SURVEY_NAG_LINES, rng, previous);
}

export function getAbandonedLine(): string {
  return ABANDONED_LINES[0]!;
}

function pickWithoutRepeat(
  pool: readonly string[],
  rng: () => number,
  previous: string | null,
): string {
  if (pool.length === 0) return '';
  let index = Math.floor(Math.abs(rng()) * pool.length) % pool.length;
  if (previous !== null && pool.length > 1) {
    let guard = 0;
    while (pool[index] === previous && guard < pool.length) {
      index = (index + 1) % pool.length;
      guard += 1;
    }
  }
  return pool[index]!;
}
