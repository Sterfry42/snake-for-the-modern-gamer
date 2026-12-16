/**
 * Quest Controller
 */
import type { Quest, QuestRuntime } from '../quests/quest.js';
import type { QuestRegistry } from '../quests/questRegistry.js';
import { BOUNTY_QUEST_IDS, isQuestInCirculation } from '../quests/questOfferPolicy.js';

export interface QuestGiverRequest {
  quest: Quest | null;
  state: 'available' | 'active' | 'completed' | 'none';
}

export interface QuestControllerOptions {
  initialQuestCount?: number;
  initialQuestIds?: string[];
  maxActiveQuests?: number;
  questOfferChance?: number;
  rng?: () => number;
}

export class QuestController {
  private active: Quest[] = [];
  private completed: string[] = [];
  private accepted: string[] = [];
  private offered: Quest | null = null;
  private offeredByRoomId: string | undefined;
  private giverAssignments = new Map<string, string>();

  private readonly initialQuestCount: number;
  private readonly initialQuestIds: string[];
  private readonly maxActiveQuests: number;
  private readonly rng: () => number;

  constructor(
    private readonly registry: QuestRegistry,
    options: QuestControllerOptions = {},
  ) {
    this.initialQuestCount = options.initialQuestCount ?? 3;
    this.initialQuestIds = options.initialQuestIds ?? [];
    this.maxActiveQuests = options.maxActiveQuests ?? 5;
    this.rng = options.rng ?? Math.random;
  }

  reset(runtime: QuestRuntime): void {
    this.active = [];
    this.completed = [];
    this.accepted = [];
    this.offered = null;
    this.offeredByRoomId = undefined;
    this.giverAssignments.clear();
    this.assignInitialQuests(runtime);
  }

  getActive(): Quest[] {
    return this.active.slice();
  }

  getCompletedIds(): string[] {
    return this.completed.slice();
  }

  getAcceptedIds(): string[] {
    return this.accepted.slice();
  }

  getOffered(): Quest | null {
    return this.offered;
  }

  restoreQuestIds(
    state: { active?: string[]; completed?: string[]; accepted?: string[] },
    runtime: QuestRuntime,
  ): void {
    void runtime;
    const completed = Array.from(new Set(state.completed ?? []));
    const accepted = Array.from(
      new Set([...(state.accepted ?? []), ...(state.active ?? []), ...completed]),
    );
    const active: Quest[] = [];
    for (const id of state.active ?? []) {
      if (completed.includes(id)) {
        continue;
      }
      const quest = this.registry.getById(id);
      if (!quest || active.some((entry) => entry.id === id)) {
        continue;
      }
      // Saved quest baselines and side effects were restored with player flags.
      // Calling onAccept again here erases progress made before the save.
      active.push(quest);
    }
    this.active = active;
    this.completed = completed;
    this.accepted = accepted;
    this.offered = null;
    this.offeredByRoomId = undefined;
  }

  /** Presentation hydration deliberately does not run quest acceptance/reward callbacks. */
  restoreReplicaQuestIds(state: {
    offeredId?: string;
    active: string[];
    completed: string[];
    accepted: string[];
  }): void {
    this.active = state.active.flatMap((id) => {
      const quest = this.registry.getById(id);
      return quest ? [quest] : [];
    });
    this.completed = [...state.completed];
    this.accepted = [...state.accepted];
    this.offered = state.offeredId ? (this.registry.getById(state.offeredId) ?? null) : null;
    this.offeredByRoomId = undefined;
  }

