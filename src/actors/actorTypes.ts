/**
 * Actor Types
 */
import type { AnimalType } from '../animals/types.js';
import type { FactionId } from '../factions/factions.js';
import type {
  RelationshipPersonality,
  RelationshipSpecies,
  RelationshipStage,
} from '../relationships/relationshipTypes.js';
import type { DayPhase } from '../world/atmosphereTypes.js';

export type ActorKind =
  | 'civilian'
  | 'shopkeeper'
  | 'guard'
  | 'criminal'
  | 'animal'
  | 'enemy'
  | 'follower'
  | 'summon'
  | 'supernatural'
  | 'boss'
  | 'wanderer';

export type ActorRole =
  | 'resident'
  | 'beggar'
  | 'shopkeeper'
  | 'equipmentMerchant'
  | 'potionMaker'
  | 'butcher'
  | 'gunsmith'
  | 'gardener'
  | 'barber'
  | 'cardDealer'
  | 'physicalTrainer'
  | 'mapper'
  | 'wizard'
  | 'innkeeper'
  | 'civicOfficial'
  | 'guard'
  | 'gateGuard'
  | 'bartender'
  | 'cook'
  | 'hunter'
  | 'fisher'
  | 'trapper'
  | 'thief'
  | 'thiefContact'
  | 'guildContact'
  | 'blackMarketMerchant'
  | 'scribe'
  | 'goblinMerchant'
  | 'goblinClerk'
  | 'goblinPriest'
  | 'bandit'
  | 'animalPrey'
  | 'animalPredator'
  | 'pet'
  | 'questGiver'
  | 'romanceCandidate'
  | 'angel'
  | 'goblinAngel'
  | 'summon'
  | 'wanderingCounterpart'
  | 'duelist'
  | 'boss';

export type ActorSpecies =
  | 'human'
  | 'goblin'
  | 'angel'
  | 'goblinAngel'
  | 'moleman'
  | 'animal'
  | 'beast'
  | 'snake'
  | 'shark'
  | 'unknown';

export type ActorThickness = 'thin' | 'medium' | 'thick';

export type ActorPersonalityTag =
  | 'practical'
  | 'cowardly'
  | 'greedy'
  | 'kind'
  | 'religious'
  | 'romantic'
  | 'hungry'
  | 'paranoid'
  | 'bureaucratic'
  | 'violent'
  | 'poetic'
  | 'deadpan'
  | 'sharp'
  | 'regal'
  | 'goblin'
  | 'melancholy'
  | 'brave'
  | 'nosy'
  | 'petty'
  | 'lawful'
  | 'criminal'
  | 'sentimental'
  | 'lonely'
  | 'vengeful'
  | 'idealistic'
  | 'cynical'
  | 'softhearted'
  | 'statusHungry';

export interface ActorMood {
  fear: number;
  anger: number;
  trust: number;
  affection: number;
  greed: number;
  hunger: number;
  curiosity: number;
  grief: number;
  stress: number;
}

export interface ActorNeeds {
  food: number;
  safety: number;
  money: number;
  social: number;
  rest: number;
  duty: number;
  curiosity: number;
  revenge: number;
  faith: number;
  status: number;
}

export interface ActorOpinion {
  targetId: string;
  trust: number;
  fear: number;
  respect: number;
  affection: number;
  resentment: number;
  attraction: number;
  debt: number;
}

export type ActorMemorySource = 'witnessed' | 'heard' | 'personal' | 'rumor' | 'system';

export interface ActorMemory {
  id: string;
  eventId?: string;
  type: string;
  summary: string;
  source: ActorMemorySource;
  intensity: number;
  roomId?: string;
  targetActorIds?: string[];
  tags: string[];
  createdAtRoomNumber?: number;
  expiresAtRoomNumber?: number;
}

