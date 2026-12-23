import { actorIdForTownResident } from '../actors/actorFactory.js';
import { officePoint } from '../layers/interiorFrame.js';
import type { RoomSnapshot } from '../world/types.js';

export function studioStaff(room: RoomSnapshot) {
  const townId = 'dlc:' + room.id;
  return (['sterling', 'ryan'] as const).map((id) => ({
    townId,
    id,
    role: 'shopkeeper' as const,
    actorId: actorIdForTownResident(townId, id, 'shopkeeper'),
    name: id === 'sterling' ? 'Sterling Fisher' : 'Ryan Brue',
    ...officePoint(room, id === 'sterling' ? -2 : 2, 3),
  }));
}
