import { describe, expect, it } from 'vitest';
import {
  startFishingDerby,
  recordDerbyCatch,
  finishFishingDerby,
  derbyStandings,
} from '../fishingDerby.js';

describe('fishing derby', () => {
  const start = () =>
    startFishingDerby('1,1,0', 1000, [
      { id: 'a', name: 'Angler', species: 'human', home: { x: 1, y: 1 }, work: { x: 1, y: 1 } },
    ]);
  it('counts only real catches in the encounter before time expires', () => {
    const derby = start();
    expect(recordDerbyCatch(derby, 'elsewhere', 2000)).toBe(derby);
    expect(recordDerbyCatch(derby, derby.roomId, 181000)).toBe(derby);
    expect(recordDerbyCatch(derby, derby.roomId, 2000).playerCatches).toBe(1);
  });
  it('settles once and requires beating the competition', () => {
    const derby = start();
    expect(finishFishingDerby(derby, 180999)).toBe(derby);
    expect(derbyStandings(derby, 181000)[0]?.catches).toBe(5);
    expect(finishFishingDerby({ ...derby, playerCatches: 5 }, 181000).result).toBe('lost');
    const won = finishFishingDerby({ ...derby, playerCatches: 6 }, 181000);
    expect(won.result).toBe('won');
    expect(finishFishingDerby(won, 190000)).toBe(won);
  });
});
