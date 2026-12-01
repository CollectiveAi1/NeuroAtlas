import { useEffect, useRef, useState } from 'react';
import BrainScene from '../three/BrainScene.js';

/** Memoised capability probe — pure, so it can be read during render. */
let webglProbe = null;
function supportsWebGL() {
  if (webglProbe !== null) return webglProbe;
  try {
    const canvas = document.createElement('canvas');
    webglProbe = Boolean(
      canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl'),
    );
  } catch {
    webglProbe = false;
  }
  return webglProbe;
}

export function ViewportFallback({ title, detail }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-8 text-center">
      <div className="max-w-sm">
        <p className="text-sm font-bold uppercase tracking-widest text-rose-300">{title}</p>
        <p className="mt-3 text-xs leading-relaxed text-white/60">
          The 3D viewport needs hardware-accelerated WebGL. Telemetry, comparison, the timeline and the
          quiz all still work without it.
        </p>
        {detail && <p className="mt-3 font-mono text-[10px] text-white/30">{detail}</p>}
      </div>
    </div>
  );
}

/**
 * Thin React shell around the imperative Three.js engine.
 *
 * The scene is created once and then driven through setters, so React state
 * changes never tear down the WebGL context. `sceneRef` is handed back to the
 * parent so it can fire stimuli and reset the camera. A construction failure is
 * allowed to propagate to the surrounding error boundary.
 */
export default function BrainViewport({
  species,
  neuralMode,
  exploded,
  selectedZones,
  slice,
  autoRotate,
  reducedMotion,
  onPick,
  onHover,
  sceneRef,
}) {
  const containerRef = useRef(null);
  const localScene = useRef(null);
  const handlers = useRef({ onPick, onHover });
  const [generation, setGeneration] = useState(0);
  const webglReady = supportsWebGL();

  useEffect(() => {
    handlers.current = { onPick, onHover };
  }, [onPick, onHover]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !webglReady) return undefined;

    const scene = new BrainScene(container, {
      reducedMotion,
      onPick: (zone) => handlers.current.onPick?.(zone),
      onHover: (zone) => handlers.current.onHover?.(zone),
      onContextLost: () => setGeneration((g) => g + 1),
    });

    localScene.current = scene;
    if (sceneRef) sceneRef.current = scene;
    if (import.meta.env.DEV) window.__neuroatlas = scene;

    return () => {
      scene.dispose();
      localScene.current = null;
      if (sceneRef && sceneRef.current === scene) sceneRef.current = null;
    };
    // `generation` forces a clean rebuild after a lost WebGL context.
  }, [generation, reducedMotion, sceneRef, webglReady]);

  useEffect(() => {
    localScene.current?.setSpecies(species);
  }, [species, generation]);

  useEffect(() => {
    localScene.current?.setNeuralMode(neuralMode);
  }, [neuralMode, generation]);

  useEffect(() => {
    localScene.current?.setExploded(exploded);
  }, [exploded, generation]);

  useEffect(() => {
    localScene.current?.setSelectedZones(selectedZones);
  }, [selectedZones, generation]);

  useEffect(() => {
    localScene.current?.setSlice(slice);
  }, [slice, generation]);

  useEffect(() => {
    localScene.current?.setAutoRotate(autoRotate);
  }, [autoRotate, generation]);

  if (!webglReady) {
    return <ViewportFallback title="WebGL unavailable" />;
  }

  const handleKeyDown = (event) => {
    const scene = localScene.current;
    if (!scene) return;
    const step = 0.12;
    if (event.key === 'ArrowLeft') scene.nudge(-step, 0);
    else if (event.key === 'ArrowRight') scene.nudge(step, 0);
    else if (event.key === 'ArrowUp') scene.nudge(0, -step);
    else if (event.key === 'ArrowDown') scene.nudge(0, step);
    else if (event.key === '+' || event.key === '=') scene.nudge(0, 0, -0.4);
    else if (event.key === '-') scene.nudge(0, 0, 0.4);
    else if (event.key === '0') scene.resetView();
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="application"
      aria-label="3D brain viewport. Arrow keys rotate, plus and minus zoom, 0 resets the camera."
    />
  );
}