export interface ActorSocialLink {
  actorId: string;
  relationship:
    | 'family'
    | 'friend'
    | 'rival'
    | 'lover'
    | 'spouse'
    | 'ex'
    | 'boss'
    | 'debtor'
    | 'creditor'
    | 'factionAlly'
    | 'unknown';
  strength: number;
  knownToPlayer?: boolean;
}

export interface ActorHealth {
  current: number;
  max: number;
  state: 'healthy' | 'wounded' | 'downed' | 'dead';
}

export interface ActorCombatProfile {
  armed: boolean;
  ranged: boolean;
  melee: boolean;
  canBeEatenWhenHostile: boolean;
  weapons?: ActorWeaponEntry[];
  activeWeaponId?: string;
  firearmWindup?: ActorFirearmWindup;
  specialization?: ActorCombatSpecialization;
  chillTicks?: number;
  slashCooldown?: number;
  surrenderChance?: number;
}

export type ActorCombatPotion = 'potion-shield' | 'potion-speed-boost';

export type ActorArcaneWindup =
  | { kind: 'drink'; roomId: string; ticks: number }
  | {
      kind: 'firebolt';
      roomId: string;
      ticks: number;
      direction: { x: number; y: number };
      targetActorId?: string;
    };

/** Equipment and learned actions are independent of profession or faction. */
export interface ActorCombatSpecialization {
  spell?: 'firebolt';
  spellTome?: boolean;
  carriedPotion: ActorCombatPotion | null;
  potionTicks?: number;
  potionEffect?: 'shield' | 'speed';
  arcaneWindup?: ActorArcaneWindup;
  lootWeaponId?: string;
}

/** A committed shot belongs to the firing Actor, not its render body. */
export interface ActorFirearmWindup {
  roomId: string;
  weapon: ActorWeaponEntry;
  direction: { x: number; y: number };
  ticks: number;
  duration: number;
  targetActorId?: string;
}

export interface ActorWeaponEntry {
  id: string;
  kind: 'firearm' | 'sword';
  label: string;
  damage: number;
  range: number;
  cooldownRooms: number;
}

export type ActorHostilityState =
  | 'friendly'
  | 'neutral'
  | 'suspicious'
  | 'afraid'
  | 'hostile'
  | 'fleeing'
  | 'surrendering'
  | 'downed'
  | 'dead';

export type ActorBrainId =
  | 'resident'
  | 'shopkeeper'
  | 'guard'
  | 'thief'
  | 'animalPrey'
  | 'animalPredator'
  | 'enemyRanged'
  | 'enemyMelee'
  | 'romance'
  | 'none';

export type ActorScheduledBehavior =
  | 'idle'
  | 'emerge'
  | 'forage'
  | 'graze'
  | 'seekDen'
  | 'sleep'
  | 'hide'
  | 'hunt'
  | 'roam'
  | 'scout'
  | 'camp'
  | 'patrol'
  | 'raid'
  | 'ambush'
  | 'work'
  | 'goHome'
  | 'guardPost'
  | 'socialize';

export type ActorScheduleRoomTarget =
  | 'current'
  | 'home'
  | 'work'
  | 'sleep'
  | 'fixedPost'
  | 'firstPatrol';

export interface ActorScheduleRoutine {
  behavior: ActorScheduledBehavior;
  goalKind: ActorGoalKind;
  priority: number;
  roomTarget?: ActorScheduleRoomTarget;
}

export interface ActorSchedule {
  policyId?: string;
  routines?: Partial<Record<DayPhase, ActorScheduleRoutine>>;
  homeRoomId?: string;
  workRoomId?: string;
  sleepRoomId?: string;
  homePosition?: { x: number; y: number };
  workPosition?: { x: number; y: number };
  sleepPosition?: { x: number; y: number };
  patrolRoomIds?: string[];
  fixedPostRoomId?: string;
  fixedPostPosition?: { x: number; y: number };
  permanentDuty?: boolean;
}

