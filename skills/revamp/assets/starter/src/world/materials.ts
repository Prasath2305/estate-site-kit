import * as THREE from "three";

/** Values every patched material reads, so one write changes the whole scene. */
export const shared = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  /** Where wild grass has been cleared: up to x, from x, to x, and half the depth. */
  uClear: { value: new THREE.Vector4(-9999, 0, 0, 0) },
  /** 0 until the surface textures have arrived, then up to 1 over a second, so they fade in. */
  uSurf: { value: 0 },
};

/** Photographed surfaces from Poly Haven (CC0), built by models/textures.mjs. Until they load, a plain grey stands in. */
type Surface = "asphalt" | "soil" | "plaster" | "timber" | "concrete";
const pixel = (r: number, g: number, b: number) => {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
};
const none = { map: pixel(128, 128, 128), nor: pixel(128, 128, 255) };
const surfaces = Object.fromEntries(
  (["asphalt", "soil", "plaster", "timber", "concrete"] as const).map((n) => [n, { map: { value: none.map as THREE.Texture }, nor: { value: none.nor as THREE.Texture } }]),
) as Record<Surface, { map: { value: THREE.Texture }; nor: { value: THREE.Texture } }>;

/** Which surface each kind wears: the surface, feet across one tile, how much of its colour and how much of its relief. */
const WEARS: Partial<Record<Kind, [Surface, number, number, number]>> = {
  road: ["asphalt", 7, 0.9, 0.5],
  soil: ["soil", 6.5, 0.85, 0.6],
  paving: ["concrete", 6.5, 0.6, 0.3],
  wall: ["plaster", 6.5, 0.5, 0.4],
  stone: ["concrete", 5, 0.75, 0.35],
  timber: ["timber", 3.2, 0.6, 0.25],
};

let asked: Promise<void> | null = null;
let ready = false;

