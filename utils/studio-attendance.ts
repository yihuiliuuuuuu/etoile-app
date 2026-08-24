import type { ClassLogEntry } from '@/contexts/class-log-context';

/** Base palette — extended at runtime when more studios are logged. */
export const STUDIO_PALETTE = [
  '#1085ff',
  '#49bd50',
  '#ff8a00',
  '#d5c415',
  '#ba64d9',
  '#4832EE',
  '#ff2a00',
  '#00a896',
  '#e91e63',
  '#795548',
  '#009688',
  '#673ab7',
  '#cddc39',
  '#ff5722',
  '#607d8b',
  '#3f51b5',
] as const;

const KNOWN_STUDIO_COLORS: Record<string, string> = {
  'dock 11': '#1085ff',
  "fit' ballet": '#ff2a00',
  'center of dance': '#ff8a00',
  papillion: '#49bd50',
  papillon: '#49bd50',
  'house of healing': '#ba64d9',
  workshop: '#4a4a4a',
  'motions*': '#000000',
};

export type StudioAttendanceRow = {
  name: string;
  displayName: string;
  count: number;
  color: string;
  flex: number;
  widthPct: number;
};

export type StudioAttendanceLabels = {
  unknown: string;
  most: string;
};

function normalizeStudioKey(name: string): string {
  return name.trim().toLowerCase();
}

function knownColorFor(name: string): string | undefined {
  return KNOWN_STUDIO_COLORS[normalizeStudioKey(name)];
}

function hslToHex(h: number, s: number, l: number): string {
  const sat = s / 100;
  const light = l / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toByte = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = input.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

/** Picks a unique color for each studio; never reuses a color within one chart. */
function assignUniqueStudioColors(studioNames: string[]): Map<string, string> {
  const used = new Set<string>();
  const colors = new Map<string, string>();

  const takeNextFromPalette = (): string | null => {
    for (const color of STUDIO_PALETTE) {
      if (!used.has(color)) {
        used.add(color);
        return color;
      }
    }
    return null;
  };

  const generateUniqueColor = (name: string): string => {
    const baseHue = hashString(name) % 360;
    for (let i = 0; i < 48; i++) {
      const hue = (baseHue + i * 37) % 360;
      const candidate = hslToHex(hue, 62, 48);
      if (!used.has(candidate)) {
        used.add(candidate);
        return candidate;
      }
    }
    const fallback = hslToHex(baseHue, 40, 35 + used.size * 3);
    used.add(fallback);
    return fallback;
  };

  // Prefer known brand colors when still available.
  for (const name of studioNames) {
    const preferred = knownColorFor(name);
    if (preferred && !used.has(preferred)) {
      colors.set(name, preferred);
      used.add(preferred);
    }
  }

  for (const name of studioNames) {
    if (colors.has(name)) continue;
    const next = takeNextFromPalette() ?? generateUniqueColor(name);
    colors.set(name, next);
  }

  return colors;
}

export function buildStudioAttendance(
  entries: ClassLogEntry[],
  year = new Date().getFullYear(),
  labels?: StudioAttendanceLabels,
): StudioAttendanceRow[] {
  const unknown = labels?.unknown ?? 'Unknown';
  const most = labels?.most ?? 'Most';
  const counts = new Map<string, number>();
  for (const e of entries) {
    const d = new Date(e.dateTimeISO);
    if (Number.isNaN(d.getTime()) || d.getFullYear() !== year) continue;
    const school = e.school.trim() || unknown;
    counts.set(school, (counts.get(school) ?? 0) + 1);
  }

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const max = sorted[0]?.[1] ?? 1;
  const studioNames = sorted.map(([name]) => name);
  const colorByStudio = assignUniqueStudioColors(studioNames);

  return sorted.map(([name, count], index) => ({
    name,
    displayName: index === 0 && sorted.length > 1 ? `${name} (${most})` : name,
    count,
    color: colorByStudio.get(name)!,
    flex: count,
    widthPct: max > 0 ? (count / max) * 100 : 0,
  }));
}
