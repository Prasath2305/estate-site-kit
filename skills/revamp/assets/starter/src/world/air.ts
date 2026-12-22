import * as THREE from "three";
import { shared } from "./materials";

const MIST = {
  vertexShader: /* glsl */ `
    varying vec3 vW;
    #include <common>
    void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor; uniform float uOpacity, uTime, uSeed; uniform vec3 uEye; varying vec3 vW;
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
    void main(){
      vec2 q=vW.xz*.0045+vec2(uTime*.006,uTime*.0025)+uSeed;
      float m=smoothstep(.38,.8,fbm(q))*smoothstep(.2,.6,fbm(q*2.7-uTime*.004));
      // Fades in with distance, so the camera never meets the edge of a sheet, and out at the far edge.
      float d=distance(vW.xz,uEye.xz);
      m*=smoothstep(30.,160.,d)*(1.-smoothstep(1400.,2300.,d));
      gl_FragColor=vec4(uColor,m*uOpacity);
    }`,
};

/** Low mist on the ground at dawn, and birds crossing. Nothing here casts a shadow, so the shadows never redraw for it. */
export class Air {
  readonly group = new THREE.Group();
  private sheets: THREE.ShaderMaterial[] = [];
  private birds: THREE.InstancedMesh;
  private flock: { off: THREE.Vector3; phase: number; size: number }[] = [];
  private own: { dispose: () => void }[] = [];
  private clock = 0;
  private m = new THREE.Matrix4();

  /** `path` is where the flock flies, from one end to the other, in `period` seconds. */
  constructor(private path: [THREE.Vector3, THREE.Vector3], private period = 34, light = false) {
    const plane = new THREE.PlaneGeometry(4800, 4800).rotateX(-Math.PI / 2);
    this.own.push(plane);
    for (const [y, seed] of (light ? [[4, 0]] : [[2.5, 0], [6, 3.7], [11, 8.1]]) as [number, number][]) {
      const mat = new THREE.ShaderMaterial({
        ...MIST,
        uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 }, uTime: shared.uTime, uSeed: { value: seed }, uEye: { value: new THREE.Vector3() } },
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(plane, mat);
      mesh.position.y = y;
      mesh.renderOrder = 1;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.sheets.push(mat);
      this.own.push(mat);
    }

    // A bird is two wings bent at the wrist, raised and lowered by scaling the height.
    const half = (s: number) => [0, 0, 0.32, 0, 0, -0.3, s * 0.85, 0.55, -0.12, s * 0.85, 0.55, 0.06, s * 0.85, 0.55, -0.3, s * 1.9, 0.15, -0.62];
    const pts = [...half(-1), ...half(1)];
    const wing = new THREE.BufferGeometry();
    wing.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    wing.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({ color: "#2a292d", side: THREE.DoubleSide });
    this.own.push(wing, mat);
    const n = light ? 5 : 9;
    this.birds = new THREE.InstancedMesh(wing, mat, n);
    this.birds.frustumCulled = false;
    this.group.add(this.birds);
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1, rank = Math.ceil(i / 2);
      this.flock.push({ off: new THREE.Vector3(side * rank * 7 + Math.sin(i * 7.1) * 3, Math.cos(i * 3.3) * 3, -rank * 6), phase: i * 1.7, size: 1.35 + ((i * 37) % 5) * 0.08 });
    }
  }

  /**
   * `mist` and `birds` run from 0 to 1. `fog` is the haze colour the mist takes on.
   */
  update(dt: number, mist: number, birds: number, fog: THREE.Color, eye: THREE.Vector3) {
    this.clock += dt;
    for (const s of this.sheets) {
      s.uniforms.uOpacity.value = mist * 0.55;
      s.uniforms.uColor.value.copy(fog).lerp(new THREE.Color("#ffffff"), 0.18);
      s.uniforms.uEye.value.copy(eye);
    }
    this.sheets.forEach((s, i) => (this.group.children[i].visible = mist > 0.01));
    this.birds.visible = birds > 0.01;
    if (!this.birds.visible) return;
    const [a, b] = this.path;
    const u = (this.clock / this.period) % 1;
    const dir = b.clone().sub(a).normalize();
    const head = a.clone().lerp(b, u);
    const yaw = Math.atan2(dir.x, dir.z);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.flock.forEach((f, i) => {
      const p = f.off.clone().applyQuaternion(q).add(head);
      p.y += Math.sin(this.clock * 0.7 + f.phase) * 1.5;
      // Flap, then glide for a moment.
      const beat = this.clock * 7 + f.phase;
      const flap = Math.sin(beat) * (0.55 + 0.45 * Math.max(0, Math.sin(beat * 0.17)));
      const s = f.size * birds;
      this.m.compose(p, q, new THREE.Vector3(s, s * flap, s));
      this.birds.setMatrixAt(i, this.m);
    });
    this.birds.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.own.forEach((o) => o.dispose());
  }
}
