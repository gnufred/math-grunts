import { Color } from 'three';
import { difficultyAfterChoice, STARTING_DIFFICULTY } from '../game/difficulty.ts';
import { CONTRACT_GRADES, includesMathTunnel } from '../shared/contract-format.ts';
import { FORWARD_SPEED, trackDistance } from '../shared/flight-path.ts';
import { MAGNETIC_LENGTH } from '../shared/magnetic-track.ts';
import { clamp } from '../shared/model.ts';
import { SIDE_SECONDS } from '../shared/side-shooter.ts';
import type { ContractFormat } from '../shared/contract-format.ts';
import type { Difficulty, Route, Snapshot } from '../shared/model.ts';
import type { Channel, Landmarks } from '../shared/track-layout.ts';

type LampMount = 'ceiling' | 'wall' | 'upright';
type ColorSlot = 'wall' | 'floor' | 'rib' | 'rail' | 'lamp' | 'fog';
type SectorPalette = Record<ColorSlot, string> & { mount: LampMount };

const SECTORS = {
  intake: {
    wall: '#60504a', floor: '#463e43', rib: '#967861', rail: '#a88b6d',
    lamp: '#f4cba3', fog: '#3c3036', mount: 'ceiling',
  },
  inspection: {
    wall: '#65534b', floor: '#4b3b3e', rib: '#a28055', rail: '#b08b60',
    lamp: '#f7d79a', fog: '#443432', mount: 'upright',
  },
  canteen: {
    wall: '#47655e', floor: '#3e4d47', rib: '#6c8a77', rail: '#829a74',
    lamp: '#d2e7ae', fog: '#283e3a', mount: 'wall',
  },
  impound: {
    wall: '#425a77', floor: '#333f56', rib: '#6b8299', rail: '#7b97ad',
    lamp: '#acd4ea', fog: '#283547', mount: 'upright',
  },
  arbitration: {
    wall: '#5e496a', floor: '#3f334e', rib: '#8a6e9a', rail: '#a087ba',
    lamp: '#e3bdea', fog: '#362940', mount: 'ceiling',
  },
  gallery: {
    wall: '#4e6266', floor: '#344951', rib: '#8d7965', rail: '#a89576',
    lamp: '#f2cfac', fog: '#293940', mount: 'wall',
  },
  sprint: {
    wall: '#394b6a', floor: '#354c5a', rib: '#627b99', rail: '#7498ad',
    lamp: '#a1c9ea', fog: '#293549', mount: 'wall',
  },
  property: {
    wall: '#60465f', floor: '#3e314f', rib: '#96779e', rail: '#b08ba7',
    lamp: '#f0cee8', fog: '#372a43', mount: 'upright',
  },
  egress: {
    wall: '#6e5948', floor: '#534642', rib: '#ae8f67', rail: '#beac84',
    lamp: '#fff1c8', fog: '#524133', mount: 'ceiling',
  },
  'fast-math': {
    wall: '#555767', floor: '#3d414f', rib: '#757a8b', rail: '#8b94a3',
    lamp: '#daddf1', fog: '#323241', mount: 'ceiling',
  },
} satisfies Record<string, SectorPalette>;

type Sector = keyof typeof SECTORS;

export interface TunnelStyle extends Readonly<Record<ColorSlot, Color>> {
  readonly grade: Difficulty;
  readonly mount: LampMount;
}

export interface TunnelLight {
  readonly from: TunnelStyle;
  readonly to: TunnelStyle;
  readonly mix: number;
}

const ROUTE_TINTS = {
  bypass: new Color('#4b7978'),
  pressure: new Color('#a06648'),
};
const WALL_SHADE: Record<Difficulty, number> = { 1: 1, 2: 0.94, 3: 0.86, 4: 0.77, 5: 0.68 };
const styles = new Map<string, TunnelStyle>();

function tunnelStyle(sector: Sector, grade: Difficulty, channel: Channel = 'trunk'): TunnelStyle {
  const key = `${sector}:${grade}:${channel}`;
  const cached = styles.get(key);
  if (cached) return cached;

  const base = SECTORS[sector];
  const routeTint = channel === 'trunk' ? null : ROUTE_TINTS[channel];
  const shade = WALL_SHADE[grade];
  const tinted = (hex: string, amount: number) => {
    const color = new Color(hex);
    return routeTint ? color.lerp(routeTint, amount) : color;
  };
  const style = {
    grade, mount: base.mount,
    wall: tinted(base.wall, 0.36).multiplyScalar(shade),
    floor: tinted(base.floor, 0.26).multiplyScalar(shade),
    rib: tinted(base.rib, 0.34).multiplyScalar(0.73 + grade * 0.06),
    rail: tinted(base.rail, 0.4).multiplyScalar(0.77 + grade * 0.06),
    lamp: tinted(base.lamp, 0.3),
    fog: tinted(base.fog, 0.10).multiplyScalar(0.88 + shade * 0.12),
  };
  styles.set(key, style);
  return style;
}

