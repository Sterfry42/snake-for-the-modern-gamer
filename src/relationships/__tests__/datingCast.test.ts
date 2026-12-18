import { describe, expect, it } from 'vitest';
import {
  DATING_PORTRAIT_ASSETS,
  getDatingPortraitAsset,
  portraitAside,
  portraitReaction,
} from '../datingPortraitManifest.js';
import type { RelationshipSpecies } from '../relationshipTypes.js';

const portraits = DATING_PORTRAIT_ASSETS.filter((asset) => asset.onDemand);
const speciesList: RelationshipSpecies[] = ['human', 'angel', 'goblin', 'moleman', 'goblin-angel'];

describe('dating cast', () => {
  it('resolves every art direction with four relationship moods and a temporary reaction', () => {
    expect(portraits).toHaveLength(210);
    expect(new Set(DATING_PORTRAIT_ASSETS.map((asset) => asset.key)).size).toBe(
      DATING_PORTRAIT_ASSETS.length,
    );
    for (const asset of portraits.filter((entry) => entry.mood === 'neutral')) {
      const profile = {
        id: 'npc',
        displayName: 'Resident',
        species: asset.species,
        portraitId: asset.family,
      };
      expect(getDatingPortraitAsset(profile)).toBe(asset);
      expect(portraitReaction(asset).mood).toBe('flustered');
      expect(portraitReaction(asset).family).toBe(asset.family);
      for (const mood of ['happy', 'angry', 'sad'] as const) {
        const frame = getDatingPortraitAsset(profile, mood);
        expect(frame?.family).toBe(asset.family);
        expect(frame?.mood).toBe(mood);
        if (frame && mood !== 'happy') {
          expect(portraitReaction(frame)).toBe(frame);
          expect(portraitAside(frame, mood)).not.toBe(portraitAside(asset, 'neutral'));
        }
      }
    }
  });
  it.each(speciesList)(
    'mixes old and new %s portraits and keeps actor identity stable',
    (species) => {
      const families = new Set<string>();
      let legacy = false;
      for (let i = 0; i < 250; i++) {
        const profile = { id: 'old', actorId: 'actor-' + i, displayName: 'NPC', species };
        const art = getDatingPortraitAsset(profile);
        expect(art?.species).toBe(species);
        expect(getDatingPortraitAsset({ ...profile, id: 'new' })).toBe(art);
        if (art?.onDemand && art.family) families.add(art.family);
        else legacy = true;
      }
      expect(legacy).toBe(true);
      expect(families.size).toBe(
        portraits.filter((a) => a.species === species && a.mood === 'neutral').length,
      );
    },
  );
  it('retains explicit legacy costumes', () => {
    expect(
      getDatingPortraitAsset({
        id: 'x',
        displayName: 'M',
        species: 'moleman',
        portraitId: 'moleman-date',
      })?.family,
    ).toBe('moleman-date');
  });
});

describe('Heartscale artwork', () => {
  const art = portraits.filter((asset) => asset.look);
  it('builds five vector expressions for every look with real dialogue', () => {
    expect(art).toHaveLength(150);
    expect(new Set(art.map((asset) => asset.url)).size).toBe(150);
    for (const asset of art) {
      const svg = decodeURIComponent(asset.url);
      expect(svg).toContain('<path');
      expect(svg).not.toMatch(/<image|NaN|undefined|base64/);
      expect(portraitAside(asset, 'neutral').length).toBeGreaterThan(20);
    }
  });
  it('keeps boundaries and recognizes familiar partners', () => {
    const look = art[0];
    expect(portraitAside(look, 'neutral', 'married', true)).toContain('wedding');
    expect(portraitAside(look, 'happy', 'hostile')).toContain('Back off');
    expect(portraitAside(look, 'angry', 'lover', true)).toContain('space');
  });
  it.each(speciesList)(
    'allocates about four in five unpinned %s actors to the combined new pool',
    (species) => {
      let count = 0;
      for (let i = 0; i < 1000; i++) {
        const a = getDatingPortraitAsset({ id: 'resident-' + i, displayName: 'Visitor', species });
        if (a?.onDemand) count++;
      }
      expect(count).toBeGreaterThan(770);
      expect(count).toBeLessThan(830);
    },
  );
});
