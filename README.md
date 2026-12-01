# NeuroAtlas

**An interactive comparative neuroanatomy lab.** Explore, dissect and compare procedural 3D brains
across 14 taxa — from a honey bee's 960,000 neurons to an African elephant's 257 billion, with an
artificial neural network thrown in as a non-biological control.

Every brain is generated procedurally in [three.js](https://threejs.org/). No model files, no
textures, no backend, no API keys. The whole lab is a static bundle.

**Live: [neuroatlas-rose.vercel.app](https://neuroatlas-rose.vercel.app)**

---

## What it does

**Interactive 3D viewport**
- Procedurally generated cortex partitioned into real, individually pickable anatomical zones
  (frontal, motor, parietal, temporal, occipital), plus cerebellum, brainstem, optic tectum and
  olfactory bulbs.
- Gyrification is a **morph target**, so folding depth animates smoothly between taxa with correct
  lighting at every depth — a smooth teleost brain morphs into a deeply folded cetacean one.
- **Bidirectional region selection.** Click a lobe in 3D and the matching card highlights in the
  telemetry panel; select a card and the lobe glows in 3D.
- **Dissection view** separates hemispheres, cerebellum, brainstem, tectum and bulbs along
  anatomical axes.
- **Cross-section slicing** with a live clipping plane on the sagittal, coronal or axial axis,
  revealing the corpus callosum, hippocampus, ventricles and thalamus. The plane follows the model's
  orientation, so the cut stays anatomically meaningful while you rotate.
- **Synapse mode** — an animated particle cloud with emissive cortical pulsing.

**Three brain topologies, not one**
- `vertebrate` — the shared forebrain / midbrain / hindbrain plan, morphed per taxon.
- `ganglia` — the octopus's distributed arm cords and ganglia, and the bee's mushroom bodies,
  optic lobes and antennal lobes.
- `network` — layered instanced nodes and edges for the artificial control.

**Neural stimulus simulator**
Fire Visual, Auditory, Olfactory, Motor or Threat stimuli and watch a colour-coded signal propagate
along the real zone chain for that taxon, flashing each region as it arrives. Latencies are modelled
per species, and channels a taxon barely uses (olfaction in a pilot whale, a threat reflex in a
neural network) are reported as unavailable rather than faked.

**NeuroGuide**
An offline assistant that answers from the species matrix itself — neuron counts, mass, lifespan,
region function, evolutionary context, lab controls, and two-way comparisons. It returns *actions*
as well as text, so "compare elephant and honey bee" actually loads the elephant and opens the
comparison overlay. No model API, no network call, and answers can never drift from the data on
screen.

**Plus**
- Cross-species comparison with log-scaled charts across neurons, brain mass, body ratio, lifespan
  and five modelled capability indices.
- A 14-stage evolutionary timeline from Cambrian molluscan nerve nets to synthetic networks.
- A 14-question quiz lab with shuffled runs, explanations and a scored summary.
- Ten research missions and an XP counter, persisted to `localStorage`.

---

## Running it

```bash
npm install
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Production bundle into `dist/` |
| `npm run preview` | Serve the built bundle |
| `npm test` | Vitest suite (108 tests) |
| `npm run lint` | ESLint, including the React Hooks rules |

---

## Controls

| Action | Input |
| --- | --- |
| Rotate | Drag, or arrow keys |
| Zoom | Scroll, pinch, or `+` / `-` |
| Reset camera | Double-click, press `0`, or the reset button |
| Inspect a region | Click a lobe, or a card in Brain Telemetry |

The viewport is focusable and fully keyboard-navigable. The lab honours
`prefers-reduced-motion` by stopping idle rotation and the float animation.

---

## Architecture

```
src/
├── data/            Species matrix, evolution stages, stimuli, quiz, missions
├── three/           geometry.js (procedural builders) · materials.js · BrainScene.js (engine)
├── components/      React UI — one concern per file
├── hooks/           Persisted state, reduced motion, media queries
├── lib/             NeuroGuide answer engine, formatters
└── test/            Vitest suites
```

**React never touches the scene graph.** `BrainScene` is a plain imperative class that owns the
renderer, camera, raycaster, clipping plane and render loop. React drives it through setters
(`setSpecies`, `setSlice`, `fireStimulus`…) which write into a mutable target state that the loop
interpolates toward. That is what keeps the WebGL context alive across re-renders — the original
single-file prototype lost its context on state updates, and `@react-three/fiber` was avoided
entirely because it throws a reconciler error on React 19.

Geometry is built lazily per topology and cached, so switching species is instant and nothing is
rebuilt. Disposal is explicit: every geometry and material a model owns is tracked and released.

### A note on the cortex

The cortex starts as one high-resolution sphere, then triangles are bucketed into anatomical zones
by centroid direction and each bucket becomes its own `BufferGeometry`. That gives genuinely
pickable, independently highlightable, independently clippable lobes while the shared source sphere
keeps the gyral pattern continuous across the seams. Normals are taken from the *indexed* sphere
before expansion to non-indexed triangles — computing them afterwards yields flat per-face shading
and the cortex reads as a low-poly shell.

---

## About the data

Figures come from comparative-neuroanatomy literature (Herculano-Houzel and colleagues for neuron
counts; standard zoological references for mass and lifespan).

Two honesty constraints are built into the app rather than buried in a footnote:

1. **Neuron counts are reported on different bases** depending on what has actually been published
   for a clade. Every taxon carries an explicit `neuronBasis` (`total brain`, `neocortical`,
   `endocast estimate`, …) and the basis is shown next to the number everywhere it appears,
   including in the comparison charts.
2. **`cogIndex` and the capability indices are visualisation heuristics**, not measured scores.
   They exist to drive the bars and the model, and the UI says so. NeuroGuide explicitly refuses to
   present a single intelligence ranking as fact.

The Velociraptor entry is reconstructed from endocasts and is labelled as an estimate.

---

## Tech

React 19 · three.js · Vite 8 · Tailwind CSS v4 · Framer Motion · lucide-react · Vitest

## License

MIT — see [LICENSE](LICENSE).
