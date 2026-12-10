import type { AtmosphereEffectTag, AtmosphereState, SkyEvent } from '../world/atmosphereTypes.js';
import { isTownShopRole } from '../world/townRoles.js';
import type { VillageArchetype } from '../world/village.js';
import { i18n } from '../i18n/i18nManager.js';
import {
  LIVING_WORLD_VOICE,
  livingWorldAmbientLines,
} from './voice/voicePacks/livingWorldVoice.js';
import type { Actor, ActorActivity, ActorGoal, ActorSpeechBubble } from './actorTypes.js';
import { actorCanSpeakNow } from './actorSpeech.js';
import { applyActorVoiceStyle, pickFreshVoice } from './voice/actorVoiceStyle.js';
import type { ActorCivicConversationContext } from './voice/voiceTypes.js';

export interface ActorEnvironmentContext {
  roomNumber: number;
  atmosphere: AtmosphereState;
  sheltered: boolean;
  effects: readonly AtmosphereEffectTag[];
}

interface ActorEnvironmentReaction {
  goal?: ActorGoal;
  activity?: ActorActivity;
  speech?: ActorSpeechBubble;
  moodDelta?: {
    fear?: number;
    stress?: number;
    curiosity?: number;
    hunger?: number;
  };
  needsDelta?: {
    safety?: number;
    rest?: number;
    social?: number;
    duty?: number;
  };
  environmentKey: string;
}

interface ActorRadiantBarkContext {
  roomNumber: number;
  atmosphere: AtmosphereState;
  civic?: ActorCivicConversationContext;
  nowMs?: number;
  settlement?: boolean;
  villageArchetype?: VillageArchetype;
  recentLines?: readonly string[];
  random(): number;
}

const WEATHER_SHELTER_PRIORITY = 23;

export function actorEnvironmentReactionKey(context: ActorEnvironmentContext): string {
  return `${context.atmosphere.dayPhase}:${context.atmosphere.globalWeather}:${context.sheltered ? 'sheltered' : 'exposed'}:${context.atmosphere.skyEvent?.current ?? 'none'}`;
}

export function selectActorEnvironmentReaction(
  actor: Actor,
  context: ActorEnvironmentContext,
): ActorEnvironmentReaction | undefined {
  if (actor.health?.state === 'dead' || actor.hostility === 'dead') {
    return undefined;
  }
  const weather = context.atmosphere.globalWeather;
  const dayPhase = context.atmosphere.dayPhase;
  const environmentKey = actorEnvironmentReactionKey(context);

  if (context.atmosphere.skyEvent?.current === 'bloodMoon' && !context.sheltered) {
    return {
      goal: actor.hostility === 'hostile' ? undefined : shelterGoal(actor, 'blood-moon-shelter'),
      activity: actor.hostility === 'hostile' ? undefined : shelterActivity(context.roomNumber),
      speech: undefined,
      moodDelta: { fear: 10, stress: 8 },
      needsDelta: { safety: 10 },
      environmentKey,
    };
  }

  if (
    actor.role === 'wizard' &&
    dayPhase === 'night' &&
    !context.sheltered &&
    isObservableSkyEvent(context.atmosphere.skyEvent?.current)
  ) {
    return {
      goal: {
        kind: 'defendArea',
        priority: 25,
        roomId: actor.currentRoomId,
        reason: `observe-${context.atmosphere.skyEvent.current}`,
      },
      activity: {
        kind: 'observing-sky',
        source: 'schedule',
        label: skyObservationLabel(context.atmosphere.skyEvent.current),
        startedAtRoomNumber: context.roomNumber,
      },
      speech: undefined,
      moodDelta: { curiosity: 8, stress: -2 },
      needsDelta: { duty: 3 },
      environmentKey,
    };
  }

  if (!context.sheltered && weather === 'storm') {
    return {
      goal:
        actor.role === 'guard' || actor.role === 'gateGuard'
          ? defendCurrentRoomGoal(actor, 'storm-watch')
          : shelterGoal(actor, 'storm-shelter'),
      activity:
        actor.role === 'guard' || actor.role === 'gateGuard'
          ? guardingActivity(context.roomNumber)
          : shelterActivity(context.roomNumber),
      speech: undefined,
      moodDelta: { fear: 5, stress: 10 },
      needsDelta: { safety: 8, duty: actor.role === 'guard' ? 4 : 0 },
      environmentKey,
    };
  }

  if (!context.sheltered && weather === 'heatwave') {
    return {
      goal: shelterGoal(actor, 'heat-shelter'),
      activity: shelterActivity(context.roomNumber),
      speech: undefined,
      moodDelta: { stress: 7, hunger: 3 },
      needsDelta: { safety: 4, rest: 6 },
      environmentKey,
    };
  }

  if (!context.sheltered && weather === 'coldfront') {
    return {
      goal: shelterGoal(actor, 'cold-shelter'),
      activity: shelterActivity(context.roomNumber),
      speech: undefined,
      moodDelta: { stress: 6 },
      needsDelta: { safety: 5, rest: 5 },
      environmentKey,
    };
  }

  if (!context.sheltered && (weather === 'rain' || weather === 'fog')) {
    return {
      goal:
        actor.role === 'guard' || actor.role === 'gateGuard'
          ? undefined
          : softShelterGoal(actor, `${weather}-errand-route`),
      speech: undefined,
      moodDelta: { stress: weather === 'fog' ? 4 : 2, curiosity: weather === 'fog' ? 3 : 1 },
      needsDelta: { social: weather === 'rain' ? 2 : 0 },
      environmentKey,
    };
  }

  if (dayPhase === 'night') {
    return {
      speech: undefined,
      moodDelta:
        actor.role === 'guard' || actor.role === 'gateGuard' ? { stress: 3 } : { stress: 1 },
      needsDelta: actor.role === 'guard' || actor.role === 'gateGuard' ? { duty: 4 } : { rest: 4 },
      environmentKey,
    };
  }

  if (dayPhase === 'dawn') {
    return {
      speech: undefined,
      moodDelta: { curiosity: 2, stress: -1 },
      needsDelta: { rest: -2 },
      environmentKey,
    };
  }

  return {
    moodDelta: { stress: -1 },
    environmentKey,
  };
}

