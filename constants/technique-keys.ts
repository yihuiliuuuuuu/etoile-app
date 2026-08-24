export const TECHNIQUE_KEYS = [
  'barreWork',
  'centerWork',
  'adagio',
  'petitAllegro',
  'grandAllegro',
  'pirouettes',
  'piqueTurns',
  'chaines',
  'soutenus',
  'jumps',
  'portDeBras',
  'balance',
  'arabesque',
  'pointeWork',
  'stretching',
  'strength',
  'musicality',
  'artistry',
] as const;

export const CLASS_TECHNIQUE_KEYS = TECHNIQUE_KEYS;
export const PRACTICE_TECHNIQUE_KEYS = TECHNIQUE_KEYS;

export type TechniqueKey = (typeof TECHNIQUE_KEYS)[number];
export type ClassTechniqueKey = TechniqueKey;
export type PracticeTechniqueKey = TechniqueKey;
