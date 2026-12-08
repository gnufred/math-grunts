import {
  Camera, DepthTexture, Group, LessDepth, Mesh, NearestFilter, PlaneGeometry, Scene, ShaderMaterial,
  Vector2, Vector3, WebGLRenderTarget,
} from 'three';
import type { Fog, Light, PerspectiveCamera, WebGLRenderer } from 'three';

const WINGMATE_OPACITY = 0.5;

export class WingmateLayer {
  readonly ships = new Group();
  private readonly hullScene = new Scene();
  private readonly screen = new Scene();
  private readonly screenCamera = new Camera();
  private readonly size = new Vector2();
  private readonly direction = new Vector3();
  private readonly hull = new WebGLRenderTarget(1, 1, {
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthTexture: new DepthTexture(1, 1),
  });

  constructor(fog: Fog, lights: readonly Light[]) {
    this.hullScene.fog = fog;
    this.hullScene.add(this.ships, ...lights.map(light => light.clone()));
    const material = new ShaderMaterial({
      uniforms: {
        hullColor: { value: this.hull.texture },
        hullDepth: { value: this.hull.depthTexture },
        hullOpacity: { value: WINGMATE_OPACITY },
      },
      vertexShader: `
        varying vec2 sampleUV;
        void main() {
          sampleUV = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D hullColor;
        uniform sampler2D hullDepth;
        uniform float hullOpacity;
        varying vec2 sampleUV;
        void main() {
          float depth = texture2D(hullDepth, sampleUV).r;
          if (depth >= 1.0) discard;
          gl_FragDepth = depth;
          gl_FragColor = vec4(texture2D(hullColor, sampleUV).rgb, hullOpacity);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthFunc: LessDepth,
      depthWrite: false,
      toneMapped: false,
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    this.screen.add(quad);
  }

  draw(renderer: WebGLRenderer, camera: PerspectiveCamera): void {
    const ships = this.ships.children.filter(ship => ship.visible);
    if (!ships.length) return;
    const { x, y } = renderer.getDrawingBufferSize(this.size);
    this.hull.setSize(x, y);
    const forward = camera.getWorldDirection(this.direction);
    ships.sort((a, b) => b.position.dot(forward) - a.position.dot(forward));

    const target = renderer.getRenderTarget();
    const autoClear = renderer.autoClear;
    for (const ship of ships) ship.visible = false;
    try {
      for (const ship of ships) {
        // Resolve the visible surfaces of one whole hull before blending.
        // Its saved depth still tests against the cockpit's opaque scene.
        ship.visible = true;
        renderer.setRenderTarget(this.hull);
        renderer.autoClear = true;
        renderer.render(this.hullScene, camera);
        ship.visible = false;

        renderer.setRenderTarget(target);
        renderer.autoClear = false;
        renderer.render(this.screen, this.screenCamera);
      }
    } finally {
      for (const ship of ships) ship.visible = true;
      renderer.setRenderTarget(target);
      renderer.autoClear = autoClear;
    }
  }
}
