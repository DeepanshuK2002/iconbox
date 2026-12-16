"use client";

import { useEffect, useState } from "react";
import { basePath } from "@/lib/basePath";
import type { IconSet } from "@/lib/types";
import CodeBlock, { type CodeLanguage } from "./CodeBlock";
import UiIcon from "./UiIcon";

/** The deployed CDN. Local dev serves the same files from basePath. */
const CDN = "https://deepanshuk2002.github.io/iconbox";
const SAMPLE_ID = "lucide/arrow-right";

interface GuideBlock {
  title: string;
  language: CodeLanguage;
  code: string;
}

interface Guide {
  id: string;
  name: string;
  prereq: string;
  command?: string;
  blocks: GuideBlock[];
  note?: string;
}

const GUIDES: Guide[] = [
  {
    id: "svg",
    name: "SVG",
    prereq: "Any browser, or a folder of .svg files. No build step, no packages.",
    blocks: [
      {
        title: "Hotlink from the CDN",
        language: "html",
        code: `<img
  src="https://deepanshuk2002.github.io/iconbox/icons/lucide/arrow-right.svg"
  alt="Arrow right"
  width="24"
  height="24"
/>`,
      },
      {
        title: "arrow-right.svg",
        language: "html",
        code: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
     fill="none" stroke="currentColor" stroke-width="2"
     stroke-linecap="round" stroke-linejoin="round">
  <path d="M5 12h14" />
  <path d="m12 5 7 7-7 7" />
</svg>`,
      },
    ],
    note: "Inline SVGs inherit currentColor, so CSS color styles them. Hotlinked ones keep their authored colours.",
  },
  {
    id: "react",
    name: "React",
    prereq: "React 18+ and a project. No extra packages - the SVG becomes a component.",
    blocks: [
      {
        title: "icons/ArrowRight.tsx",
        language: "tsx",
        code: `import type { SVGProps } from "react";

export function ArrowRight(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}`,
      },
      {
        title: "Usage",
        language: "tsx",
        code: `import { ArrowRight } from "./icons/ArrowRight";

export function NextButton() {
  return (
    <button style={{ color: "#34c759" }}>
      Next <ArrowRight width={16} height={16} />
    </button>
  );
}`,
      },
    ],
    note: "Every prop of an SVG element works: width, height, className, style, onClick.",
  },
  {
    id: "react-native",
    name: "React Native",
    prereq: "Expo or a bare React Native project. Install react-native-svg.",
    command: "npx expo install react-native-svg",
    blocks: [
      {
        title: "IconboxIcon.tsx",
        language: "tsx",
        code: `import { SvgUri } from "react-native-svg";

const CDN = "https://deepanshuk2002.github.io/iconbox/icons";

export function IconboxIcon({ name, size = 24 }: { name: string; size?: number }) {
  return <SvgUri uri={\`\${CDN}/\${name}.svg\`} width={size} height={size} />;
}

// <IconboxIcon name="lucide/arrow-right" />`,
      },
    ],
    note: "SvgUri keeps the authored colours. For a custom colour, download the SVG and render it with SvgXml, setting fill or stroke on the root.",
  },
  {
    id: "vue",
    name: "Vue",
    prereq: "Vue 3 with Vite. No packages - Vite imports the SVG as raw text.",
    blocks: [
      {
        title: "ArrowRight.vue",
        language: "vue",
        code: `<script setup lang="ts">
import ArrowRight from "./icons/arrow-right.svg?raw";
</script>

<template>
  <span class="icon" v-html="ArrowRight" />
</template>

<style scoped>
.icon {
  display: inline-grid;
  color: #34c759;
}
.icon :deep(svg) {
  width: 24px;
  height: 24px;
}
</style>`,
      },
    ],
    note: "The ?raw suffix is a Vite feature. Without Vite, register the SVG as a component with vue-svg-loader instead.",
  },
  {
    id: "svelte",
    name: "Svelte",
    prereq: "Svelte 4 or 5 with Vite. No packages.",
    blocks: [
      {
        title: "ArrowRight.svelte",
        language: "svelte",
        code: `<script lang="ts">
  import ArrowRight from "./icons/arrow-right.svg?raw";
</script>

<span class="icon">{@html ArrowRight}</span>

<style>
  .icon {
    display: inline-grid;
    color: #34c759;
  }
  .icon :global(svg) {
    width: 24px;
    height: 24px;
  }
</style>`,
      },
    ],
  },
  {
    id: "angular",
    name: "Angular",
    prereq: "Angular 17+ with standalone components. Inline the SVG so it can inherit colour.",
    blocks: [
      {
        title: "icon.component.ts",
        language: "ts",
        code: `import { Component, Input } from "@angular/core";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";

const ARROW_RIGHT = \`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round">
  <path d="M5 12h14" />
  <path d="m12 5 7 7-7 7" />
</svg>\`;

@Component({
  selector: "app-icon",
  standalone: true,
  template: \`<span class="icon" [innerHTML]="svg"></span>\`,
  styles: \`.icon { display: inline-grid; color: #34c759; }
           .icon svg { width: 24px; height: 24px; }\`,
})
export class IconComponent {
  @Input() svg: SafeHtml;

  constructor(sanitizer: DomSanitizer) {
    this.svg = sanitizer.bypassSecurityTrustHtml(ARROW_RIGHT);
  }
}`,
      },
    ],
  },
  {
    id: "flutter",
    name: "Flutter",
    prereq: "Flutter 3+ and the flutter_svg package.",
    command: "flutter pub add flutter_svg",
    blocks: [
      {
        title: "iconbox_icon.dart",
        language: "dart",
        code: `import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

class IconboxIcon extends StatelessWidget {
  const IconboxIcon({super.key, required this.name, this.size = 24, this.color});

  final String name;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return SvgPicture.network(
      'https://deepanshuk2002.github.io/iconbox/icons/$name.svg',
      width: size,
      height: size,
      colorFilter: color == null
          ? null
          : ColorFilter.mode(color!, BlendMode.srcIn),
    );
  }
}

// IconboxIcon(name: 'lucide/arrow-right', color: Colors.green)`,
      },
    ],
    note: "colorFilter with BlendMode.srcIn recolours the whole glyph, the same way the site's engine does.",
  },
];

const ANCHORS = [
  ["svg", "SVG"],
  ["react", "React"],
  ["react-native", "React Native"],
  ["vue", "Vue"],
  ["svelte", "Svelte"],
  ["angular", "Angular"],
  ["flutter", "Flutter"],
  ["mcp", "AI / MCP"],
  ["figma", "Figma"],
  ["github", "GitHub"],
  ["api", "API"],
] as const;

export default function InstallContent({
  totals,
  sampleSet,
}: {
  totals: { icons: number; sets: number };
  sampleSet: IconSet | null;
}) {
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 1800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const copySvg = async () => {
    try {
      const response = await fetch(`${basePath}/icons/${SAMPLE_ID}.svg`);
      if (!response.ok) throw new Error("missing icon");
      await navigator.clipboard.writeText(await response.text());
      setToast("SVG copied");
    } catch {
      setToast("Could not copy the SVG");
    }
  };

  const downloadSvg = async () => {
    try {
      const response = await fetch(`${basePath}/icons/${SAMPLE_ID}.svg`);
      if (!response.ok) throw new Error("missing icon");
      const url = URL.createObjectURL(new Blob([await response.text()], { type: "image/svg+xml" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "arrow-right.svg";
      link.click();
      URL.revokeObjectURL(url);
      setToast("SVG downloaded");
    } catch {
      setToast("Could not download the SVG");
    }
  };

  const copyCdn = async () => {
    try {
      await navigator.clipboard.writeText(`${CDN}/icons/${SAMPLE_ID}.svg`);
      setToast("CDN URL copied");
    } catch {
      setToast("Could not access the clipboard");
    }
  };

  const apiSample = JSON.stringify(
    {
      totals,
      sets: [
        sampleSet
          ? { id: sampleSet.id, label: sampleSet.label, license: sampleSet.license, count: sampleSet.count }
          : { id: "lucide", label: "Lucide", license: "ISC", count: 0 },
      ],
      categories: [{ id: "arrows", label: "Arrows" }],
      icons: [{ id: SAMPLE_ID, c: [0] }],
    },
    null,
    2,
  );

  return (
    <>
      <section className="hero page-hero">
        <div className="hero-inner">
          <p className="t-subhead">Install</p>
          <h1 className="hero-title">Use Iconbox anywhere.</h1>
          <p className="hero-sub">
            Plain SVGs for every stack. Copy one, download it, or hotlink it from the CDN - no account, no key,
            nothing to install.
          </p>
          <div className="quick-actions">
            <button className="button primary" onClick={copySvg}>
              <UiIcon name="copy" size={13} strokeWidth={2} />
              Copy SVG
            </button>
            <button className="button" onClick={downloadSvg}>
              Download SVG
            </button>
            <button className="button" onClick={copyCdn}>
              Copy CDN URL
            </button>
          </div>
          <p className="quick-note">
            Try it with <code>{SAMPLE_ID}</code> - every button above is real.
          </p>
        </div>
      </section>

      <section className="page-section">
        <nav className="anchor-nav" aria-label="Install guides">
          {ANCHORS.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              {label}
            </a>
          ))}
        </nav>

        {GUIDES.map((guide) => (
          <section className="framework" id={guide.id} key={guide.id}>
            <div className="framework-head">
              <h3>{guide.name}</h3>
            </div>
            <p className="framework-prereq">{guide.prereq}</p>
            <div className="framework-stack">
              {guide.command && <CodeBlock title="Terminal" language="shell" code={guide.command} onToast={setToast} />}
              {guide.blocks.map((block) => (
                <CodeBlock
                  key={block.title}
                  title={block.title}
                  language={block.language}
                  code={block.code}
                  onToast={setToast}
                />
              ))}
            </div>
            {guide.note && <p className="framework-note">{guide.note}</p>}
          </section>
        ))}

        <section className="framework" id="mcp">
          <div className="framework-head">
            <h3>MCP Server</h3>
            <span className="soon">Coming soon</span>
          </div>
          <p className="framework-prereq">
            An Iconbox MCP server will let assistants like Claude and Cursor search this catalog directly. It is not
            shipped yet - until then, point your tool at the manifest or this page.
          </p>
          <div className="framework-stack">
            <CodeBlock
              title="Works today: the manifest is a plain JSON API"
              language="shell"
              code="curl https://deepanshuk2002.github.io/iconbox/manifest.json"
              onToast={setToast}
            />
          </div>
        </section>

        <section className="framework" id="figma">
          <div className="framework-head">
            <h3>Figma</h3>
            <a className="button primary plugin-download" href={`${basePath}/iconbox-figma-plugin.zip`} download>
              Download the plugin
            </a>
          </div>
          <p className="framework-prereq">
            Search the whole catalog inside Figma - with the same search and colour engines as this site - and drop
            icons on the canvas as editable vectors. The download above contains everything - no GitHub needed.
          </p>
          <ol className="step-list">
            <li>
              Download and unzip <code>iconbox-figma-plugin.zip</code>.
            </li>
            <li>
              In the Figma desktop app, choose Plugins &rarr; Development &rarr; Import plugin from manifest&hellip; and
              select <code>iconbox-figma-plugin/manifest.json</code>.
            </li>
            <li>
              Run Iconbox from Plugins &rarr; Development, search, pick a colour and size, and click an icon to place it.
            </li>
          </ol>
          <p className="framework-note">
            Figma assigns plugin ids per account: if the import rejects the manifest, create a plugin once via Plugins
            &rarr; Development &rarr; New plugin&hellip;, copy its <code>id</code> into <code>manifest.json</code>, and
            import the Iconbox manifest again. If you see &ldquo;This plugin template uses TypeScript&rdquo;, you are
            running Figma&rsquo;s starter template, not Iconbox - Iconbox is plain JavaScript with no build step.
          </p>
          <p className="framework-note">
            Figma has no remote install: once the plugin is imported, turn on Hot reload in its Development menu and
            updates reload from the local folder. The icons themselves always come from the CDN, so new icons appear
            without updating the plugin.
          </p>
          <p className="framework-note">
            No plugin at all? Copy any SVG from Iconbox and press Ctrl/Cmd+V on the canvas.
          </p>
        </section>

        <section className="framework" id="github">
          <div className="framework-head">
            <h3>GitHub</h3>
          </div>
          <p className="framework-prereq">
            Run the whole catalog locally, or contribute a missing open-source set. Node 20+.
          </p>
          <div className="framework-stack">
            <CodeBlock
              title="Terminal"
              language="shell"
              code={`git clone https://github.com/DeepanshuK2002/iconbox.git
cd iconbox
npm install
npm run compile:icons
npm run dev`}
              onToast={setToast}
            />
          </div>
          <p className="framework-note">
            The dev server watches <code>public/icons/</code>: drop an SVG into a set folder and it appears on the site
            without recompiling. The full compile still runs in CI on every push.
          </p>
        </section>

        <section className="framework" id="api">
          <div className="framework-head">
            <h3>API &amp; docs</h3>
          </div>
          <p className="framework-prereq">
            Every icon is a static file and the whole catalog is one JSON manifest - no server, no key.
          </p>
          <div className="framework-stack">
            <CodeBlock
              title="Endpoints"
              language="text"
              code={`Manifest   ${CDN}/manifest.json
Icon       ${CDN}/icons/<set>/<name>.svg`}
              onToast={setToast}
            />
            <CodeBlock title="manifest.json (shape)" language="json" code={apiSample} onToast={setToast} />
            <CodeBlock
              title="Fetch it"
              language="js"
              code={`const manifest = await fetch("${CDN}/manifest.json").then((r) => r.json());

// Every set keeps its own open license and attribution.
for (const set of manifest.sets) {
  console.log(set.label, set.license, set.count);
}`}
              onToast={setToast}
            />
          </div>
          <p className="framework-note">
            An icon&rsquo;s <code>id</code> is the path to its SVG: <code>lucide/arrow-right</code> lives at{" "}
            <code>/icons/lucide/arrow-right.svg</code>. Each icon&rsquo;s <code>c</code> lists indices into{" "}
            <code>categories</code>.
          </p>
        </section>
      </section>

      {toast && (
        <div className="toast" role="status">
          <span className="tick">
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12l5 5L20 6" />
            </svg>
          </span>
          {toast}
        </div>
      )}
    </>
  );
}
