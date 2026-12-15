import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Catalog from "@/components/Catalog";
import type { Manifest } from "@/lib/types";

// The compiler (scripts/compile-icons.mjs) writes public/manifest.json. The
// page only needs the set list at build time; the icon index is fetched by the
// catalog client-side so the HTML stays light.
async function loadManifest(): Promise<Manifest | null> {
  try {
    return JSON.parse(await readFile(join(process.cwd(), "public", "manifest.json"), "utf8"));
  } catch {
    return null;
  }
}

export default async function Home() {
  const manifest = await loadManifest();
  return <Catalog sets={manifest?.sets ?? []} totals={manifest?.totals ?? { icons: 0, sets: 0 }} ready={manifest !== null} />;
}
