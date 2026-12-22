export type Muscle =
  | 'chest' | 'back' | 'lats' | 'traps' | 'shoulders' | 'biceps' | 'triceps' | 'forearms'
  | 'abs' | 'obliques' | 'lowerBack' | 'glutes' | 'quads' | 'hamstrings' | 'calves'
  | 'adductors' | 'abductors' | 'neck';

export type Equipment =
  | 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'kettlebell'
  | 'band' | 'smith' | 'ezbar' | 'other';

export type SetType = 'warmup' | 'normal' | 'drop' | 'failure';
export type LogType = 'weightReps' | 'reps' | 'duration' | 'assisted';
export type RankLift = 'squat' | 'bench' | 'deadlift' | 'ohp' | 'row';

export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment;
  logType: LogType;
  instructions: string[];
  isCustom: boolean;
  rankLift?: RankLift;
}

export interface LoggedSet {
  id: string;
  type: SetType;
  weightKg?: number;
  reps?: number;
  durationSec?: number;
  rpe?: number;
  /** Target reps from a routine, shown as a placeholder. */
  targetReps?: number;
  completed: boolean;
  completedAt?: number;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  notes: string;
  restSec: number;
  sets: LoggedSet[];
}

export interface RestTimer {
  endsAt: number;
  totalSec: number;
}

export interface Workout {
  id: string;
  name: string;
  status: 'active' | 'finished';
  routineId?: string;
  startedAt: number;
  endedAt?: number;
  exercises: WorkoutExercise[];
  notes: string;
  restTimer?: RestTimer;
}

export interface RoutineSet {
  type: SetType;
  targetReps?: number;
  targetWeightKg?: number;
}

export interface RoutineExercise {
  exerciseId: string;
  restSec: number;
  notes?: string;
  sets: RoutineSet[];
}

export interface Routine {
  id: string;
  name: string;
  folderId?: string;
  order: number;
  notes: string;
  exercises: RoutineExercise[];
}

export interface Folder {
  id: string;
  name: string;
  order: number;
}

export interface BodyWeight {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export type PrType = 'e1rm' | 'weight' | 'reps' | 'volume';

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  workoutId: string;
  setId: string;
  achievedAt: number;
  type: PrType;
  value: number;
  previous?: number;
}

export interface Settings {
  key: 'settings';
  unit: 'kg' | 'lb';
  defaultRestSec: number;
  theme: 'dark' | 'light' | 'system';
  sex?: 'male' | 'female';
  weeklyGoal: number;
  barWeightKg: number;
  platesKg: number[];
  platesLb: number[];
  sound: boolean;
  haptics: boolean;
  onboarded: boolean;
  /** Weekly split: index 0 = Monday … 6 = Sunday; routine id or null for rest. */
  weekPlan: (string | null)[];
  /** One-off plans for specific dates (YYYY-MM-DD); they win over the weekly split. null = rest. */
  dayPlans?: Record<string, string | null>;
  /** Profile from the first-run setup. */
  name?: string;
  profileDone?: boolean;
  /** Gym reminders: time of day (HH:MM, local) on planned training days. */
  reminders?: { enabled: boolean; time: string };
  /** Splits the user built themselves (routine id or null per weekday, Monday first). */
  /** Your cartoon buddy's look. */
  buddy?: BuddyLook;
  customSplits?: { id: string; name: string; days: (string | null)[] }[];
}

export interface Meta {
  key: string;
  value: unknown;
}

export interface BuddyLook {
  skin: number; // index into SKIN
  hair: 'short' | 'buzz' | 'curly' | 'long' | 'bun' | 'bald' | 'spiky';
  hairColor: number;
  outfit: number;
  extra: 'none' | 'headband' | 'cap' | 'glasses' | 'beard';
}
