/** A subway line painted onto a station entrance. */
export type SubwayLine = 'red' | 'blue' | 'green' | 'purple';

/** Decorations for a subway station entrance. */
export type SubwayDecoration =
  | { type: 'sign'; x: number; y: number; text: string; line: SubwayLine }
  | { type: 'grate'; x: number; y: number };

/** A destination reachable from a subway station. */
export interface SubwayDestination {
  roomId: string;
  exitX: number;
  exitY: number;
  arrivalFlavor: string;
  displayName: string;
  weight: number;
  line?: SubwayLine;
  coordinates?: string;
}

/** A subway entrance stamped on a roadway. */
export interface SubwayStation {
  entranceX: number;
  entranceY: number;
  stationId: string;
  destinations: SubwayDestination[];
  used: boolean;
  line: SubwayLine;
  stationName: string;
  decorations: SubwayDecoration[];
  /** The road segment id of the road the entrance serves. */
  roadId: string;
}

export type SubwayJourneyPhase =
  | 'idle'
  | 'boarding'
  | 'departing'
  | 'in-transit'
  | 'arriving'
  | 'exiting';

export interface SubwayJourney {
  phase: SubwayJourneyPhase;
  stationRoomId: string;
  stationEntranceX: number;
  stationEntranceY: number;
  destinationRoomId: string;
  destinationExitX: number;
  destinationExitY: number;
  transitRooms: string[];
  transitProgress: number;
  startedAtMs: number;
  durationMs: number;
}

export interface SubwayDestinationChoice {
  roomId: string;
  displayName: string;
  arrivalFlavor: string;
  exitX: number;
  exitY: number;
  weight: number;
}
