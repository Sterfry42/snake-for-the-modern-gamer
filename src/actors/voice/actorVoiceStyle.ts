import { stableStringHashPositive } from '../../core/math.js';
import { i18n } from '../../i18n/i18nManager.js';
import type { Actor } from '../actorTypes.js';

const MANNERISMS = {
  folksy: ["Howdy, partner.","Well, shoot.","Good gravy!","Much obliged.","Well, butter my biscuits!","Ooooh, buddy!","Take it easy, noodle.","Ain't that something, pal?","You bet your scales."],
  dramatic: ["Huzzah!","Good heavens!","Behold!","By the King!","Oh, glorious day!","Hear me, noble coil!","Merciful stars!","Fare thee well, traveler.","A thousand trumpets!"],
  goblin: ["By the Ledger!","Heh-heh.","Mark my words, scales.","Well, well.","Ka-ching!","No refunds, noodle.","Between us and the receipts...","Sweet compound interest!","Stay solvent, scales."],
  sharp: ["Eh.","Figures.","Right, then.","Well, well.","Naturally.","Color me unsurprised.","Listen, scales.","Sure. Of course.","Don't spend it all in one coil."],
  nervous: ["Er...","Oh dear.","Goodness.","Well, um...","I-I mean...","Ohhh boy.","Easy now, little coil.","If that's all right with you.","Not to alarm you..."],
} as const;

export function pickFreshVoice<T>(
  choices: readonly T[],
  recentlyHeard: readonly T[],
  random: () => number,
): T | undefined {
  const fresh = choices.filter((choice) => !recentlyHeard.includes(choice));
  const pool = fresh.length > 0 ? fresh : choices;
  return pool[Math.floor(random() * pool.length)] ?? pool[0];
}

/** Stable repertoire; the simulation RNG chooses when and which expression to use. */
export function applyActorVoiceStyle(actor: Actor, line: string, random: () => number): string {
  if (
    !line ||
    actor.hostility === 'hostile' ||
    actor.hostility === 'surrendering'
  ) {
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
  const repertoire = MANNERISMS[style];
  const start = Math.floor(seed / 100) % repertoire.length;
  const index = (start + Math.floor(random() * 3)) % repertoire.length;
  const expression = i18n.getActorVoice(`mannerism-${style}-${index}`, 'line') ?? repertoire[index];
  if (!expression || line.includes(expression)) return line;
  return !expression.endsWith('...') && random() < 0.35 && /[.!?]$/.test(line)
    ? `${line} ${expression}`
    : `${expression} ${line}`;
}
