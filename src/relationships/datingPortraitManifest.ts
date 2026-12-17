import { heartscale, renderHeartscale, type HeartscaleName } from './heartscale.js';
import type { RelationshipStage } from './relationshipTypes.js';
import type { RelationshipCandidateProfile, RelationshipSpecies } from './relationshipTypes.js';
import { stableStringHashUnsigned } from '../core/math.js';

export type DatingPortraitMood = 'happy' | 'neutral' | 'sad' | 'angry';

export interface DatingPortraitAsset {
  key: string;
  url: string;
  species: RelationshipSpecies;
  tags: readonly string[];
  family?: string;
  onDemand?: boolean;
  look?: HeartscaleName;
  mood?: DatingPortraitMood | 'flustered';
}

const PORTRAIT_ROOT = `${import.meta.env.BASE_URL}assets/dating/portraits`;

// Art direction only. These names never replace a resident's name or profession.
const DATE_CAST = {
  vex: ['goblin', 'My ears do that when I bluff. Forget I said that.'],
  rokk: ['goblin', 'I polished both earrings. You looked at both, right?'],
  maribel: ['human', 'The bow took three tries. You get to know that now.'],
  hugo: ['human', 'I made you a little iron rose. It weighs eleven pounds.'],
  raven: ['human', 'The flower? Stole it. The blush is mine.'],
  silas: ['human', 'Stop looking at me like that. I had a whole speech.'],
  ember: ['human', 'The candle was already on fire. The menu is on me.'],
  lucien: ['human', 'I practiced looking cool. You ruined it in seconds.'],
  aurelia: ['angel', 'Oh, great. The halo has a dimmer and I just broke it.'],
  cassiel: ['angel', 'I asked the choir for privacy. They’re humming.'],
  pip: ['goblin-angel', 'The halo is real. The warranty is forged.'],
  montgomery: ['moleman', 'I wore my best red tie. I own seven identical red ties.'],
} as const;

const castMoods = ['neutral', 'happy', 'sad', 'angry', 'flustered'] as const;
const castAssets: DatingPortraitAsset[] = Object.entries(DATE_CAST).flatMap(([name, [species]]) =>
  castMoods.map((mood) => ({
    key: `dating-portrait-${name}-${mood}`,
    url: `${PORTRAIT_ROOT}/${name}-${mood}.svg`,
    species,
    family: name,
    onDemand: true,
    mood,
    tags: [species, name, mood],
  })),
);

const looks = Object.keys(heartscale) as HeartscaleName[];
export function heartscaleUrl(
  look: HeartscaleName,
  mood: NonNullable<DatingPortraitAsset['mood']>,
  blink = false,
): string {
  return (
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderHeartscale(look, mood, blink))
  );
}
const illustrated: DatingPortraitAsset[] = looks.flatMap((look) =>
  castMoods.map((mood) => ({
    key: `dating-portrait-${look}-${mood}`,
    get url() {
      return heartscaleUrl(look, mood);
    },
    species: heartscale[look][0],
    family: look,
    look,
    onDemand: true,
    mood,
    tags: [heartscale[look][0], look, mood, 'heartscale'],
  })),
);

