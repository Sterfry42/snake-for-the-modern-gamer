export type WorldEventType =
  | 'farm-raided'
  | 'farm-claimed'
  | 'crop-harvested'
  | 'contraband-sale'
  | 'greenhouse-destroyed'
  | 'municipal-garden-designated'
  | 'actor-spawned'
  | 'actor-talked'
  | 'actor-asked-around'
  | 'actor-asked-personally'
  | 'actor-personal-reveal'
  | 'actor-rumor-shared'
  | 'animal-hunted'
  | 'animal-startled'
  | 'animal-tamed'
  | 'enemy-defeated'
  | 'humanoid-eaten'
  | 'item-used'
  | 'bomb-armed'
  | 'bomb-exploded'
  | 'food-cooked'
  | 'shop-purchase'
  | 'gate-opened'
  | 'campaign-event'
  | 'mayoral-election-result'
  | 'quest-completed'
  | 'quest-story-action'
  | 'pickpocket'
  | 'town-crime'
  | 'vehicle-carjacked'
  | 'vehicle-crashed'
  | 'vehicle-driver-assisted'
  | 'relationship-choice'
  | 'player-low-health'
  | 'player-death'
  | 'player-revival'
  | 'bandit-raid-started'
  | 'bandit-raid-ended'
  | 'faction-skirmish-started'
  | 'faction-skirmish-ended'
  | 'room-entered'
  | 'bullet-train-departed'
  | 'bullet-train-arrived'
  // Weather & Season Events
  | 'weather-change'
  | 'season-change'
  | 'thunderclap'
  | 'lightning-strike'
  | 'firstSnow'
  | 'springThaw'
  | 'heatwave-warning'
  | 'storm-approaching'
  | 'fog-rolling-in'
  | 'apple-weather-effect'
  | 'animal-weather-behavior'
  // Mutation Events
  | 'mutation:discovered'
  | 'mutation:traitGained'
  | 'mutation:traitExpired'
  | 'mutation:evolvedAppleSpawned'
  | 'mutation:appleEaten'
  | 'mutation:goldStabilize'
  // Ecosystem Events
  | 'ecosystem-predator-outbreak'
  | 'ecosystem-herbivore-migration'
  | 'ecosystem-plague'
  | 'ecosystem-famine'
  | 'ecosystem-mating-season'
  | 'ecosystem-recovery'
  | 'settlement-founded'
  | 'settlement-dissolved'
  | 'kingdom-formed'
  | 'trade-route-established'
  | 'war-declared'
  | 'peace-treaty'
  | 'territory-captured'
  | 'territory-liberated'
  | 'alliance-formed'
  | 'alliance-broken'
  | 'mercenary-contracted'
  | 'treaty-signed'
  | 'betrayal'
  | 'royal-event'
  | 'photo-taken'
  | 'modern-run-synergy'
  | 'companion-bond-milestone'
  | 'companion-bred'
  | 'companion-trait-gained'
  | 'animal-market-restocked';

export interface WorldEvent {
  id: string;
  type: WorldEventType;
  roomId?: string;
  sourceActorId?: string;
  targetActorIds: string[];
  witnessActorIds: string[];
  severity: number;
  loudness: number;
  tags: string[];
  summary: string;
  createdAtRoomNumber?: number;
  createdAtMs: number;
  data?: Record<string, unknown>;
}

export interface CreateWorldEventInput {
  type: WorldEventType;
  roomId?: string;
  sourceActorId?: string;
  targetActorIds?: string[];
  witnessActorIds?: string[];
  severity?: number;
  loudness?: number;
  tags?: string[];
  summary?: string;
  createdAtRoomNumber?: number;
  data?: Record<string, unknown>;
}

export interface WorldEventSaveData {
  version: number;
  events: WorldEvent[];
}
