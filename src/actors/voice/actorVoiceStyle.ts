import { stableStringHashPositive } from '../../core/math.js';
import { i18n } from '../../i18n/i18nManager.js';
import type { Actor } from '../actorTypes.js';
import { selectVoiceCandidate } from './voiceSelection.js';

const MANNERISMS = {
  folksy: [
    'Howdy, partner.',
    'Well, shoot.',
    'Good gravy!',
    'Much obliged.',
    'Well, butter my biscuits!',
    'Ooooh, buddy!',
    'Take it easy, noodle.',
    "Ain't that something, pal?",
    'You bet your scales.',
  ],
  dramatic: [
    'Huzzah!',
    'Good heavens!',
    'Behold!',
    'By the King!',
    'Oh, glorious day!',
    'Hear me, noble coil!',
    'Merciful stars!',
    'Fare thee well, traveler.',
    'A thousand trumpets!',
  ],
  goblin: [
    'By the Ledger!',
    'Heh-heh.',
    'Mark my words, scales.',
    'Well, well.',
    'Ka-ching!',
    'No refunds, noodle.',
    'Between us and the receipts...',
    'Sweet compound interest!',
    'Stay solvent, scales.',
  ],
  sharp: [
    'Eh.',
    'Figures.',
    'Right, then.',
    'Well, well.',
    'Naturally.',
    'Color me unsurprised.',
    'Listen, scales.',
    'Sure. Of course.',
    "Don't spend it all in one coil.",
  ],
  nervous: [
    'Er...',
    'Oh dear.',
    'Goodness.',
    'Well, um...',
    'I-I mean...',
    'Ohhh boy.',
    'Easy now, little coil.',
    "If that's all right with you.",
    'Not to alarm you...',
  ],
} as const;

const NICKNAMES: Record<keyof typeof MANNERISMS, readonly string[]> = {
  folksy: ['Hey, Noodle!', 'Well, Longfella!', 'Hey there, Applebug.'],
  dramatic: ['Noble Coil!', 'My dear Serpent!', 'Greetings, Scaleheart!'],
  goblin: ['Hey, Scalecoin!', 'Ah, Noodle Ledger.', "What's the word, Coincoil?"],
  sharp: ['Listen, Scales.', 'All right, Slither.', 'Well, Noodle.'],
  nervous: ['Oh! Little Coil.', 'Er, hello, Slinky.', 'Easy there, Snakeling.'],
};

const DIRECT_ONLY: Record<keyof typeof MANNERISMS, readonly number[]> = {
  folksy: [0, 3, 5, 6, 7, 8],
  dramatic: [5, 7],
  goblin: [2, 5, 8],
  sharp: [6, 8],
  nervous: [6, 7, 8],
};

interface VoiceStyleOptions {
  /** Ambient self-talk should not use player-directed nicknames. */
  addressed?: boolean;
  /** Keep English fallback lines and their expressions in the same language. */
  localized?: boolean;
}

export function pickFreshVoice<T>(
  choices: readonly T[],
  recentlyHeard: readonly T[],
  random: () => number,
): T | undefined {
  return selectVoiceCandidate(choices, { key: (choice) => choice, recent: recentlyHeard, random });
}

/** Stable repertoire; the simulation RNG chooses when and which expression to use. */
export function applyActorVoiceStyle(
  actor: Actor,
  line: string,
  random: () => number,
  options: VoiceStyleOptions = {},
): string {
  if (!line || actor.hostility === 'hostile' || actor.hostility === 'surrendering') {
    return line;
  }
  const seed = stableStringHashPositive(actor.id + ':voice');
  const expressiveness = seed % 100;
  if (expressiveness < 30) return line;
  const chance = expressiveness < 75 ? 0.12 : expressiveness < 95 ? 0.25 : 0.45;
  if (random() >= chance) return line;
  const tags = actor.personality;
  const style = tags.includes('goblin')
    ? 'goblin'
    : tags.includes('regal') || tags.includes('poetic') || tags.includes('religious')
      ? 'dramatic'
      : tags.includes('cowardly') || tags.includes('paranoid')
        ? 'nervous'
        : tags.includes('deadpan') || tags.includes('cynical') || tags.includes('sharp')
          ? 'sharp'
          : 'folksy';
  const translate = (id: string, fallback: string | undefined) =>
    (options.localized !== false ? i18n.getActorVoice(id, 'line') : undefined) ?? fallback;
  if (options.addressed !== false && actor.hostility !== 'afraid' && random() < 0.25) {
    // An identity has one nickname for the player, independent of locale and simulation RNG.
    const names = NICKNAMES[style];
    const nicknameIndex = stableStringHashPositive(actor.id + ':nickname') % names.length;
    const nickname = translate(`nickname-${style}-${nicknameIndex}`, names[nicknameIndex]);
    if (nickname && !line.includes(nickname)) return `${nickname} ${line}`;
  }
  const repertoire = MANNERISMS[style];
  const indices = repertoire
    .map((_, index) => index)
    .filter((index) => options.addressed !== false || !DIRECT_ONLY[style].includes(index));
  const start = Math.floor(seed / 100) % indices.length;
  const index = indices[(start + Math.floor(random() * 3)) % indices.length] ?? 0;
  const expression = translate(`mannerism-${style}-${index}`, repertoire[index]);
  if (!expression || line.includes(expression)) return line;
  const signoff =
    (style === 'folksy' && index === 6) ||
    (style === 'dramatic' && index === 7) ||
    (style === 'goblin' && index === 8);
  if (signoff) return `${line} ${expression}`;
  const prefixOnly = DIRECT_ONLY[style].includes(index) || expression.endsWith('...');
  return !prefixOnly && random() < 0.35 && /[.!?]$/.test(line)
    ? `${line} ${expression}`
    : `${expression} ${line}`;
}
