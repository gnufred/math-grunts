import { clamp } from '../shared/model.ts';
import type { DebrisView, Steering } from '../shared/model.ts';
import { obstacleHalfSize } from '../shared/obstacles.ts';

const LOOK_AHEAD = 2.2;
const CLEAR_AFTER = 0.4;

// Formation ships check one upcoming obstacle in their lane and ease over it.
// This only changes the rendered pose, so an evasive move can't affect a run.
export function escortDodge(base: Steering, station: number, obstacles: readonly DebrisView[], speed: number): Steering {
  let nearest: DebrisView | undefined;
  for (const obstacle of obstacles) {
    const ahead = (obstacle.station - station) / speed;
    if (ahead < -CLEAR_AFTER || ahead > LOOK_AHEAD) continue;
    const size = obstacleHalfSize(obstacle);
    if (Math.abs(base.x - obstacle.x) > size.x + 1.32 || Math.abs(base.y - obstacle.y) > size.y + 0.55) continue;
    if (!nearest || obstacle.station < nearest.station) nearest = obstacle;
  }
  if (!nearest) return base;
  const ahead = (nearest.station - station) / speed;
  const blend = Math.min(clamp((LOOK_AHEAD - ahead) / 1.62, 0, 1), clamp((ahead + CLEAR_AFTER) / 0.26, 0, 1));
  const size = obstacleHalfSize(nearest);
  const ease = blend * blend * (3 - 2 * blend);
  if (nearest.kind === 'pillar') {
    const safeX = nearest.x - Math.sign(nearest.x || 1) * (size.x + 1.5);
    return { x: base.x + (safeX - base.x) * ease, y: base.y };
  }
  const ceiling = nearest.kind === 'beam' && nearest.y > 1.5;
  const height = nearest.y + (ceiling ? -1 : 1) * (size.y + 0.84);
  return { x: base.x, y: base.y + (height - base.y) * ease };
}