  acceptOffered(runtime: QuestRuntime, requiredProgression = false): Quest | null {
    if (!this.offered) {
      return null;
    }
    // Do not record acceptance and award a baseline for a quest we cannot track.
    // Keep the offer pending so it can be accepted after a slot opens.
    if (!requiredProgression && this.active.length >= this.maxActiveQuests) {
      return null;
    }
    const quest = this.offered;
    if (
      !isQuestInCirculation(quest.id) ||
      !this.canOfferFromGiver(quest, runtime, this.offeredByRoomId)
    ) {
      this.rejectOffered();
      return null;
    }
    const giverRoomId = this.offeredByRoomId;
    const baselineKey = `quest.baseline.${quest.id}`;
    const previousBaseline = runtime.getFlag(baselineKey);
    // Initialize before consuming the offer. If an initializer throws, the
    // journal still has a valid offer to retry or decline.
    try {
      quest.onAccept(runtime);
      runtime.onQuestAcceptedFromGiver?.(quest, giverRoomId);
    } catch (error) {
      runtime.setFlag(baselineKey, previousBaseline);
      throw error;
    }
    this.offered = null;
    this.offeredByRoomId = undefined;
    if (!this.accepted.includes(quest.id)) {
      this.accepted.push(quest.id);
    }
    if (quest.isCompleted(runtime)) {
      if (!this.completed.includes(quest.id)) {
        this.completed.push(quest.id);
        this.rewardQuest(quest, runtime);
      }
      return quest;
    }
    if (requiredProgression || this.active.length < this.maxActiveQuests) {
      this.active.push(quest);
    }
    return quest;
  }

  rejectOffered(): void {
    this.offered = null;
    this.offeredByRoomId = undefined;
  }

  offerSpecificQuestById(id: string, runtime: QuestRuntime, giverRoomId?: string): Quest | null {
    const quest = this.registry.getById(id);
    if (!quest || !isQuestInCirculation(id)) {
      return null;
    }
    if (!this.canOfferFromGiver(quest, runtime, giverRoomId)) {
      return null;
    }
    if (this.accepted.includes(quest.id) || this.completed.includes(quest.id)) {
      return null;
    }
    if (this.active.some((activeQuest) => activeQuest.id === quest.id)) {
      return quest;
    }
    if (this.offered?.id === quest.id && this.offeredByRoomId === giverRoomId) {
      return quest;
    }
    // A historical/current-state objective may already be satisfied. Accept it
    // normally so the player receives recognition and the reward exactly once.
    this.offered = quest;
    this.offeredByRoomId = giverRoomId;
    if (giverRoomId) {
      this.giverAssignments.set(giverRoomId, quest.id);
    }
    return quest;
  }

  /** Board contracts may recur, but ordinary quests remain one-shot. The current
   * cycle owns the original ID and baseline; completed cycles have a durable tally. */
  getBoardBounties(runtime: QuestRuntime, worldDay: number): Quest[] {
    return this.registry.getAll().filter((quest) => {
      if (!BOUNTY_QUEST_IDS.has(quest.id) || !isQuestInCirculation(quest.id)) return false;
      if (this.active.some((entry) => entry.id === quest.id) || this.offered?.id === quest.id)
        return false;
      if (!this.accepted.includes(quest.id)) return true;
      if (!this.completed.includes(quest.id)) return false;
      const day = runtime.getFlag<number>('quest.bounty.lastDay.' + quest.id);
      return day === undefined || worldDay > day;
    });
  }

  acceptBoardBounty(id: string, runtime: QuestRuntime, worldDay: number): Quest | null {
    if (this.active.length >= this.maxActiveQuests) return null;
    const quest = this.getBoardBounties(runtime, worldDay).find((entry) => entry.id === id);
    if (!quest) return null;
    // Do not erase completion history until a new cycle can actually be accepted.
    if (this.completed.includes(id)) {
      const key = 'quest.bounty.count.' + id;
      if (runtime.getFlag<number>(key) === undefined) runtime.setFlag(key, 1);
      this.completed = this.completed.filter((entry) => entry !== id);
      this.accepted = this.accepted.filter((entry) => entry !== id);
    }
    this.offered = quest;
    this.offeredByRoomId = undefined;
    runtime.setFlag('quest.bounty.lastDay.' + id, worldDay);
    return this.acceptOffered(runtime);
  }

