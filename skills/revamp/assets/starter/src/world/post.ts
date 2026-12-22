import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/**
 * How much the scene does after drawing. `full`, on a discrete graphics card, adds glow round lights,
 * a colour grade and smoothed edges. `mid`, for integrated graphics, draws straight to the screen:
 * on an AMD integrated chip the extra pass cost about 10 fps in December 2026. `light` is the phone build.
 */
export type Quality = "full" | "mid" | "light";

/** Chosen on load from the graphics chip. `?quality=full` in the address forces a level, for testing. */
export function quality(gl: THREE.WebGLRenderer, light: boolean): Quality {
  const asked = new URLSearchParams(location.search).get("quality");
  if (asked === "full" || asked === "mid" || asked === "light") return asked;
  if (light) return "light";
  const ctx = gl.getContext();
  const info = ctx.getExtension("WEBGL_debug_renderer_info");
  const chip = info ? String(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  return /nvidia|geforce|rtx|radeon (rx|pro)|apple m\d (pro|max|ultra)/i.test(chip) ? "full" : "mid";
}

/** An experiment, December 2026: `?look=film` adds shade in corners, glow off bright walls and a film grade. */
export const film = () => typeof location !== "undefined" && new URLSearchParams(location.search).get("look") === "film";

/** Each frame's look: from the sky's state, how warm, how saturated and how much contrast. */
export type Grade = { night: number; warm: number; sat: number; lift: number; focus: number; blur: number };

/**
 * A little depth of field on close shots: points far from the focus, in front or behind, are softened by up to
 * three pixels. It reads the depth the scene already wrote, so the scene isn't drawn twice.
 */
const FOCUS = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, near: { value: 0.5 }, far: { value: 7000 }, focus: { value: 50 }, blur: { value: 0 }, px: { value: new THREE.Vector2(1, 1) } },
  vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse, tDepth; uniform float near, far, focus, blur; uniform vec2 px; varying vec2 vUv;
    void main(){
      float z=texture2D(tDepth,vUv).x*2.-1., d=2.*near*far/(far+near-z*(far-near));
      float coc=clamp(abs(d-focus)/focus,0.,1.)*blur*3.;
      vec3 c=texture2D(tDiffuse,vUv).rgb;
      if(coc>.35){
        vec3 s=c;
        for(int i=0;i<12;i++){ float a=float(i)*2.39996, r=sqrt((float(i)+.5)/12.); s+=texture2D(tDiffuse,vUv+vec2(cos(a),sin(a))*r*coc*px).rgb; }
        c=s/13.;
      }
      gl_FragColor=vec4(c,1.);
    }`,
};

class Focus extends ShaderPass {
  constructor(private camera: THREE.PerspectiveCamera, private depth: THREE.DepthTexture) {
    super(FOCUS);
  }
  render(r: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget, dt: number, mask: boolean) {
    const u = this.uniforms;
    u.tDepth.value = this.depth;
    u.near.value = this.camera.near;
    u.far.value = this.camera.far;
    u.px.value.set(1 / read.width, 1 / read.height);
    super.render(r, write, read, dt, mask);
  }
}

const GRADE = {
  uniforms: { tDiffuse: { value: null }, warm: { value: 0 }, sat: { value: 1 }, lift: { value: 0 }, vig: { value: 0.22 }, film: { value: 0 }, time: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float warm, sat, lift, vig, film, time; varying vec2 vUv;
    void main(){
      vec3 c=texture2D(tDiffuse,vUv).rgb;
      if(film>0.){
        // A lens that splits colour a little towards the corners.
        vec2 e=(vUv-.5)*dot(vUv-.5,vUv-.5)*.004*film;
        c.r=texture2D(tDiffuse,vUv+e).r; c.b=texture2D(tDiffuse,vUv-e).b;
      }
      float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,sat);
      // Warm the lights and cool the shadows, or the other way round before dawn.
      c+=warm*vec3(.045,.012,-.04)*smoothstep(.15,.85,l)-warm*vec3(.0,.004,-.018)*(1.-smoothstep(.0,.35,l));
      c=mix(c,c*c*(3.-2.*c),lift);
      if(film>0.){
        float k=dot(c,vec3(.2126,.7152,.0722));
        // Teal in the shade, amber in the light, and a soft shoulder so white walls don't clip.
        c+=film*(vec3(-.018,.006,.022)*(1.-smoothstep(.0,.45,k))+vec3(.03,.012,-.025)*smoothstep(.45,1.,k));
        c=mix(c,1.-exp(-c*1.35)*1.02,film*.35);
      }
      vec2 d=vUv-.5; c*=1.-(vig+film*.16)*dot(d,d)*1.7;
      // A trace of grain, so skies don't band. On film it moves, and is strongest in the mid tones.
      float n=fract(sin(dot(gl_FragCoord.xy+fract(time*7.13)*vec2(91.,37.)*film,vec2(12.9898,78.233)))*43758.5453)-.5;
      float m=dot(c,vec3(.333)); c+=n*(1./200.+film*m*(1.-m)*.09);
      gl_FragColor=vec4(c,1.);
    }`,
};

/** Draws the scene into a buffer, lets bright lights glow, then tone maps and grades it once for the screen. */
export class Post {
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;
  private focus: Focus;
  private ao?: GTAOPass;
  private film = film();

  constructor(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, q: Quality) {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: q === "full" ? 4 : 0 });
    target.depthTexture = new THREE.DepthTexture(1, 1);
    this.composer = new EffectComposer(gl, target);
    this.composer.addPass(new RenderPass(scene, camera));
    if (this.film) {
      // From the depth the scene already wrote, so leaf cards keep their shape. In feet.
      this.ao = new GTAOPass(scene, camera, 1, 1, { depthTexture: target.depthTexture });
      this.ao.updateGtaoMaterial({ radius: 5, distanceExponent: 1.6, thickness: 6, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false });
      this.ao.blendIntensity = 0.85;
      this.composer.addPass(this.ao);
    }
    this.focus = new Focus(camera, target.depthTexture);
    this.composer.addPass(this.focus);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.55, 4);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GRADE);
    this.composer.addPass(this.grade);
  }

  setSize(w: number, h: number, ratio: number) {
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
  }

  render(g: Grade, dt: number) {
    // By day only the sun is bright enough to glow. After dark, windows and lamps are.
    this.bloom.threshold = (this.film ? 1.1 : 9) - (this.film ? 0.5 : 8.4) * g.night;
    this.bloom.strength = (this.film ? 0.22 : 0.08) + 0.55 * g.night;
    this.bloom.radius = (this.film ? 0.75 : 0.3) + 0.3 * g.night;
    const u = this.grade.uniforms;
    u.warm.value = g.warm;
    u.sat.value = g.sat;
    u.lift.value = g.lift;
    u.film.value = this.film ? 1 : 0;
    u.time.value += dt;
    // Skipped altogether on wide shots, where nothing would be softened.
    const blur = g.blur;
    this.focus.enabled = blur > 0.02;
    this.focus.uniforms.focus.value = g.focus;
    this.focus.uniforms.blur.value = blur;
    this.composer.render(dt);
  }

  dispose() {
    this.composer.renderTarget1.dispose();
    this.composer.renderTarget2.dispose();
    this.bloom.dispose();
    this.ao?.dispose();
    this.grade.material.dispose();
    this.focus.material.dispose();
    this.composer.dispose();
  }
}
