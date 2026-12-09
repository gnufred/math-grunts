import { BufferGeometry, Float32BufferAttribute } from 'three';
import { magneticPoint } from '../shared/magnetic-track.ts';

export function magneticSector(angle: number, halfArc: number, inner: number, outer: number, depth: number): BufferGeometry {
  const vertices: number[] = [];
  type Point = [number, number, number];
  const point = (at: number, radius: number, z: number): Point => {
    const { x, y } = magneticPoint(at, radius);
    return [x, y, z];
  };
  const face = (a: Point, b: Point, c: Point, d: Point) => vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
  const pieces = Math.max(1, Math.ceil(halfArc * 15));
  const start = angle - halfArc;
  const end = angle + halfArc;
  const front = depth / 2;
  const back = -front;
  for (let index = 0; index < pieces; index++) {
    const from = start + 2 * halfArc * index / pieces;
    const to = start + 2 * halfArc * (index + 1) / pieces;
    face(point(from, inner, front), point(from, outer, front), point(to, outer, front), point(to, inner, front));
    face(point(from, inner, back), point(from, inner, front), point(to, inner, front), point(to, inner, back));
    face(point(to, inner, back), point(to, outer, back), point(from, outer, back), point(from, inner, back));
  }
  for (const at of [start, end]) face(point(at, inner, front), point(at, inner, back), point(at, outer, back), point(at, outer, front));
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
