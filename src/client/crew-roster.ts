import type { AutopilotCompetency, PilotId, Snapshot } from '../shared/model.ts';

type RosterState = Pick<Snapshot, 'players' | 'selfId' | 'leaderId'>;
type SlotStatus = 'active' | 'spacesuit' | 'down';

export interface CrewSlot {
  pilot: PilotId;
  status: SlotStatus;
  shield: number | null;
  autopilot?: AutopilotCompetency;
  own: boolean;
  lead: boolean;
}

export function crewSlots({ players, selfId, leaderId }: RosterState): CrewSlot[] {
  return players.map(({ id, pilot, autopilot, shield, inSpacesuit }) => ({
    pilot, autopilot, shield: inSpacesuit ? null : shield,
    status: inSpacesuit ? 'spacesuit' : shield > 0 ? 'active' : 'down',
    own: id === selfId, lead: id === leaderId,
  }));
}