export function selectActorRadiantBark(
  actor: Actor,
  context: ActorRadiantBarkContext,
): ActorSpeechBubble | undefined {
  if (!actorCanSpeakNow(actor)) {
    return undefined;
  }
  const chance = radiantBarkChance(actor);
  if (chance <= 0 || context.random() > chance) {
    return undefined;
  }
  const civic = civicRadiantBarkText(actor, context.civic, context.random);
  const base = civic ?? radiantBarkText(actor, context);
  const entry = LIVING_WORLD_VOICE.find((candidate) => candidate.text === base);
  const translated = entry ? i18n.getActorVoice(entry.id, 'line') : undefined;
  const text = civic
    ? base
    : applyActorVoiceStyle(actor, translated ?? base, context.random, {
        addressed: false,
        localized: translated !== undefined || i18n.getCurrentLanguage() === 'en',
      });
  return {
    text,
    baseText: base,
    category: 'ambient',
    createdAtRoomNumber: context.roomNumber,
    expiresAtRoomNumber: context.roomNumber + 1,
    createdAtMs: context.nowMs,
    expiresAtMs:
      context.nowMs === undefined ? undefined : context.nowMs + speechDurationMs(text.length),
  };
}

function civicRadiantBarkText(
  actor: Actor,
  civic: ActorCivicConversationContext | undefined,
  random: () => number,
): string | undefined {
  if (!civic) return undefined;
  if (civic.tags.includes('player-mayor')) {
    const lines =
      actor.personality.includes('petty') || actor.personality.includes('cynical')
        ? ['Did not vote for you, but congratulations.', 'Morning, Mayor. Legally, anyway.']
        : ['Morning, Mayor.', `Mayor Snake. ${civic.townName} does not do boring anymore.`];
    return lines[Math.floor(random() * lines.length)] ?? lines[0];
  }
  if (civic.tags.includes('active-election')) {
    const lines = [
      `${civic.currentMayorName} and Snake. That is the whole town's breakfast argument.`,
      'Campaign buttons are small until everyone starts counting them.',
      `I heard the platform is ${civic.platformLabel ?? 'something official'}. We will see.`,
    ];
    return lines[Math.floor(random() * lines.length)] ?? lines[0];
  }
  return undefined;
}

function speechDurationMs(length: number): number {
  return Math.max(2_000, Math.min(4_000, 1_700 + length * 35));
}

function radiantBarkChance(actor: Actor): number {
  const explicit = actor.flags.radiantBarkChance;
  if (typeof explicit === 'number') {
    return Math.max(0, Math.min(1, explicit));
  }
  if (actor.role === 'gateGuard' || actor.role === 'guard') return 0.18;
  if (isTownShopRole(actor.role)) return 0.12;
  if (actor.role === 'questGiver') return 0.08;
  if (actor.kind === 'wanderer') return 0.28;
  return 0.1;
}

function shelterGoal(actor: Actor, reason: string): ActorGoal {
  return {
    kind: actor.homeRoomId ? 'goHome' : 'travelToRoom',
    priority: WEATHER_SHELTER_PRIORITY,
    roomId: actor.homeRoomId ?? actor.workRoomId ?? actor.currentRoomId,
    reason,
  };
}

