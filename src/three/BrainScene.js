import * as THREE from 'three';
import {
  buildBeeParts,
  buildBrainstem,
  buildCerebellum,
  buildCortexZones,
  buildHoloCage,
  buildInternals,
  buildNetworkLayout,
  buildOctopusParts,
  buildOlfactoryBulb,
  buildTectumPair,
} from './geometry.js';
import {
  INTERNAL_COLORS,
  createPointsMaterial,
  createSignalMaterial,
  createTissueMaterial,
  createWireMaterial,
} from './materials.js';

const AXIS_VECTORS = {
  sagittal: new THREE.Vector3(1, 0, 0),
  coronal: new THREE.Vector3(0, 0, 1),
  axial: new THREE.Vector3(0, 1, 0),
};

const DRAG_THRESHOLD_PX = 4;
const PARTICLE_COUNT = 260;

/**
 * Imperative Three.js engine for the brain viewport.
 *
 * React never touches the scene graph: it calls the setters below, which write
 * into a mutable target state that the render loop interpolates towards. That
 * keeps the WebGL context alive across every React re-render.
 */
export default class BrainScene {
  constructor(container, options = {}) {
    this.container = container;
    this.onPick = options.onPick ?? (() => {});
    this.onHover = options.onHover ?? (() => {});
    this.onContextLost = options.onContextLost ?? (() => {});
    this.reducedMotion = Boolean(options.reducedMotion);

    this.species = null;
    this.modelKey = null;
    this.models = new Map();
    this.parts = [];
    this.pickables = [];
    this.zoneCentroids = new Map();
    this.internalMeshes = [];
    this.particles = null;
    this.activeStimuli = [];
    this.flashes = new Map();
    this.pointers = new Map();
    this.hoverZone = null;
    this.disposed = false;

    this.state = {
      neuralMode: true,
      exploded: false,
      selectedZones: new Set(),
      slice: { enabled: false, axis: 'sagittal', offset: 0 },
      autoRotate: true,
      rotation: { x: 0.16, y: 0.5 },
      targetRotation: { x: 0.16, y: 0.5 },
      zoom: 6.0,
      targetZoom: 6.0,
      explodeFactor: 0,
      groupScale: new THREE.Vector3(1, 1, 1),
      targetGroupScale: new THREE.Vector3(1, 1, 1),
      folds: 0,
      targetFolds: 0,
      color: new THREE.Color('#00d2ff'),
    };

    this.#initRenderer();
    this.#initScene();
    this.#bindEvents();
    this.#startLoop();
  }

  /* ------------------------------------------------------------------ setup */

  #initRenderer() {
    const { clientWidth, clientHeight } = this.container;
    const width = clientWidth || 640;
    const height = clientHeight || 480;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.canvas = this.renderer.domElement;
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute(
      'aria-label',
      'Interactive three-dimensional brain model. Drag to rotate, scroll to zoom, click a lobe to inspect it.',
    );
    this.container.appendChild(this.canvas);

