import {
  ACESFilmicToneMapping, Box3, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, RingGeometry, Scene,
  Sphere, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { releaseModel } from '../client/release-model.ts';
import { previewExhibit } from './preview.ts';
import { VIEWS } from './inspection.ts';
import type { View } from './inspection.ts';
import type { Animation, Exhibit } from './catalog.ts';

function salvagePad(): Group {
  const pad = new Group();
  const deck = new Mesh(new CircleGeometry(4.05, 32), new MeshStandardMaterial({
    color: '#383449', roughness: 0.96, metalness: 0.10,
  }));
  deck.rotation.x = -Math.PI / 2;
  pad.add(deck);
  for (const [radius, width, color] of [[3.52, 0.018, '#5e5871'], [3.89, 0.028, '#90879f'], [3.98, 0.035, '#b8afc2']] as const) {
    const ring = new Mesh(new RingGeometry(radius, radius + width, 32), new MeshBasicMaterial({ color }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    pad.add(ring);
  }
  pad.position.y = -2.8;
  return pad;
}

export class JunkYardViewer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-4, 4, 3.2, -3.2, 0.1, 38);
  private readonly controls: OrbitControls;
  private readonly modelSpace = new Group();
  private readonly cradle = new Group();
  private readonly pad = salvagePad();
  private preview?: ReturnType<typeof previewExhibit>;
  private clip: Animation = 'drift';
  private elapsed = 0;
  private previous?: number;
  private frame?: number;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.scene.background = new Color('#242032');
    const key = new DirectionalLight('#fff0d9', 3.15);
    key.position.set(-5.4, 6.4, -4.4);
    const rim = new DirectionalLight('#b7c8fa', 2.45);
    rim.position.set(6, 3.15, 5);
    this.scene.add(new HemisphereLight('#e0deff', '#555063', 1.8), key, rim, this.pad, this.modelSpace);

    this.modelSpace.add(this.cradle);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.minZoom = 0.72;
    this.controls.maxZoom = 2.8;
    this.controls.addEventListener('change', () => { this.render(); });
    this.setView('quarter');
    new ResizeObserver(() => { this.resize(canvas); }).observe(canvas);
    this.resize(canvas);
    canvas.dataset.renderer = 'webgl2';
  }

  show(exhibit: Exhibit, view: View): void {
    if (this.preview) releaseModel(this.preview.rig);
    const preview = previewExhibit(exhibit);
    this.preview = preview;
    this.clip = exhibit.clips[0];
    this.elapsed = 0;
    this.previous = undefined;
    preview.draw(this.clip, 0, 0);
    preview.rig.updateMatrixWorld(true);

    // Keep each model's real proportions. Fit its whole body once so larger
    // poses can move within a fixed camera instead of pumping the zoom.
    const sphere = new Box3().setFromObject(preview.body, true).getBoundingSphere(new Sphere());
    const scale = 2.55 / sphere.radius;
    this.cradle.position.copy(sphere.center).negate();
    this.modelSpace.scale.setScalar(scale);
    this.cradle.add(preview.rig);
    this.setView(view);
  }

  setView(view: View): void {
    this.camera.position.fromArray(VIEWS[view].camera);
    this.camera.zoom = 1;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.render();
  }

  setClip(clip: Animation): void {
    this.clip = clip;
    this.elapsed = 0;
    this.previous = undefined;
    this.preview?.draw(clip, 0, 0);
    this.render();
  }

  setPlaying(playing: boolean): void {
    if (playing && this.frame === undefined) {
      this.previous = undefined;
      this.frame = requestAnimationFrame(this.tick);
    } else if (!playing && this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
  }

  private readonly tick = (now: number): void => {
    const dt = this.previous === undefined ? 0 : Math.min((now - this.previous) / 1000, 0.08);
    this.previous = now;
    this.elapsed += dt;
    this.preview?.draw(this.clip, this.elapsed, dt);
    this.render();
    this.frame = requestAnimationFrame(this.tick);
  };

  private resize(canvas: HTMLCanvasElement): void {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const aspect = width / height;
    const halfHeight = Math.max(3.0, 3.0 / aspect);
    this.renderer.setSize(width, height, false);
    this.camera.left = -halfHeight * aspect;
    this.camera.right = halfHeight * aspect;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private render(): void {
    this.pad.visible = this.camera.position.y >= this.pad.position.y;
    this.renderer.render(this.scene, this.camera);
  }
}
