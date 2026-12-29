export type StagedQuestStage =
  | 'visit-offices'
  | 'return-to-giver'
  | 'find-baby'
  | 'carry-baby'
  | 'find-bouquet'
  | 'carry-bouquet'
  | 'find-goblin-stamp'
  | 'carry-goblin-stamp'
  | 'survive-freak-you'
  | 'find-forest-teleporter'
  | 'find-heliopause-artifact'
  | 'buy-substance'
  | 'escape-radiation'
  | 'completed'
  | 'failed';

export interface StagedQuestOffice {
  id: string;
  roomId: string;
  paid: boolean;
  method?: 'score' | 'length' | 'duel';
}

export interface StagedQuestInstance {
  questId: string;
  giverRoomId: string;
  stage: StagedQuestStage;
  targetRoomId?: string;
  deepRoomId?: string;
  merchantRoomId?: string;
  returnTeleporterRoomId?: string;
  offices?: StagedQuestOffice[];
  carriedItemId?: string;
  remainingRadiationMs?: number;
  totalRadiationMs?: number;
  bossId?: string;
  relationshipId?: string;
  failureReason?: string;
}

/** Accept a flag value as instances; anything else is empty. */
export function normalizeStagedInstances(value: unknown): StagedQuestInstance[] {
  return Array.isArray(value) ? (value as StagedQuestInstance[]) : [];
}

export function hasStagedInstance(instances: readonly StagedQuestInstance[], questId: string) {
  return instances.some((instance) => instance.questId === questId);
}

export function findStagedInstance(instances: readonly StagedQuestInstance[], questId: string) {
  return instances.find((instance) => instance.questId === questId);
}

export function addStagedInstance(
  instances: readonly StagedQuestInstance[],
  instance: StagedQuestInstance,
) {
  return hasStagedInstance(instances, instance.questId) ? [...instances] : [...instances, instance];
}

export function updateStagedInstance(
  instances: readonly StagedQuestInstance[],
  questId: string,
  updater: (instance: StagedQuestInstance) => StagedQuestInstance,
) {
  return instances.map((instance) => (instance.questId === questId ? updater(instance) : instance));
}
