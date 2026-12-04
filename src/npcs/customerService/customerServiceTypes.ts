/**
 * Customer-Service Agent Types
 *
 * The wise old snake once rated a hold music loop 1/10. It is still on hold.
 */

export type CustomerServiceAgentType =
  | 'grocery'
  | 'healthcare'
  | 'telecom'
  | 'banking'
  | 'insurance'
  | 'airline'
  | 'utilities';

export interface CustomerServiceAgent {
  /** Stable content id, e.g. 'grocery-freshco-bradley'. */
  readonly id: string;
  readonly type: CustomerServiceAgentType;
  /** The agent's own name, usually paired with a badge number. */
  readonly name: string;
  /** The gigantic corporation that employs them. Never a mom & pop shop. */
  readonly corporation: string;
  /** Corporate tagline that stresses mega-corp scale. */
  readonly tagline: string;
  /** Small dialogue portrait hint resolved by QuestPopup. */
  readonly portraitId: 'sage-1' | 'sage-2' | 'sage-3';
}

export interface CustomerServiceEncounter {
  readonly agent: CustomerServiceAgent;
  readonly startedAtMs: number;
  /** How many more Next clicks the player needs to escape. */
  clicksRequired: number;
  clicksClicked: number;
  /** How many semi-random interruptions the agent has fired while idle. */
  interjections: number;
  lastInteractionAtMs: number;
  /** The line currently shown in the dialog. */
  currentLine: string;
  /** Survey-begging lines shown once the player finally escapes. */
  readonly surveyLines: string[];
  escaped: boolean;
}

export type CustomerServiceNextOutcome =
  | { status: 'no-encounter' }
  | { status: 'advance'; encounter: CustomerServiceEncounter }
  | { status: 'escaped'; encounter: CustomerServiceEncounter };

export interface CustomerServiceTickOutcome {
  interjected: boolean;
  abandoned: boolean;
  line: string | null;
}

export interface CustomerServiceEncounterView {
  readonly agent: CustomerServiceAgent;
  readonly actorId: string;
  readonly roomId: string;
  /** True when the agent has walked up adjacent to the player. */
  readonly prompted: boolean;
  readonly line: string;
}
