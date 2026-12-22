import * as THREE from "three";
import type { Pt } from "@/data/projects";
import type { Builder } from "./build";
import { fadeSurfaces, loadSurfaces, shared, skyMaterial } from "./materials";
import { Post, quality, type Grade, type Quality } from "./post";
import { keys, sunAt, sunDay } from "./sun";

export type Pose = { p: THREE.Vector3; q: THREE.Quaternion; f: number; look: THREE.Vector3 };
export const UP = new THREE.Vector3(0, 1, 0);
export const pose = (f = 40): Pose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), f, look: new THREE.Vector3() });
export const smooth = (e: number) => e * e * (3 - 2 * e);
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/**
 * A critically damped spring for the place on the story. It eases into a move and settles out of it,
 * so the camera rides like a crane and not a slider. Two over `w` seconds is roughly how far it trails.
 */
export class Crane {
  private x = NaN;
  private v = 0;
  constructor(private w = 8) {}
  follow(goal: number, dt: number) {
    // The first frame starts where the page is, rather than sweeping there from the top.
    if (Number.isNaN(this.x) || dt > 0.5) {
      this.x = goal;
      this.v = 0;
      return goal;
    }
    const n = Math.min(8, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (this.w * this.w * (goal - this.x) - 2 * this.w * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

type Shine = {
  hour: number;
  /** Compass direction at the top of the plan. */
  up: string;
  cam: Pose;
  /** 0 at street level, 1 looking over the whole plan. */
  high: number;
  /** Thins the haze, for views from far off. */
  haze: number;
  /** Changes whenever something that casts a shadow has moved. */
  moved: number;
};

/** The parts every scene shares: renderer, sky, sun, shadows and the frame loop. */
export abstract class Stage {
  protected gl: THREE.WebGLRenderer;
  protected scene = new THREE.Scene();
  protected camera: THREE.PerspectiveCamera;
  protected size = { w: 1, h: 1 };
  protected day = sunDay();
  protected radius = 100;
  protected mid: Pt = [0, 0];
  protected abstract built: Builder;
  private sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 20), skyMaterial());
  private skyScene = new THREE.Scene();
  private pmrem: THREE.PMREMGenerator;
  private env: THREE.WebGLRenderTarget | null = null;
  private envAlt = 999;
  private envTime = -999;
  private sun = new THREE.DirectionalLight("#fff", 3);
  private bounce = new THREE.HemisphereLight("#fff", "#c2ab86", 0.6);
  private fog = new THREE.FogExp2("#fff", 0.001);
  private raf = 0;
  private last = 0;
  private stamp = "";
  private slow = 0;
  private ratio: number;
  private running = false;
  /** What is drawn after the scene. Dropped if the machine can't keep up. */
  readonly quality: Quality;
  private post: Post | null = null;
  private forced = new URLSearchParams(location.search).has("quality");
  private grade: Grade = { night: 0, warm: 0, sat: 1, lift: 0, focus: 50, blur: 0 };
  /** How far ahead the camera is looking, and how much to soften what's off that distance. 0 for none. */
  private dof = { focus: 50, blur: 0 };

  constructor(protected canvas: HTMLCanvasElement, protected light: boolean, far = 7000) {
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, far);
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.gl.toneMapping = THREE.NeutralToneMapping;
    this.gl.toneMappingExposure = 0.92;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.ratio = Math.min(window.devicePixelRatio || 1, light ? 1.35 : 1.6);
    this.pmrem = new THREE.PMREMGenerator(this.gl);

    this.sky.renderOrder = -10;
    this.sky.frustumCulled = false;
    this.skyScene.add(new THREE.Mesh(this.sky.geometry, this.sky.material));
    this.scene.add(this.sky, this.sun, this.sun.target, this.bounce);
    this.scene.fog = this.fog;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(light ? 1536 : 2560);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.radius = 2.2;
    this.quality = quality(this.gl, light);
    if (this.quality === "full") this.post = new Post(this.gl, this.scene, this.camera, this.quality);
  }

  /** Move the scene on by dt seconds, then call `view` and `shine`. */
  protected abstract update(dt: number): void;

  protected aim(out: Pose, look: THREE.Vector3) {
    out.look.copy(look);
    out.q.setFromRotationMatrix(new THREE.Matrix4().lookAt(out.p, look, UP));
  }

  /** Put the camera at a pose. `cover` is how many pixels on the right are under a panel. */
  protected view(cam: Pose, cover = 0) {
    this.camera.position.copy(cam.p);
    this.camera.quaternion.copy(cam.q);
    this.camera.fov = cam.f;
    this.camera.near = cam.p.y > 90 ? 6 : 0.5;
    if (cover > 1) this.camera.setViewOffset(this.size.w, this.size.h, cover / 2, 0, this.size.w, this.size.h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.sky.position.copy(cam.p);
    // Depth of field only on close shots near the ground, looking at something near.
    const d = cam.p.distanceTo(cam.look);
    this.dof.focus = Math.max(d, 4);
    this.dof.blur = d > 4 ? (1 - smooth(clamp((d - 45) / 75))) * (1 - smooth(clamp((cam.p.y - 16) / 24))) : 0;
  }

  /** Sky, sun, haze, lamps and shadows for an hour of the day. Returns the sun's height in degrees. */
  protected shine({ hour, up, cam, high, haze, moved }: Shine) {
    const { alt, dir } = sunAt(this.day, hour, up);
    let i = 0;
    while (i < keys.length - 2 && alt > keys[i + 1].at) i++;
    const a = keys[i], b = keys[i + 1];
    const u = clamp((alt - a.at) / (b.at - a.at));
    const mix = (k: "zenith" | "horizon" | "glow" | "sun") => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), u);
    const num = (k: "power" | "sky" | "fog" | "night") => a[k] + (b[k] - a[k]) * u;
    const sky = this.sky.material.uniforms;
    const horizon = mix("horizon"), night = num("night");
    sky.zenith.value.copy(mix("zenith"));
    sky.horizon.value.copy(horizon);
    sky.glow.value.copy(mix("glow"));
    sky.sun.value.set(...dir);
    shared.uNight.value = night * 1.15;
    this.built.night(night);
    // Warm at sunrise and sunset, neutral by day, cool after dark.
    const low = 1 - clamp(Math.abs(alt - 3) / 14);
    this.grade = { night, warm: low * 0.9 - night * 0.5, sat: 1.04 + low * 0.06 - night * 0.08, lift: 0.1 + night * 0.06, ...this.dof };

    // After sunset a high soft moon takes over, so the streets never go black.
    const d = new THREE.Vector3(...dir);
    d.y = Math.max(d.y, 0.045);
    d.lerp(new THREE.Vector3(-0.45, 0.8, -0.35), 1 - clamp((alt + 2.5) / 2.5)).normalize();
    this.sun.color.copy(mix("sun"));
    this.sun.intensity = num("power");
    this.bounce.color.copy(mix("zenith")).lerp(horizon, 0.5);
    this.bounce.intensity = num("sky") * 0.7;
    this.scene.environmentIntensity = num("sky") * 0.66;
    this.fog.color.copy(horizon);
    this.built.hills?.color.copy(horizon).lerp(mix("zenith"), 0.4).multiplyScalar(0.9);
    this.fog.density = num("fog") * haze;

    // Shadows cover what the camera can see, and only redraw when something moved.
    const lift = clamp((cam.p.y - 34) / 60);
    const reach = 125 + (this.radius * 1.15 - 125) * Math.max(high, lift);
    const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.q).setY(0).normalize();
    const mid = new THREE.Vector3(cam.p.x, 0, cam.p.z).addScaledVector(ahead, reach * 0.72).lerp(new THREE.Vector3(this.mid[0], 0, this.mid[1]), Math.max(high, lift));
    const grid = ((2 * reach) / this.sun.shadow.mapSize.x) * 8;
    mid.x = Math.round(mid.x / grid) * grid;
    mid.z = Math.round(mid.z / grid) * grid;
    const stamp = `${mid.x.toFixed(1)},${mid.z.toFixed(1)},${reach.toFixed(0)},${d.x.toFixed(3)},${d.y.toFixed(3)},${moved}`;
    if (stamp !== this.stamp) {
      this.stamp = stamp;
      this.sun.target.position.copy(mid);
      // Stand the sun back far enough to take in the whole of a wide layout.
      const back = Math.max(900, reach * 1.8);
      this.sun.position.copy(mid).addScaledVector(d, back);
      const s = this.sun.shadow.camera;
      s.left = s.bottom = -reach;
      s.right = s.top = reach;
      s.near = back > 900 ? back - reach * 1.5 : 200;
      s.far = back + 700 + Math.max(0, reach - 500) * 1.2;
      s.updateProjectionMatrix();
      this.sun.shadow.normalBias = 0.02 + (grid / 8) * 1.4;
      this.gl.shadowMap.needsUpdate = true;
    }