function blend(from: TunnelStyle, to = from, fraction = 0): TunnelLight {
  const t = clamp(fraction, 0, 1);
  if (t === 1) return { from: to, to, mix: 0 };
  return { from, to, mix: t * t * (3 - 2 * t) };
}

export function lightColor(tint: Color, sample: TunnelLight, slot: ColorSlot): Color {
  return tint.copy(sample.from[slot]).lerp(sample.to[slot], sample.mix);
}

export function fixtureStyle(sample: TunnelLight): TunnelStyle {
  return sample.mix < 0.5 ? sample.from : sample.to;
}

type SceneryMode = ContractFormat | 'fast-math';
type SceneryState = Pick<Snapshot, 'phase' | 'stage' | 'time' | 'track' | 'contract' | 'matchMode'>;

interface RailCue {
  readonly station: number;
  readonly ramp: number;
  readonly style: TunnelStyle;
}

interface ScenerySection {
  readonly station: number;
  readonly grade: Difficulty;
}

function sameSections(before: readonly ScenerySection[], after: readonly ScenerySection[]): boolean {
  return before.length === after.length && before.every((section, index) =>
    section.station === after[index].station && section.grade === after[index].grade);
}

interface BranchCues {
  readonly split: number;
  readonly merge: number;
  readonly entry: TunnelStyle;
  readonly lanes: Record<Route, TunnelStyle>;
  readonly exit: TunnelStyle;
}

const NEXT_SECTOR: Readonly<Record<string, Sector | undefined>> = {
  junction: 'canteen',
  'salvage-junction': 'impound',
  'maintenance-junction': 'arbitration',
  'property-junction': 'property',
};
const NO_LANDMARKS: Landmarks = [];
const ENTRY: RailCue = { station: -Infinity, ramp: 0, style: tunnelStyle('intake', STARTING_DIFFICULTY) };
const BRANCH_ENTRY_RAMP = 19;
const BRANCH_EXIT_RAMP = 29;

export class TunnelScenery {
  private mode: SceneryMode = 'mixed';
  private marks: Landmarks = NO_LANDMARKS;
  private sprints: readonly ScenerySection[] = [];
  private galleries: readonly ScenerySection[] = [];
  private egressAt?: number;
  private rail: RailCue[] = [ENTRY];
  private branches: BranchCues[] = [];

  // The room already publishes each fork and both surveyed minigames. Use
  // those stations so a reconnect paints the same track as a continuous run.
  sync(state: SceneryState | null, marks: Landmarks): number {
    const active = state && state.phase !== 'lobby' ? state : null;
    const mode = active?.matchMode === 'fast-math' ? 'fast-math' : active?.contract.format ?? 'mixed';
    const activeSprints = active?.track.magneticSections ?? [];
    const preview = active?.track.magneticPreview;
    const sprints = preview ? [...activeSprints, preview] : activeSprints;
    const galleries = active?.track.sideGalleries ?? [];
    const egressAt = active?.stage?.id === 'egress' ?
      // The stage age and clock come from the same tick. Round away floating
      // point noise so the final backdrop doesn't rebuild every frame.
      Math.round(trackDistance(active.time - active.stage.age, active.track) * 100) / 100 : undefined;
    if (mode === this.mode && marks === this.marks && egressAt === this.egressAt &&
      sameSections(this.sprints, sprints) && sameSections(this.galleries, galleries)) return Infinity;
    this.mode = mode;
    this.marks = marks;
    this.sprints = sprints;
    this.galleries = galleries;
    this.egressAt = egressAt;

    const previous = this.rail;
    const previousBranches = this.branches;
    this.survey();
    const changed = previous.findIndex((cue, index) => {
      const next = this.rail.at(index);
      return cue.station !== next?.station || cue.ramp !== next.ramp || cue.style !== next.style;
    });
    const first = changed === -1 ? previous.length : changed;
    let firstChangedStation = Math.min(previous[first]?.station ?? Infinity, this.rail[first]?.station ?? Infinity);
    for (const [index, branch] of previousBranches.entries()) {
      const next = this.branches.at(index);
      if (branch.split !== next?.split || branch.merge !== next.merge || branch.entry !== next.entry ||
          branch.lanes.bypass !== next.lanes.bypass || branch.lanes.pressure !== next.lanes.pressure) {
        firstChangedStation = Math.min(firstChangedStation, branch.split, next?.split ?? Infinity);
      } else if (branch.exit !== next.exit) {
        // A locked route recolors the approach to the merge as well as the
        // trunk after it. Refresh even the cells whose geometry didn't move.
        firstChangedStation = Math.min(firstChangedStation, branch.merge - BRANCH_EXIT_RAMP);
      }
    }
    return Math.min(firstChangedStation, this.branches.at(previousBranches.length)?.split ?? Infinity);
  }

