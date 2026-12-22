import * as THREE from "three";
import { END, lanterns, roadX, STOP_Z } from "@/data/corridor";
import { site } from "@/data/site";
import { at, type Builder, type Rand } from "./build";
import { glowTexture, shared } from "./materials";

const WARM = "#ffc985", PALE = "#ffe9c8", COOL = "#cfdcff", RED = "#ff6a4a";
const RAIL = 210;
/** Feet from one end of the modelled road to the other. Traffic wraps round at the ends. */
const SPAN = END.to - END.from;

/** The road, and a railway beside it if there is one, after dark, with a lantern for every project. */
export class Road {
  readonly group = new THREE.Group();
  private uShow = { value: 0 };
  private uPx = { value: 1 };
  private halo: THREE.BufferAttribute;
  private bodies: THREE.InstancedMesh;
  private glow = lanterns.map(() => 0);

  constructor(private built: Builder, rand: Rand, light: boolean) {
    const { own } = built;
    const ground = (w: number, off: number, y: number, mat: THREE.Material) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      const N = 130;
      for (let i = 0; i <= N; i++) {
        const z = END.from + (SPAN * i) / N, x = roadX(z) + off;
        const s = (roadX(z + 1) - roadX(z - 1)) / 2, k = Math.hypot(1, s);
        for (const e of [-1, 1]) {
          pos.push(x + (e * w) / 2 / k, y, z - (e * w * s) / 2 / k);
          uv.push((e + 1) / 2, i / N);
        }
        if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat);
      m.frustumCulled = false;
      this.group.add(m);
      own.push(g, mat);
      return m;
    };
    /** A soft band of light, brightest down the middle. */
    const band = (color: string, power: number) =>
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { c: { value: new THREE.Color(color) }, k: { value: power }, uShow: this.uShow },
        vertexShader: "varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader: `varying vec2 vU; uniform vec3 c; uniform float k,uShow; void main(){ float e=1.-abs(vU.x*2.-1.); float end=smoothstep(0.,.07,vU.y)*smoothstep(1.,.93,vU.y); gl_FragColor=vec4(c,e*e*k*uShow*end); }`,
      });
    ground(70, 0, 0.6, new THREE.MeshBasicMaterial({ color: "#1c2149", transparent: true, opacity: 0.9, fog: false, side: THREE.DoubleSide }));
    ground(620, 0, 0.9, band(WARM, 0.2));
    ground(120, 0, 1.2, band(WARM, 0.62));
    if (site.region.rail) ground(44, RAIL, 1.2, band(COOL, 0.3));

    /* Every light is a point. Each keeps its distance from the road, so traffic follows the bends by itself. */
    const pos: number[] = [], col: number[] = [], size: number[] = [], move: number[] = [];
    const c = new THREE.Color();
    const dot = (off: number, y: number, z: number, colour: string, s: number, bright = 1, speed = 0) => {
      pos.push(off, y, z);
      c.set(colour).multiplyScalar(bright);
      col.push(c.r, c.g, c.b);
      size.push(s);
      move.push(speed);
    };
    for (let z = END.from; z < END.to; z += 74) for (const e of [-30, 30]) dot(e, 26, z, PALE, 30, 0.85);
    for (let i = 0; i < (light ? 70 : 130); i++) {
      const way = i % 2 ? 1 : -1;
      // You see the lamps of what is coming and the tail lights of what is going.
      dot(way * (8 + rand() * 12), 4, END.from + rand() * SPAN, way > 0 ? RED : "#ffffff", 15 + rand() * 8, 0.85, way * (70 + rand() * 45));
    }
    // A suburban train, and the platforms it stops at.
    if (site.region.rail) for (let i = 0; i < 48; i++) dot(RAIL, 10, -600 + i * 13, "#fff1cf", 17, 1, 130);
    const spread = () => (rand() + rand() + rand() - 1.5) / 1.5;
    for (const z of Object.values(STOP_Z)) {
      if (site.region.rail) for (let i = -6; i <= 6; i++) dot(RAIL + 16, 18, z + i * 17, COOL, 20, 0.8);
      // Town light: thick at each stop, thinning out into the dark.
      for (let i = 0; i < (light ? 150 : 330); i++) {
        const x = spread() * 1150, dz = spread() * 520;
        if (Math.abs(x) > 50) dot(x, 8 + rand() * 16, z + dz, rand() > 0.24 ? WARM : COOL, 10 + rand() * 13, 0.22 + rand() * 0.5);
      }
    }
    for (let i = 0; i < (light ? 220 : 520); i++) dot((rand() - 0.5) * 5200, 10, END.from + rand() * SPAN, WARM, 9 + rand() * 9, 0.18 + rand() * 0.3);
    this.group.add(this.points(pos, col, size, move));

    // Lanterns, each on a thread, over a pool of its own light.
    const n = lanterns.length;
    const shell = new THREE.CylinderGeometry(21, 14, 50, 14, 5).translate(0, -4, 0);
    const heat = new Float32Array(shell.attributes.position.count * 3);
    for (let i = 0; i < heat.length / 3; i++) {
      // The flame sits low, so the paper is palest there.
      const up = Math.min(1, Math.max(0, (shell.attributes.position.getY(i) + 29) / 50));
      c.set("#fff3d8").lerp(new THREE.Color("#ef9f45"), up ** 0.8).toArray(heat, i * 3);
    }
    shell.setAttribute("color", new THREE.BufferAttribute(heat, 3));
    const paper = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, toneMapped: false });
    this.bodies = new THREE.InstancedMesh(shell, paper, n);
    const thread = new THREE.CylinderGeometry(1.1, 1.1, 1, 4).translate(0, 0.5, 0);
    const wire = new THREE.MeshBasicMaterial({ color: "#d9c299", transparent: true, opacity: 0.4, fog: false, depthWrite: false });
    const wires = new THREE.InstancedMesh(thread, wire, n);
    const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const tex = glowTexture();
    const pool = new THREE.MeshBasicMaterial({ map: tex, color: "#ffbf73", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pools = new THREE.InstancedMesh(disc, pool, n + Object.keys(STOP_Z).length);
    lanterns.forEach((l, i) => {
      this.bodies.setMatrixAt(i, at(l.x, l.y, l.z, i));
      this.bodies.setColorAt(i, c.set("#fff"));
      wires.setMatrixAt(i, at(l.x, 0, l.z, 0, 1, l.y - 28, 1));
      pools.setMatrixAt(i, at(l.x, 1.5, l.z, 0, 300, 1, 300));
      pools.setColorAt(i, c.set(l.open ? "#ffffff" : "#5a5a5a"));
    });
    Object.values(STOP_Z).forEach((z, i) => {
      pools.setMatrixAt(n + i, at(roadX(z), 1.7, z, 0, 420, 1, 420));
      pools.setColorAt(n + i, c.set("#8f8a80"));
    });
    for (const m of [pools, wires, this.bodies]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
    this.fade = [[paper, 1], [wire, 0.4], [pool, 0.6]];
    const halo = this.points(
      lanterns.flatMap((l) => [l.x - roadX(l.z), l.y, l.z]),
      lanterns.flatMap(() => [1, 0.75, 0.42]),
      lanterns.map(() => 270),
      lanterns.map(() => 0),
    );
    this.halo = halo.geometry.getAttribute("color") as THREE.BufferAttribute;
    this.group.add(halo);
    own.push(shell, paper, this.bodies, thread, wire, wires, disc, tex, pool, pools);
    this.group.visible = false;
  }
  private fade: [THREE.Material, number][];

  private points(pos: number[], col: number[], size: number[], move: number[]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("size", new THREE.Float32BufferAttribute(size, 1));
    g.setAttribute("move", new THREE.Float32BufferAttribute(move, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uShow: this.uShow, uPx: this.uPx, uTime: shared.uTime },
      vertexShader: /* glsl */ `
        attribute vec3 color; attribute float size,move; varying vec3 vC; uniform float uShow,uPx,uTime;
        void main(){
          vec3 p=position;
          if(move!=0.) p.z=mod(p.z+move*uTime-(${END.from.toFixed(1)}),${SPAN.toFixed(1)})+(${END.from.toFixed(1)});
          p.x+=900.+150.*sin(p.z/760.)+40.*sin(p.z/290.);
          vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
          float s=size*uPx/max(1.,-v.z); gl_PointSize=max(s,2.2);
          // A light too small to draw at size is drawn fainter instead, so it never flickers.
          vC=color*uShow*min(1.,(s*s)/4.84+.12);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(vC,a*a*.75+smoothstep(.34,.1,d)*.6); }`,
    });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    this.built.own.push(g, m);
    return p;
  }

  /** `show` runs from 0, gone, to 1. `px` is how many pixels a one-foot thing covers one foot away. */
  update(dt: number, show: number, px: number, picked: string | null) {
    this.group.visible = show > 0.002;
    if (!this.group.visible) return;
    this.uShow.value = show;
    this.uPx.value = px;
    for (const [m, o] of this.fade) m.opacity = o * show;
    const k = 1 - Math.exp(-dt * 7), c = new THREE.Color();
    lanterns.forEach((l, i) => {
      const breathe = 0.04 * Math.sin(shared.uTime.value * 0.9 + i * 2.1);
      const want = (picked === l.p.slug ? 1.5 : (l.open ? 0.92 : 0.36) * (picked ? 0.75 : 1)) + breathe;
      const g = (this.glow[i] += (want - this.glow[i]) * k);
      this.bodies.setColorAt(i, c.setScalar(Math.min(1.1, 0.25 + g * 0.8)));
      this.halo.setXYZ(i, g * 0.62, g * 0.43, g * 0.2);
    });
    this.bodies.instanceColor!.needsUpdate = true;
    this.halo.needsUpdate = true;
  }
}
