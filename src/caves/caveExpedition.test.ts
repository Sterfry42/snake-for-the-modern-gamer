import { describe, expect, it } from 'vitest';
import { deepPassageDestination, expeditionPortals, expeditionZones } from './caveExpedition.js';
import { parseSubworldRoomId, subworldRoomId } from '../world/subworldAddress.js';

describe('subworld topology', () => {
  it('keeps legacy origin IDs and separates local depth from global depth', () => {
    const root = 'cave:12,-8,0:0';
    expect(subworldRoomId(root, { x: 0, y: 0, z: 0 })).toBe(root);
    expect(parseSubworldRoomId(subworldRoomId(root, { x: 0, y: 0, z: -5 }))).toEqual({
      instanceId: root, local: { x: 0, y: 0, z: -5 },
    });
    expect(parseSubworldRoomId('layer:town:building')?.instanceId).toBe('layer:town:building');
    expect(parseSubworldRoomId('12,-8,0')).toBeUndefined();
  });
  it('makes the descent six connected chambers and only exits five layers below at the end', () => {
    const zones = expeditionZones('deepPassage')!;
    expect(Object.keys(zones)).toHaveLength(6);
    expect(zones['0,0,0']!.exits.down).toBe('0,0,-1');
    expect(zones['0,0,-5']!.exits.up).toBe('0,0,-4');
    expect(deepPassageDestination('12,-8,-2', '0,0,-5')).toBe('12,-8,-7');
    expect(deepPassageDestination('12,-8,-2', '0,0,-4')).toBeUndefined();
  });
  it('provides reciprocal portals without arriving directly on their triggers', () => {
    const zones = expeditionZones('crystalLabyrinth')!;
    const root = 'cave:2,3,0:0';
    for (const zone of Object.values(zones)) {
      for (const portal of expeditionPortals(root, zone, zones, 32, 24)) {
        const dest = parseSubworldRoomId(portal.destRoomId)!;
        const next = zones[`${dest.local.x},${dest.local.y},${dest.local.z}`]!;
        const back = expeditionPortals(root, next, zones, 32, 24).find(p => p.destRoomId === subworldRoomId(root, zone.localCoord))!;
        expect(back).toBeDefined();
        expect({ x: portal.destX, y: portal.destY }).not.toEqual({ x: back.x, y: back.y });
      }
    }
    expect(expeditionZones('simpleTreasure')).toBeUndefined();
  });
});
