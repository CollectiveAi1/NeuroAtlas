import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Cpu, GitCompare, Globe, History, MessageSquare, Target } from 'lucide-react';

import BrainViewport, { ViewportFallback } from './components/BrainViewport.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ComparisonOverlay from './components/ComparisonOverlay.jsx';
import Dock from './components/Dock.jsx';
import GlassPanel from './components/GlassPanel.jsx';
import Header from './components/Header.jsx';
import MissionsPanel from './components/MissionsPanel.jsx';
import MobileDrawer from './components/MobileDrawer.jsx';
import NeuroGuideDrawer from './components/NeuroGuideDrawer.jsx';
import QuizView from './components/QuizView.jsx';
import RegionInspector from './components/RegionInspector.jsx';
import SpeciesMatrix from './components/SpeciesMatrix.jsx';
import StimulusTray from './components/StimulusTray.jsx';
import TelemetryPanel from './components/TelemetryPanel.jsx';
import TimelineView from './components/TimelineView.jsx';
import ViewportControls from './components/ViewportControls.jsx';

import { DEFAULT_SPECIES_ID, SPECIES_DATA, SPECIES_LIST, regionForZone } from './data/species.js';
import { MISSIONS } from './data/missions.js';
import { QUIZ_XP_PER_CORRECT } from './data/quiz.js';
import { chainForSpecies, latencyFor } from './data/stimuli.js';
import usePersistentState from './hooks/usePersistentState.js';
import useMediaQuery from './hooks/useMediaQuery.js';
import useReducedMotion from './hooks/useReducedMotion.js';

const MISSION_BY_ID = MISSIONS.reduce((acc, m) => ({ ...acc, [m.id]: m }), {});

