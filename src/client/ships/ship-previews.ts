import {
  ACESFilmicToneMapping, Box3, DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderer,
} from 'three';
import type { PilotId } from '../../shared/model.ts';
import { shipMesh } from './models.ts';

export interface ShipPreviewSlot {
  readonly pilot: PilotId;
  readonly element: HTMLElement;
}

interface PreviewHull {
  readonly hull: Group;
  readonly radius: number;
  readonly height: number;
}

type Preview = ShipPreviewSlot & PreviewHull;

const PREVIEW_INTERVAL = 1000 / 24;
const VIEW = new Vector3(6.8, 5.2, -8.7);

export class ShipPreviews {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  private readonly hulls = new Map<PilotId, PreviewHull>();
  private previews: Preview[] = [];
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private width = 0;
  private height = 0;
  private needsPaint = true;
  private paintedAt = -Infinity;
  private selected?: PilotId;
  private selectedAt = 0;

  constructor(canvas: HTMLCanvasElement, slots: readonly ShipPreviewSlot[]) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.autoClear = false;
    this.camera.position.copy(VIEW);
    this.camera.lookAt(0, 0, 0);

    const key = new DirectionalLight('#fff0d9', 3.15);
    key.position.set(-5.4, 6.4, -4.4);
    const rim = new DirectionalLight('#b7c8fa', 2.45);
    rim.position.set(6, 3.15, 5);
    this.scene.add(new HemisphereLight('#e0deff', '#555063', 1.8), key, rim);
    this.setSlots(slots);
    canvas.dataset.renderer = 'webgl2';
  }

  setSlots(slots: readonly ShipPreviewSlot[]): void {
    this.previews = slots.map(slot => ({ ...slot, ...this.previewHull(slot.pilot) }));
    this.invalidate();
  }

  invalidate(): void {
    this.needsPaint = true;
  }

  draw(now: number, selected: PilotId | undefined): void {
    const canvas = this.renderer.domElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const resized = width !== this.width || height !== this.height;
    const selectionChanged = selected !== this.selected;
    if (selectionChanged) {
      this.selected = selected;
      this.selectedAt = now;
    }
    if (!this.needsPaint && !resized && !selectionChanged && (this.reducedMotion.matches || now - this.paintedAt < PREVIEW_INTERVAL)) return;
    this.needsPaint = false;
    this.paintedAt = now;
    if (resized) {
      this.width = width;
      this.height = height;
      this.renderer.setSize(width, height, false);
    }

    // Clip each view to its card while sharing a single WebGL context. The
    // transparent areas leave the portraits and selection controls untouched.
    const sheet = canvas.getBoundingClientRect();
    this.renderer.setScissorTest(false);
    this.renderer.clear();
    this.renderer.setScissorTest(true);
    for (const preview of this.previews) {
      const rect = preview.element.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const x = rect.left - sheet.left;
      const y = sheet.bottom - rect.bottom;
      this.renderer.setViewport(x, y, rect.width, rect.height);
      this.renderer.setScissor(x, y, rect.width, rect.height);
      this.frameHull(preview, rect.width / rect.height);
      preview.hull.rotation.y = !this.reducedMotion.matches && preview.pilot === selected ?
        Math.sin((now - this.selectedAt) * 0.0015) * 0.44 : 0;
      preview.hull.visible = true;
      this.renderer.render(this.scene, this.camera);
      preview.hull.visible = false;
    }
    this.renderer.setScissorTest(false);
  }

  private frameHull(preview: Preview, aspect: number): void {
    // Fit the tilted camera against the full turn radius so no angle cuts off a wing.
    const tilt = VIEW.y / VIEW.length();
    const height = preview.radius * tilt + preview.height / 2;
    const halfY = Math.max(height, preview.radius / aspect) * 1.08;
    this.camera.left = -halfY * aspect;
    this.camera.right = halfY * aspect;
    this.camera.top = halfY;
    this.camera.bottom = -halfY;
    this.camera.updateProjectionMatrix();
  }

  private previewHull(pilot: PilotId): PreviewHull {
    const existing = this.hulls.get(pilot);
    if (existing) return existing;
    const model = shipMesh(pilot);
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    model.position.sub(box.getCenter(new Vector3()));
    const hull = new Group().add(model);
    hull.visible = false;
    this.scene.add(hull);
    const view = { hull, radius: Math.hypot(size.x, size.z) / 2, height: size.y };
    this.hulls.set(pilot, view);
    return view;
  }
}
