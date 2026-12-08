import { clamp } from '../shared/model.ts';
import type { DebrisView, Steering } from '../shared/model.ts';

const LOOK_AHEAD = 2.2;
const CLEAR_AFTER = 0.4;

// Formation ships check one upcoming obstacle in their lane and ease over it.
// This only changes the rendered pose, so an evasive move can't affect a run.
export function escortDodge(base: Steering, station: number, obstacles: readonly DebrisView[], speed: number): number {
  let nearest: DebrisView | undefined;
  for (const obstacle of obstacles) {
    const ahead = (obstacle.station - station) / speed;
    if (ahead < -CLEAR_AFTER || ahead > LOOK_AHEAD) continue;
    if (Math.abs(base.x - obstacle.x) > obstacle.radius + 1.32 ||
        Math.abs(base.y - obstacle.y) > obstacle.radius + 0.55) continue;
    if (!nearest || obstacle.station < nearest.station) nearest = obstacle;
  }
  if (!nearest) return base.y;
  const ahead = (nearest.station - station) / speed;
  const blend = Math.min(clamp((LOOK_AHEAD - ahead) / 1.62, 0, 1), clamp((ahead + CLEAR_AFTER) / 0.26, 0, 1));
  const height = nearest.y + nearest.radius + 0.84;
  return base.y + (height - base.y) * blend * blend * (3 - 2 * blend);
}
