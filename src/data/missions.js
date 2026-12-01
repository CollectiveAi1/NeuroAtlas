/** Gamified research missions. `check` ids are fired by the app as events. */
export const MISSIONS = [
  { id: 'm1', title: 'Initialise the neural atlas', reward: 150, hint: 'Load the lab for the first time.' },
  { id: 'm2', title: 'Inspect any brain region', reward: 150, hint: 'Click a region card or a lobe in the 3D view.' },
  { id: 'm3', title: 'Run a cross-species comparison', reward: 200, hint: 'Open Compare and benchmark two taxa.' },
  { id: 'm4', title: 'Pick a region directly in 3D', reward: 200, hint: 'Click a lobe on the model itself.' },
  { id: 'm5', title: 'Fire a neural stimulus', reward: 200, hint: 'Trigger any stimulus in the simulator.' },
  { id: 'm6', title: 'Slice the brain open', reward: 200, hint: 'Enable cross-section and move the plane.' },
  { id: 'm7', title: 'Survey six or more taxa', reward: 250, hint: 'Load six different species.' },
  { id: 'm8', title: 'Walk the evolutionary timeline', reward: 150, hint: 'Open the Evolution view.' },
  { id: 'm9', title: 'Ask NeuroGuide a question', reward: 150, hint: 'Open the NeuroGuide drawer and send a query.' },
  { id: 'm10', title: 'Finish a full quiz run', reward: 300, hint: 'Answer every question in the Quiz Lab.' },
];

export const MISSION_IDS = MISSIONS.map((m) => m.id);
export const TOTAL_MISSION_XP = MISSIONS.reduce((sum, m) => sum + m.reward, 0);
