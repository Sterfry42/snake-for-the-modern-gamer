import { blendSurveyGroundColor } from '../surveyGroundColor.js';

describe('survey ground color', () => {
  it('preserves the original blend arithmetic across edges, corners and interiors', () => {
    const own = 0x345678;
    const neighbors = [0xabcdef, 0x123456, 0xff8822, 0x009944] as const;
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 20; x++) {
        const distances = [x + 0.5, 20 - x - 0.5, y + 0.5, 20 - y - 0.5];
        const weights = distances.map((distance) => 0.5 * Math.max(0, 1 - distance / 6));
        const ownWeight = 1 - weights.reduce((a, b) => a + b, 0);
        let expected = 0;
        for (const shift of [16, 8, 0]) {
          const channel =
            ((own >> shift) & 255) * ownWeight +
            neighbors.reduce((sum, value, i) => sum + ((value >> shift) & 255) * weights[i], 0);
          expected |= Math.round(channel) << shift;
        }
        expect(blendSurveyGroundColor(own, neighbors, x, y, 20, 20)).toBe(expected);
      }
    }
  });

  it('keeps interiors and homogeneous biomes unchanged', () => {
    const own = 0xabcdef;
    expect(blendSurveyGroundColor(own, [own, own, own, own], 0, 0, 20, 20)).toBe(own);
    expect(blendSurveyGroundColor(own, [0, 0, 0, 0], 10, 10, 20, 20)).toBe(own);
  });
});