  private rewardQuest(quest: Quest, runtime: QuestRuntime): void {
    quest.onReward(runtime);
    if (BOUNTY_QUEST_IDS.has(quest.id)) {
      const key = 'quest.bounty.count.' + quest.id;
      runtime.setFlag(key, (runtime.getFlag<number>(key) ?? 0) + 1);
    }
  }

  getOfferableQuests(runtime: QuestRuntime, giverRoomId?: string): Quest[] {
    return this.collectEligibleQuests(runtime, giverRoomId);
  }

  acceptSpecificQuestById(id: string, runtime: QuestRuntime, giverRoomId?: string): Quest | null {
    const quest = this.offerSpecificQuestById(id, runtime, giverRoomId);
    if (!quest || this.active.some((activeQuest) => activeQuest.id === quest.id)) {
      return quest;
    }
    return this.acceptOffered(runtime);
  }

  offerNow(runtime: QuestRuntime): Quest | null {
    void runtime;
    return null;
  }

  maybeCreateOffer(paused: boolean, runtime: QuestRuntime): Quest | null {
    void paused;
    void runtime;
    return null;
  }

  /** Read-only preview: opening an interaction menu cannot reserve an offer or consume RNG. */
  hasQuestForGiver(
    roomId: string,
    runtime: QuestRuntime,
    eligible: (quest: Quest) => boolean = () => true,
  ): boolean {
    const assignedId = this.giverAssignments.get(roomId);
    const assigned = assignedId ? this.registry.getById(assignedId) : undefined;
    if (
      assigned &&
      eligible(assigned) &&
      isQuestInCirculation(assigned.id) &&
      this.canOfferFromGiver(assigned, runtime, roomId)
    ) {
      return !this.completed.includes(assigned.id);
    }
    return this.collectEligibleQuests(runtime, roomId).some(eligible);
  }

  getQuestForGiver(
    roomId: string,
    runtime: QuestRuntime,
    eligible: (quest: Quest) => boolean = () => true,
  ): QuestGiverRequest {
    let assignedId = this.giverAssignments.get(roomId);
    let quest = assignedId ? (this.registry.getById(assignedId) ?? null) : null;
    if (
      quest &&
      (!eligible(quest) ||
        !isQuestInCirculation(quest.id) ||
        !this.canOfferFromGiver(quest, runtime, roomId))
    ) {
      this.giverAssignments.delete(roomId);
      if (this.offeredByRoomId === roomId && this.offered?.id === quest.id) {
        this.rejectOffered();
      }
      assignedId = undefined;
      quest = null;
    }

    if (!quest) {
      quest = this.pickEligibleQuest(runtime, roomId, eligible);
      if (!quest) {
        return { quest: null, state: 'none' };
      }
      this.giverAssignments.set(roomId, quest.id);
    }

    if (this.accepted.includes(quest.id) || this.completed.includes(quest.id)) {
      return {
        quest,
        state: this.completed.includes(quest.id) ? 'completed' : 'active',
      };
    }

    if (this.active.some((activeQuest) => activeQuest.id === quest.id)) {
      return { quest, state: 'active' };
    }

    this.offered = quest;
    this.offeredByRoomId = roomId;
    return { quest, state: 'available' };
  }

  handleCompletions(runtime: QuestRuntime): Quest[] {
    const stillActive: Quest[] = [];
    const completedNow: Quest[] = [];

    for (const quest of this.active) {
      if (!this.completed.includes(quest.id) && quest.isCompleted(runtime)) {
        this.completed.push(quest.id);
        completedNow.push(quest);
      } else {
        stillActive.push(quest);
      }
    }

    this.active = stillActive.filter((quest) => !this.completed.includes(quest.id));
    if (completedNow.length === 0) return [];
    for (const quest of completedNow) {
      this.rewardQuest(quest, runtime);
    }

    return completedNow;
  }

