import { PILOTS } from '../shared/model.ts';
import type { PilotId, Snapshot } from '../shared/model.ts';

type RosterState = Pick<Snapshot, 'players' | 'selfId' | 'leaderId'>;
type SlotStatus = 'active' | 'spacesuit' | 'down' | 'offline' | 'empty';

export interface CrewSlot {
  pilot: PilotId;
  status: SlotStatus;
  shield: number | null;
  autopilot: boolean;
  own: boolean;
  lead: boolean;
}

// An unclaimed pilot has a quiet roster slot. A flying ship's shield comes from its seat.
export function crewSlots({ players, selfId, leaderId }: RosterState): CrewSlot[] {
  return (Object.keys(PILOTS) as PilotId[]).map(pilot => {
    const player = players.find(member => member.pilot === pilot);
    if (!player) return { pilot, status: 'empty', shield: null, autopilot: false, own: false, lead: false };
    const status = !player.connected ? 'offline' : player.inSpacesuit ? 'spacesuit' : player.shield > 0 ? 'active' : 'down';
    return {
      pilot, status, autopilot: Boolean(player.autopilot), shield: player.connected && !player.inSpacesuit ? player.shield : null, own: player.id === selfId, lead: player.id === leaderId,
    };
  });
}
