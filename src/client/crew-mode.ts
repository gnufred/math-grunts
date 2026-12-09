import { CONTRACT_FORMATS } from '../shared/contract-format.ts';
import type { Snapshot } from '../shared/model.ts';
import type { GameInput } from '../shared/protocol.ts';

export const CREW_MODES = [...CONTRACT_FORMATS, 'fast-math'] as const;
export type CrewMode = (typeof CREW_MODES)[number];

type Lobby = Pick<Snapshot, 'contract' | 'matchMode' | 'selfId' | 'hostId' | 'leaderId'>;

export function currentCrewMode(lobby: Lobby): CrewMode {
  return lobby.matchMode === 'fast-math' ? 'fast-math' : lobby.contract.format;
}

// The host can switch to or from Fast Math. The route leader owns the
// contract format, including when those two roles belong to different seats.
export function crewModeInputs(lobby: Lobby, value: unknown): GameInput[] {
  const mode = CREW_MODES.find(option => option === value);
  if (!mode || mode === currentCrewMode(lobby)) return [];
  const host = lobby.selfId === lobby.hostId;
  const leader = lobby.selfId === lobby.leaderId;
  if (mode === 'fast-math') return host ? [{ type: 'match-mode', mode: 'fast-math' }] : [];

  const leavingFastMath = lobby.matchMode === 'fast-math';
  const changingFormat = mode !== lobby.contract.format;
  if ((leavingFastMath && !host) || (changingFormat && !leader)) return [];
  const inputs: GameInput[] = [];
  if (leavingFastMath) inputs.push({ type: 'match-mode', mode: 'salvage' });
  if (changingFormat) inputs.push({ type: 'contract-format', format: mode });
  return inputs;
}
