import { describe, expect, it } from 'vitest';
import type { ActorInteractionOption } from '../../actors/actorInteractions.js';
import {
  buildRelationshipPopupOptions,
  getSnakeSceneSpecialShop,
  hasSnakeSceneButcherSegmentSale,
  isSnakeSceneSupportedActorInteraction,
  type RelationshipOptionAssemblyInput,
} from '../snakeSceneActorInteractionSupport.js';

describe('SnakeScene actor interaction adapter', () => {
  it('passes civic interactions through to the player-facing relationship popup', () => {
    expect(
      [
        'run-for-mayor',
        'campaign-shake-hands',
        'campaign-button',
        'campaign-smear',
        'campaign-buy-round',
        'mayor-free-beer',
      ].every((id) => isSnakeSceneSupportedActorInteraction(id)),
    ).toBe(true);
  });

  it('adds the segment sale action only for physical butcher actor shops', () => {
    expect(hasSnakeSceneButcherSegmentSale('butcher')).toBe(true);
    expect(hasSnakeSceneButcherSegmentSale('shopkeeper')).toBe(false);
  });

  it('routes specialist merchants to their dedicated inventory', () => {
    expect(getSnakeSceneSpecialShop('shopkeeper', true)).toBe('garage');
    expect(getSnakeSceneSpecialShop('physicalTrainer', false)).toBe('maneuver-trainer');
    expect(getSnakeSceneSpecialShop('equipmentMerchant', false)).toBe('generic');
  });
});

describe('relationship popup option assembly', () => {
  const describeOption = (id: string) => `desc:${id}`;

  function menuOption(
    id: ActorInteractionOption['id'],
    label: string,
    enabled: boolean,
    reason?: string,
  ): ActorInteractionOption {
    return { id, label, enabled, ...(reason ? { reason } : {}), priority: 1 };
  }

  function baseInput(
    overrides: Partial<RelationshipOptionAssemblyInput> = {},
  ): RelationshipOptionAssemblyInput {
    return {
      menuOptions: null,
      fineOffer: null,
      weddingAvailable: false,
      phoneExchangeAvailable: false,
      canPickpocket: false,
      specialistOptions: [],
      describeOption,
      ...overrides,
    };
  }

  it('answers a pursuing fine with pay-or-refuse and nothing else', () => {
    const options = buildRelationshipPopupOptions(
      baseInput({
        fineOffer: { pursuing: true, cost: 12, refusalEscalates: true },
        menuOptions: [menuOption('talk', 'Talk', true)],
        weddingAvailable: true,
        phoneExchangeAvailable: true,
        specialistOptions: [{ id: 'buy-rumor', title: 'Buy Rumor', description: 'Rumor.' }],
      }),
    );
    expect(options).toEqual([
      {
        id: 'pay-fine:12',
        title: 'Pay Fine - 12 score',
        description: 'Lower the issuing town’s wanted level by one.',
      },
      {
        id: 'refuse-fine',
        title: 'Refuse',
        description: 'Refusal will raise your wanted level and trigger the alarm.',
      },
    ]);
  });

  it('keeps the calm fine description when refusal does not escalate', () => {
    const options = buildRelationshipPopupOptions(
      baseInput({ fineOffer: { pursuing: true, cost: 5, refusalEscalates: false } }),
    );
    expect(options[1]?.description).toBe('The fine remains outstanding.');
  });

  it('places an outstanding fine after specialist options and before phone', () => {
    const options = buildRelationshipPopupOptions(
      baseInput({
        fineOffer: { pursuing: false, cost: 7, refusalEscalates: false },
        menuOptions: [menuOption('talk', 'Talk', true)],
        phoneExchangeAvailable: true,
        specialistOptions: [{ id: 'card-table', title: 'Play Cards', description: 'Cards.' }],
      }),
    );
    expect(options.map((option) => option.id)).toEqual([
      'card-table',
      'pay-fine:7',
      'exchange-numbers',
      'talk',
    ]);
  });

  it('builds the no-menu fallback with wedding first and pickpocket gated', () => {
    const options = buildRelationshipPopupOptions(baseInput({ weddingAvailable: true }));
    expect(options.map((option) => option.id)).toEqual([
      'complete-wedding',
      'talk',
      'romance',
      'leave',
    ]);
    const withPickpocket = buildRelationshipPopupOptions(baseInput({ canPickpocket: true }));
    expect(withPickpocket.map((option) => option.id)).toEqual([
      'talk',
      'romance',
      'pickpocket',
      'leave',
    ]);
  });

  it('passes inspect, quest and give-gift options through to the scene dispatch', () => {
    expect(
      ['inspect', 'give-gift', 'quest:crystal-clause:accept', 'quest:turn-in:some-quest'].every(
        (id) => isSnakeSceneSupportedActorInteraction(id),
      ),
    ).toBe(true);
    expect(isSnakeSceneSupportedActorInteraction('loot-remains')).toBe(false);
  });

  it('drops canonical options the scene cannot dispatch and closes the disabled ones', () => {
    const options = buildRelationshipPopupOptions(
      baseInput({
        menuOptions: [
          menuOption('talk', 'Talk', true),
          menuOption('inspect', 'Inspect', true),
          menuOption('loot-remains', 'Loot Remains', true),
          menuOption('quest:fetch-1', 'Quest', true),
          menuOption('give-gift', 'Give Gift', true),
          menuOption('shop', 'Shop', false, 'The shutters are down.'),
          menuOption('pickpocket', 'Pick Pocket', true),
          menuOption('romance', 'Romance', true, 'They are flustered.'),
        ],
      }),
    );
    expect(options.map((option) => option.id)).toEqual([
      'talk',
      'inspect',
      'quest:fetch-1',
      'give-gift',
      'shop-closed',
      'romance',
    ]);
    expect(options[0]).toEqual({ id: 'talk', title: 'Talk', description: 'desc:talk' });
    expect(options[4]).toEqual({
      id: 'shop-closed',
      title: 'Shop [CLOSED]',
      description: 'The shutters are down.',
    });
    expect(options[5]?.description).toBe('They are flustered.');
  });

  it('includes the generic shop option — nothing suppresses it anymore', () => {
    const options = buildRelationshipPopupOptions(
      baseInput({ menuOptions: [menuOption('shop', 'Shop', true)] }),
    );
    expect(options.map((option) => option.id)).toEqual(['shop']);
  });

  it('gates pickpocket out of the canonical list without the skill', () => {
    const options = buildRelationshipPopupOptions(
      baseInput({
        menuOptions: [
          menuOption('pickpocket', 'Pick Pocket', true),
          menuOption('talk', 'Talk', true),
        ],
        canPickpocket: false,
      }),
    );
    expect(options.map((option) => option.id)).toEqual(['talk']);
  });
});
