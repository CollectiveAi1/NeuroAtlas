/**
 * Neural stimulus simulator definitions.
 *
 * Each stimulus enters the brain at a sensory origin (in local model space),
 * propagates through an ordered chain of zones, and ends at a motor or autonomic
 * output. `baseLatency` is a rough order-of-magnitude figure in milliseconds for a
 * mid-sized mammal; per-species `stimulusProfile` multipliers scale it.
 */
export const STIMULI = [
  {
    id: 'visual',
    label: 'Visual',
    color: '#38bdf8',
    icon: 'Eye',
    origin: [0, 0.25, 1.5],
    chain: ['tectum', 'occipital', 'parietal', 'motor'],
    gangliaChain: ['optic', 'central', 'peripheral'],
    networkChain: ['input', 'hidden', 'output'],
    baseLatency: 90,
    blurb: 'Photons hit the retina; signal climbs the tectum and visual cortex before reaching motor planning.',
  },
  {
    id: 'auditory',
    label: 'Auditory',
    color: '#a78bfa',
    icon: 'AudioLines',
    origin: [1.45, 0.1, -0.15],
    chain: ['brainstem', 'temporal', 'parietal', 'motor'],
    gangliaChain: ['peripheral', 'central'],
    networkChain: ['input', 'hidden', 'output'],
    baseLatency: 70,
    blurb: 'Cochlear output runs up the brainstem nuclei into auditory cortex and on to orienting responses.',
  },
  {
    id: 'olfactory',
    label: 'Olfactory',
    color: '#4ade80',
    icon: 'Wind',
    origin: [0, -0.35, 1.6],
    chain: ['olfactory', 'temporal', 'frontal'],
    gangliaChain: ['peripheral', 'central'],
    networkChain: ['input', 'hidden'],
    baseLatency: 150,
    blurb: 'The only sense that bypasses the thalamus — odour hits the bulb then limbic memory directly.',
  },
  {
    id: 'motor',
    label: 'Motor Command',
    color: '#fbbf24',
    icon: 'Zap',
    origin: [0, 1.2, 0.35],
    chain: ['frontal', 'motor', 'cerebellum', 'brainstem'],
    gangliaChain: ['central', 'peripheral'],
    networkChain: ['hidden', 'output'],
    baseLatency: 120,
    blurb: 'Intention forms in frontal cortex, is shaped by the cerebellum, then descends the brainstem.',
  },
  {
    id: 'threat',
    label: 'Threat Reflex',
    color: '#f43f5e',
    icon: 'ShieldAlert',
    origin: [0, 0.1, 1.45],
    chain: ['tectum', 'brainstem', 'motor'],
    gangliaChain: ['optic', 'peripheral'],
    networkChain: ['input', 'output'],
    baseLatency: 25,
    blurb: 'A short subcortical arc — fast enough to move the body before the cortex knows why.',
  },
];

export const STIMULI_BY_ID = STIMULI.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

/** Zone chain for a stimulus given a species topology. */
export function chainForSpecies(stimulus, species) {
  if (!stimulus || !species) return [];
  if (species.topology === 'ganglia') return stimulus.gangliaChain;
  if (species.topology === 'network') return stimulus.networkChain;
  return stimulus.chain;
}

/** Modelled latency in ms for a stimulus on a species. */
export function latencyFor(stimulus, species) {
  if (!stimulus || !species) return null;
  const mult = species.stimulusProfile?.[stimulus.id] ?? 1;
  if (mult <= 0.05) return null;
  return Math.round(stimulus.baseLatency / mult);
}