  private survey(): void {
    const mode = this.mode;
    let grade: Difficulty = STARTING_DIFFICULTY;
    const start: Sector = mode === 'race' ? 'sprint' : mode === 'side-shooter' ? 'gallery' :
      mode === 'fast-math' ? 'fast-math' : 'intake';
    const rail: RailCue[] = [{ station: -Infinity, ramp: 0, style: tunnelStyle(start, grade) }];
    const branches: BranchCues[] = [];
    if (mode !== 'fast-math' && includesMathTunnel(mode)) {
      const sprint = this.sprints.at(0);
      let inspectionAt = 6 * FORWARD_SPEED;
      if (sprint) {
        const galleryAt = this.galleries[0]?.station ?? sprint.station + MAGNETIC_LENGTH;
        rail.push({ station: sprint.station - 14, ramp: 42, style: tunnelStyle('sprint', grade) });
        rail.push({ station: galleryAt - 15, ramp: 38, style: tunnelStyle('gallery', grade) });
        inspectionAt = galleryAt + SIDE_SECONDS * FORWARD_SPEED - 12;
      }
      rail.push({ station: inspectionAt, ramp: 33, style: tunnelStyle('inspection', grade) });
      for (const mark of this.marks) {
        const entry = rail[rail.length - 1].style;
        const sector = NEXT_SECTOR[mark.id];
        if (!sector) continue;
        const down = difficultyAfterChoice(grade, 'bypass');
        const up = difficultyAfterChoice(grade, 'pressure');
        grade = mark.route === 'bypass' ? down : mark.route === 'pressure' ? up : grade;
        const exit = tunnelStyle(sector, grade);
        branches.push({
          split: mark.split, merge: mark.merge, entry, exit,
          lanes: { bypass: tunnelStyle(sector, down, 'bypass'), pressure: tunnelStyle(sector, up, 'pressure') },
        });
        rail.push({ station: mark.merge, ramp: 0, style: exit });
      }
    }

    if (mode === 'race' || mode === 'side-shooter') {
      const sections = mode === 'race' ? this.sprints : this.galleries;
      const length = mode === 'race' ? MAGNETIC_LENGTH : SIDE_SECONDS * FORWARD_SPEED;
      for (const room of sections.slice(1)) {
        rail.push({ station: room.station, ramp: 38, style: tunnelStyle(start, room.grade) });
      }
      const last = sections.at(-1);
      if (last && last.grade === CONTRACT_GRADES.at(-1)) {
        rail.push({ station: last.station + length - 24, ramp: 38, style: tunnelStyle('egress', last.grade) });
      }
    }
    if (this.egressAt !== undefined) rail.push({ station: this.egressAt, ramp: 31, style: tunnelStyle('egress', grade) });
    this.rail = rail;
    this.branches = branches;
  }

  lightAt(station: number, channel: Channel): TunnelLight {
    if (channel !== 'trunk') {
      const branch = this.branches.find(cue => station >= cue.split && station <= cue.merge);
      if (branch) {
        const lane = branch.lanes[channel];
        if (station - branch.split < BRANCH_ENTRY_RAMP) return blend(branch.entry, lane, (station - branch.split) / BRANCH_ENTRY_RAMP);
        return blend(lane, branch.exit, 1 - (branch.merge - station) / BRANCH_EXIT_RAMP);
      }
    }

    for (let index = this.rail.length - 1; index > 0; index--) {
      const cue = this.rail[index];
      if (station < cue.station) continue;
      if (cue.ramp === 0 || station >= cue.station + cue.ramp) return blend(cue.style);
      return blend(this.rail[index - 1].style, cue.style, (station - cue.station) / cue.ramp);
    }
    return blend(this.rail[0].style);
  }
}
