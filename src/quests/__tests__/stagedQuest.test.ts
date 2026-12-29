import { describe, expect, it } from 'vitest';
import {
  addStagedInstance,
  findStagedInstance,
  hasStagedInstance,
  normalizeStagedInstances,
  updateStagedInstance,
  type StagedQuestInstance,
} from '../stagedQuest.js';

const baby: StagedQuestInstance = {
  questId: 'find-my-baby',
  giverRoomId: '0,0,0',
  stage: 'find-baby',
};
const bouquet: StagedQuestInstance = {
  questId: 'deep-lying-bouquet',
  giverRoomId: '1,0,0',
  stage: 'find-bouquet',
};

describe('stagedQuest helpers', () => {
  it('normalizes non-array flag values to empty', () => {
    expect(normalizeStagedInstances(undefined)).toEqual([]);
    expect(normalizeStagedInstances('nope')).toEqual([]);
    expect(normalizeStagedInstances([baby])).toEqual([baby]);
  });

  it('finds and reports instances by quest id', () => {
    const instances = [baby, bouquet];
    expect(hasStagedInstance(instances, 'find-my-baby')).toBe(true);
    expect(hasStagedInstance(instances, 'nope')).toBe(false);
    expect(findStagedInstance(instances, 'deep-lying-bouquet')).toEqual(bouquet);
    expect(findStagedInstance(instances, 'nope')).toBeUndefined();
  });

  it('adds only when absent, preserving order', () => {
    expect(addStagedInstance([baby], bouquet)).toEqual([baby, bouquet]);
    expect(addStagedInstance([baby], { ...baby, stage: 'carry-baby' })).toEqual([baby]);
  });

  it('updates only the matching instance', () => {
    const next = updateStagedInstance([baby, bouquet], 'find-my-baby', (current) => ({
      ...current,
      stage: 'carry-baby',
    }));
    expect(next).toEqual([{ ...baby, stage: 'carry-baby' }, bouquet]);
  });
});
