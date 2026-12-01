import * as THREE from 'three';

/** Shared factory so every pickable part owns its own material instance. */
export function createTissueMaterial({
  color = '#00d2ff',
  opacity = 0.94,
  metalness = 0.22,
  roughness = 0.38,
  clearcoat = 0.55,
  physical = true,
} = {}) {
  const Ctor = physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const material = new Ctor({
    color: new THREE.Color(color),
    metalness,
    roughness,
    transparent: opacity < 1,
    opacity,
    side: THREE.FrontSide,
  });
  if (physical) {
    material.clearcoat = clearcoat;
    material.clearcoatRoughness = 0.3;
  }
  material.emissive = new THREE.Color(0x000000);
  material.emissiveIntensity = 0;
  return material;
}

export function createWireMaterial(color) {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    wireframe: true,
    transparent: true,
    opacity: 0.07,
    depthWrite: false,
  });
}

export function createSignalMaterial(color) {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}

export function createPointsMaterial(color) {
  return new THREE.PointsMaterial({
    color: new THREE.Color(color),
    size: 0.05,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
}

export const INTERNAL_COLORS = {
  callosum: '#f8fafc',
  hippocampus: '#fbbf24',
  ventricle: '#22d3ee',
  thalamus: '#c084fc',
};