    this._onContextLostEvent = (event) => {
      event.preventDefault();
      this.onContextLost();
    };
    this.canvas.addEventListener('webglcontextlost', this._onContextLostEvent, false);
  }

  #initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      42,
      (this.container.clientWidth || 640) / (this.container.clientHeight || 480),
      0.1,
      120,
    );
    this.camera.position.set(0, 0.25, this.state.zoom);

    this.scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    this.keyLight = new THREE.PointLight(0x00d2ff, 110, 40, 2);
    this.keyLight.position.set(4.5, 5, 5.5);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0xa855f7, 70, 40, 2);
    this.rimLight.position.set(-5.5, -3.2, -4.5);
    this.scene.add(this.rimLight);

    const topLight = new THREE.DirectionalLight(0xffffff, 1.1);
    topLight.position.set(0, 8, 3);
    this.scene.add(topLight);

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.modelHost = new THREE.Group();
    this.root.add(this.modelHost);

    const cage = new THREE.Mesh(buildHoloCage(), createWireMaterial('#00d2ff'));
    this.holoCage = cage;
    this.root.add(cage);

    this.#buildParticles();

    this.clipPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.timer = new THREE.Timer();
  }

  #buildParticles() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    this.particleBase = [];
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 0.45 + Math.random() * 1.05;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta) * 0.9;
      const z = r * Math.cos(phi) * 1.1;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.particleBase.push({ x, y, z, phase: Math.random() * Math.PI * 2 });
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particles = new THREE.Points(geometry, createPointsMaterial('#ffffff'));
    this.particles.visible = false;
    this.root.add(this.particles);
  }

  /* ----------------------------------------------------------- model builds */

  #registerPart(mesh, { zone = null, tint = 'species', explodeDir = null, opacity = 1, internal = false, shade = 1 }) {
    mesh.userData = {
      zone,
      tint,
      shade,
      internal,
      baseOpacity: opacity,
      explodeDir: explodeDir ? explodeDir.clone() : new THREE.Vector3(),
      homePos: mesh.position.clone(),
    };
    this.parts.push(mesh);
    if (internal) this.internalMeshes.push(mesh);
    return mesh;
  }

  #buildVertebrateModel() {
    const group = new THREE.Group();
    const centroids = new Map();
    const zones = buildCortexZones();
    const owned = { geometries: new Set(), materials: new Set() };

    for (const [zone, { geometry, centroid }] of Object.entries(zones)) {
      owned.geometries.add(geometry);
      for (const side of [-1, 1]) {
        const material = createTissueMaterial({ opacity: 0.95 });
        owned.materials.add(material);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.scale.set(0.5, 1, 1);
        mesh.position.x = side * 0.5;
        mesh.name = `cortex-${zone}-${side < 0 ? 'left' : 'right'}`;
        group.add(mesh);
        this.#registerPart(mesh, {
          zone,
          tint: 'cortex',
          opacity: 0.95,
          explodeDir: new THREE.Vector3(side, 0, 0),
        });
      }
      centroids.set(zone, new THREE.Vector3(centroid.x * 0.5 + 0.5, centroid.y, centroid.z).multiplyScalar(0.92));
    }

    const cereGeo = buildCerebellum();
    owned.geometries.add(cereGeo);
    const cereMat = createTissueMaterial({ opacity: 0.9, roughness: 0.5, clearcoat: 0.3 });
    owned.materials.add(cereMat);
    const cerebellum = new THREE.Mesh(cereGeo, cereMat);
    cerebellum.position.set(0, -0.66, -0.86);
    cerebellum.name = 'cerebellum';
    group.add(cerebellum);
    this.#registerPart(cerebellum, {
      zone: 'cerebellum',
      tint: 'species',
      shade: 0.72,
      opacity: 0.9,
      explodeDir: new THREE.Vector3(0, -0.4, -1),
    });
    this.cerebellum = cerebellum;
    centroids.set('cerebellum', cerebellum.position.clone());

    const stemGeo = buildBrainstem();
    owned.geometries.add(stemGeo);
    const stemMat = createTissueMaterial({ color: '#94a3b8', opacity: 0.85, clearcoat: 0.2 });
    owned.materials.add(stemMat);
    const brainstem = new THREE.Mesh(stemGeo, stemMat);
    brainstem.position.set(0, -0.95, -0.22);
    brainstem.name = 'brainstem';
    group.add(brainstem);
    this.#registerPart(brainstem, {
      zone: 'brainstem',
      tint: 'neutral',
      opacity: 0.85,
      explodeDir: new THREE.Vector3(0, -1, -0.15),
    });
    this.brainstem = brainstem;
    centroids.set('brainstem', new THREE.Vector3(0, -1.05, -0.22));

    const tectumGeo = buildTectumPair();
    owned.geometries.add(tectumGeo);
    this.tectumMeshes = [];
    for (const side of [-1, 1]) {
      const material = createTissueMaterial({ opacity: 0.92, metalness: 0.3 });
      owned.materials.add(material);
      const mesh = new THREE.Mesh(tectumGeo, material);
      mesh.position.set(side * 0.24, -0.3, -0.62);
      mesh.name = `tectum-${side < 0 ? 'left' : 'right'}`;
      group.add(mesh);
      this.tectumMeshes.push(mesh);
      this.#registerPart(mesh, {
        zone: 'tectum',
        tint: 'species',
        shade: 1.18,
        opacity: 0.92,
        explodeDir: new THREE.Vector3(side * 0.3, 0.25, -0.8),
      });
    }
    centroids.set('tectum', new THREE.Vector3(0.24, -0.3, -0.62));

    const bulbGeo = buildOlfactoryBulb();
    owned.geometries.add(bulbGeo);
    this.olfactoryMeshes = [];
    for (const side of [-1, 1]) {
      const material = createTissueMaterial({ opacity: 0.95 });
      owned.materials.add(material);
      const mesh = new THREE.Mesh(bulbGeo, material);
      mesh.position.set(side * 0.26, -0.4, 1.02);
      mesh.name = `olfactory-${side < 0 ? 'left' : 'right'}`;
      group.add(mesh);
      this.olfactoryMeshes.push(mesh);
      this.#registerPart(mesh, {
        zone: 'olfactory',
        tint: 'species',
        shade: 0.88,
        opacity: 0.95,
        explodeDir: new THREE.Vector3(side * 0.2, -0.2, 1),
      });
    }
    centroids.set('olfactory', new THREE.Vector3(0.26, -0.4, 1.02));

    // Internal structures, revealed by the cross-section plane.
    const internals = buildInternals();
    const addInternal = (geometry, color, position, scale = 1, opacity = 1) => {
      owned.geometries.add(geometry);
      const material = createTissueMaterial({ color, opacity, metalness: 0.1, roughness: 0.55 });
      owned.materials.add(material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      mesh.scale.setScalar(scale);
      mesh.visible = false;
      group.add(mesh);
      this.#registerPart(mesh, { zone: null, tint: 'neutral', internal: true, opacity });
      return mesh;
    };

    addInternal(internals.callosum, INTERNAL_COLORS.callosum, new THREE.Vector3(0, 0.02, 0), 1, 1);
    for (const side of [-1, 1]) {
      const hippo = internals.hippocampus.clone();
      const mesh = addInternal(hippo, INTERNAL_COLORS.hippocampus, new THREE.Vector3(0, 0, 0), 1, 1);
      mesh.scale.set(side, 1, 1);
      const ventricle = internals.ventricle.clone();
      addInternal(ventricle, INTERNAL_COLORS.ventricle, new THREE.Vector3(side * 0.26, 0.18, -0.08), 1, 0.55);
    }
    addInternal(internals.thalamus, INTERNAL_COLORS.thalamus, new THREE.Vector3(0, -0.1, -0.12), 1, 0.95);
    internals.hippocampus.dispose();
    internals.ventricle.dispose();

    return { group, centroids, owned };
  }

  #buildOctopusModel() {
    const group = new THREE.Group();
    const centroids = new Map();
    const owned = { geometries: new Set(), materials: new Set() };
    const parts = buildOctopusParts();

    const add = (geometry, position, config) => {
      owned.geometries.add(geometry);
      const material = createTissueMaterial(config.material ?? {});
      owned.materials.add(material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      group.add(mesh);
      this.#registerPart(mesh, config);
      return mesh;
    };

    add(parts.central, new THREE.Vector3(0, 0.1, 0), {
      zone: 'central',
      tint: 'species',
      opacity: 0.95,
      explodeDir: new THREE.Vector3(0, 1, 0),
      material: { opacity: 0.95 },
    });
    centroids.set('central', new THREE.Vector3(0, 0.1, 0));

    for (const side of [-1, 1]) {
      add(parts.optic.clone(), new THREE.Vector3(side * 0.78, 0.12, 0.1), {
        zone: 'optic',
        tint: 'species',
        shade: 1.2,
        opacity: 0.9,
        explodeDir: new THREE.Vector3(side, 0.1, 0),
        material: { opacity: 0.9, metalness: 0.35 },
      });
    }
    centroids.set('optic', new THREE.Vector3(0.78, 0.12, 0.1));
    parts.optic.dispose();

    for (const armGeo of parts.arms) {
      add(armGeo, new THREE.Vector3(), {
        zone: 'peripheral',
        tint: 'species',
        shade: 0.78,
        opacity: 0.92,
        explodeDir: new THREE.Vector3(0, -0.6, 0),
        material: { opacity: 0.92, roughness: 0.5 },
      });
    }
    owned.geometries.add(parts.bead);
    const beadMat = createTissueMaterial({ opacity: 1, metalness: 0.4, roughness: 0.25 });
    owned.materials.add(beadMat);
    const beads = new THREE.InstancedMesh(parts.bead, beadMat, parts.beadPositions.length);
    const m4 = new THREE.Matrix4();
    parts.beadPositions.forEach((p, i) => beads.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
    beads.instanceMatrix.needsUpdate = true;
    group.add(beads);
    this.#registerPart(beads, {
      zone: 'peripheral',
      tint: 'species',
      shade: 1.35,
      opacity: 1,
      explodeDir: new THREE.Vector3(0, -0.6, 0),
    });
    centroids.set('peripheral', new THREE.Vector3(0.9, -0.8, 0.5));

    return { group, centroids, owned };
  }

  #buildBeeModel() {
    const group = new THREE.Group();
    const centroids = new Map();
    const owned = { geometries: new Set(), materials: new Set() };
    const parts = buildBeeParts();

    const add = (geometry, position, config, rotation) => {
      owned.geometries.add(geometry);
      const material = createTissueMaterial(config.material ?? {});
      owned.materials.add(material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.copy(position);
      if (rotation) mesh.rotation.copy(rotation);
      group.add(mesh);
      this.#registerPart(mesh, config);
      return mesh;
    };

    for (const side of [-1, 1]) {
      add(parts.calyx.clone(), new THREE.Vector3(side * 0.3, 0.52, -0.05), {
        zone: 'central',
        tint: 'species',
        opacity: 0.95,
        explodeDir: new THREE.Vector3(side * 0.3, 1, 0),
        material: { opacity: 0.95 },
      });
      add(parts.peduncle.clone(), new THREE.Vector3(side * 0.3, 0.08, -0.05), {
        zone: 'central',
        tint: 'species',
        shade: 0.8,
        opacity: 0.95,
        explodeDir: new THREE.Vector3(side * 0.3, 1, 0),
        material: { opacity: 0.95 },
      });
      add(parts.optic.clone(), new THREE.Vector3(side * 0.95, 0.05, 0.12), {
        zone: 'optic',
        tint: 'species',
        shade: 1.22,
        opacity: 0.9,
        explodeDir: new THREE.Vector3(side, 0, 0),
        material: { opacity: 0.9, metalness: 0.32 },
      });
      add(parts.antennal.clone(), new THREE.Vector3(side * 0.24, -0.46, 0.38), {
        zone: 'peripheral',
        tint: 'species',
        shade: 0.78,
        opacity: 0.95,
        explodeDir: new THREE.Vector3(side * 0.3, -0.8, 0.6),
        material: { opacity: 0.95 },
      });
    }
    parts.antenna.forEach((geo) =>
      add(geo, new THREE.Vector3(), {
        zone: 'peripheral',
        tint: 'species',
        shade: 1.1,
        opacity: 0.9,
        explodeDir: new THREE.Vector3(0, -0.4, 0.8),
        material: { opacity: 0.9 },
      }),
    );
    [parts.calyx, parts.peduncle, parts.optic, parts.antennal].forEach((g) => g.dispose());

    centroids.set('central', new THREE.Vector3(0.3, 0.45, -0.05));
    centroids.set('optic', new THREE.Vector3(0.95, 0.05, 0.12));
    centroids.set('peripheral', new THREE.Vector3(0.24, -0.46, 0.5));

    return { group, centroids, owned };
  }

  #buildNetworkModel() {
    const group = new THREE.Group();
    const centroids = new Map();
    const owned = { geometries: new Set(), materials: new Set() };
    const layout = buildNetworkLayout();
    owned.geometries.add(layout.nodeGeometry);
    owned.geometries.add(layout.edgeGeometry);

    const byZone = new Map();
    layout.layers.forEach((layer) => {
      if (!byZone.has(layer.zone)) byZone.set(layer.zone, []);
      byZone.get(layer.zone).push(...layer.positions);
    });

    const m4 = new THREE.Matrix4();
    for (const [zone, positions] of byZone) {
      const material = createTissueMaterial({ opacity: 1, metalness: 0.5, roughness: 0.2 });
      owned.materials.add(material);
      const mesh = new THREE.InstancedMesh(layout.nodeGeometry, material, positions.length);
      positions.forEach((p, i) => mesh.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.name = `layer-${zone}`;
      group.add(mesh);
      this.#registerPart(mesh, {
        zone,
        tint: 'species',
        shade: zone === 'hidden' ? 1 : 1.3,
        opacity: 1,
        explodeDir: new THREE.Vector3(0, 0, zone === 'input' ? 1 : zone === 'output' ? -1 : 0),
      });
      const centre = positions
        .reduce((acc, p) => acc.add(p), new THREE.Vector3())
        .divideScalar(positions.length);
      centroids.set(zone, centre);
    }

    const edgeMaterial = new THREE.LineBasicMaterial({
      color: new THREE.Color('#818cf8'),
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    owned.materials.add(edgeMaterial);
    const edges = new THREE.LineSegments(layout.edgeGeometry, edgeMaterial);
    edges.name = 'network-edges';
    group.add(edges);
    this.networkEdges = edges;

    return { group, centroids, owned };
  }

  #modelKeyFor(species) {
    if (species.topology === 'vertebrate') return 'vertebrate';
    return species.id;
  }

  #getModel(species) {
    const key = this.#modelKeyFor(species);
    if (this.models.has(key)) return this.models.get(key);

    const partsBefore = this.parts.length;
    let built;
    if (key === 'vertebrate') built = this.#buildVertebrateModel();
    else if (key === 'octopus') built = this.#buildOctopusModel();
    else if (key === 'bee') built = this.#buildBeeModel();
    else built = this.#buildNetworkModel();

    built.parts = this.parts.slice(partsBefore);
    built.group.visible = false;
    this.modelHost.add(built.group);
    this.models.set(key, built);
    return built;
  }

  /* ----------------------------------------------------------------- public */

  setSpecies(species) {
    if (!species) return;
    const model = this.#getModel(species);
    const switching = this.modelKey !== this.#modelKeyFor(species);

    if (switching) {
      for (const [key, entry] of this.models) {
        entry.group.visible = key === this.#modelKeyFor(species);
      }
      this.modelKey = this.#modelKeyFor(species);
      this.activeModel = model;
      this.zoneCentroids = model.centroids;
      this.pickables = model.parts.filter((m) => m.userData.zone);
      this.#clearStimuli();
    }

    this.species = species;
    const shape = species.brainShape ?? {};
    this.state.targetGroupScale.set(shape.scaleX ?? 1, shape.scaleY ?? 1, shape.scaleZ ?? 1);
    this.state.targetFolds = THREE.MathUtils.clamp(shape.folds ?? 0, 0, 1.5);
    this.state.color.set(species.color);
    this.targetShape = {
      cerebellum: (shape.cerebellumScale ?? 0.45) / 0.45,
      tectum: shape.tectum ?? 1,
      olfactory: shape.olfactory ?? 1,
      stem: shape.stem ?? 1,
    };
    this.#applySlice();
  }

  setNeuralMode(on) {
    this.state.neuralMode = Boolean(on);
  }

  setExploded(on) {
    this.state.exploded = Boolean(on);
  }

  setSelectedZones(zones) {
    this.state.selectedZones = new Set(zones ?? []);
  }

  setAutoRotate(on) {
    this.state.autoRotate = Boolean(on);
  }

  setSlice(slice) {
    this.state.slice = { ...this.state.slice, ...slice };
    this.#applySlice();
  }

  resetView() {
    this.state.targetRotation = { x: 0.16, y: 0.5 };
    this.state.targetZoom = 6.0;
  }

  /** Nudge the camera by keyboard, for pointer-free navigation. */
  nudge(dx, dy, dzoom = 0) {
    this.state.targetRotation.y += dx;
    this.state.targetRotation.x = THREE.MathUtils.clamp(this.state.targetRotation.x + dy, -1.15, 1.15);
    if (dzoom) this.state.targetZoom = THREE.MathUtils.clamp(this.state.targetZoom + dzoom, 2.9, 8.5);
  }

  /**
   * Fire an animated stimulus along a chain of anatomical zones.
   * @param {{id:string,color:string,origin:number[],zones:string[],duration:number}} spec
   */
  fireStimulus(spec) {
    if (!spec || !this.activeModel) return 0;
    const points = [new THREE.Vector3().fromArray(spec.origin ?? [0, 0, 1.6])];
    const arrivals = [];
    for (const zone of spec.zones ?? []) {
      const centroid = this.zoneCentroids.get(zone);
      if (!centroid) continue;
      points.push(centroid.clone());
      arrivals.push({ zone, index: points.length - 1 });
    }
    if (points.length < 2) return 0;

    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.4);
    const segments = 140;
    const radialSegments = 8;

    // A tube reads at any screen size where a 1px line does not, and the
    // overlay materials skip depth testing so the pathway stays visible even
    // while it runs through the middle of an opaque cortex.
    const geometry = new THREE.TubeGeometry(curve, segments, 0.028, radialSegments, false);
    const indicesPerSegment = radialSegments * 6;
    geometry.setDrawRange(0, 0);

    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.color),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const trail = new THREE.Mesh(geometry, material);
    trail.renderOrder = 10;
    trail.frustumCulled = false;
    this.activeModel.group.add(trail);

    const headGeometry = new THREE.SphereGeometry(0.085, 16, 12);
    const headMaterial = createSignalMaterial(spec.color);
    headMaterial.depthTest = false;
    const head = new THREE.Mesh(headGeometry, headMaterial);
    head.renderOrder = 11;
    head.frustumCulled = false;
    this.activeModel.group.add(head);

    this.activeStimuli.push({
      id: spec.id,
      curve,
      line: trail,
      head,
      geometry,
      material,
      headGeometry,
      headMaterial,
      segments,
      indicesPerSegment,
      arrivals,
      fired: new Set(),
      progress: 0,
      duration: Math.max(400, spec.duration ?? 2000),
      color: new THREE.Color(spec.color),
    });
    return Math.max(400, spec.duration ?? 2000);
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL('image/png');
  }

  /* ------------------------------------------------------------- internals */

  #applySlice() {
    const { enabled } = this.state.slice;
    const planes = enabled ? [this.clipPlane] : null;
    // Rendering back faces while clipped makes the cut read as solid tissue
    // rather than an empty shell.
    const side = enabled ? THREE.DoubleSide : THREE.FrontSide;
    for (const model of this.models.values()) {
      for (const material of model.owned.materials) {
        if (material.clippingPlanes === planes && material.side === side) continue;
        material.clippingPlanes = planes;
        if (material.side !== undefined) material.side = side;
        material.needsUpdate = true;
      }
    }
    for (const mesh of this.internalMeshes) {
      mesh.visible = enabled;
    }
  }

  #updateClipPlane() {
    if (!this.state.slice.enabled) return;
    const axis = AXIS_VECTORS[this.state.slice.axis] ?? AXIS_VECTORS.sagittal;
    const normal = axis.clone().applyQuaternion(this.root.quaternion).normalize().negate();
    const point = this.root.localToWorld(axis.clone().multiplyScalar(this.state.slice.offset * 1.35));
    this.clipPlane.setFromNormalAndCoplanarPoint(normal, point);
  }

  #bindEvents() {
    const canvas = this.canvas;

    this._onPointerDown = (event) => {
      canvas.setPointerCapture?.(event.pointerId);
      this.pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        moved: 0,
      });
      this.state.autoRotateSuspended = true;
    };

    this._onPointerMove = (event) => {
      const tracked = this.pointers.get(event.pointerId);
      if (!tracked) {
        this.pendingHover = { x: event.clientX, y: event.clientY };
        return;
      }
      const dx = event.clientX - tracked.x;
      const dy = event.clientY - tracked.y;
      tracked.moved += Math.abs(dx) + Math.abs(dy);
      tracked.x = event.clientX;
      tracked.y = event.clientY;

      if (this.pointers.size >= 2) {
        const [a, b] = [...this.pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.lastPinch) {
          this.state.targetZoom = THREE.MathUtils.clamp(
            this.state.targetZoom - (distance - this.lastPinch) * 0.012,
            2.9,
            8.5,
          );
        }
        this.lastPinch = distance;
        return;
      }

      this.state.targetRotation.y += dx * 0.0075;
      this.state.targetRotation.x = THREE.MathUtils.clamp(
        this.state.targetRotation.x + dy * 0.0075,
        -1.15,
        1.15,
      );
    };

    this._onPointerUp = (event) => {
      const tracked = this.pointers.get(event.pointerId);
      this.pointers.delete(event.pointerId);
      if (this.pointers.size < 2) this.lastPinch = null;
      this.state.autoRotateSuspended = false;
      canvas.releasePointerCapture?.(event.pointerId);
      if (tracked && tracked.moved < DRAG_THRESHOLD_PX) {
        this.#pick(event.clientX, event.clientY);
      }
    };

    this._onPointerLeave = () => {
      this.pendingHover = null;
      if (this.hoverZone) {
        this.hoverZone = null;
        this.onHover(null);
        canvas.style.cursor = 'grab';
      }
    };

    this._onWheel = (event) => {
      event.preventDefault();
      this.state.targetZoom = THREE.MathUtils.clamp(
        this.state.targetZoom + event.deltaY * 0.0028,
        2.9,
        8.5,
      );
    };

    this._onDoubleClick = () => this.resetView();

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerup', this._onPointerUp);
    canvas.addEventListener('pointercancel', this._onPointerUp);
    canvas.addEventListener('pointerleave', this._onPointerLeave);
    canvas.addEventListener('wheel', this._onWheel, { passive: false });
    canvas.addEventListener('dblclick', this._onDoubleClick);

    this.resizeObserver = new ResizeObserver(() => this.#resize());
    this.resizeObserver.observe(this.container);
  }

  #resize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (!width || !height) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  #raycastZone(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    const clipping = this.state.slice.enabled;
    for (const hit of hits) {
      if (!hit.object.visible || !hit.object.userData.zone) continue;
      // Raycasting ignores clipping planes, so skip anything the section has
      // cut away — otherwise you can select a lobe you cannot see.
      if (clipping && this.clipPlane.distanceToPoint(hit.point) < 0) continue;
      return hit.object.userData.zone;
    }
    return null;
  }

  #pick(clientX, clientY) {
    const zone = this.#raycastZone(clientX, clientY);
    this.onPick(zone);
  }

  #updateHover() {
    if (!this.pendingHover) return;
    const { x, y } = this.pendingHover;
    this.pendingHover = null;
    const zone = this.#raycastZone(x, y);
    if (zone !== this.hoverZone) {
      this.hoverZone = zone;
      this.canvas.style.cursor = zone ? 'pointer' : 'grab';
      this.onHover(zone);
    }
  }

  #clearStimuli() {
    for (const stim of this.activeStimuli) {
      stim.line.parent?.remove(stim.line);
      stim.head.parent?.remove(stim.head);
      stim.geometry.dispose();
      stim.material.dispose();
      stim.headGeometry.dispose();
      stim.headMaterial.dispose();
    }
    this.activeStimuli = [];
    this.flashes.clear();
  }

  #updateStimuli(delta, elapsed) {
    if (!this.activeStimuli.length) return;
    const survivors = [];
    for (const stim of this.activeStimuli) {
      stim.progress += (delta * 1000) / stim.duration;
      const p = Math.min(1, stim.progress);
      const drawnSegments = Math.max(1, Math.floor(p * stim.segments));
      stim.geometry.setDrawRange(0, drawnSegments * stim.indicesPerSegment);
      stim.head.position.copy(stim.curve.getPointAt(Math.min(0.999, p)));
      stim.head.scale.setScalar(1 + Math.sin(elapsed * 22) * 0.18);

      for (const arrival of stim.arrivals) {
        const t = arrival.index / (stim.curve.points.length - 1);
        if (p >= t && !stim.fired.has(arrival.zone)) {
          stim.fired.add(arrival.zone);
          this.flashes.set(arrival.zone, { at: elapsed, color: stim.color });
        }
      }

      if (stim.progress >= 1.45) {
        stim.line.parent?.remove(stim.line);
        stim.head.parent?.remove(stim.head);
        stim.geometry.dispose();
        stim.material.dispose();
        stim.headGeometry.dispose();
        stim.headMaterial.dispose();
      } else {
        if (stim.progress > 1) {
          const fade = 1 - (stim.progress - 1) / 0.45;
          stim.material.opacity = 0.92 * fade;
          stim.headMaterial.opacity = 0.9 * fade;
        }
        survivors.push(stim);
      }
    }
    this.activeStimuli = survivors;
  }

  #startLoop() {
    const tint = new THREE.Color();
    const black = new THREE.Color(0x000000);
    const scratch = new THREE.Vector3();

    const animate = () => {
      if (this.disposed) return;
      this.frameId = requestAnimationFrame(animate);
      this.timer.update();
      const delta = Math.min(this.timer.getDelta(), 0.05);
      const elapsed = this.timer.getElapsed();
      const state = this.state;

      this.#updateHover();

      // Camera + orientation.
      if (state.autoRotate && !state.autoRotateSuspended && !this.reducedMotion) {
        state.targetRotation.y += delta * 0.19;
      }
      state.rotation.x += (state.targetRotation.x - state.rotation.x) * 0.1;
      state.rotation.y += (state.targetRotation.y - state.rotation.y) * 0.1;
      this.root.rotation.set(state.rotation.x, state.rotation.y, 0);
      this.root.position.y = this.reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.05;

      state.zoom += (state.targetZoom - state.zoom) * 0.12;
      this.camera.position.z = state.zoom;
      this.camera.lookAt(0, 0, 0);

      // Species morph.
      if (this.activeModel) {
        state.groupScale.lerp(state.targetGroupScale, 0.09);
        this.activeModel.group.scale.copy(state.groupScale);
      }
      state.folds += (state.targetFolds - state.folds) * 0.09;
      state.explodeFactor += ((state.exploded ? 1 : 0) - state.explodeFactor) * 0.12;

      if (this.targetShape) {
        if (this.cerebellum) {
          this.cerebellum.scale.lerp(scratch.setScalar(this.targetShape.cerebellum), 0.09);
        }
        for (const mesh of this.tectumMeshes ?? []) {
          mesh.scale.lerp(scratch.setScalar(this.targetShape.tectum), 0.09);
        }
        for (const mesh of this.olfactoryMeshes ?? []) {
          mesh.scale.lerp(scratch.setScalar(this.targetShape.olfactory), 0.09);
        }
        if (this.brainstem) {
          this.brainstem.scale.lerp(scratch.set(1, this.targetShape.stem, 1), 0.09);
        }
      }

      // Per-part colour, glow and dissection offset.
      const activeParts = this.activeModel?.parts ?? [];
      for (const mesh of activeParts) {
        const data = mesh.userData;
        const material = mesh.material;

        if (mesh.morphTargetInfluences?.length) {
          mesh.morphTargetInfluences[0] = state.folds;
        }

        if (data.explodeDir.lengthSq() > 0) {
          mesh.position.set(
            data.homePos.x + data.explodeDir.x * state.explodeFactor * 0.5,
            data.homePos.y + data.explodeDir.y * state.explodeFactor * 0.5,
            data.homePos.z + data.explodeDir.z * state.explodeFactor * 0.5,
          );
        }

        if (data.tint !== 'neutral') {
          tint.copy(state.color);
          if (data.shade !== 1) {
            tint.multiplyScalar(data.shade);
            tint.r = Math.min(1, tint.r);
            tint.g = Math.min(1, tint.g);
            tint.b = Math.min(1, tint.b);
          }
          material.color.lerp(tint, 0.08);
        }

        let glow = 0;
        if (data.zone && state.selectedZones.has(data.zone)) {
          glow = 0.85 + Math.sin(elapsed * 5) * 0.28;
        } else if (data.zone && data.zone === this.hoverZone) {
          glow = 0.4;
        } else if (state.neuralMode && !data.internal) {
          glow = 0.13 + Math.sin(elapsed * 3 + mesh.id) * 0.04;
        }

        const flash = data.zone ? this.flashes.get(data.zone) : null;
        if (flash) {
          const age = elapsed - flash.at;
          if (age > 0.9) {
            this.flashes.delete(data.zone);
          } else {
            glow += (1 - age / 0.9) * 1.7;
            material.emissive.lerp(flash.color, 0.4);
          }
        } else if (glow > 0) {
          material.emissive.lerp(data.tint === 'neutral' ? state.color : material.color, 0.18);
        } else {
          material.emissive.lerp(black, 0.18);
        }
        material.emissiveIntensity += (glow - material.emissiveIntensity) * 0.2;
      }

      // Synapse cloud.
      this.particles.visible = state.neuralMode;
      if (state.neuralMode) {
        const attr = this.particles.geometry.attributes.position;
        const density = this.species?.topology === 'network' ? 1.35 : 1;
        for (let i = 0; i < PARTICLE_COUNT; i += 1) {
          const b = this.particleBase[i];
          const pulse = 1 + Math.sin(elapsed * 3.6 + b.phase) * 0.2;
          attr.setXYZ(i, b.x * pulse * density, b.y * pulse * density, b.z * pulse * density);
        }
        attr.needsUpdate = true;
        this.particles.rotation.y = elapsed * 0.22;
        this.particles.material.color.lerp(state.color, 0.05);
        this.particles.material.opacity = 0.55 + Math.sin(elapsed * 4) * 0.2;
      }

      if (this.networkEdges) {
        this.networkEdges.material.opacity = 0.16 + Math.sin(elapsed * 2.4) * 0.08;
      }

      this.holoCage.material.color.lerp(state.color, 0.05);
      this.holoCage.rotation.y = -elapsed * 0.07;
      this.holoCage.rotation.z = elapsed * 0.04;
      this.keyLight.color.lerp(state.color, 0.05);

      this.#updateStimuli(delta, elapsed);
      this.#updateClipPlane();

      this.renderer.render(this.scene, this.camera);
    };

    animate();
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.resizeObserver?.disconnect();

    const canvas = this.canvas;
    canvas.removeEventListener('pointerdown', this._onPointerDown);
    canvas.removeEventListener('pointermove', this._onPointerMove);
    canvas.removeEventListener('pointerup', this._onPointerUp);
    canvas.removeEventListener('pointercancel', this._onPointerUp);
    canvas.removeEventListener('pointerleave', this._onPointerLeave);
    canvas.removeEventListener('wheel', this._onWheel);
    canvas.removeEventListener('dblclick', this._onDoubleClick);
    canvas.removeEventListener('webglcontextlost', this._onContextLostEvent);

    this.#clearStimuli();

    for (const model of this.models.values()) {
      model.owned.geometries.forEach((g) => g.dispose());
      model.owned.materials.forEach((m) => m.dispose());
    }
    this.models.clear();

    this.particles.geometry.dispose();
    this.particles.material.dispose();
    this.holoCage.geometry.dispose();
    this.holoCage.material.dispose();

    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    canvas.remove();
  }
}