export const DATING_PORTRAIT_ASSETS: readonly DatingPortraitAsset[] = [
  {
    key: 'dating-portrait-human-femme',
    url: `${PORTRAIT_ROOT}/human-femme.svg`,
    species: 'human',
    tags: ['human', 'village', 'femme', 'soft'],
    family: 'human-femme',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-human-masc',
    url: `${PORTRAIT_ROOT}/human-masc.svg`,
    species: 'human',
    tags: ['human', 'village', 'masc', 'dramatic'],
    family: 'human-masc',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-human-rogue',
    url: `${PORTRAIT_ROOT}/human-rogue.svg`,
    species: 'human',
    tags: ['human', 'village', 'rogue', 'flirty'],
    family: 'human-rogue',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-human-femme-confident-1',
    url: `${PORTRAIT_ROOT}/female_confident_1.svg`,
    species: 'human',
    tags: ['human', 'village', 'femme', 'confident'],
    family: 'human-femme-confident-1',
    mood: 'happy',
  },
  {
    key: 'dating-portrait-human-femme-confident-1-sad',
    url: `${PORTRAIT_ROOT}/female_confident_1_sad.svg`,
    species: 'human',
    tags: ['human', 'village', 'femme', 'confident', 'sad'],
    family: 'human-femme-confident-1',
    mood: 'sad',
  },
  {
    key: 'dating-portrait-human-femme-confident-1-angry',
    url: `${PORTRAIT_ROOT}/female_confident_1_angry.svg`,
    species: 'human',
    tags: ['human', 'village', 'femme', 'confident', 'angry'],
    family: 'human-femme-confident-1',
    mood: 'angry',
  },
  {
    key: 'dating-portrait-human-femme-confident-2',
    url: `${PORTRAIT_ROOT}/female_confident_2_longer_skirt.svg`,
    species: 'human',
    tags: ['human', 'village', 'femme', 'confident'],
    family: 'human-femme-confident-2',
    mood: 'happy',
  },
  {
    key: 'dating-portrait-human-femme-confident-2-sad',
    url: `${PORTRAIT_ROOT}/female_confident_2_sad.svg`,
    species: 'human',
    tags: ['human', 'village', 'femme', 'confident', 'sad'],
    family: 'human-femme-confident-2',
    mood: 'sad',
  },
  {
    key: 'dating-portrait-human-femme-confident-2-angry',
    url: `${PORTRAIT_ROOT}/female_confident_2_angry.svg`,
    species: 'human',
    tags: ['human', 'village', 'femme', 'confident', 'angry'],
    family: 'human-femme-confident-2',
    mood: 'angry',
  },
  {
    key: 'dating-portrait-human-masc-confident-1',
    url: `${PORTRAIT_ROOT}/male_confident_1.svg`,
    species: 'human',
    tags: ['human', 'village', 'masc', 'confident'],
    family: 'human-masc-confident-1',
    mood: 'happy',
  },
  {
    key: 'dating-portrait-human-masc-confident-1-sad',
    url: `${PORTRAIT_ROOT}/male_confident_1_sad.svg`,
    species: 'human',
    tags: ['human', 'village', 'masc', 'confident', 'sad'],
    family: 'human-masc-confident-1',
    mood: 'sad',
  },
  {
    key: 'dating-portrait-human-masc-confident-1-angry',
    url: `${PORTRAIT_ROOT}/male_confident_1_angry.svg`,
    species: 'human',
    tags: ['human', 'village', 'masc', 'confident', 'angry'],
    family: 'human-masc-confident-1',
    mood: 'angry',
  },
  {
    key: 'dating-portrait-human-masc-confident-2',
    url: `${PORTRAIT_ROOT}/male_confident_2.svg`,
    species: 'human',
    tags: ['human', 'village', 'masc', 'confident'],
    family: 'human-masc-confident-2',
    mood: 'happy',
  },
  {
    key: 'dating-portrait-goblin',
    url: `${PORTRAIT_ROOT}/goblin.svg`,
    species: 'goblin',
    tags: ['goblin', 'camp', 'sharp'],
    family: 'goblin',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-goblin-bravado',
    url: `${PORTRAIT_ROOT}/goblin-bravado.svg`,
    species: 'goblin',
    tags: ['goblin', 'camp', 'bravado', 'flirty'],
    family: 'goblin-bravado',
    mood: 'happy',
  },
  {
    key: 'dating-portrait-goblin-confident-1',
    url: `${PORTRAIT_ROOT}/goblin_confident_1.svg`,
    species: 'goblin',
    tags: ['goblin', 'camp', 'confident'],
    family: 'goblin-confident-1',
    mood: 'happy',
  },
  {
    key: 'dating-portrait-goblin-confident-2',
    url: `${PORTRAIT_ROOT}/goblin_confident_2.svg`,
    species: 'goblin',
    tags: ['goblin', 'camp', 'confident'],
    family: 'goblin-confident-2',
    mood: 'happy',
  },
  {
    key: 'dating-portrait-goblin-sexy-goblin',
    url: `${PORTRAIT_ROOT}/goblin_sexy_goblin.svg`,
    species: 'goblin',
    tags: ['goblin', 'camp', 'confident', 'sexy'],
    family: 'goblin-sexy-goblin',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-angel',
    url: `${PORTRAIT_ROOT}/angel.svg`,
    species: 'angel',
    tags: ['angel', 'death', 'luminous'],
    family: 'angel',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-angel-crimson',
    url: `${PORTRAIT_ROOT}/angel-crimson.svg`,
    species: 'angel',
    tags: ['angel', 'death', 'severe', 'flirty'],
    family: 'angel-crimson',
    mood: 'angry',
  },
  {
    key: 'dating-portrait-goblin-angel',
    url: `${PORTRAIT_ROOT}/goblin-angel.svg`,
    species: 'goblin-angel',
    tags: ['goblin', 'angel', 'death', 'luminous'],
    family: 'goblin-angel',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-moleman',
    url: `${PORTRAIT_ROOT}/moleman.svg`,
    species: 'moleman',
    tags: ['moleman', 'dig', 'earnest'],
    family: 'moleman',
    mood: 'neutral',
  },
  {
    key: 'dating-portrait-moleman-date',
    url: `${PORTRAIT_ROOT}/moleman_date.svg`,
    species: 'moleman',
    tags: ['moleman', 'dig', 'formal', 'awkward', 'date'],
    family: 'moleman-date',
    mood: 'happy',
  },
  ...createMoodVariantAssets([
    ['human-femme', 'human-femme', 'human', ['happy', 'sad', 'angry']],
    ['human-masc', 'human-masc', 'human', ['happy', 'sad', 'angry']],
    ['human-rogue', 'human-rogue', 'human', ['happy', 'sad', 'angry']],
    ['male_confident_2', 'human-masc-confident-2', 'human', ['sad', 'angry']],
    ['goblin', 'goblin', 'goblin', ['happy', 'sad', 'angry']],
    ['goblin-bravado', 'goblin-bravado', 'goblin', ['sad', 'angry']],
    ['goblin_confident_1', 'goblin-confident-1', 'goblin', ['sad', 'angry']],
    ['goblin_confident_2', 'goblin-confident-2', 'goblin', ['sad', 'angry']],
    ['angel', 'angel', 'angel', ['happy', 'sad', 'angry']],
    ['angel-crimson', 'angel-crimson', 'angel', ['happy', 'sad']],
    ['goblin-angel', 'goblin-angel', 'goblin-angel', ['happy', 'sad', 'angry']],
    ['moleman', 'moleman', 'moleman', ['happy', 'sad', 'angry']],
  ]),
  ...castAssets,
  ...illustrated,
];

