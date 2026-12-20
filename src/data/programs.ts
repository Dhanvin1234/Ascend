import type { Folder, Routine, RoutineExercise, SetType } from '../db/types';

const ex = (exerciseId: string, sets: number, reps: number, restSec = 120, warmups = 0): RoutineExercise => ({
  exerciseId,
  restSec,
  sets: [
    ...Array.from({ length: warmups }, () => ({ type: 'warmup' as SetType, targetReps: 8 })),
    ...Array.from({ length: sets }, () => ({ type: 'normal' as SetType, targetReps: reps })),
  ],
});

export const STARTER_FOLDERS: Folder[] = [
  { id: 'starter-ppl', name: 'Push / Pull / Legs', order: 0 },
  { id: 'starter-ul', name: 'Upper / Lower', order: 1 },
  { id: 'starter-fb', name: 'Full Body 3x', order: 2 },
  { id: 'starter-5x5', name: '5x5 Strength', order: 3 },
  { id: 'starter-arnold', name: 'Arnold Split', order: 4 },
  { id: 'starter-batman', name: 'Batman Split', order: 5 },
];

type R = Omit<Routine, 'order'>;
const programs: R[] = [
  {
    id: 'starter-ppl-push', name: 'Push', folderId: 'starter-ppl', notes: 'Chest, shoulders and triceps.',
    exercises: [
      ex('bench-press-barbell', 4, 6, 180, 2), ex('overhead-press-barbell', 3, 8, 150, 1),
      ex('incline-bench-press-dumbbell', 3, 10, 120), ex('lateral-raise-dumbbell', 3, 15, 60),
      ex('rope-pushdown', 3, 12, 60), ex('overhead-triceps-extension-cable', 2, 12, 60),
    ],
  },
  {
    id: 'starter-ppl-pull', name: 'Pull', folderId: 'starter-ppl', notes: 'Back, rear delts and biceps.',
    exercises: [
      ex('deadlift-barbell', 3, 5, 180, 2), ex('pull-up', 3, 8, 120), ex('seated-cable-row', 3, 10, 90),
      ex('face-pull', 3, 15, 60), ex('bicep-curl-ez-bar', 3, 10, 60), ex('hammer-curl', 2, 12, 60),
    ],
  },
  {
    id: 'starter-ppl-legs', name: 'Legs', folderId: 'starter-ppl', notes: 'Quads, hamstrings, glutes and calves.',
    exercises: [
      ex('squat-barbell', 4, 6, 180, 2), ex('romanian-deadlift-barbell', 3, 8, 150), ex('leg-press', 3, 12, 120),
      ex('lying-leg-curl', 3, 12, 60), ex('standing-calf-raise-machine', 4, 12, 60),
    ],
  },
  {
    id: 'starter-ul-upper-a', name: 'Upper A', folderId: 'starter-ul', notes: 'Strength focus.',
    exercises: [
      ex('bench-press-barbell', 4, 5, 180, 2), ex('bent-over-row-barbell', 4, 6, 150), ex('shoulder-press-dumbbell', 3, 10, 90),
      ex('lat-pulldown-cable', 3, 10, 90), ex('bicep-curl-dumbbell', 2, 12, 60), ex('triceps-pushdown-cable', 2, 12, 60),
    ],
  },
  {
    id: 'starter-ul-lower-a', name: 'Lower A', folderId: 'starter-ul', notes: 'Squat focus.',
    exercises: [
      ex('squat-barbell', 4, 5, 180, 2), ex('romanian-deadlift-barbell', 3, 8, 150), ex('walking-lunge', 2, 12, 90),
      ex('leg-extension', 2, 15, 60), ex('standing-calf-raise-machine', 3, 12, 60), ex('plank', 3, 0, 60),
    ],
  },
  {
    id: 'starter-ul-upper-b', name: 'Upper B', folderId: 'starter-ul', notes: 'Volume focus.',
    exercises: [
      ex('overhead-press-barbell', 4, 6, 150, 1), ex('pull-up', 4, 8, 120), ex('incline-bench-press-dumbbell', 3, 10, 90),
      ex('chest-supported-row-dumbbell', 3, 10, 90), ex('lateral-raise-dumbbell', 3, 15, 60), ex('hammer-curl', 2, 12, 60),
    ],
  },
  {
    id: 'starter-ul-lower-b', name: 'Lower B', folderId: 'starter-ul', notes: 'Hinge focus.',
    exercises: [
      ex('deadlift-barbell', 3, 5, 180, 2), ex('front-squat-barbell', 3, 8, 150), ex('hip-thrust-barbell', 3, 10, 90),
      ex('lying-leg-curl', 3, 12, 60), ex('seated-calf-raise', 3, 15, 60), ex('hanging-leg-raise', 3, 12, 60),
    ],
  },
  {
    id: 'starter-fb-a', name: 'Full Body A', folderId: 'starter-fb', notes: 'Monday.',
    exercises: [
      ex('squat-barbell', 3, 6, 180, 2), ex('bench-press-barbell', 3, 8, 150, 1), ex('dumbbell-row', 3, 10, 90),
      ex('lateral-raise-dumbbell', 2, 15, 60), ex('plank', 3, 0, 60),
    ],
  },
  {
    id: 'starter-fb-b', name: 'Full Body B', folderId: 'starter-fb', notes: 'Wednesday.',
    exercises: [
      ex('deadlift-barbell', 3, 5, 180, 2), ex('overhead-press-barbell', 3, 8, 150, 1), ex('lat-pulldown-cable', 3, 10, 90),
      ex('bulgarian-split-squat', 2, 10, 90), ex('bicep-curl-dumbbell', 2, 12, 60),
    ],
  },
  {
    id: 'starter-fb-c', name: 'Full Body C', folderId: 'starter-fb', notes: 'Friday.',
    exercises: [
      ex('front-squat-barbell', 3, 8, 150, 1), ex('incline-bench-press-dumbbell', 3, 10, 90), ex('seated-cable-row', 3, 10, 90),
      ex('romanian-deadlift-dumbbell', 3, 10, 90), ex('rope-pushdown', 2, 12, 60),
    ],
  },
  {
    id: 'starter-5x5-a', name: '5x5 Workout A', folderId: 'starter-5x5', notes: 'Alternate A and B, three days a week. Add 2.5 kg each session you complete all reps.',
    exercises: [ex('squat-barbell', 5, 5, 180, 2), ex('bench-press-barbell', 5, 5, 180, 2), ex('bent-over-row-barbell', 5, 5, 180, 1)],
  },
  {
    id: 'starter-5x5-b', name: '5x5 Workout B', folderId: 'starter-5x5', notes: 'Alternate A and B. Deadlift is a single set of 5.',
    exercises: [ex('squat-barbell', 5, 5, 180, 2), ex('overhead-press-barbell', 5, 5, 180, 2), ex('deadlift-barbell', 1, 5, 180, 3)],
  },
  {
    id: 'starter-arnold-chest-back', name: 'Chest & Back', folderId: 'starter-arnold', notes: 'Arnold split day 1. Pair a chest move with a back move when you can.',
    exercises: [
      ex('bench-press-barbell', 4, 8, 150, 2), ex('pull-up', 4, 8, 120), ex('incline-bench-press-dumbbell', 3, 10, 120),
      ex('bent-over-row-barbell', 3, 8, 120), ex('chest-fly-dumbbell', 3, 12, 60), ex('lat-pulldown-cable', 3, 10, 90),
    ],
  },
  {
    id: 'starter-arnold-shoulders-arms', name: 'Shoulders & Arms', folderId: 'starter-arnold', notes: 'Arnold split day 2.',
    exercises: [
      ex('overhead-press-barbell', 4, 8, 150, 1), ex('arnold-press', 3, 10, 90), ex('lateral-raise-dumbbell', 3, 15, 60),
      ex('bicep-curl-ez-bar', 3, 10, 60), ex('skull-crusher', 3, 10, 60), ex('hammer-curl', 3, 12, 60), ex('rope-pushdown', 3, 12, 60),
    ],
  },
  {
    id: 'starter-arnold-legs', name: 'Legs (Arnold)', folderId: 'starter-arnold', notes: 'Arnold split day 3.',
    exercises: [
      ex('squat-barbell', 4, 8, 180, 2), ex('romanian-deadlift-barbell', 3, 10, 150), ex('leg-press', 3, 12, 120),
      ex('seated-leg-curl', 3, 12, 60), ex('leg-extension', 3, 12, 60), ex('standing-calf-raise-machine', 4, 15, 60), ex('hanging-leg-raise', 3, 12, 60),
    ],
  },
  {
    id: 'starter-batman-chest-back-a', name: 'Chest & Back A', folderId: 'starter-batman', notes: 'Batman split day 1. Leave about 2 reps in reserve.',
    exercises: [
      ex('bench-press-barbell', 3, 8, 150, 2), ex('incline-bench-press-dumbbell', 2, 10, 120), ex('cable-crossover', 2, 15, 60),
      ex('pull-up', 3, 10, 120), ex('chest-supported-row-dumbbell', 2, 10, 90), ex('straight-arm-pulldown', 2, 15, 60),
    ],
  },
  {
    id: 'starter-batman-arms-shoulders-a', name: 'Arms & Shoulders A', folderId: 'starter-batman', notes: 'Batman split day 2.',
    exercises: [
      ex('overhead-press-barbell', 3, 8, 150, 1), ex('lateral-raise-dumbbell', 2, 15, 60), ex('rear-delt-fly-dumbbell', 2, 15, 60),
      ex('bicep-curl-ez-bar', 2, 10, 60), ex('incline-curl-dumbbell', 2, 12, 60), ex('skull-crusher', 2, 10, 60), ex('rope-pushdown', 2, 15, 60),
    ],
  },
  {
    id: 'starter-batman-legs-a', name: 'Legs A', folderId: 'starter-batman', notes: 'Batman split day 3.',
    exercises: [
      ex('squat-barbell', 3, 8, 180, 2), ex('romanian-deadlift-barbell', 2, 10, 150), ex('leg-press', 2, 12, 120),
      ex('lying-leg-curl', 2, 12, 60), ex('leg-extension', 2, 15, 60), ex('standing-calf-raise-machine', 3, 15, 60),
    ],
  },
  {
    id: 'starter-batman-chest-back-b', name: 'Chest & Back B', folderId: 'starter-batman', notes: 'Batman split day 4.',
    exercises: [
      ex('incline-bench-press-barbell', 3, 8, 150, 2), ex('chest-press-machine', 2, 12, 90), ex('pec-deck', 2, 15, 60),
      ex('bent-over-row-barbell', 3, 10, 120), ex('seated-cable-row', 2, 12, 90), ex('lat-pulldown-cable', 2, 12, 90),
    ],
  },
  {
    id: 'starter-batman-arms-shoulders-b', name: 'Arms & Shoulders B', folderId: 'starter-batman', notes: 'Batman split day 5.',
    exercises: [
      ex('shoulder-press-dumbbell', 2, 10, 120, 1), ex('lateral-raise-cable', 2, 15, 60), ex('reverse-pec-deck', 2, 15, 60),
      ex('hammer-curl', 2, 12, 60), ex('cable-curl', 2, 15, 60), ex('overhead-triceps-extension-cable', 2, 12, 60), ex('close-grip-bench-press', 2, 10, 90),
    ],
  },
  {
    id: 'starter-batman-legs-b', name: 'Legs B', folderId: 'starter-batman', notes: 'Batman split day 6. Swap for a weak-point day or rest if recovery is poor.',
    exercises: [
      ex('front-squat-barbell', 3, 8, 180, 2), ex('bulgarian-split-squat', 2, 10, 90), ex('seated-leg-curl', 2, 12, 60), ex('seated-calf-raise', 3, 15, 60),
    ],
  },
];

export const STARTER_ROUTINES: Routine[] = programs.map((p, i) => ({ ...p, order: i }));
