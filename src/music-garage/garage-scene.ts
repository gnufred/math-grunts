import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, PointLight, Scene, WebGLRenderer } from 'three';
import { jukebox, speakers, workshop } from './garage-models.ts';

export class GarageScene {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(35, 1, .1, 50);
  private readonly renderer: WebGLRenderer;
  private readonly jukebox = jukebox();
  private readonly speakers = speakers();
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private dirty = true;
  private playing = false;
  private energy = 0;
  private lastFrame = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    canvas.dataset.renderer = 'webgl2';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.scene.background = new Color('#292629');
    const roomLight = new HemisphereLight('#fff0c8', '#504858', 2.18);
    const ceiling = new PointLight('#ffc280', 28, 13, 2);
    ceiling.position.set(.49, 3.35, -.88);
    const fill = new DirectionalLight('#9ccef3', 1.55);
    fill.position.set(-4.3, 3.2, 4.7);
    this.scene.add(workshop(), this.jukebox.cabinet, this.speakers.stereo, roomLight, ceiling, fill);
    const resize = (): void => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      this.camera.aspect = width / height;
      this.camera.position.set(3.9, 3.10, 7.05);
      this.camera.fov = this.camera.aspect < 1.3 ? 41 : 34;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(-.26, 1.40, -.70);
      this.renderer.setSize(width, height, false);
      this.dirty = true;
    };
    new ResizeObserver(resize).observe(canvas);
    this.reduced.addEventListener('change', () => { this.dirty = true; });
    resize();
  }

  draw(now: number, playing: boolean, bass: number): void {
    const dt = Math.min(.09, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const changed = playing !== this.playing;
    this.playing = playing;
    if (!this.dirty && !changed && (this.reduced.matches || (!playing && this.energy < .002))) return;
    this.dirty = false;
    const target = playing ? bass : 0;
    this.energy = this.reduced.matches ? 0 : this.energy + (target - this.energy) * (1 - Math.exp(-13 * dt));
    this.jukebox.light.emissiveIntensity = playing ? .75 + this.energy * 1.15 : .31;
    if (playing && !this.reduced.matches) this.jukebox.vinyl.rotation.z -= dt * 1.5;
    for (const cone of this.speakers.cones) cone.position.z = .441 + this.energy * .057;
    this.renderer.render(this.scene, this.camera);
  }
}
