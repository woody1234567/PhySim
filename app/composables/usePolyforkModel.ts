import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as CANNON from "cannon-es";

export interface LoadPolyforkOptions {
  /** Scale model so its longest horizontal axis (X or Z) equals this value (in meters). */
  targetLength?: number;
  /** Scale model so its height (Y axis) equals this value (in meters). */
  targetHeight?: number;
  /** Apply an inner Y-axis rotation (radians) before measuring bounds. */
  rotationY?: number;
  /** Shift model vertically so its bottom touches y = 0. Defaults to true. */
  alignBottomToZero?: boolean;
  /** Center model horizontally around x = 0, z = 0. Defaults to true. */
  centerXZ?: boolean;
  /** Enable shadow casting on child meshes. Defaults to true. */
  castShadow?: boolean;
  /** Enable shadow receiving on child meshes. Defaults to true. */
  receiveShadow?: boolean;
}

export interface NormalizedPolyforkModel {
  object: THREE.Group;
  size: THREE.Vector3;
  halfExtents: CANNON.Vec3;
  dispose: () => void;
}

const loader = new GLTFLoader();

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      for (const mat of materials) {
        if (!mat) continue;
        mat.dispose();
      }
    }
  });
}

/**
 * Load a local Polyfork `.glb` asset, normalize its scale and pivot, enable shadows,
 * and return its measured bounding box size for `cannon-es` physics alignment.
 */
export async function loadPolyforkModel(
  url: string,
  options: LoadPolyforkOptions = {}
): Promise<NormalizedPolyforkModel> {
  const {
    targetLength,
    targetHeight,
    rotationY = 0,
    alignBottomToZero = true,
    centerXZ = true,
    castShadow = true,
    receiveShadow = true,
  } = options;

  const gltf = await loader.loadAsync(url);
  const rawScene = gltf.scene;

  if (rotationY !== 0) {
    rawScene.rotation.y = rotationY;
  }

  rawScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
    }
  });

  const pivot = new THREE.Group();
  pivot.add(rawScene);
  pivot.updateMatrixWorld(true);

  const initialBox = new THREE.Box3().setFromObject(rawScene);
  const initialSize = new THREE.Vector3();
  initialBox.getSize(initialSize);

  let scaleFactor = 1;
  if (targetHeight && initialSize.y > 0) {
    scaleFactor = targetHeight / initialSize.y;
  } else if (targetLength) {
    const maxHoriz = Math.max(initialSize.x, initialSize.z);
    if (maxHoriz > 0) {
      scaleFactor = targetLength / maxHoriz;
    }
  }

  rawScene.scale.multiplyScalar(scaleFactor);
  pivot.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(rawScene);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  if (centerXZ) {
    rawScene.position.x -= center.x;
    rawScene.position.z -= center.z;
  }
  if (alignBottomToZero) {
    rawScene.position.y -= scaledBox.min.y;
  } else {
    rawScene.position.y -= center.y;
  }

  pivot.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(pivot);
  const size = new THREE.Vector3();
  finalBox.getSize(size);

  return {
    object: pivot,
    size,
    halfExtents: new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2),
    dispose: () => disposeObject3D(pivot),
  };
}

/**
 * Create a simple fallback box group matching the target dimensions if a GLB fails to load.
 */
export function createFallbackModel(
  width: number,
  height: number,
  depth: number,
  color: number,
  alignBottomToZero = true
): NormalizedPolyforkModel {
  const group = new THREE.Group();
  const geo = new THREE.BoxGeometry(width, height, depth);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    metalness: 0.25,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (alignBottomToZero) {
    mesh.position.y = height / 2;
  }
  group.add(mesh);

  return {
    object: group,
    size: new THREE.Vector3(width, height, depth),
    halfExtents: new CANNON.Vec3(width / 2, height / 2, depth / 2),
    dispose: () => disposeObject3D(group),
  };
}

export function usePolyforkModel() {
  return {
    loadPolyforkModel,
    createFallbackModel,
  };
}
