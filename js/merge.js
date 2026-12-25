// Junta en una sola malla las piezas rígidas que comparten material: se ven igual
// (son los mismos vértices) y la tarjeta de video las dibuja de una vez.
import { mergeGeometries } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/BufferGeometryUtils.js";
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// las piezas compartidas, puestas igual, dan la misma geometría en todos los caballos y carreras
const cache = new Map();

const joinable = (mesh, keep) =>
  mesh.isMesh && !mesh.isInstancedMesh && !mesh.children.length && !keep.has(mesh) && mesh.visible && mesh.renderOrder === 0
  && !Array.isArray(mesh.material) && !mesh.material.transparent && !mesh.geometry.morphAttributes.position;

const kind = ({ material, castShadow, receiveShadow, frustumCulled, geometry }) =>
  [material.uuid, castShadow, receiveShadow, frustumCulled, !!geometry.index, ...Object.keys(geometry.attributes).sort()].join("|");

function combine(parts) {
  const reusable = parts.every(({ geometry }) => geometry.userData.shared);
  const key = reusable ? parts.map(({ geometry, matrix }) => `${geometry.id}:${matrix.elements.join()}`).join(";") : null;
  if (cache.has(key)) return cache.get(key);
  const placed = parts.map(({ geometry, matrix }) => geometry.clone().applyMatrix4(matrix));
  const merged = mergeGeometries(placed);
  merged.userData = reusable ? { shared: true } : { owned: true }; // la propia se libera con su dueño
  if (reusable) cache.set(key, merged);
  return merged;
}

function join(parent, found) {
  const groups = new Map();
  for (const part of found) {
    if (part.matrix.determinant() <= 0) continue; // un reflejo invertiría las caras
    const key = kind(part.mesh);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  }
  for (const parts of groups.values()) {
    if (parts.length < 2) continue;
    const { material, castShadow, receiveShadow, frustumCulled } = parts[0].mesh;
    const merged = new THREE.Mesh(combine(parts.map(({ mesh, matrix }) => ({ geometry: mesh.geometry, matrix }))), material);
    Object.assign(merged, { castShadow, receiveShadow, frustumCulled });
    for (const { mesh } of parts) mesh.removeFromParent();
    parent.add(merged);
  }
}

/**
 * Dentro de cada grupo del modelo: las articulaciones se siguen moviendo y "keep"
 * son las mallas que alguien mueve o esconde por su cuenta.
 */
export function mergeRigid(root, keep = new Set()) {
  const nodes = [];
  root.traverse((node) => nodes.push(node));
  for (const node of nodes) {
    const found = node.children.filter((child) => joinable(child, keep)).map((mesh) => {
      mesh.updateMatrix();
      return { mesh, matrix: mesh.matrix };
    });
    if (found.length > 1) join(node, found);
  }
}

/** Todo lo que cuelga de "root" y nunca se mueve por separado, sin importar su grupo. */
export function mergeScenery(root, keep = new Set()) {
  const found = [];
  const collect = (node, above) => {
    for (const child of node.children) {
      if (keep.has(child) || !child.visible) continue;
      child.updateMatrix();
      const matrix = above.clone().multiply(child.matrix);
      if (joinable(child, keep)) found.push({ mesh: child, matrix });
      else collect(child, matrix);
    }
  };
  collect(root, new THREE.Matrix4());
  join(root, found);
}

/** Las mallas que un modelo nombra entre sus partes (patas, riendas, mandil…). */
export function namedParts(model) {
  const named = new Set();
  const visit = (value) => {
    if (value?.isObject3D) named.add(value);
    else if (value && typeof value === "object" && (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype)) Object.values(value).forEach(visit);
  };
  Object.values(model).forEach(visit);
  return named;
}

/** Libera las geometrías propias que creó la unión. */
export function disposeMerged(root) {
  root.traverse((node) => { if (node.geometry?.userData.owned) node.geometry.dispose(); });
}
