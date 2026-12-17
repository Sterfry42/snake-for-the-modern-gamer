import type { SnakeGame } from '../game/snakeGame.js';
import type { DatingSceneButton } from '../ui/datingScenePopup.js';
import type { DateBackdrop } from './dateSession.js';
import type {
  DatingBranchChoice,
  RelationshipCandidateProfile,
  RelationshipChoice,
  RelationshipOutcomeTier,
  RelationshipPersonality,
} from './relationshipTypes.js';
import { FLIRT_QUESTIONS, quickFlirtEvent } from './quickFlirt.js';
import { DATE_VENUES, startDateSession, dateEvent, type DateSession } from './dateSession.js';

export type DatingSequencePage = {
  line: string;
  result?: string;
  lineIsNarration?: boolean;
  actions?: readonly DatingSceneButton[];
  juiceTier?: RelationshipOutcomeTier;
  backdrop?: DateBackdrop;
  dateTitle?: string;
  chemistry?: number;
};

export type DatingBranchResult = {
  text: string;
  outcome?: RelationshipChoice;
  tags?: DatingBranchChoice['tags'];
  targetTier?: RelationshipOutcomeTier;
  label?: string;
  followUpPages?: DatingSequencePage[];
};

export interface DatingSequenceEvent {
  pages: DatingSequencePage[];
  branchResults: Record<string, DatingBranchResult>;
}

export class DatingScenarioDirector {
  private readonly recent = new Map<string, string[]>();
  private nextDateId = 0;
  constructor(private readonly snakeGame: SnakeGame) {}

  private pick<T extends { id: string }>(key: string, candidates: readonly T[]): T {
    const recent = this.recent.get(key) ?? [];
    const unseen = candidates.filter((candidate) => !recent.includes(candidate.id));
    const pool = unseen.length ? unseen : candidates;
    const picked = pool[Math.floor(this.snakeGame.rng() * pool.length)] ?? pool[0]!;
    this.recent.set(key, [picked.id, ...recent].slice(0, 4));
    return picked;
  }

  private personality(profile: RelationshipCandidateProfile): RelationshipPersonality {
    const state = this.snakeGame.getRelationshipState(profile);
    if (state?.personality) return state.personality;
    if (profile.personality) return profile.personality;
    if (profile.species === 'goblin' || profile.species === 'goblin-angel') return 'sharp';
    if (profile.species === 'angel') return 'regal';
    const personalities = ['poetic', 'deadpan', 'hungry', 'regal', 'sharp'] as const;
    let hash = 0;
    for (const char of profile.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return personalities[hash % personalities.length]!;
  }

  startDate(profile: RelationshipCandidateProfile): DateSession {
    const key = `${this.snakeGame.getLocalPlayerId()}:${profile.id}:date`;
    const venues = Object.keys(DATE_VENUES) as Array<keyof typeof DATE_VENUES>;
    const venue = this.pick(
      key,
      venues.map((id) => ({ id })),
    ).id;
    return startDateSession(
      ++this.nextDateId,
      venue,
      this.personality(profile),
      this.snakeGame.getRelationshipState(profile)?.stage ?? 'stranger',
    );
  }

  createDatingSequenceEvent(
    profile: RelationshipCandidateProfile,
    kind: Extract<RelationshipChoice, 'talk' | 'flirt' | 'date'>,
  ): DatingSequenceEvent {
    if (kind === 'date') return dateEvent(this.startDate(profile));
    const key = `${this.snakeGame.getLocalPlayerId()}:${profile.id}:flirt`;
    return quickFlirtEvent(this.pick(key, FLIRT_QUESTIONS), this.personality(profile), () =>
      this.snakeGame.rng(),
    );
  }

  normalizeDatingBranchChoice(actionId: string, result?: DatingBranchResult): DatingBranchChoice {
    const label = result?.label ?? actionId;
    return {
      id: actionId,
      label,
      line: result?.text ?? label,
      tags: result?.tags ?? [],
      targetTier: result?.targetTier,
      outcomeLines:
        result?.targetTier && result.text ? { [result.targetTier]: result.text } : undefined,
    };
  }
}
