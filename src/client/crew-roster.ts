import { pilotMaxShield } from '../shared/model.ts';
import type { AutopilotCompetency, PilotId, Snapshot } from '../shared/model.ts';

type RosterState = Pick<Snapshot, 'players' | 'selfId' | 'leaderId'>;
type SlotStatus = 'active' | 'spacesuit' | 'down';

export interface CrewSlot {
  pilot: PilotId;
  status: SlotStatus;
  shield: number;
  maxShield: number;
  autopilot?: AutopilotCompetency;
  own: boolean;
  lead: boolean;
}

export function crewSlots({ players, selfId, leaderId }: RosterState): CrewSlot[] {
  return players.map(({ id, pilot, autopilot, shield, inSpacesuit }) => ({
    pilot, autopilot, shield, maxShield: pilotMaxShield(inSpacesuit),
    status: shield <= 0 ? 'down' : inSpacesuit ? 'spacesuit' : 'active',
    own: id === selfId, lead: id === leaderId,
  }));
}