export default function App() {
  const reducedMotion = useReducedMotion();
  // Below 1280px the two rails leave too little room for an expanded control stack.
  const isCompact = useMediaQuery('(max-width: 1279px)');
  const sceneRef = useRef(null);
  const stimulusTimer = useRef(null);

  const [activeSpeciesId, setActiveSpeciesId] = usePersistentState('species', DEFAULT_SPECIES_ID);
  const [xp, setXp] = usePersistentState('xp', 0);
  const [completedMissions, setCompletedMissions] = usePersistentState('missions', []);
  const [visited, setVisited] = usePersistentState('visited', [DEFAULT_SPECIES_ID]);

  const [selectedRegionId, setSelectedRegionId] = useState(null);
  const [hoverZone, setHoverZone] = useState(null);
  const [activeTab, setActiveTab] = useState('explore');
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareWith, setCompareWith] = useState(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [neuralMode, setNeuralMode] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [slice, setSlice] = useState({ enabled: false, axis: 'sagittal', offset: 0 });
  const [autoRotate, setAutoRotate] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStimulusId, setActiveStimulusId] = useState(null);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);

  const activeSpecies = SPECIES_DATA[activeSpeciesId] ?? SPECIES_DATA[DEFAULT_SPECIES_ID];
  const selectedRegion = useMemo(
    () => activeSpecies.regions.find((r) => r.id === selectedRegionId) ?? null,
    [activeSpecies, selectedRegionId],
  );
  const selectedZones = useMemo(() => selectedRegion?.zones ?? [], [selectedRegion]);

  const completeMission = useCallback(
    (id) => {
      setCompletedMissions((prev) => {
        if (prev.includes(id)) return prev;
        const mission = MISSION_BY_ID[id];
        if (mission) setXp((value) => value + mission.reward);
        return [...prev, id];
      });
    },
    [setCompletedMissions, setXp],
  );

  // m1: the lab has been initialised.
  useEffect(() => {
    completeMission('m1');
  }, [completeMission]);

  // m7: six or more taxa surveyed.
  useEffect(() => {
    if (visited.length >= 6) completeMission('m7');
  }, [visited, completeMission]);

  useEffect(() => () => clearTimeout(stimulusTimer.current), []);

  const selectSpecies = useCallback(
    (species) => {
      if (!species) return;
      setActiveSpeciesId(species.id);
      setSelectedRegionId(null);
      setHoverZone(null);
      setVisited((prev) => (prev.includes(species.id) ? prev : [...prev, species.id]));
    },
    [setActiveSpeciesId, setVisited],
  );

  const selectRegion = useCallback(
    (region, { fromViewport = false } = {}) => {
      setSelectedRegionId((current) => (current === region?.id ? null : (region?.id ?? null)));
      if (region) {
        completeMission('m2');
        if (fromViewport) completeMission('m4');
      }
    },
    [completeMission],
  );

  const handlePick = useCallback(
    (zone) => {
      if (!zone) {
        setSelectedRegionId(null);
        return;
      }
      const region = regionForZone(activeSpecies, zone);
      if (region) selectRegion(region, { fromViewport: true });
    },
    [activeSpecies, selectRegion],
  );

  const fireStimulus = useCallback(
    (stimulus) => {
      const scene = sceneRef.current;
      const zones = chainForSpecies(stimulus, activeSpecies);
      const latency = latencyFor(stimulus, activeSpecies);
      if (!scene || !zones.length || latency == null) return;
      const duration = Math.min(3200, 900 + latency * 6);
      scene.fireStimulus({
        id: stimulus.id,
        color: stimulus.color,
        origin: stimulus.origin,
        zones,
        duration,
      });
      setActiveStimulusId(stimulus.id);
      completeMission('m5');
      clearTimeout(stimulusTimer.current);
      stimulusTimer.current = setTimeout(() => setActiveStimulusId(null), duration + 400);
    },
    [activeSpecies, completeMission],
  );

  const updateSlice = useCallback(
    (patch) => {
      setSlice((prev) => {
        const next = { ...prev, ...patch };
        if (next.enabled && Object.prototype.hasOwnProperty.call(patch, 'offset')) {
          completeMission('m6');
        }
        return next;
      });
    },
    [completeMission],
  );

  const openCompare = useCallback(
    (withId = null) => {
      setCompareWith(withId);
      setCompareOpen(true);
      completeMission('m3');
    },
    [completeMission],
  );

  const navigate = useCallback(
    (tab) => {
      if (tab === 'compare') {
        openCompare();
        return;
      }
      if (tab === 'guide') {
        setGuideOpen(true);
        return;
      }
      setActiveTab(tab);
      if (tab === 'timeline') completeMission('m8');
    },
    [completeMission, openCompare],
  );

  const handleGuideAction = useCallback(
    (action) => {
      if (!action) return;
      if (action.type === 'select' && SPECIES_DATA[action.id]) {
        selectSpecies(SPECIES_DATA[action.id]);
      } else if (action.type === 'compare') {
        if (SPECIES_DATA[action.aId]) selectSpecies(SPECIES_DATA[action.aId]);
        openCompare(action.bId);
      } else if (action.type === 'region') {
        const species = SPECIES_DATA[action.speciesId];
        if (species) {
          selectSpecies(species);
          const region = species.regions.find((r) => r.id === action.regionId);
          if (region) {
            setSelectedRegionId(region.id);
            completeMission('m2');
          }
        }
      } else if (action.type === 'timeline') {
        if (SPECIES_DATA[action.id]) selectSpecies(SPECIES_DATA[action.id]);
        setActiveTab('timeline');
        completeMission('m8');
      }
    },
    [completeMission, openCompare, selectSpecies],
  );

  const filteredSpecies = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return SPECIES_LIST;
    return SPECIES_LIST.filter((s) =>
      [s.commonName, s.name, s.clade, s.specialty].some((field) =>
        field.toLowerCase().includes(query),
      ),
    );
  }, [searchQuery]);

  const leftPanel = (
    <>
      <GlassPanel
        title="Species Matrix"
        icon={Globe}
        badge={`${filteredSpecies.length} taxa`}
        className="flex min-h-0 flex-col md:flex-1"
      >
        <SpeciesMatrix
          species={filteredSpecies}
          activeId={activeSpecies.id}
          onSelect={(species) => {
            selectSpecies(species);
            setLeftOpen(false);
          }}
          searchQuery={searchQuery}
          onSearch={setSearchQuery}
        />
      </GlassPanel>

      <GlassPanel
        title="Research Missions"
        icon={Target}
        badge={`${completedMissions.length}/${MISSIONS.length}`}
      >
        <MissionsPanel completed={completedMissions} />
      </GlassPanel>
    </>
  );

  const rightPanel = (
    <>
      <GlassPanel
        title="Brain Telemetry"
        icon={Activity}
        badge={activeSpecies.clade}
        className="custom-scrollbar min-h-0 xl:flex-1 xl:overflow-y-auto"
      >
        <TelemetryPanel
          species={activeSpecies}
          selectedRegion={selectedRegion}
          hoverZone={hoverZone}
          onSelectRegion={selectRegion}
        />
      </GlassPanel>

      <GlassPanel
        title="NeuroGuide AI"
        icon={Cpu}
        className="bg-gradient-to-br from-cyan-950/30 to-transparent"
      >
        <p className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-[11px] leading-relaxed text-white/80">
          <strong>{activeSpecies.commonName}</strong> specialises in{' '}
          <em>{activeSpecies.specialty.toLowerCase()}</em>
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="focus-ring flex items-center justify-center gap-1.5 rounded-2xl border border-cyan-400/30 bg-cyan-500/20 py-3 text-[10px] font-black uppercase tracking-wider text-cyan-300 transition-all hover:bg-cyan-500 hover:text-slate-950"
          >
            <MessageSquare size={14} aria-hidden="true" />
            <span>Ask</span>
          </button>
          <button
            type="button"
            onClick={() => openCompare()}
            className="focus-ring flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 py-3 text-[10px] font-black uppercase tracking-wider text-white/80 transition-all hover:bg-white/15"
          >
            <GitCompare size={14} aria-hidden="true" />
            <span>Compare</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('timeline')}
            className="focus-ring flex items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 py-3 text-[10px] font-black uppercase tracking-wider text-white/80 transition-all hover:bg-white/15"
          >
            <History size={14} aria-hidden="true" />
            <span>Era</span>
          </button>
        </div>
      </GlassPanel>
    </>
  );

  return (
    <div className="flex h-full w-full select-none flex-col overflow-hidden bg-[#04070d] font-sans text-white">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div
          className="absolute right-[10%] top-[-10%] size-[55vw] rounded-full opacity-20 blur-[140px] transition-colors duration-1000"
          style={{ backgroundColor: activeSpecies.color }}
        />
        <div className="absolute bottom-[-10%] left-[5%] size-[45vw] rounded-full bg-indigo-900/20 blur-[140px]" />
      </div>

      <Header
        species={activeSpecies}
        xp={xp}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        onToggleLeft={() => {
          setLeftOpen((v) => !v);
          setRightOpen(false);
        }}
        onToggleRight={() => {
          setRightOpen((v) => !v);
          setLeftOpen(false);
        }}
      />

      <main className="relative z-10 flex min-h-0 flex-1 gap-5 overflow-hidden p-3 lg:p-6">
        <aside className="hidden w-72 shrink-0 flex-col space-y-5 md:flex">{leftPanel}</aside>

        <section className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[#070b14]/80 shadow-2xl lg:rounded-[36px]">
          {activeTab === 'explore' && (
            <>
              <div className="absolute inset-0">
                <ErrorBoundary
                  fallback={(error) => (
                    <ViewportFallback title="Viewport stopped" detail={String(error?.message ?? error)} />
                  )}
                >
                  <BrainViewport
                    species={activeSpecies}
                    neuralMode={neuralMode}
                    exploded={exploded}
                    selectedZones={selectedZones}
                    slice={slice}
                    autoRotate={autoRotate}
                    reducedMotion={reducedMotion}
                    onPick={handlePick}
                    onHover={setHoverZone}
                    sceneRef={sceneRef}
                  />
                </ErrorBoundary>
              </div>

              <div className="pointer-events-none relative z-10 max-w-md p-4 sm:p-5 lg:p-7">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-1 backdrop-blur-md">
                  <span
                    className="size-2 animate-pulse rounded-full"
                    style={{ backgroundColor: activeSpecies.color }}
                  />
                  <span className="font-mono text-[9px] uppercase tracking-widest text-white/70">
                    Drag to rotate · pinch or scroll to zoom · tap a lobe
                  </span>
                </div>
                <motion.h2
                  key={activeSpecies.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-black uppercase leading-none tracking-tight sm:text-3xl lg:text-5xl"
                >
                  {activeSpecies.commonName}
                </motion.h2>
                <p
                  className="mt-2 font-mono text-[11px] font-bold uppercase tracking-[0.3em] lg:text-xs"
                  style={{ color: activeSpecies.color }}
                >
                  {activeSpecies.name}
                </p>
                <p className="mt-4 rounded-2xl border border-white/5 bg-black/35 p-3 text-xs leading-relaxed text-white/65 backdrop-blur-sm">
                  {activeSpecies.tagline}
                </p>
              </div>

              <AnimatePresence>
                {selectedRegion && (
                  <RegionInspector
                    region={selectedRegion}
                    species={activeSpecies}
                    onClose={() => setSelectedRegionId(null)}
                  />
                )}
              </AnimatePresence>

              <div className="pointer-events-none absolute inset-0">
                <StimulusTray
                  key={isCompact ? 'stimuli-compact' : 'stimuli-wide'}
                  species={activeSpecies}
                  activeId={activeStimulusId}
                  onFire={fireStimulus}
                  compact={isCompact}
                />
                <ViewportControls
                  neuralMode={neuralMode}
                  onNeuralMode={setNeuralMode}
                  exploded={exploded}
                  onExploded={setExploded}
                  slice={slice}
                  onSlice={updateSlice}
                  autoRotate={autoRotate}
                  onAutoRotate={setAutoRotate}
                  onReset={() => sceneRef.current?.resetView()}
                />
              </div>
            </>
          )}

          {activeTab === 'timeline' && (
            <TimelineView
              activeSpeciesId={activeSpecies.id}
              onSelect={(species) => {
                selectSpecies(species);
                setActiveTab('explore');
              }}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizView
              onCorrect={() => setXp((value) => value + QUIZ_XP_PER_CORRECT)}
              onComplete={() => completeMission('m10')}
            />
          )}
        </section>

        <aside className="hidden w-80 shrink-0 flex-col space-y-5 xl:flex">{rightPanel}</aside>

      </main>

      <AnimatePresence>
        {leftOpen && (
          <MobileDrawer side="left" title="Taxa & Missions" hideAt="md" onClose={() => setLeftOpen(false)}>
            {leftPanel}
          </MobileDrawer>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {rightOpen && (
          <MobileDrawer side="right" title="Telemetry & Guide" hideAt="xl" onClose={() => setRightOpen(false)}>
            {rightPanel}
          </MobileDrawer>
        )}
      </AnimatePresence>

      <Dock activeTab={activeTab} onNavigate={navigate} />

      <AnimatePresence>
        {compareOpen && (
          <ComparisonOverlay
            speciesA={activeSpecies}
            initialCompareId={compareWith}
            onClose={() => setCompareOpen(false)}
            onSelectSpecies={(species) => {
              selectSpecies(species);
              setCompareOpen(false);
              setActiveTab('explore');
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {guideOpen && (
          <NeuroGuideDrawer
            species={activeSpecies}
            onClose={() => setGuideOpen(false)}
            onAction={handleGuideAction}
            onAsked={() => completeMission('m9')}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