function softShelterGoal(actor: Actor, reason: string): ActorGoal | undefined {
  const destination = isTownShopRole(actor.role)
    ? (actor.workRoomId ?? actor.homeRoomId)
    : (actor.homeRoomId ?? actor.workRoomId);
  if (!destination || destination === actor.currentRoomId) {
    return undefined;
  }
  return {
    kind: 'travelToRoom',
    priority: 11,
    roomId: destination,
    reason,
  };
}

function defendCurrentRoomGoal(actor: Actor, reason: string): ActorGoal {
  return {
    kind: 'defendArea',
    priority: WEATHER_SHELTER_PRIORITY,
    roomId: actor.currentRoomId,
    reason,
  };
}

function shelterActivity(roomNumber: number): ActorActivity {
  return { kind: 'sheltering', source: 'schedule', startedAtRoomNumber: roomNumber };
}

function guardingActivity(roomNumber: number): ActorActivity {
  return { kind: 'guarding', source: 'schedule', startedAtRoomNumber: roomNumber };
}

function isObservableSkyEvent(
  skyEvent: SkyEvent | undefined,
): skyEvent is 'aurora' | 'eclipse' | 'meteorShower' {
  return skyEvent === 'aurora' || skyEvent === 'eclipse' || skyEvent === 'meteorShower';
}

function skyObservationLabel(skyEvent: 'aurora' | 'eclipse' | 'meteorShower'): string {
  switch (skyEvent) {
    case 'aurora':
      return 'Observing aurora';
    case 'eclipse':
      return 'Measuring eclipse shadow';
    case 'meteorShower':
      return 'Counting meteors';
  }
}

function radiantBarkText(actor: Actor, context: ActorRadiantBarkContext): string {
  const { atmosphere, settlement, random } = context;
  const tags = actor.personality;
  const guard = actor.role === 'guard' || actor.role === 'gateGuard';
  let choices: string[];
  switch (atmosphere.globalWeather) {
    case 'storm':
      choices = guard
        ? ['Storm watch. Keep moving.', 'Stay clear of the trees.', 'Find cover if you can.']
        : ['I need to find shelter.', 'That thunder is getting close.', 'What a miserable storm.'];
      break;
    case 'fog':
      choices = ['Fog makes liars useful.', 'Can barely see a thing.', 'Watch where you step.'];
      break;
    case 'rain':
      choices = [
        'Rain changes where people talk.',
        'Some weather, huh?',
        'Everything is getting soaked.',
        'I should have brought an umbrella.',
        'This rain is really settling in.',
        'Well, at least the plants are happy.',
      ];
      if (tags.includes('greedy')) choices.push('Should have brought umbrellas to sell.');
      if (tags.includes('kind')) choices.push('Find some shelter if you can.');
      break;
    case 'heatwave':
      choices = ['Too hot to loiter.', 'I could use some shade.', 'Even the air feels tired.'];
      break;
    case 'coldfront':
      choices = ['Cold like this keeps receipts.', 'I cannot feel my toes.', 'Stay warm out here.'];
      break;
    default:
      if (atmosphere.dayPhase === 'dawn') {
        choices = ['Dawn makes everybody look innocent.', 'Early start today.', 'Morning already?'];
      } else if (atmosphere.dayPhase === 'night') {
        choices = guard
          ? ['Night watch is where trouble gets honest.', 'Quiet watch so far.', 'Stay alert.']
          : ['It is getting late.', 'Hard to see in the dark.', 'The night feels long.'];
        if (settlement && isTownShopRole(actor.role)) {
          choices.push('Even coin needs a rest sometimes.');
        }
      } else {
        choices = settlement
          ? [
              'Town is quiet. That never lasts.',
              'Not much happening today.',
              'Quiet around here for once.',
              'Everybody seems busy.',
              'A little peace and quiet is nice.',
              'Slow day. No complaints.',
              'I wonder what everyone is up to.',
              'Good day to get things done.',
            ]
          : [
              'Quiet out here today.',
              'Nice day for a walk.',
              'Another traveler!',
              'Wonder what is over the next hill.',
              'I have been walking for ages.',
              'Not much happening out here.',
              'Never know what you will find.',
              'Could use a little rest.',
            ];
        choices.push(...livingWorldAmbientLines(actor, context.villageArchetype));
        if (tags.includes('greedy')) {
          choices.push('Anything interesting worth trading?', 'There must be a bargain somewhere.');
        }
        if (tags.includes('kind') || tags.includes('softhearted')) {
          choices.push('Hope your travels are going well.', 'Take care of yourself, traveler.');
        }
        if (tags.includes('cowardly') || tags.includes('paranoid')) {
          choices.push('Did you hear something?', 'I do not trust that noise.');
        }
        if (tags.includes('sharp') || tags.includes('deadpan') || tags.includes('cynical')) {
          choices.push('Well, that is something.', 'Quiet. Suspiciously quiet.');
        }
      }
  }
  return pickFreshVoice(choices, context.recentLines ?? [], random) ?? choices[0];
}
