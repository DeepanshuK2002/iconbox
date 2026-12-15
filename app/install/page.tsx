import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import InstallContent from "@/components/InstallContent";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import type { Manifest } from "@/lib/types";

export const metadata: Metadata = {
  title: "Install - Iconbox",
  description:
    "Use Iconbox icons anywhere: plain SVG, React, React Native, Vue, Svelte, Angular and Flutter, or hotlink them from the CDN.",
};

async function loadManifest(): Promise<Manifest | null> {
  try {
    return JSON.parse(await readFile(join(process.cwd(), "public", "manifest.json"), "utf8"));
  } catch {
    return null;
  }
}

export default async function InstallPage() {
  const manifest = await loadManifest();
  const lucide = manifest?.sets.find((set) => set.id === "lucide") ?? null;
  return (
    <>
      <SiteHeader active="install" />
      <main className="subpage">
        <InstallContent totals={manifest?.totals ?? { icons: 0, sets: 0 }} sampleSet={lucide} />
      </main>
      <SiteFooter />
    </>
  );
}