export type ActorActivityKind =
  | 'idle'
  | 'walking'
  | 'merchant'
  | 'drinking'
  | 'dealing-cards'
  | 'mapping'
  | 'alchemy'
  | 'cooking'
  | 'training'
  | 'repairing'
  | 'talking'
  | 'combat-melee'
  | 'combat-ranged'
  | 'guarding'
  | 'fishing'
  | 'observing-sky'
  | 'fleeing'
  | 'sheltering'
  | 'sleeping'
  | 'dead';

export interface ActorActivity {
  kind: ActorActivityKind;
  source: 'brain' | 'schedule' | 'combat' | 'social' | 'system';
  targetActorId?: string;
  label?: string;
  startedAtRoomNumber?: number;
  endsAtRoomNumber?: number;
}

export type ActorGoalKind =
  | 'idle'
  | 'wander'
  | 'seekPlayer'
  | 'travelToRoom'
  | 'work'
  | 'goHome'
  | 'socialize'
  | 'attackActor'
  | 'defendArea'
  | 'flee'
  | 'sleep';

export interface ActorGoal {
  kind: ActorGoalKind;
  priority: number;
  roomId?: string;
  targetActorId?: string;
  targetPosition?: { x: number; y: number };
  reason?: string;
}

/** Deep equality for the small ActorGoal payload. */
export function actorGoalEquals(
  left: ActorGoal | undefined,
  right: ActorGoal | undefined,
): boolean {
  return (
    left === right ||
    (left?.kind === right?.kind &&
      left?.priority === right?.priority &&
      left?.roomId === right?.roomId &&
      left?.targetActorId === right?.targetActorId &&
      left?.targetPosition?.x === right?.targetPosition?.x &&
      left?.targetPosition?.y === right?.targetPosition?.y &&
      left?.reason === right?.reason)
  );
}

export interface ActorTargetThreat {
  targetActorId: string;
  source: 'faction' | 'personal' | 'crime' | 'script' | 'combat' | 'system';
  reason: string;
  startedAtRoomNumber?: number;
}

export interface ActorPlayerHostility {
  state: Exclude<ActorHostilityState, 'dead'>;
  reason: string;
  startedAtRoomNumber?: number;
}

export interface ActorPresence {
  roomId: string;
  position: { x: number; y: number };
  materialized: boolean;
  anchor?: { x: number; y: number };
  wanderRadius?: number;
  stationary?: boolean;
}

export interface ActorSpeechBubble {
  text: string;
  baseText?: string;
  category?: 'ambient' | 'reactive' | 'social';
  targetActorId?: string;
  createdAtRoomNumber?: number;
  expiresAtRoomNumber?: number;
  createdAtMs?: number;
  expiresAtMs?: number;
}

export type ActorSoulRevealKey =
  | 'personalityHint'
  | 'opinionHint'
  | 'socialLink'
  | 'insecurity'
  | 'wound'
  | 'contradiction'
  | 'secret'
  | 'loreBomb';

export interface ActorSoulProfile {
  wound?: string;
  insecurity?: string;
  longing?: string;
  contradiction?: string;
  secret?: string;
  relationshipFear?: string;
  confessionStyle?: string;
  revealed: Partial<Record<ActorSoulRevealKey, boolean>>;
}

export interface ActorLoreProfile {
  scale: 'none' | 'local' | 'regional' | 'kingdom' | 'mythic';
  knowsAboutKing: boolean;
  kingOpinion?: 'loyal' | 'afraid' | 'bitter' | 'mocking' | 'conflicted' | 'secretlyRoyal';
  secretType?: 'royal' | 'war' | 'religion' | 'crime' | 'family' | 'exile' | 'guild' | 'debt';
  anchorEvent?: string;
  anchorPlace?: string;
  anchorInstitution?: string;
  officialVersionBelief: number;
  bitternessTowardKing: number;
  revealedLoreIds: string[];
}

