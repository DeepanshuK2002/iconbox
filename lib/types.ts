export interface IconSet {
  id: string;
  label: string;
  license: string;
  source: string;
  npm: string;
  count: number;
}

export interface IconEntry {
  /** also its path under /icons, without the .svg suffix */
  id: string;
  name: string;
  set: string;
  variant: string;
}

export interface Manifest {
  generatedAt: string;
  totals: { icons: number; sets: number };
  sets: IconSet[];
  icons: IconEntry[];
}