    // Reflections and sky light follow the sun in steps, as each one costs a few milliseconds.
    const t = performance.now();
    if (Math.abs(alt - this.envAlt) > 2.5 && t - this.envTime > 220) {
      this.envAlt = alt;
      this.envTime = t;
      const old = this.env;
      this.env = this.pmrem.fromScene(this.skyScene, 0.02, 1, 6000);
      this.scene.environment = this.env.texture;
      old?.dispose();
    }
    return alt;
  }

  private frame = (ms: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, (ms - this.last) / 1000 || 0.016);
    this.last = ms;
    // If a machine can't keep up, draw fewer pixels before anything else suffers.
    this.slow = this.slow * 0.96 + (dt > 0.03 ? 0.04 : 0);
    if (this.slow > 0.6) {
      this.slow = 0;
      // Give up the glow before any sharpness.
      // A level forced in the address, for testing, stays.
      if (this.post && !this.forced) {
        this.post.dispose();
        this.post = null;
      } else if (this.ratio > 0.8) this.ratio = Math.max(0.8, this.ratio - 0.2);
      this.resize();
    }
    shared.uTime.value += dt;
    // Surfaces are asked for once the first picture is up, so they never hold it back. Phones go without.
    if (!this.light) {
      if (shared.uSurf.value === 0) loadSurfaces(this.gl);
      fadeSurfaces(dt);
    }
    this.update(dt);
    this.draw(dt);
  };

  private draw(dt: number) {
    if (this.post) this.post.render(this.grade, dt);
    else this.gl.render(this.scene, this.camera);
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.size = { w, h };
    this.gl.setPixelRatio(this.ratio);
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.post?.setSize(w, h, this.ratio);
  }
  play(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    cancelAnimationFrame(this.raf);
    if (on) {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }
  /** Compile shaders and draw one frame, so the first real frame isn't a stutter. */
  async warm() {
    this.resize();
    this.update(0.016);
    await this.gl.compileAsync(this.scene, this.camera);
    this.draw(0.016);
  }
  stats() {
    return { ...this.gl.info.render, ratio: this.ratio, slow: +this.slow.toFixed(2), quality: this.post ? this.quality : "light" };
  }
  dispose() {
    this.play(false);
    this.built.own.forEach((o) => o.dispose());
    this.env?.dispose();
    this.post?.dispose();
    this.pmrem.dispose();
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.gl.dispose();
  }
}
