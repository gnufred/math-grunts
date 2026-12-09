import { PILOTS } from '../shared/model.ts';
import type { PilotId, Snapshot } from '../shared/model.ts';

type RosterState = Pick<Snapshot, 'players' | 'online' | 'selfId' | 'leaderId'>;
type SlotStatus = 'active' | 'spacesuit' | 'down' | 'offline' | 'wingmate' | 'empty';

export interface CrewSlot {
  pilot: PilotId;
  status: SlotStatus;
  shield: number | null;
  own: boolean;
  lead: boolean;
}

// Use the full roster as the layout source. A quiet seat is still visible,
// and the client never assigns a shield value to a cosmetic wingmate.
export function crewSlots({ players, online, selfId, leaderId }: RosterState): CrewSlot[] {
  return (Object.keys(PILOTS) as PilotId[]).map(pilot => {
    const player = players.find(member => member.pilot === pilot);
    if (!player) return { pilot, status: online ? 'empty' : 'wingmate', shield: null, own: false, lead: false };
    const status = !player.connected ? 'offline' : player.inSpacesuit ? 'spacesuit' : player.shield > 0 ? 'active' : 'down';
    return {
      pilot, status, shield: player.connected && !player.inSpacesuit ? player.shield : null, own: player.id === selfId, lead: player.id === leaderId,
    };
  });
}
