import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { weather } from "./materials";

/** One material's worth of a model. `stage` is the storey it belongs to, from the part names a0_ to a3_. */
export type Piece = { stage: number; mat: string; geo: THREE.BufferGeometry };
export type Kit = { models: Record<string, Piece[]>; mats: Record<string, THREE.MeshStandardMaterial> };

/** What every scene needs. A scene asks for anything else by name, such as its own gate. */
export const MODELS = ["villa-a", "villa-b", "villa-c", "lamp", "wall", "stone", "car", "scooter"];

/** Loads everything built by models/build.mjs and folds it down to one geometry per storey per material. */
export async function loadKit(names = MODELS, base = "/models"): Promise<Kit> {
  const loader = new GLTFLoader();
  const mats: Kit["mats"] = {};
  const models: Kit["models"] = {};
  await Promise.all(
    names.map(async (name) => {
      const { scene } = await loader.loadAsync(`${base}/${name}.glb`);
      scene.updateMatrixWorld(true);
      const bins = new Map<string, { stage: number; mat: string; geos: THREE.BufferGeometry[] }>();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const m = o.material as THREE.MeshStandardMaterial;
        mats[m.name] ??= prepare(m);
        const label = /^a\d_/.test(o.name) ? o.name : (o.parent?.name ?? "");
        const stage = /^a(\d)_/.exec(label) ? +/^a(\d)_/.exec(label)![1] : 0;
        const src = o.geometry as THREE.BufferGeometry;
        const flat = src.index ? src.toNonIndexed() : src.clone();
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", flat.getAttribute("position"));
        if (flat.getAttribute("normal")) g.setAttribute("normal", flat.getAttribute("normal"));
        else g.computeVertexNormals();
        g.applyMatrix4(o.matrixWorld);
        const key = `${stage}|${m.name}`;
        if (!bins.has(key)) bins.set(key, { stage, mat: m.name, geos: [] });
        bins.get(key)!.geos.push(g);
      });
      models[name] = [...bins.values()].map((b) => ({ stage: b.stage, mat: b.mat, geo: mergeGeometries(b.geos)! }));
    }),
  );
  return { models, mats };
}

function prepare(src: THREE.MeshStandardMaterial) {
  const m = src.clone();
  if (m.name === "glass") return weather(m, "glass");
  if (m.name === "pane") {
    m.transparent = true;
    m.opacity = 0.28;
    m.depthWrite = false;
    return m;
  }
  if (["timber", "timber_dark", "clad"].includes(m.name)) return weather(m, "timber");
  if (m.name === "stone") return weather(m, "stone");
  if (["plaster", "wash", "accent", "tile"].includes(m.name)) return weather(m, "wall");
  return m;
}

/** One geometry per material, all storeys together, for houses that never move. */
export function whole(pieces: Piece[]): Piece[] {
  const by = new Map<string, THREE.BufferGeometry[]>();
  for (const p of pieces) by.set(p.mat, [...(by.get(p.mat) ?? []), p.geo]);
  return [...by].map(([mat, geos]) => ({ stage: 0, mat, geo: geos.length > 1 ? mergeGeometries(geos)! : geos[0] }));
}
