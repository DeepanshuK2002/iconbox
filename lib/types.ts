export interface IconSet {
  id: string;
  label: string;
  license: string;
  source: string;
  npm: string;
  count: number;
}

export interface Category {
  id: string;
  label: string;
  parent?: string;
}

/** One icon as the compiler stores it: the id carries set/variant/name. */
export interface RawIcon {
  id: string;
  /** category indices into Manifest.categories */
  c?: number[];
}

export interface Manifest {
  generatedAt: string;
  totals: { icons: number; sets: number };
  categories: Category[];
  synonyms: Record<string, string[]>;
  sets: IconSet[];
  icons: RawIcon[];
}

/** The client-side icon entry, derived from a RawIcon. */
export interface IconEntry {
  id: string;
  name: string;
  set: string;
  variant: string;
  categories: string[];
}

/** Colour options understood by lib/svg-colors.js and the UI. */
export interface ColorOptions {
  mode?: "auto" | "original";
  primary?: string | null;
  secondary?: string | null;
  secondaryOpacity?: number | null;
  swap?: boolean;
  overrides?: Record<string, string>;
  /** Baked into the root <svg>; authored per-element widths still win. */
  strokeWidth?: number | null;
}
