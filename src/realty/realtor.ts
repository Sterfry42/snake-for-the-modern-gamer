import { officePoint } from '../layers/interiorFrame.js';
import { actorIdForTownResident } from '../actors/actorFactory.js';
import type { RoomSnapshot } from '../world/types.js';
export function realtor(room: RoomSnapshot) {
  const townId = 'realty:' + room.id,
    id = 'rummage',
    role = 'shopkeeper' as const;
  return {
    townId,
    actorId: actorIdForTownResident(townId, id, role),
    id,
    role,
    name: 'Reginald Rummage',
    ...officePoint(room, 0, 3),
  };
}
export function isRealtor(id?: string) {
  return id?.startsWith('town:realty:') === true;
}
