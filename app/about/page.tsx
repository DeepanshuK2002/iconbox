import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Metadata } from "next";
import GitHubIcon from "@/components/GitHubIcon";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { PROVIDER_REPOS } from "@/lib/provider-repos";
import type { Manifest } from "@/lib/types";

export const metadata: Metadata = {
  title: "About - Iconbox",
  description: "Why Iconbox exists, who builds it, and every open-source icon provider it compiles.",
};

const numberFormat = new Intl.NumberFormat("en");

async function loadManifest(): Promise<Manifest | null> {
  try {
    return JSON.parse(await readFile(join(process.cwd(), "public", "manifest.json"), "utf8"));
  } catch {
    return null;
  }
}

/** The link text: a repo path for GitHub, the bare domain otherwise. */
function linkLabel(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?(github\.com\/)?/, "").replace(/\/$/, "");
}

export default async function AboutPage() {
  const manifest = await loadManifest();
  const sets = [...(manifest?.sets ?? [])].sort((a, b) => a.label.localeCompare(b.label));
  const totals = manifest?.totals;

  return (
    <>
      <SiteHeader active="about" />
      <main className="subpage">
        <section className="hero page-hero">
          <div className="hero-inner">
            <p className="t-subhead">About</p>
            <h1 className="hero-title">
              Every open-source icon.
              <br />
              One place. Free.
            </h1>
            <p className="hero-sub">
              {totals ? `${numberFormat.format(totals.icons)} icons from ${totals.sets} openly licensed sets - ` : ""}
              searchable, recolourable and exportable, with nothing paid or proprietary in the catalog.
            </p>
          </div>
        </section>

        <section className="page-section">
          <div className="about-grid">
            <article className="about-block">
              <h2 className="section-title">Why it exists</h2>
              <p>
                Icon libraries are scattered across dozens of packages, each with its own naming, its own style and
                its own license. Finding one glyph can mean searching five sites and then opening six more to
                compare them.
              </p>
              <p>
                Iconbox compiles those libraries into a single catalog. One search covers every set, one preview
                shows every style, and one colour engine recolours monotone, duotone and multicolour icons the same
                way. Every icon keeps its set&rsquo;s license and attribution, and the compiler rejects anything that
                isn&rsquo;t open source - so nothing here is ever behind a price tag.
              </p>
            </article>

            <article className="about-block">
              <h2 className="section-title">Who makes it</h2>
              <p>
                Iconbox is designed and built by{" "}
                <a className="inline-link" href="https://github.com/DeepanshuK2002" target="_blank" rel="noreferrer">
                  Deepanshu Kashyap
                </a>
                , as an open-source project. It is a static Next.js site: the catalog is one JSON manifest, the icons
                are plain SVG files, and the colour engine runs entirely in your browser. No account, no server.
              </p>
              <p>
                The code lives at{" "}
                <a
                  className="inline-link"
                  href="https://github.com/DeepanshuK2002/iconbox"
                  target="_blank"
                  rel="noreferrer"
                >
                  github.com/DeepanshuK2002/iconbox
                </a>
                . Contributions - especially missing open-source sets - are welcome.
              </p>
            </article>
          </div>
        </section>

        <section className="page-section" id="providers">
          <div className="section-head">
            <p className="t-subhead">Providers</p>
            <h2 className="section-title">Every set, with its source.</h2>
            <p className="section-sub">
              {sets.length > 0 ? `${sets.length} icon sets` : "Every icon set"} compiled from openly licensed packages.
              Each keeps its own license and attribution; the link goes to the provider&rsquo;s GitHub repository, or
              their official site when they don&rsquo;t have a public one.
            </p>
          </div>
          <ul className="provider-list">
            {sets.map((set) => {
              const repo = PROVIDER_REPOS[set.id];
              const href = repo ?? set.source;
              return (
                <li key={set.id}>
                  <span className="provider-name">{set.label}</span>
                  <span className="provider-license">{set.license}</span>
                  <a className="provider-link" href={href} target="_blank" rel="noreferrer" title={href}>
                    {repo ? <GitHubIcon size={13} /> : null}
                    {linkLabel(href)}
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
