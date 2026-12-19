import type { ActorInteractionOption } from '../actors/actorInteractions.js';

export function isSnakeSceneSupportedActorInteraction(id: string): boolean {
  return (
    id === 'inspect' ||
    id === 'give-gift' ||
    id.startsWith('quest:') ||
    id === 'wake' ||
    id === 'talk' ||
    id === 'tavern-rest' ||
    id === 'ask-rumor' ||
    id === 'ask-personal' ||
    id === 'take-quest' ||
    id === 'shop' ||
    id === 'apologize' ||
    id === 'road-first-aid' ||
    id === 'road-restitution' ||
    id === 'threaten' ||
    id === 'parley' ||
    id === 'eat' ||
    id === 'spare' ||
    id === 'romance' ||
    id === 'pickpocket' ||
    id === 'run-for-mayor' ||
    id === 'campaign-shake-hands' ||
    id === 'campaign-button' ||
    id === 'campaign-smear' ||
    id === 'campaign-buy-round' ||
    id === 'mayor-free-beer' ||
    id === 'leave'
  );
}

export function hasSnakeSceneButcherSegmentSale(role: string | undefined): boolean {
  return role === 'butcher';
}

export type SnakeSceneSpecialShop = 'garage' | 'maneuver-trainer' | 'generic';

export function getSnakeSceneSpecialShop(
  role: string | undefined,
  isGarageMechanic: boolean,
): SnakeSceneSpecialShop {
  if (isGarageMechanic) {
    return 'garage';
  }
  if (role === 'physicalTrainer') {
    return 'maneuver-trainer';
  }
  return 'generic';
}

export interface RelationshipPopupOption {
  id: string;
  title: string;
  description: string;
}

export interface FineOfferInput {
  pursuing: boolean;
  cost: number;
  refusalEscalates: boolean;
}

export interface RelationshipOptionAssemblyInput {
  /** Canonical menu options from buildActorInteractionMenu; null when the
   *  actor has no menu (strangers, unmaterialized contacts). */
  menuOptions: ReadonlyArray<ActorInteractionOption> | null;
  fineOffer: FineOfferInput | null;
  weddingAvailable: boolean;
  phoneExchangeAvailable: boolean;
  canPickpocket: boolean;
  /** Scene-built specialist options (rumors, cards, gates, guild business).
   *  The assembler owns their placement, never their content. */
  specialistOptions: ReadonlyArray<RelationshipPopupOption>;
  /** Scene-side description fallback for canonical options without a reason. */
  describeOption: (id: string) => string;
}

function payFineOption(cost: number, description: string): RelationshipPopupOption {
  return {
    id: `pay-fine:${cost}`,
    title: `Pay Fine - ${cost} score`,
    description,
  };
}

/**
 * The one canonical assembler for the relationship popup's option list:
 * fine escalation first, then wedding, specialist, outstanding fine, phone,
 * and the whitelisted canonical menu — in exactly that order, with the
 * disabled-option and pickpocket gating baked in. The scene gathers inputs;
 * nothing hand-builds the list anymore. The wise old snake allows one menu.
 */
export function buildRelationshipPopupOptions(
  input: RelationshipOptionAssemblyInput,
): RelationshipPopupOption[] {
  if (input.fineOffer?.pursuing) {
    return [
      payFineOption(input.fineOffer.cost, 'Lower the issuing town’s wanted level by one.'),
      {
        id: 'refuse-fine',
        title: 'Refuse',
        description: input.fineOffer.refusalEscalates
          ? 'Refusal will raise your wanted level and trigger the alarm.'
          : 'The fine remains outstanding.',
      },
    ];
  }
  const weddingOptions: RelationshipPopupOption[] = input.weddingAvailable
    ? [
        {
          id: 'complete-wedding',
          title: 'Complete Wedding',
          description: 'Give them the Deep-Lying Bouquet and make the proposal official.',
        },
      ]
    : [];
  if (!input.menuOptions) {
    return [
      ...weddingOptions,
      {
        id: 'talk',
        title: 'Talk',
        description: 'Get a line from them. This does not start romance.',
      },
      {
        id: 'romance',
        title: 'Romance',
        description: 'Open the dating scene and opt into dating-game nonsense.',
      },
      ...(input.canPickpocket
        ? [
            {
              id: 'pickpocket',
              title: 'Pick Pocket',
              description: 'Lift score or contraband. Trust is also in the pocket, unfortunately.',
            },
          ]
        : []),
      { id: 'leave', title: 'Leave', description: 'Keep things safely ordinary.' },
    ];
  }
  const phoneOptions: RelationshipPopupOption[] = input.phoneExchangeAvailable
    ? [
        {
          id: 'exchange-numbers',
          title: 'Exchange Numbers',
          description: 'Ask to stay in touch by phone.',
        },
      ]
    : [];
  const canonicalOptions = input.menuOptions
    .filter((option) => isSnakeSceneSupportedActorInteraction(option.id))
    .filter((option) => option.enabled || option.id === 'shop')
    .filter((option) => option.id !== 'pickpocket' || input.canPickpocket)
    .map((option) => ({
      id: option.enabled ? option.id : `${option.id}-closed`,
      title: option.enabled ? option.label : `${option.label} [CLOSED]`,
      description: option.reason ?? input.describeOption(option.id),
    }));
  const fineOptions = input.fineOffer
    ? [
        payFineOption(
          input.fineOffer.cost,
          'Lower wanted by one and give paperwork a brief victory.',
        ),
      ]
    : [];
  return [
    ...weddingOptions,
    ...input.specialistOptions,
    ...fineOptions,
    ...phoneOptions,
    ...canonicalOptions,
  ];
}
