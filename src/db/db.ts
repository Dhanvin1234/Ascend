import Dexie, { type EntityTable } from 'dexie';
import type { BodyWeight, Exercise, Folder, Meta, PersonalRecord, Routine, Settings, Workout } from './types';

export class AscendDB extends Dexie {
  exercises!: EntityTable<Exercise, 'id'>;
  routines!: EntityTable<Routine, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  workouts!: EntityTable<Workout, 'id'>;
  bodyWeights!: EntityTable<BodyWeight, 'id'>;
  personalRecords!: EntityTable<PersonalRecord, 'id'>;
  settings!: EntityTable<Settings, 'key'>;
  meta!: EntityTable<Meta, 'key'>;

  constructor(name = 'ascend') {
    super(name);
    this.version(1).stores({
      exercises: 'id, name, primaryMuscle, equipment, isCustom',
      routines: 'id, folderId, order',
      folders: 'id, order',
      workouts: 'id, status, startedAt, endedAt, routineId',
      bodyWeights: 'id, date',
      personalRecords: 'id, exerciseId, [exerciseId+type], workoutId, achievedAt',
      settings: 'key',
      meta: 'key',
    });
  }
}

export const db = new AscendDB();

export const DEFAULT_SETTINGS: Settings = {
  key: 'settings',
  unit: 'kg',
  defaultRestSec: 120,
  theme: 'dark',
  weeklyGoal: 3,
  barWeightKg: 20,
  platesKg: [25, 20, 15, 10, 5, 2.5, 1.25],
  platesLb: [45, 35, 25, 10, 5, 2.5],
  sound: true,
  haptics: true,
  onboarded: false,
  weekPlan: [null, null, null, null, null, null, null],
};

export const SCHEMA_VERSION = 1;
