import type { DerivedStatModifier } from '../stats/derivedStats.js';
import type { SpecialStatId } from '../stats/specialTypes.js';

export interface CharacterCreationMods {
  tickDelayScalar?: number;
  wallSenseBonus?: number;
  seismicPulseBonus?: number;
  invulnerabilityBonus?: number;
  regenerator?: { interval: number; amount: number } | null;
  phoenixCharges?: number;
  startingLifeCharges?: number;
  startingScore?: number;
  masonryEnabled?: boolean;
  shrineBlessing?: boolean;
  yokaiInsight?: boolean;
  spiritualLength?: boolean;
  startingPerkId?: string;
  startingEquipment?: string;
  specialModifiers?: Readonly<Partial<Record<SpecialStatId, number>>>;
  derivedModifiers?: readonly DerivedStatModifier[];
  mechanicFlags?: Readonly<Record<string, boolean | number | string>>;
}

export interface CharacterCreationOption {
  id: string;
  name: string;
  description: string;
  mods: CharacterCreationMods;
}

const SCIENTOLOGY_START = -150;

export const FAITHS: readonly CharacterCreationOption[] = [
  {
    id: 'christianity',
    name: 'Christianity',
    description: 'Begin with +1 Life Charge.',
    mods: {
      startingLifeCharges: 1,
      derivedModifiers: [{ stat: 'extraLifeCapacity', operation: 'add', value: 1 }],
    },
  },
  {
    id: 'islam',
    name: 'Islam',
    description: 'Blessed water. Thirst builds 15% more slowly.',
    mods: { mechanicFlags: { 'faith.water': true } },
  },
  {
    id: 'hinduism',
    name: 'Hinduism',
    description: 'Come back with 50 Score each time you revive.',
    mods: { mechanicFlags: { 'faith.renewal': true } },
  },
  {
    id: 'buddhism',
    name: 'Buddhism',
    description: 'Inner peace. Disorientation wears off 25% sooner.',
    mods: { mechanicFlags: { 'faith.peace': true } },
  },
  {
    id: 'judaism',
    name: 'Judaism',
    description: 'Part the seas. Cross 3 extra water tiles before sinking.',
    mods: { mechanicFlags: { 'faith.parting': true } },
  },
  {
    id: 'scientology',
    name: 'Scientology',
    description: 'Free personality test. Start at −150 Score.',
    mods: { startingScore: SCIENTOLOGY_START },
  },
  {
    id: 'sikhism',
    name: 'Sikhism',
    description: 'Companion capacity +1.',
    mods: {
      mechanicFlags: { 'faith.sikhism.seva': true },
      derivedModifiers: [{ stat: 'companionCapacity', operation: 'add', value: 1 }],
    },
  },
  {
    id: 'shinto',
    name: 'Shinto',
    description: 'Longer protection after taking damage.',
    mods: {
      shrineBlessing: true,
      yokaiInsight: true,
      derivedModifiers: [{ stat: 'wardDuration', operation: 'add', value: 2 }],
    },
  },
];

export const BACKGROUNDS: readonly CharacterCreationOption[] = [
  {
    id: 'digital-nomad',
    name: 'Digital Nomad',
    description: '+2 INT, +1 CHA, -2 STR, -1 END.',
    mods: {
      specialModifiers: { intelligence: 2, charisma: 1, strength: -2, endurance: -1 },
    },
  },
  {
    id: 'noble',
    name: 'Noble',
    description: '+2 CHA, +1 LCK, -2 AGI, -1 STR.',
    mods: {
      specialModifiers: { charisma: 2, luck: 1, agility: -2, strength: -1 },
    },
  },
  {
    id: 'urchin',
    name: 'Urchin',
    description: '+2 AGI, +1 PER, -2 END, -1 CHA.',
    mods: {
      specialModifiers: { agility: 2, perception: 1, endurance: -2, charisma: -1 },
    },
  },
  {
    id: 'scholar',
    name: 'Scholar',
    description: '+2 INT, +1 PER, -2 STR, -1 END.',
    mods: {
      specialModifiers: { intelligence: 2, perception: 1, strength: -2, endurance: -1 },
    },
  },
  {
    id: 'soldier',
    name: 'Soldier',
    description: '+2 END, +1 STR, -2 INT, -1 CHA.',
    mods: {
      specialModifiers: { endurance: 2, strength: 1, intelligence: -2, charisma: -1 },
    },
  },
  {
    id: 'hermit',
    name: 'Hermit',
    description: '+2 PER, +1 END, -2 CHA, -1 AGI.',
    mods: {
      specialModifiers: { perception: 2, endurance: 1, charisma: -2, agility: -1 },
    },
  },
  {
    id: 'criminal',
    name: 'Criminal',
    description: '+2 LCK, +1 AGI, -2 CHA, -1 END.',
    mods: {
      specialModifiers: { luck: 2, agility: 1, charisma: -2, endurance: -1 },
    },
  },
  {
    id: 'laborer',
    name: 'Carpenter',
    description:
      '+2 STR, +1 END, -2 INT, -1 AGI.\nMason’s Gloves leave temporary walls behind you.',
    mods: {
      specialModifiers: { strength: 2, endurance: 1, intelligence: -2, agility: -1 },
      startingEquipment: 'gloves-mason',
    },
  },
  {
    id: 'garden-snake',
    name: 'Garden Snake',
    description: '+2 END, +1 PER, -2 CHA, -1 INT.',
    mods: {
      specialModifiers: { endurance: 2, perception: 1, charisma: -2, intelligence: -1 },
    },
  },
];

export const CLASSES: readonly CharacterCreationOption[] = [
  {
    id: 'runner',
    name: 'Runner',
    description: 'Begin with Swift Scales: unlock the Momentum gauge, stacks, and Surges.',
    mods: { startingPerkId: 'swiftScales' },
  },
  {
    id: 'mage',
    name: 'Mage',
    description: 'Begin with Mana Bloom: 60 maximum mana and passive regeneration.',
    mods: { startingPerkId: 'manaBloom' },
  },
  {
    id: 'hunter',
    name: 'Hunter',
    description:
      'Begin with Predator Instinct: hunt harmless animals and add 15 percentage points to animal bonus drops.',
    mods: { startingPerkId: 'predatorInstinct' },
  },
  {
    id: 'survivor',
    name: 'Survivor',
    description: 'Begin with Thick Scales: maximum hearts increase by 1.',
    mods: { startingPerkId: 'thickScales' },
  },
  {
    id: 'archaeologist',
    name: 'Archaeologist',
    description: 'Sense walls one tile farther away.',
    mods: { wallSenseBonus: 1 },
  },
  {
    id: 'angler',
    name: 'Angler',
    description: 'Start with a Fishing Rod.',
    mods: { startingEquipment: 'fishing-rod' },
  },
  {
    id: 'cook',
    name: 'Cook',
    description: 'Meal bonuses last 50% longer.',
    mods: { mechanicFlags: { 'class.longMeals': true } },
  },
  {
    id: 'merchant',
    name: 'Merchant',
    description: 'Merchants stock one extra item.',
    mods: { mechanicFlags: { 'shops.merchantClass': true } },
  },
];

export function getCharacterCreationOption(
  kind: 'faith' | 'background' | 'class',
  id: string,
): CharacterCreationOption | undefined {
  const options = kind === 'faith' ? FAITHS : kind === 'background' ? BACKGROUNDS : CLASSES;
  return options.find((option) => option.id === id);
}

export function getCharacterCreationCardDescription(option: CharacterCreationOption): string {
  return option.description;
}
