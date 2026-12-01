import { SPECIES_DATA, SPECIES_LIST } from '../data/species.js';
import { EVOLUTION_BY_SPECIES } from '../data/evolution.js';
import { STIMULI } from '../data/stimuli.js';
import { formatMass, formatNeurons, formatRatio, formatYears } from './format.js';

/**
 * NeuroGuide: a deterministic, offline answer engine.
 *
 * It intentionally does not call a model API — every answer is derived from the
 * species matrix so the lab works with no network and no keys, and so answers
 * can never drift away from the data on screen.
 *
 * `answerQuestion` returns `{ text, action }` where `action` lets the UI react
 * (switch species, open the comparison overlay, select a region).
 */

const STOP_WORDS = new Set(['the', 'a', 'an', 'of', 'is', 'are', 'for', 'and', 'to', 'in', 'on', 'how', 'what', 'why', 'does', 'do']);

function normalise(query) {
  return String(query ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Index of the first whole-word occurrence of `term`, or -1.
 *
 * Whole-word matching matters: a plain substring search finds "ai" inside
 * "brain" and "frontal" inside "prefrontal". A trailing plural is still
 * accepted so "cephalopods" resolves to the cephalopod alias.
 */
function wordIndex(haystack, term) {
  const pattern = `(?:^|[^a-z0-9])${escapeRegExp(term)}(?:e?s)?(?:[^a-z0-9]|$)`;
  const match = new RegExp(pattern).exec(haystack);
  return match ? match.index : -1;
}

/** Find every species named in the query, in order of appearance. */
export function detectSpecies(query) {
  const q = normalise(query);
  if (!q) return [];
  const hits = [];
  for (const species of SPECIES_LIST) {
    const aliases = [
      species.commonName.toLowerCase(),
      species.name.toLowerCase(),
      species.id,
      ...(ALIASES[species.id] ?? []),
    ];
    let best = -1;
    for (const alias of aliases) {
      const idx = wordIndex(q, alias);
      if (idx >= 0 && (best === -1 || idx < best)) best = idx;
    }
    if (best >= 0) hits.push({ species, at: best });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.species);
}

const ALIASES = {
  human: ['people', 'humans', 'homo'],
  primate: ['chimp', 'chimps', 'ape', 'apes'],
  dolphin: ['dolphins', 'bottlenose'],
  elephant: ['elephants'],
  whale: ['whales', 'pilot whale', 'cetacean'],
  dog: ['dogs', 'canine', 'puppy'],
  cat: ['cats', 'feline', 'kitten'],
  bird: ['raven', 'ravens', 'crow', 'crows', 'corvid', 'birds'],
  velociraptor: ['raptor', 'dinosaur', 'dinosaurs', 'theropod'],
  snake: ['snakes', 'rattlesnake', 'reptile'],
  fish: ['fishes', 'zebrafish', 'teleost'],
  octopus: ['octopuses', 'octopi', 'cephalopod'],
  bee: ['bees', 'honeybee', 'insect'],
  ai: ['artificial intelligence', 'neural network', 'machine', 'llm', 'model'],
};

/** Match a region of the active species by name or keyword. */
export function detectRegion(query, species) {
  const q = normalise(query);
  if (!q || !species) return null;
  let found = null;
  let bestLength = 0;
  for (const region of species.regions) {
    const words = normalise(region.name)
      .split(' ')
      .filter((w) => w.length > 3 && !STOP_WORDS.has(w));
    for (const word of [...words, ...region.zones]) {
      if (wordIndex(q, word) >= 0 && word.length > bestLength) {
        found = region;
        bestLength = word.length;
      }
    }
  }
  return found;
}

export function speciesSummary(species) {
  const stage = EVOLUTION_BY_SPECIES[species.id];
  const era = stage ? ` Its branch sits at ${stage.era} on the timeline.` : '';
  return `${species.commonName} (${species.name}) carries ${species.neurons} neurons (${species.neuronBasis}) in a ${species.weight} brain, a brain-to-body ratio of ${species.ratio}. Primary specialisation: ${species.specialty.toLowerCase()}${era}`;
}

function compareText(a, b) {
  const lines = [`${a.commonName} vs ${b.commonName}:`];
  if (a.neuronCount && b.neuronCount) {
    const ratio = a.neuronCount / b.neuronCount;
    const bigger = ratio >= 1 ? a : b;
    const factor = ratio >= 1 ? ratio : 1 / ratio;
    lines.push(
      `• Neurons — ${a.commonName} ${formatNeurons(a.neuronCount)} (${a.neuronBasis}) vs ${b.commonName} ${formatNeurons(b.neuronCount)} (${b.neuronBasis}); ${bigger.commonName} leads by about ${factor.toFixed(factor > 10 ? 0 : 1)}×.`,
    );
  } else {
    lines.push(`• Neurons — ${a.commonName} ${a.neurons}, ${b.commonName} ${b.neurons}. Bases differ, so treat the gap as indicative.`);
  }
  lines.push(`• Brain mass — ${formatMass(a.brainMassG)} vs ${formatMass(b.brainMassG)}.`);
  lines.push(`• Body ratio — ${a.ratioValue ? formatRatio(a.ratioValue) : 'n/a'} vs ${b.ratioValue ? formatRatio(b.ratioValue) : 'n/a'}.`);
  lines.push(`• Lifespan — ${formatYears(a.lifespanYears)} vs ${formatYears(b.lifespanYears)}.`);
  lines.push(`• ${a.commonName} specialises in ${a.specialty.toLowerCase()} ${b.commonName} specialises in ${b.specialty.toLowerCase()}`);
  return lines.join('\n');
}

const HOW_TO = [
  {
    test: (q) => /(slice|section|cut|inside|internal|hippocamp|callos|ventricle)/.test(q),
    reply: () =>
      'Switch on Cross-Section in the viewport controls, pick sagittal, coronal or axial, then drag the plane slider. The corpus callosum, hippocampus, ventricles and thalamus appear once the plane is active.',
  },
  {
    test: (q) => /(stimul|signal|pathway|reflex|latency)/.test(q),
    reply: (species) => {
      const rows = STIMULI.map((s) => {
        const mult = species.stimulusProfile?.[s.id] ?? 1;
        const latency = mult <= 0.05 ? 'not used' : `${Math.round(s.baseLatency / mult)} ms`;
        return `• ${s.label}: ${latency}`;
      }).join('\n');
      return `Open the Stimulus tray and fire any of the five inputs — the signal propagates along the real zone chain and flashes each region as it arrives. Modelled latencies for ${species.commonName}:\n${rows}`;
    },
  },
  {
    test: (q) => /(rotate|zoom|control|navigat|how do i use|drag)/.test(q),
    reply: () =>
      'Drag to rotate, scroll or pinch to zoom, double-click to reset the view. Click any lobe to inspect it — the matching card highlights in the telemetry panel, and selecting a card glows the lobe in 3D.',
  },
];

/**
 * @param {string} query
 * @param {{species: object}} ctx
 * @returns {{text: string, action?: object}}
 */
export function answerQuestion(query, ctx = {}) {
  const q = normalise(query);
  const active = ctx.species ?? SPECIES_DATA.human;

  if (!q) {
    return { text: 'Ask me about any taxon, region, or how to drive the lab. Try "compare human and octopus".' };
  }

  const named = detectSpecies(q);
  const wantsCompare = /(compare|versus|vs|against|difference|differ)/.test(q);

  if (wantsCompare) {
    const a = named[0] ?? active;
    const b = named.find((s) => s.id !== a.id) ?? (a.id === 'human' ? SPECIES_DATA.octopus : SPECIES_DATA.human);
    return {
      text: compareText(a, b),
      action: { type: 'compare', aId: a.id, bId: b.id },
    };
  }

  const target = named[0] ?? active;

  for (const rule of HOW_TO) {
    if (rule.test(q)) return { text: rule.reply(target) };
  }

  if (/(neuron|cell count|how many)/.test(q)) {
    const cortical = target.corticalNeurons
      ? ` Of those, about ${formatNeurons(target.corticalNeurons)} are cortical.`
      : '';
    return {
      text: `${target.commonName} carries ${target.neurons} neurons (${target.neuronBasis}).${cortical} For scale, a honey bee runs on ~960 thousand and an African elephant on ~257 billion.`,
      action: named[0] ? { type: 'select', id: target.id } : undefined,
    };
  }

  if (/(mass|weigh|heavy|size|gram|kilo)/.test(q)) {
    return {
      text: `${target.commonName} brain mass is ${target.weight} (${formatMass(target.brainMassG)}), with a brain-to-body ratio of ${target.ratio}. Ratio alone is a weak intelligence proxy — small mammals score high on it without complex cognition.`,
      action: named[0] ? { type: 'select', id: target.id } : undefined,
    };
  }

  if (/(live|lifespan|age|old)/.test(q)) {
    return {
      text: `${target.commonName} lifespan is ${target.lifespan}. Long lifespans tend to track slow development and heavier investment in learned behaviour.`,
      action: named[0] ? { type: 'select', id: target.id } : undefined,
    };
  }

  if (/(evolv|evolution|era|ancest|timeline|mya|million years)/.test(q)) {
    const stage = EVOLUTION_BY_SPECIES[target.id];
    return {
      text: stage
        ? `${stage.title} — ${stage.era}. ${stage.desc}`
        : `${target.commonName} is not pinned to the evolutionary track.`,
      action: { type: 'timeline', id: target.id },
    };
  }

  const region = detectRegion(q, target);
  if (region) {
    return {
      text: `${region.name} in ${target.commonName}: ${region.function} Modelled dominance ${region.dominance}%, metabolic load ${region.energy.toLowerCase()}. It covers the ${region.zones.join(', ')} zone${region.zones.length > 1 ? 's' : ''} of the 3D model.`,
      action: { type: 'region', speciesId: target.id, regionId: region.id },
    };
  }

  if (/(smart|intelligen|cogniti|clever)/.test(q)) {
    const ranked = [...SPECIES_LIST].sort((a, b) => b.cogIndex - a.cogIndex).slice(0, 4);
    return {
      text: `There is no single intelligence axis. On this lab's modelled cognitive index the leaders are ${ranked
        .map((s) => `${s.commonName} (${s.cogIndex})`)
        .join(', ')}. ${target.commonName} scores ${target.cogIndex} and is built for ${target.specialty.toLowerCase()} Treat the index as a visualisation heuristic, not a measurement.`,
      action: named[0] ? { type: 'select', id: target.id } : undefined,
    };
  }

  if (named.length) {
    return { text: speciesSummary(target), action: { type: 'select', id: target.id } };
  }

  return {
    text: `${speciesSummary(active)}\n\nI can also compare two taxa, explain any region, list stimulus latencies, or walk the evolutionary timeline.`,
  };
}

/** Context-aware prompt chips for the drawer. */
export function suggestedPrompts(species) {
  const region = species.regions[0];
  return [
    `Why is the ${region.name.toLowerCase()} so dominant?`,
    `Compare ${species.commonName} and human`,
    'How do I slice the brain open?',
    `How fast is the threat reflex in ${species.commonName}?`,
  ];
}
