import { describe, expect, it } from 'vitest';
import { addMapPin, hasMapPin, normalizeMapPins, removeMapPin } from '../mapPins.js';
import { questBearing } from '../questBearing.js';

describe('mapPins', () => {
  it('adds, replaces, and removes pins by room', () => {
    let pins = addMapPin([], { roomId: '0,0,0', label: 'Home' });
    pins = addMapPin(pins, { roomId: '2,0,0', label: 'Market' });
    expect(pins).toHaveLength(2);
    pins = addMapPin(pins, { roomId: '0,0,0', label: 'Home (renamed)' });
    expect(pins).toHaveLength(2);
    expect(hasMapPin(pins, '0,0,0')).toBe(true);
    expect(removeMapPin(pins, '0,0,0')).toEqual([{ roomId: '2,0,0', label: 'Market' }]);
  });

  it('drops malformed stored data', () => {
    expect(normalizeMapPins(null)).toEqual([]);
    expect(normalizeMapPins('nope')).toEqual([]);
    expect(normalizeMapPins([{ roomId: '1,1,0' }, { roomId: '1,1,0', label: 'Ok' }])).toEqual([
      { roomId: '1,1,0', label: 'Ok' },
    ]);
  });
});

describe('questBearing', () => {
  it('gives 8-way arrows and Manhattan distance', () => {
    expect(questBearing('0,0,0', '2,1,0')).toEqual({ arrow: '↘', rooms: 3, label: '↘ 3 rooms' });
    expect(questBearing('0,0,0', '0,-1,0')?.label).toBe('↑ 1 room');
    expect(questBearing('2,2,0', '0,2,0')?.arrow).toBe('←');
  });

  it('returns null for same room, other floors, and non-coordinate ids', () => {
    expect(questBearing('0,0,0', '0,0,0')).toBeNull();
    expect(questBearing('0,0,0', '1,1,1')).toBeNull();
    expect(questBearing('town', '1,1,0')).toBeNull();
  });
});
