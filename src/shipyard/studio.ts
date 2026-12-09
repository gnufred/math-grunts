import {
  ACESFilmicToneMapping, Box3, CircleGeometry, Color, DirectionalLight, GridHelper, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, RingGeometry, Scene,
  Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { isMesh, releaseModel } from '../client/release-model.ts';
import { shipMesh } from '../client/ships/models.ts';
import { VIEWS } from './draft.ts';
import type { Draft, ViewId } from './draft.ts';

function platform(): Group {
  const floor = new Group();
  const pad = new Mesh(new CircleGeometry(4.65, 72), new MeshStandardMaterial({
    color: '#383449', roughness: 0.96, metalness: 0.08,
  }));
  pad.rotation.x = -Math.PI / 2;
  floor.add(pad);
  for (const [radius, color] of [[4.39, '#77718d'], [4.53, '#b8afc2'], [3.78, '#4b475d']] as const) {
    const ring = new Mesh(new RingGeometry(radius, radius + 0.022, 72), new MeshBasicMaterial({ color }));
    ring.position.y = 0.015;
    ring.rotation.x = -Math.PI / 2;
    floor.add(ring);
  }
  return floor;
}

export class ShipStudio {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-4, 4, 3.4, -3.4, 0.1, 65);
  private readonly controls: OrbitControls;
  private readonly rig = new Group();
  private readonly stand = platform();
  private readonly grid = new GridHelper(10, 20, '#776f89', '#615a72');
  private ship: Group | undefined;
  private halfShipHeight = 0;
  private hullKey = '';
  private view: ViewId | undefined;
  private spinning = false;
  private previous: number | undefined;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    canvas.dataset.renderer = 'webgl2';
    this.scene.background = new Color('#211e2c');
    this.scene.add(new HemisphereLight('#e0deff', '#555063', 1.95));
    const key = new DirectionalLight('#fff0d9', 3.05);
    key.position.set(-5.4, 6.4, -4.4);
    const rim = new DirectionalLight('#c1bbfa', 2.6);
    rim.position.set(6, 3.15, 5);
    const fill = new DirectionalLight('#fff4e3', 0.85);
    fill.position.set(5, 1, -8);
    this.grid.position.y = 0.035;
    const gridMaterial = this.grid.material;
    gridMaterial.transparent = true;
    gridMaterial.opacity = 0.45;
    this.stand.add(this.grid);
    this.scene.add(this.stand, this.rig, key, rim, fill);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.13;
    this.controls.enablePan = false;
    this.controls.minZoom = 0.58;
    this.controls.maxZoom = 2.8;
    this.resize(canvas);
    new ResizeObserver(() => { this.resize(canvas); }).observe(canvas);
  }

  update(draft: Draft, reset = false): void {
    const key = `${draft.pilot}:${draft.paint}:${String(draft.wire)}`;
    if (key !== this.hullKey) {
      if (this.ship) releaseModel(this.ship);
      this.ship = shipMesh(draft.pilot, draft.paint);
      const bounds = new Box3().setFromObject(this.ship);
      this.ship.position.sub(bounds.getCenter(new Vector3()));
      this.halfShipHeight = (bounds.max.y - bounds.min.y) * 0.5;
      this.rig.add(this.ship);
      this.ship.traverse(object => {
        if (!isMesh(object)) return;
        const material = object.material;
        if ('wireframe' in material && typeof material.wireframe === 'boolean') material.wireframe = draft.wire;
      });
      this.hullKey = key;
    }
    const heightScale = draft.proportions.height / 100;
    this.rig.scale.set(draft.proportions.span / 100, heightScale, draft.proportions.length / 100);
    // Keep the scaled hull clear of both the pad and the grid above it.
    this.stand.position.y = Math.min(-1.02, -this.halfShipHeight * heightScale - 0.18);
    this.grid.visible = draft.grid;
    this.spinning = draft.spin;
    if (reset || this.view !== draft.view) {
      const [x, y, z] = VIEWS[draft.view].camera;
      this.rig.rotation.y = 0;
      this.camera.position.set(x, y, z);
      this.camera.zoom = 1;
      this.camera.updateProjectionMatrix();
      this.controls.target.set(0, -0.15, 0);
      this.controls.update();
      this.view = draft.view;
    }
  }

  draw(now: number): void {
    if (this.spinning && this.previous !== undefined) this.rig.rotation.y -= Math.min(now - this.previous, 60) * 0.00046;
    this.previous = now;
    this.controls.update();
    this.render();
  }

  capture(): Promise<Blob | null> {
    this.render();
    return new Promise(resolve => { this.renderer.domElement.toBlob(resolve, 'image/png'); });
  }

  private render(): void {
    // Grid lines have no back faces to cull, so hide the stand below the pad.
    this.stand.visible = this.camera.position.y >= this.stand.position.y;
    this.renderer.render(this.scene, this.camera);
  }

  private resize(canvas: HTMLCanvasElement): void {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    this.renderer.setSize(width, height, false);
    const aspect = width / height;
    const halfY = Math.max(3, 3.23 / aspect);
    this.camera.left = -halfY * aspect;
    this.camera.right = halfY * aspect;
    this.camera.top = halfY;
    this.camera.bottom = -halfY;
    this.camera.updateProjectionMatrix();
  }
}
