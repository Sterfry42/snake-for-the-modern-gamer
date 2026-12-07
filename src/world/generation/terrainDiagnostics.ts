import type { GeographySample } from './geographyField.js';

export interface TerrainRoomDiagnostics {
  roomId: string;
  plannedSolid: string[];
  protectedOpen: string[];
  classicObstacleCells: string[];
  stageMs: Record<string, number>;
  geography?: GeographySample;
  geographySite?: 'open' | 'valley' | 'rock-edge' | 'rocky';
}
