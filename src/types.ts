export type Mode = 'untrained' | 'boss';

export type Region = 'shoulder' | 'upper-arm' | 'forearm' | 'hand';

export type Layer = 'superficial' | 'intermediate' | 'deep' | 'bone';

export type RealityTag = 'established' | 'model' | 'theory' | 'legend';

export interface TrainingEntry {
  kind: 'strength' | 'power' | 'iso' | 'coord' | 'conditioning' | 'art';
  label: string;
  detail: string;
}

export interface MuscleEntry {
  id: string;
  name: string;
  latin?: string;
  region: Region;
  layer: Exclude<Layer, 'bone'>;
  punch: string;
  movement: string;
  fight: string;
  chainsLine: string;
  chainsWith: string[];
  arts: string[];
  training: TrainingEntry[];
  reality: {
    tag: RealityTag;
    note: string;
  };
}

export interface BoneEntry {
  id: string;
  name: string;
  region: 'shoulder' | 'upper-arm' | 'forearm' | 'wrist' | 'hand';
  punch: string;
  role: string;
  conditioning: string;
  arts: string[];
  reality: {
    tag: RealityTag;
    note: string;
  };
}

export interface NonMuscleEntry {
  id: string;
  title: string;
  subtitle: string;
  punch: string;
  whyItMatters: string;
  howToBuild: string[];
  arts: string[];
  focusRegion?: Region | 'wrist' | 'all';
  reality: {
    tag: RealityTag;
    note: string;
  };
}

export type SelectedItem =
  | { kind: 'muscle'; id: string }
  | { kind: 'bone'; id: string }
  | { kind: 'system'; id: string }
  | null;