const assetsByKey = new Map(DATING_PORTRAIT_ASSETS.map((asset) => [asset.key, asset]));
const castByName = new Map(Object.entries(DATE_CAST));

export function portraitAside(
  asset: DatingPortraitAsset,
  mood: DatingPortraitMood,
  stage?: RelationshipStage,
  repeat = false,
): string {
  if (stage === 'hostile' || stage === 'murderous' || stage === 'vengeful')
    return 'Back off. I mean it.';
  if (stage === 'heartbroken' || stage === 'estranged') return 'I’m not ready for that yet.';
  if (mood === 'angry') return 'I need a little space.';
  if (mood === 'sad') return 'Can we just sit together for a minute?';
  if (repeat) {
    if (stage === 'married') return 'Still flirting with me after the wedding? Good.';
    if (stage === 'lover' || stage === 'dating')
      return 'That look is how you got me on our first date.';
    if (stage === 'crush' || stage === 'friendly')
      return 'If you keep smiling at me, I might get ideas.';
    return 'You’re staring again. Your turn to say something.';
  }
  if (asset.look) return heartscale[asset.look][5];
  return castByName.get(asset.family ?? '')?.[1] ?? 'You caught me looking first.';
}

export function portraitReaction(asset: DatingPortraitAsset): DatingPortraitAsset {
  if (asset.mood === 'angry' || asset.mood === 'sad') return asset;
  return (
    getAsset(`dating-portrait-${asset.family}-flustered`) ?? getMoodVariant(asset, 'happy') ?? asset
  );
}

function createMoodVariantAssets(
  definitions: ReadonlyArray<
    readonly [
      filenameBase: string,
      family: string,
      species: RelationshipSpecies,
      moods: readonly DatingPortraitMood[],
    ]
  >,
): DatingPortraitAsset[] {
  return definitions.flatMap(([filenameBase, family, species, moods]) =>
    moods.map((mood) => ({
      key: `dating-portrait-${family}-${mood}`,
      url: `${PORTRAIT_ROOT}/${filenameBase}_${mood}.svg`,
      species,
      family,
      mood,
      tags: [species, family, mood],
    })),
  );
}

export function getDatingPortraitAsset(
  profile: RelationshipCandidateProfile,
  mood: DatingPortraitMood = 'neutral',
): DatingPortraitAsset | null {
  const base = getBaseDatingPortraitAsset(profile);
  if (!base) return null;
  return getMoodVariant(base, mood) ?? base;
}

