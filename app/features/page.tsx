import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import FeaturesContent from "@/components/FeaturesContent";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import type { Manifest } from "@/lib/types";

export const metadata: Metadata = {
  title: "Features - Iconbox",
  description:
    "Smart search, category filters, icon styles, advanced colour including duotone, stroke and size controls, and SVG/PNG export - everything is free.",
};

async function loadManifest(): Promise<Manifest | null> {
  try {
    return JSON.parse(await readFile(join(process.cwd(), "public", "manifest.json"), "utf8"));
  } catch {
    return null;
  }
}

export default async function FeaturesPage() {
  const manifest = await loadManifest();
  return (
    <>
      <SiteHeader active="features" />
      <main className="subpage">
        <FeaturesContent totals={manifest?.totals ?? { icons: 0, sets: 0 }} />
      </main>
      <SiteFooter />
    </>
  );
}