export interface ActorRemains {
  kind: 'body' | 'grave';
  score: number;
  inventory: Record<string, number>;
  discoveredAtMs?: number;
}

export interface Actor {
  id: string;
  kind: ActorKind;
  role: ActorRole;
  species: ActorSpecies;
  thickness: ActorThickness;
  displayName: string;
  shortName?: string;
  epithet?: string;
  shopProfileId?: string;
  factionId?: FactionId | string;
  townId?: string;
  homeRoomId?: string;
  workRoomId?: string;
  currentRoomId?: string;
  portraitId?: string;
  voiceProfileId?: string;
  personality: ActorPersonalityTag[];
  mood: ActorMood;
  needs: ActorNeeds;
  opinions: Record<string, ActorOpinion>;
  /** Last applied dating score contribution, so unrelated world opinions are never reset. */
  datingContribution?: Omit<ActorOpinion, 'targetId' | 'debt'>;
  relationships: ActorSocialLink[];
  memory: ActorMemory[];
  health?: ActorHealth;
  combat?: ActorCombatProfile;
  hostility?: ActorHostilityState;
  playerHostility?: ActorPlayerHostility;
  targetedThreat?: ActorTargetThreat;
  presence?: ActorPresence;
  scheduleGoal?: ActorGoal;
  goal?: ActorGoal;
  goalStack?: ActorGoal[];
  activity?: ActorActivity;
  speech?: ActorSpeechBubble;
  inventory?: Record<string, number>;
  remains?: ActorRemains;
  soul?: ActorSoulProfile;
  lore?: ActorLoreProfile;
  schedule?: ActorSchedule;
  brainId?: ActorBrainId;
  knownToPlayer?: boolean;
  focus?: number;
  flags: Record<string, unknown>;
  createdAtRoomNumber?: number;
  lastSeenRoomNumber?: number;
}

export type ActorPromotionReason =
  | 'repeatedEncounter'
  | 'romance'
  | 'marriage'
  | 'spared'
  | 'witnessedMajorEvent'
  | 'survivedCombat'
  | 'pet'
  | 'quest'
  | 'playerFocus';

export interface ActorSaveData {
  version: number;
  actors: Record<string, Actor>;
  knownActorIds: string[];
  promotedActorIds: string[];
  deadActorIds: string[];
}

export interface EnsureTownResidentActorArgs {
  actorId?: string;
  residentId: string;
  name: string;
  role: ActorRole;
  factionId?: string;
  townId: string;
  currentRoomId?: string;
  homeRoomId?: string;
  workRoomId?: string;
  postPosition?: { x: number; y: number };
  portraitId?: string;
  createdAtRoomNumber?: number;
}

export interface EnsureAnimalActorArgs {
  actorId?: string;
  animalId: string;
  animalType: AnimalType;
  animalName: string;
  roomId: string;
  isTamed?: boolean;
  currentHearts?: number;
  maxHearts?: number;
  createdAtRoomNumber?: number;
}

export interface EnsureEnemyActorArgs {
  actorId?: string;
  enemyId: string;
  roomId: string;
  name?: string;
  encounterKind?: string;
  currentHearts?: number;
  maxHearts?: number;
  createdAtRoomNumber?: number;
}

export interface EnsureRelationshipActorArgs {
  actorId?: string;
  relationshipId: string;
  displayName: string;
  species: RelationshipSpecies;
  personality?: RelationshipPersonality;
  factionId?: string;
  homeRoomId?: string;
  portraitId?: string;
  stage?: RelationshipStage;
  createdAtRoomNumber?: number;
}

export interface EnsureWandererActorArgs {
  actorId?: string;
  role?: ActorRole;
  species?: ActorSpecies;
  personality?: ActorPersonalityTag[];
  wounded?: boolean;
  encounterId: string;
  displayName: string;
  roomId?: string;
  portraitId?: string;
  createdAtRoomNumber?: number;
}
