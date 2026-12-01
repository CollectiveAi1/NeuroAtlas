/**
 * Phylogenetic timeline. `mya` is millions of years before present and drives
 * the log-scaled positioning of the timeline track. The AI entry is pinned to
 * the present with `synthetic: true` so it can be styled as off-tree.
 */
export const EVOLUTION_STAGES = [
  {
    id: 'cambrian',
    era: '530 MYA',
    mya: 530,
    title: 'Cambrian Molluscan Nerve Nets',
    speciesId: 'octopus',
    desc: 'Cephalopods diverge from the vertebrate line and build intelligence out of distributed ganglia rather than a single central brain.',
  },
  {
    id: 'vertebrate',
    era: '500 MYA',
    mya: 500,
    title: 'Early Vertebrates',
    speciesId: 'fish',
    desc: 'The tripartite brain appears — forebrain, midbrain (optic tectum) and hindbrain — the chassis every later vertebrate inherits.',
  },
  {
    id: 'insect',
    era: '350 MYA',
    mya: 350,
    title: 'Insect Mushroom Bodies',
    speciesId: 'bee',
    desc: 'Winged insects evolve mushroom bodies: a compact associative learning centre that runs navigation and memory on under a million neurons.',
  },
  {
    id: 'amniote',
    era: '320 MYA',
    mya: 320,
    title: 'Amniote & Reptilian Pallium',
    speciesId: 'snake',
    desc: 'The dorsal ventricular ridge and olfactory systems expand for terrestrial predation; limbs and lungs free the skull to specialise.',
  },
  {
    id: 'dinosaur',
    era: '75 MYA',
    mya: 75,
    title: 'Theropod Encephalisation',
    speciesId: 'velociraptor',
    desc: 'Dromaeosaurs enlarge the olfactory bulbs, optic lobes and cerebellar flocculus — the avian brain plan assembling before powered flight.',
  },
  {
    id: 'mammal',
    era: '65 MYA',
    mya: 65,
    title: 'Mammalian Neocortex',
    speciesId: 'cat',
    desc: 'The six-layered neocortex emerges with dedicated sensory cortices, REM sleep and maternal bonding circuitry.',
  },
  {
    id: 'avian',
    era: '60 MYA',
    mya: 60,
    title: 'Avian Hyper-Pallium',
    speciesId: 'bird',
    desc: 'Birds pack neurons at densities no mammal matches, fitting corvid-grade cognition and foresight into a 15 gram brain.',
  },
  {
    id: 'cetacean',
    era: '35 MYA',
    mya: 35,
    title: 'Cetacean Acoustic Cortex',
    speciesId: 'dolphin',
    desc: 'Returning to water, cetaceans trade olfaction for biosonar and grow the most folded cortical sheets on the planet.',
  },
  {
    id: 'cetacean-max',
    era: '20 MYA',
    mya: 20,
    title: 'Peak Neocortical Scaling',
    speciesId: 'whale',
    desc: 'Pilot whales reach 37 billion neocortical neurons — more than any other animal measured, including humans.',
  },
  {
    id: 'proboscidean',
    era: '10 MYA',
    mya: 10,
    title: 'Proboscidean Cerebellar Scaling',
    speciesId: 'elephant',
    desc: 'Elephants pack 251 billion neurons into the cerebellum alone to drive a 40,000-muscle trunk and infrasound communication.',
  },
  {
    id: 'panin',
    era: '7 MYA',
    mya: 7,
    title: 'Panin–Hominin Split',
    speciesId: 'primate',
    desc: 'The chimpanzee and human lines diverge. Chimpanzees keep a 380 gram brain built for coalition politics, tool manufacture and arboreal precision.',
  },
  {
    id: 'human',
    era: '300 KYA',
    mya: 0.3,
    title: 'Human Encephalisation',
    speciesId: 'human',
    desc: 'Massive prefrontal expansion and deep gyrification unlock recursive language, cumulative culture and self-modelling.',
  },
  {
    id: 'canid',
    era: '30 KYA',
    mya: 0.03,
    title: 'Domestication & Co-evolution',
    speciesId: 'dog',
    desc: 'Dogs co-evolve alongside humans, developing dedicated circuitry for reading human gaze, gesture and voice.',
  },
  {
    id: 'synthetic',
    era: '2012 – now',
    mya: 0,
    title: 'Synthetic Networks',
    speciesId: 'ai',
    desc: 'Deep learning builds non-biological pattern machines: no metabolism, no body, no evolutionary history — an engineered control group.',
    synthetic: true,
  },
];

export const EVOLUTION_BY_SPECIES = EVOLUTION_STAGES.reduce((acc, stage) => {
  acc[stage.speciesId] = stage;
  return acc;
}, {});
