import { describe, expect, it } from 'vitest';
import { createActorFromTownResident } from '../actorFactory.js';
import { buildActorInteractionMenu } from '../actorInteractions.js';

describe('guild market contact interactions', () => {
  const contact = createActorFromTownResident({
    residentId: 'contact',
    name: 'Guild Contact',
    role: 'thiefContact',
    townId: 'town',
    currentRoomId: 'guild',
  });

  it('exposes a shop only when the guild market service is available', () => {
    expect(buildActorInteractionMenu(contact).options.some((option) => option.id === 'shop')).toBe(
      false,
    );
    expect(
      buildActorInteractionMenu(contact, { services: { guildMarket: true } }).options.find(
        (option) => option.id === 'shop',
      ),
    ).toMatchObject({ enabled: true });
  });

  it('does not enable the market for a hostile contact', () => {
    expect(
      buildActorInteractionMenu(
        { ...contact, hostility: 'hostile' },
        { services: { guildMarket: true } },
      ).options.find((option) => option.id === 'shop'),
    ).toMatchObject({ enabled: false });
  });
});