  completeQuestById(id: string, runtime: QuestRuntime): Quest | null {
    const quest = this.registry.getById(id);
    if (!quest || this.completed.includes(id)) {
      return null;
    }
    if (!this.accepted.includes(id)) {
      this.accepted.push(id);
    }
    this.active = this.active.filter((activeQuest) => activeQuest.id !== id);
    this.completed.push(id);
    this.rewardQuest(quest, runtime);
    return quest;
  }

  failQuestById(id: string): void {
    if (!this.accepted.includes(id)) {
      this.accepted.push(id);
    }
    this.active = this.active.filter((activeQuest) => activeQuest.id !== id);
    for (const [roomId, assignedId] of this.giverAssignments) {
      if (assignedId === id) {
        this.giverAssignments.delete(roomId);
      }
    }
  }

  private assignNewQuests(runtime: QuestRuntime, requestedCount: number): void {
    const available = this.collectEligibleQuests();
    const maxAssignable = Math.min(requestedCount, this.maxActiveQuests - this.active.length);

    for (let i = 0; i < maxAssignable && available.length > 0; i++) {
      const questIndex = Math.floor(this.rng() * available.length);
      const quest = available.splice(questIndex, 1)[0];
      quest.onAccept(runtime);
      if (!this.accepted.includes(quest.id)) {
        this.accepted.push(quest.id);
      }
      this.active.push(quest);
      if (quest.isCompleted(runtime)) {
        this.completed.push(quest.id);
        this.rewardQuest(quest, runtime);
      }
    }
  }

  private assignInitialQuests(runtime: QuestRuntime): void {
    let remaining = this.initialQuestCount;
    if (this.initialQuestIds.length > 0 && remaining > 0) {
      for (const id of this.initialQuestIds) {
        if (remaining <= 0 || this.active.length >= this.maxActiveQuests) {
          break;
        }
        const quest = this.registry.getById(id);
        if (!quest || !isQuestInCirculation(id)) {
          continue;
        }
        if (this.active.some((q) => q.id === quest.id) || this.completed.includes(quest.id)) {
          continue;
        }
        this.active.push(quest);
        quest.onAccept(runtime);
        if (!this.accepted.includes(quest.id)) {
          this.accepted.push(quest.id);
        }
        remaining -= 1;
        if (quest.isCompleted(runtime)) {
          this.completed.push(quest.id);
          this.rewardQuest(quest, runtime);
        }
      }
    }
    if (remaining > 0) {
      this.assignNewQuests(runtime, remaining);
    }
  }

  private collectEligibleQuests(runtime?: QuestRuntime, giverRoomId?: string): Quest[] {
    const exclude = new Set<string>([
      ...this.accepted,
      ...this.completed,
      ...this.active.map((q) => q.id),
    ]);
    if (this.offered) {
      exclude.add(this.offered.id);
    }
    return this.registry
      .getAvailable(exclude)
      .filter(
        (quest) =>
          isQuestInCirculation(quest.id) && this.canOfferFromGiver(quest, runtime, giverRoomId),
      );
  }

  private pickEligibleQuest(
    runtime?: QuestRuntime,
    giverRoomId?: string,
    eligible: (quest: Quest) => boolean = () => true,
  ): Quest | null {
    const available = this.collectEligibleQuests(runtime, giverRoomId).filter(eligible);
    if (available.length === 0) {
      return null;
    }
    return available[Math.floor(this.rng() * available.length)] ?? null;
  }

  private canOfferFromGiver(quest: Quest, runtime?: QuestRuntime, giverRoomId?: string): boolean {
    if (quest.encounterOnly && (!runtime || !giverRoomId)) return false;
    if (!runtime) {
      return true;
    }
    if (!giverRoomId) {
      return !(runtime.requiresQuestGiver?.(quest.id) ?? false);
    }
    return runtime.canOfferQuestFromGiver?.(quest.id, giverRoomId) ?? true;
  }
}