/** Fetches the surface textures once, for every scene after. Phones go without. */
export function loadSurfaces(gl: THREE.WebGLRenderer) {
  asked ??= (async () => {
    const loader = new THREE.TextureLoader();
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    const get = async (file: string) => {
      const t = await loader.loadAsync(`/textures/${file}.webp`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = aniso;
      t.colorSpace = THREE.NoColorSpace;
      return t;
    };
    await Promise.all(
      (Object.keys(surfaces) as Surface[]).map(async (n) => {
        const [map, nor] = await Promise.all([get(n), get(`${n}-n`)]);
        surfaces[n].map.value = map;
        surfaces[n].nor.value = nor;
      }),
    );
    ready = true;
  })().catch(() => {});
  return asked;
}

/** Called each frame: brings the surfaces in once they're here. */
export function fadeSurfaces(dt: number) {
  if (ready && shared.uSurf.value < 1) shared.uSurf.value = Math.min(1, shared.uSurf.value + dt);
}

const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
`;

type Kind = "wall" | "timber" | "stone" | "glass" | "road" | "soil" | "grass" | "field" | "paving" | "blade" | "wild" | "leaf" | "water";

/** Adds world-space grain, so flat colours read as plaster, black-top or grass without any image files. */
export function weather<T extends THREE.MeshStandardMaterial>(mat: T, kind: Kind): T {
  const wall = `float side=abs(vN.y)>.5?0.:1.; vec2 q=abs(vN.x)>abs(vN.z)?vW.zy:vW.xy; if(side<.5)q=vW.xz;
      float g=fbm(q*.35)*.6+fbm(q*vec2(1.6,.25))*.4; diffuseColor.rgb*=.90+.17*g;
      diffuseColor.rgb*=mix(1.,.86+.14*smoothstep(0.,2.6,vW.y),side);`;
  const ground = `float g=fbm(vW.xz*.09); float f=vn(vW.xz*5.); diffuseColor.rgb*=.80+.34*g+.10*(f-.5);`;
  const colour: Record<Kind, string> = {
    wall,
    // Along the boards, not down them like the plaster's streaks.
    timber: `vec2 q=abs(vN.x)>abs(vN.z)?vW.zy:vW.xy; diffuseColor.rgb*=.9+.16*fbm(q*vec2(.25,1.2));`,
    stone: wall,
    glass: "",
    road: ground,
    soil: ground,
    grass: `float g=fbm(vW.xz*.055); float f=fbm(vW.xz*1.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.32,.16),smoothstep(.48,.78,g)*.55); diffuseColor.rgb*=.70+.62*f;`,
    field: `float g=fbm(vW.xz*.009); float f=fbm(vW.xz*.16); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.36,.20),smoothstep(.35,.7,g)*.8); diffuseColor.rgb*=.72+.55*f;`,
    paving: `vec2 c=abs(fract(vW.xz/2.)-.5); float j=smoothstep(.485,.47,max(c.x,c.y)); diffuseColor.rgb*=(.86+.2*fbm(vW.xz*.6))*mix(.8,1.,j);`,
    blade: `diffuseColor.rgb*=.45+.75*clamp(vH,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.36,.17),smoothstep(.5,.8,fbm(vW.xz*.055))*.6);`,
    wild: `float dry=fbm(vW.xz*.03); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.34,.12),smoothstep(.45,.75,dry)*.7); diffuseColor.rgb*=.38+.9*clamp(vH,0.,1.1);`,
    leaf: "",
    water: `diffuseColor.rgb*=.85+.3*fbm(vW.xz*.02);`,
  };
  const sway: Partial<Record<Kind, string>> = {
    blade: "vH=position.y; float w=sin(uTime*1.7+wp.x*.12+wp.z*.09)+.5*sin(uTime*3.1+wp.x*.4); wp.x+=w*.16*position.y*position.y; wp.z+=w*.08*position.y*position.y;",
    wild: `vH=position.y; float w=sin(uTime*1.3+wp.x*.06+wp.z*.05)+.5*sin(uTime*2.7+wp.x*.3); wp.x+=w*.22*position.y*position.y; wp.z+=w*.1*position.y*position.y;
      float cut=step(uClear.y,wp.x)*step(wp.x,uClear.z)*step(abs(wp.z),uClear.w)*(1.-smoothstep(uClear.x-10.,uClear.x+12.,wp.x)); wp.y=mix(wp.y,-1.,cut);`,
    leaf: "float k=clamp((position.y-6.)/16.,0.,1.); wp.x+=sin(uTime*1.1+wp.z*.07+position.y*.25)*.35*k; wp.z+=cos(uTime*.9+wp.x*.06+position.x*.3)*.28*k;",
  };
  const wears = WEARS[kind];
  // Projected in world space along whichever axis the face looks down, so models need no UVs.
  // On the ground a second, turned and larger sample is blended in by noise, so the tiles don't repeat.
  const project = wears
    ? `vec3 sA=abs(normalize(vN)); vec2 sU; vec3 sT, sB;
       if(sA.y>.5){ sU=vW.xz; sT=vec3(1.,0.,0.); sB=vec3(0.,0.,1.); }
       else if(sA.x>sA.z){ sU=vW.zy; sT=vec3(0.,0.,1.); sB=vec3(0.,1.,0.); }
       else { sU=vW.xy; sT=vec3(1.,0.,0.); sB=vec3(0.,1.,0.); }
       sU/=uTile;
       vec2 sV=mat2(.8,-.6,.6,.8)*sU*.43+.31; float sK=sA.y>.5?smoothstep(.3,.7,vn(sU*.21)):0.;
       vec3 sD=mix(texture2D(uMap,sU).rgb,texture2D(uMap,sV).rgb,sK)*2.;
       diffuseColor.rgb*=mix(vec3(1.),sD,uDetail*uSurf);`
    : "";
  const relief = wears
    ? `vec3 sN=mix(texture2D(uNor,sU).xyz,texture2D(uNor,sV).xyz,sK)*2.-1.;
       normal=normalize(normal+(viewMatrix*vec4((sT*sN.x+sB*sN.y)*uBump*uSurf,0.)).xyz);`
    : "";
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = shared.uTime;
    s.uniforms.uNight = shared.uNight;
    s.uniforms.uClear = shared.uClear;
    if (wears) {
      const [name, tile, detail, bump] = wears;
      s.uniforms.uMap = surfaces[name].map;
      s.uniforms.uNor = surfaces[name].nor;
      s.uniforms.uSurf = shared.uSurf;
      s.uniforms.uTile = { value: tile };
      s.uniforms.uDetail = { value: detail };
      s.uniforms.uBump = { value: bump };
    }
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vN; varying float vH; uniform float uTime; uniform vec4 uClear;")
      .replace(
        "#include <project_vertex>",
        `vec4 wp=vec4(transformed,1.); vec3 wn=normal; vH=0.;
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp; wn=mat3(instanceMatrix)*wn;
        #endif
        wp=modelMatrix*wp; ${sway[kind] ?? ""}
        vW=wp.xyz; vN=normalize(mat3(modelMatrix)*wn);
        vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vW; varying vec3 vN; varying float vH; uniform float uTime; uniform float uNight;${NOISE}
        ${wears ? "uniform sampler2D uMap, uNor; uniform float uTile, uDetail, uBump, uSurf;" : ""}`,
      )
      .replace("#include <color_fragment>", `#include <color_fragment>\n${colour[kind]}\n${project}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${relief}`)
      .replace(
        "#include <emissivemap_fragment>",
        kind === "glass"
          ? /* A room behind every window. A room is a cell of the world, 13 by 11 by 13 feet: the view goes on through the glass
               to the cell's floor, ceiling or walls, and that face is shaded. By day the room is dim behind the reflection.
               At night about half the rooms have someone home, and some have the curtains drawn. */
            `vec3 rd=normalize(vW-cameraPosition), S=vec3(13.,11.,13.), p=vW+rd*.05, cell=floor(p/S);
             vec3 tt=((cell+step(0.,rd))*S-p)/rd; float t=min(tt.x,min(tt.y,tt.z));
             float room=h21(cell.xz+cell.y*7.3);
             vec3 inside=mix(vec3(.80,.75,.66),vec3(.70,.76,.74),step(.62,room))*(tt.x<tt.z?.82:1.);
             if(tt.y<=tt.x&&tt.y<=tt.z) inside=rd.y<0.?vec3(.46,.35,.26):vec3(.92,.9,.86);
             inside*=1.-.5*clamp(t/15.,0.,1.);
             float drawn=step(.14,room)*step(room,.32);
             inside=mix(inside,vec3(.9,.84,.72),drawn*.85);
             float face=1.-pow(1.-abs(dot(normalize(vN),rd)),4.);
             float lit=step(.42,room)*uNight;
             totalEmissiveRadiance+=inside*face*((1.-uNight)*.07+lit*mix(vec3(1.,.62,.3),vec3(1.,.8,.52),room)*(.75+.35*drawn));`
          : "#include <emissivemap_fragment>",
      );
    if (kind === "water")
      s.fragmentShader = s.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        vec2 wv=vec2(fbm(vW.xz*vec2(.05,.16)+uTime*.12),fbm(vW.xz*vec2(.06,.2)-uTime*.1+9.))-.47;
        normal=normalize(normal+(viewMatrix*vec4(wv.x*.16,0.,wv.y*.16,0.)).xyz);`,
      );
  };
  mat.customProgramCacheKey = () => kind;
  return mat;
}

/** A spray of leaves on a clear ground, drawn once and shared by every tree. */
export function leafTexture(rand: () => number) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 74; i++) {
    const a = rand() * Math.PI * 2, r = Math.pow(rand(), 0.6) * 92;
    const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
    const l = 17 + rand() * 13;
    g.save();
    g.translate(x, y);
    g.rotate(a + (rand() - 0.5) * 1.5);
    const t = 150 + rand() * 105;
    g.fillStyle = `rgb(${t * 0.92},${t},${t * 0.8})`;
    g.beginPath();
    g.moveTo(-l, 0);
    g.quadraticCurveTo(0, -l * 0.5, l, 0);
    g.quadraticCurveTo(0, l * 0.5, -l, 0);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,.42)");
  r.addColorStop(0.6, "rgba(255,255,255,.1)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    // Fog is added after tone mapping, so the sky has to skip it too or the horizon shows a seam.
    toneMapped: false,
    uniforms: { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, night: shared.uNight, time: shared.uTime },
    vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: /* glsl */ `
      varying vec3 d; uniform vec3 zenith,horizon,glow,sun; uniform float night,time;
      ${NOISE}
      void main(){
        vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 c=mix(horizon,zenith,pow(smoothstep(0.,.62,y),.62));
        float s=max(dot(v,normalize(sun)),0.);
        float low=1.-smoothstep(.05,.5,sun.y);
        c=mix(c,glow,(pow(s,5.)*.5*low+pow(s,60.)*.5)*(1.-night*.35)*smoothstep(-.28,.0,sun.y));
        c=mix(horizon,c,smoothstep(-.005,.09,y));
        float disc=smoothstep(.99986,.99997,s); c=mix(c,mix(glow,vec3(1.),.55)*1.35,min(1.,disc*.8+pow(s,1800.)*.5+pow(s,260.)*.34+pow(s,40.)*.22)*smoothstep(-.008,.004,v.y)*smoothstep(-.05,0.,sun.y));
        vec2 p=v.xz/(y+.16); float cl=smoothstep(.50,.86,fbm(p*.75+time*.004+3.))*smoothstep(.02,.22,y);
        vec3 lit=mix(horizon*1.08,glow,.35+.4*pow(s,3.));
        c=mix(c,lit,cl*.52*(1.-night*.75));
        float st=step(.9978,h21(floor(v.xz/(y+.35)*420.)))*smoothstep(.12,.4,y); c+=st*night*.4;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}