function getBaseDatingPortraitAsset(
  profile: RelationshipCandidateProfile,
): DatingPortraitAsset | null {
  const identityId = profile.actorId ?? profile.id;
  const requested = profile.portraitId ?? '';
  const explicit = getAsset(`dating-portrait-${requested}-neutral`);
  if (explicit?.look && explicit.species === profile.species) return explicit;
  if (castByName.get(requested)?.[0] === profile.species) {
    return getAsset(`dating-portrait-${requested}-neutral`);
  }
  // Separate lottery keeps the existing selection stable for legacy winners.
  const pinned = ['moleman-date', 'goblin-sexy-goblin', 'goblin_sexy_goblin'].includes(requested);
  if (!pinned && stableStringHashUnsigned('cast:' + identityId) % 5 < 4) {
    // Mix upper bits too. Related actor IDs otherwise correlate with the five-way roll.
    const hash = stableStringHashUnsigned('style:' + identityId);
    const mixed = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
    const pool = castChoices(profile);
    return pool[((mixed ^ (mixed >>> 16)) >>> 0) % pool.length] ?? null;
  }
  if (profile.species === 'goblin') {
    return pick(identityId, portraitKeysForGoblin(profile.portraitId));
  }
  if (profile.species === 'angel') {
    return pick(identityId, ['dating-portrait-angel', 'dating-portrait-angel-crimson']);
  }
  if (profile.species === 'goblin-angel') return getAsset('dating-portrait-goblin-angel');
  if (profile.species === 'moleman') {
    return profile.portraitId === 'moleman-date'
      ? getAsset('dating-portrait-moleman-date')
      : getAsset('dating-portrait-moleman');
  }
  return pick(identityId, portraitKeysForHuman(profile.portraitId));
}

const neutralCast = [...castAssets, ...illustrated].filter((a) => a.mood === 'neutral');
const pools = new Map<string, DatingPortraitAsset[]>();
function castChoices(profile: RelationshipCandidateProfile): DatingPortraitAsset[] {
  const hint =
    profile.species === 'human' && ['sage-1', 'sage-2', 'sage-3'].includes(profile.portraitId ?? '')
      ? profile.portraitId
      : '';
  const key = profile.species + hint;
  const cached = pools.get(key);
  if (cached) return cached;
  const pool = neutralCast.filter((asset) => {
    if (asset.species !== profile.species) return false;
    const family = asset.family ?? '';
    if (hint === 'sage-3')
      return ['raven', 'silas', 'thorn', 'corsair', 'nightshade', 'count'].includes(family);
    const masculine = asset.look
      ? heartscale[asset.look][1] < 3
      : ['hugo', 'silas', 'lucien'].includes(family);
    if (hint === 'sage-1') return !masculine;
    if (hint === 'sage-2') return masculine;
    return true;
  });
  pools.set(key, pool);
  return pool;
}

function getMoodVariant(
  base: DatingPortraitAsset,
  mood: DatingPortraitMood,
): DatingPortraitAsset | null {
  if (mood === 'neutral') return base;
  if (!base.family) return null;
  return (
    getAsset(`dating-portrait-${base.family}-${mood}`) ??
    DATING_PORTRAIT_ASSETS.find((asset) => asset.family === base.family && asset.mood === mood) ??
    DATING_PORTRAIT_ASSETS.find(
      (asset) => asset.family === base.family && asset.mood === 'happy',
    ) ??
    null
  );
}

function portraitKeysForHuman(portraitId?: string): readonly string[] {
  if (portraitId === 'sage-1') {
    return [
      'dating-portrait-human-femme',
      'dating-portrait-human-femme-confident-1',
      'dating-portrait-human-femme-confident-2',
    ];
  }
  if (portraitId === 'sage-2') {
    return [
      'dating-portrait-human-masc',
      'dating-portrait-human-masc-confident-1',
      'dating-portrait-human-masc-confident-2',
    ];
  }
  if (portraitId === 'sage-3') {
    return [
      'dating-portrait-human-rogue',
      'dating-portrait-human-femme-confident-2',
      'dating-portrait-human-masc-confident-2',
    ];
  }
  return [
    'dating-portrait-human-femme',
    'dating-portrait-human-masc',
    'dating-portrait-human-rogue',
    'dating-portrait-human-femme-confident-1',
    'dating-portrait-human-femme-confident-2',
    'dating-portrait-human-masc-confident-1',
    'dating-portrait-human-masc-confident-2',
  ];
}

function portraitKeysForGoblin(portraitId?: string): readonly string[] {
  if (portraitId === 'goblin-sexy-goblin' || portraitId === 'goblin_sexy_goblin') {
    return ['dating-portrait-goblin-sexy-goblin'];
  }
  if (portraitId === 'goblin-happy') {
    return [
      'dating-portrait-goblin-bravado',
      'dating-portrait-goblin-confident-1',
      'dating-portrait-goblin-confident-2',
      'dating-portrait-goblin-sexy-goblin',
    ];
  }
  return [
    'dating-portrait-goblin',
    'dating-portrait-goblin-bravado',
    'dating-portrait-goblin-confident-1',
    'dating-portrait-goblin-confident-2',
    'dating-portrait-goblin-sexy-goblin',
  ];
}

function pick(id: string, keys: readonly string[]): DatingPortraitAsset | null {
  return getAsset(keys[stableStringHashUnsigned(id) % keys.length] ?? keys[0] ?? '');
}

function getAsset(key: string): DatingPortraitAsset | null {
  return assetsByKey.get(key) ?? null;
}
