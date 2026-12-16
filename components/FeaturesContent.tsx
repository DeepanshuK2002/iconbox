"use client";

import { useMemo, useState } from "react";
import { basePath } from "@/lib/basePath";
import { toJsx } from "@/lib/jsx";
import { buildIndex, fuzzySearch, searchIcons } from "@/lib/search";
import { analyseSvg, isHexColor, materializeSvg, renderSvg } from "@/lib/svg-colors";
import type { Category, IconEntry, IconSet } from "@/lib/types";
import ColorPopover from "./ColorPicker";
import IconDetail from "./IconDetail";
import IconTile from "./IconTile";
import StyleGlyph, { type StyleGlyphId } from "./StyleGlyph";
import UiIcon from "./UiIcon";

const numberFormat = new Intl.NumberFormat("en");
const SWATCHES = ["#34c759", "#0a84ff", "#ff453a", "#ff9f0a", "#bf5af2", "#ffffff"];

/* ------------------------------------------------------------------------- */
/* Demo data: a real slice of the catalog, so every demo runs the same code  */
/* the catalog runs.                                                         */
/* ------------------------------------------------------------------------- */

const DEMO_CATEGORY_LABELS: Record<string, string> = {
  arrows: "Arrows",
  navigation: "Navigation",
  communication: "Communication",
  social: "Social Media",
  interface: "Interface",
  time: "Time & Calendar",
  security: "Security",
  people: "People",
  media: "Media",
  weather: "Weather",
  finance: "Finance",
  health: "Health & Medical",
  travel: "Travel & Places",
};

const DEMO_ICONS: IconEntry[] = [
  { id: "lucide/arrow-right", name: "arrow-right", set: "lucide", variant: "", categories: ["arrows"] },
  { id: "lucide/house", name: "house", set: "lucide", variant: "", categories: ["navigation"] },
  { id: "lucide/heart", name: "heart", set: "lucide", variant: "", categories: ["social", "health"] },
  { id: "lucide/search", name: "search", set: "lucide", variant: "", categories: ["interface"] },
  { id: "lucide/settings", name: "settings", set: "lucide", variant: "", categories: ["interface"] },
  { id: "lucide/trash-2", name: "trash-2", set: "lucide", variant: "", categories: ["interface"] },
  { id: "lucide/calendar", name: "calendar", set: "lucide", variant: "", categories: ["time"] },
  { id: "lucide/mail", name: "mail", set: "lucide", variant: "", categories: ["communication"] },
  { id: "lucide/lock", name: "lock", set: "lucide", variant: "", categories: ["security"] },
  { id: "lucide/user", name: "user", set: "lucide", variant: "", categories: ["people"] },
  { id: "lucide/camera", name: "camera", set: "lucide", variant: "", categories: ["media"] },
  { id: "lucide/cloud", name: "cloud", set: "lucide", variant: "", categories: ["weather"] },
  { id: "lucide/download", name: "download", set: "lucide", variant: "", categories: ["arrows"] },
  { id: "lucide/star", name: "star", set: "lucide", variant: "", categories: ["interface"] },
  { id: "lucide/bell", name: "bell", set: "lucide", variant: "", categories: ["interface"] },
  { id: "lucide/clock", name: "clock", set: "lucide", variant: "", categories: ["time"] },
  { id: "lucide/phone", name: "phone", set: "lucide", variant: "", categories: ["communication"] },
  { id: "lucide/wallet", name: "wallet", set: "lucide", variant: "", categories: ["finance"] },
  { id: "lucide/music", name: "music", set: "lucide", variant: "", categories: ["media"] },
  { id: "lucide/map-pin", name: "map-pin", set: "lucide", variant: "", categories: ["navigation", "travel"] },
  { id: "lucide/zap", name: "zap", set: "lucide", variant: "", categories: ["weather"] },
  { id: "lucide/bookmark", name: "bookmark", set: "lucide", variant: "", categories: ["interface"] },
  { id: "lucide/eye", name: "eye", set: "lucide", variant: "", categories: ["people"] },
  { id: "lucide/send", name: "send", set: "lucide", variant: "", categories: ["communication"] },
];

const DEMO_SYNONYMS: Record<string, string[]> = {
  money: ["wallet", "cash", "bank"],
  home: ["house"],
  delete: ["trash"],
  time: ["clock", "calendar"],
  message: ["mail", "send", "phone"],
  photo: ["camera"],
  protect: ["lock"],
  weather: ["cloud", "zap"],
  love: ["heart"],
  find: ["search"],
};

const DEMO_SET_BY_ID = new Map<string, IconSet>([
  [
    "lucide",
    { id: "lucide", label: "Lucide", license: "ISC", source: "https://lucide.dev", npm: "lucide-static", count: DEMO_ICONS.length },
  ],
]);

const DEMO_CATEGORIES_BY_ID = new Map<string, Category>(
  Object.entries(DEMO_CATEGORY_LABELS).map(([id, label]) => [id, { id, label }]),
);

const DEMO_INDEX = buildIndex(DEMO_ICONS, DEMO_CATEGORIES_BY_ID, DEMO_SET_BY_ID);

const categoryLabel = (id: string) => DEMO_CATEGORY_LABELS[id] ?? id;

/* ------------------------------------------------------------------------- */
/* Demos                                                                     */
/* ------------------------------------------------------------------------- */

function SearchDemo({ onOpen }: { onOpen: (icon: IconEntry) => void }) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return DEMO_ICONS.slice(0, 5);
    const exact = searchIcons(DEMO_INDEX, q, DEMO_SYNONYMS);
    return (exact.length > 0 ? exact : fuzzySearch(DEMO_INDEX, q)).slice(0, 6);
  }, [query]);

  return (
    <div className="demo-card">
      <div className="demo-search-field">
        <UiIcon name="search" size={14} strokeWidth={2.2} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Try money, house or delete"
          aria-label="Demo search"
          spellCheck={false}
          autoComplete="off"
        />
        {query && (
          <button type="button" className="clear" aria-label="Clear search" onClick={() => setQuery("")}>
            <UiIcon name="xmarkCircleFill" size={14} />
          </button>
        )}
      </div>
      <div className="demo-results">
        {results.length === 0 && <p className="demo-empty">Nothing matches. Try a shorter word.</p>}
        {results.map((icon) => (
          <button key={icon.id} className="demo-result" onClick={() => onOpen(icon)}>
            <span
              className="demo-result-glyph"
              style={{ "--icon-url": `url("${basePath}/icons/${icon.id}.svg")` } as React.CSSProperties}
              aria-hidden="true"
            />
            <span className="demo-result-name">{icon.name}</span>
            <span className="demo-result-meta">{icon.categories.map(categoryLabel).join(" · ")}</span>
          </button>
        ))}
      </div>
      <div className="demo-hints">
        <span className="demo-hint-label">Try</span>
        {["money", "home", "delete", "photo"].map((word) => (
          <button key={word} className="chip" onClick={() => setQuery(word)}>
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}

function CategoryDemo({ onOpen }: { onOpen: (icon: IconEntry) => void }) {
  const [active, setActive] = useState<string | null>(null);
  const categories = useMemo(
    () =>
      Array.from(new Set(DEMO_ICONS.flatMap((icon) => icon.categories))).sort((a, b) =>
        categoryLabel(a).localeCompare(categoryLabel(b)),
      ),
    [],
  );
  const list = active ? DEMO_ICONS.filter((icon) => icon.categories.includes(active)) : DEMO_ICONS;

  return (
    <div className="demo-card">
      <div className="demo-filter-row">
        <button className="chip" data-active={active === null || undefined} onClick={() => setActive(null)}>
          All
        </button>
        {categories.map((id) => (
          <button
            key={id}
            className="chip"
            data-active={active === id || undefined}
            onClick={() => setActive(active === id ? null : id)}
          >
            {categoryLabel(id)}
          </button>
        ))}
      </div>
      <div className="demo-grid">
        {list.slice(0, 12).map((icon) => (
          <IconTile
            key={icon.id}
            icon={icon}
            glyphSize={26}
            colorOptions={{ primary: "#34c759" }}
            unified={false}
            onOpen={() => onOpen(icon)}
          />
        ))}
      </div>
      <p className="demo-caption">
        {list.length} of {DEMO_ICONS.length} demo icons - every tile is a real SVG loaded from the catalog.
      </p>
    </div>
  );
}

const STYLE_INFO: { id: StyleGlyphId; label: string; note: string }[] = [
  { id: "outline", label: "Outline", note: "Line-drawn sets, plus anything named outline, regular, light or stroke." },
  { id: "filled", label: "Filled", note: "Solid sets, plus icons named fill, filled, solid or bold." },
  { id: "duotone", label: "Duotone", note: "Two-tone icons are detected first, so they keep their identity even when they paint two real colours." },
  { id: "colored", label: "Colored", note: "Icons whose metadata says they carry real brand colours - 18,587 in this catalog." },
  { id: "plain", label: "Plain", note: "Everything else: unstyled sets with no style hints in their names." },
];

function StyleDemo() {
  const [active, setActive] = useState<StyleGlyphId>("outline");
  const info = STYLE_INFO.find((style) => style.id === active) ?? STYLE_INFO[0];

  return (
    <div className="demo-card">
      <div className="style-row">
        {STYLE_INFO.map((style) => (
          <button
            key={style.id}
            className="style-card"
            data-active={style.id === active || undefined}
            onClick={() => setActive(style.id)}
          >
            <StyleGlyph id={style.id} />
            {style.label}
          </button>
        ))}
      </div>
      <p className="demo-caption">{info.note}</p>
    </div>
  );
}

const COLOR_SAMPLES = {
  mono: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M3 12h18" /></svg>`,
  duotone: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="#0a84ff" /><path d="M3 11h18" stroke="#ff9f0a" stroke-width="2" fill="none" /></svg>`,
  multicolor: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#ff3b30" /><circle cx="12" cy="12" r="4" fill="#34c759" /><path d="M4 12h4M16 12h4" stroke="#ffffff" stroke-width="2" stroke-linecap="round" /></svg>`,
} as const;

type ColorSampleKind = keyof typeof COLOR_SAMPLES;

const COLOR_KIND_LABELS: Record<ColorSampleKind, string> = {
  mono: "Monotone",
  duotone: "Duotone",
  multicolor: "Multicolour",
};

function ColorDemo() {
  const [kind, setKind] = useState<ColorSampleKind>("duotone");
  const [primary, setPrimary] = useState("#34c759");
  const [secondary, setSecondary] = useState("#0a84ff");
  const [secondaryOpacity, setSecondaryOpacity] = useState<number | null>(null);
  const [original, setOriginal] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [size, setSize] = useState(84);

  const svg = COLOR_SAMPLES[kind];
  const analysis = useMemo(() => analyseSvg(svg), [svg]);
  const rendered = useMemo(
    () =>
      renderSvg(svg, {
        mode: original ? "original" : "auto",
        primary,
        secondary,
        secondaryOpacity,
        overrides,
      }),
    [svg, original, primary, secondary, secondaryOpacity, overrides],
  );

  const chooseKind = (next: ColorSampleKind) => {
    setKind(next);
    setOverrides({});
    setSecondaryOpacity(null);
    setOriginal(false);
    setPopoverOpen(false);
  };

  return (
    <div className="demo-card">
      <div className="demo-stage">
        <div
          className="demo-icon-stage"
          style={{ width: size, height: size }}
          dangerouslySetInnerHTML={{ __html: rendered }}
        />
      </div>
      <div className="demo-controls">
        <div className="demo-control-row">
          <span className="demo-control-label">Sample</span>
          <div className="segmented">
            {(Object.keys(COLOR_SAMPLES) as ColorSampleKind[]).map((sample) => (
              <button key={sample} data-active={sample === kind || undefined} onClick={() => chooseKind(sample)}>
                {COLOR_KIND_LABELS[sample]}
              </button>
            ))}
          </div>
        </div>
        <div className="demo-control-row">
          <span className="demo-control-label">Size</span>
          <input
            type="range"
            min={48}
            max={140}
            value={size}
            aria-label="Preview size"
            onChange={(event) => setSize(Number(event.target.value))}
          />
          <span className="demo-value">{size}px</span>
        </div>
        <div className="demo-control-row">
          <span className="demo-control-label">Colour</span>
          <div className="color-control">
            <div className="swatches">
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  className="swatch"
                  data-active={primary === hex || undefined}
                  style={{ background: hex }}
                  aria-label={`Colour ${hex}`}
                  onClick={() => {
                    setPrimary(hex);
                    setOriginal(false);
                  }}
                />
              ))}
              <button
                className="swatch custom"
                title="Custom colour"
                aria-label="Custom colour"
                aria-expanded={popoverOpen}
                onClick={() => setPopoverOpen((open) => !open)}
              />
            </div>
            {popoverOpen && (
              <ColorPopover
                duotone={analysis.kind !== "mono" || analysis.disc}
                line={primary}
                fill={secondary}
                onChangeLine={(css) => setPrimary(css ?? "#34c759")}
                onChangeFill={(css) => setSecondary(css ?? "#0a84ff")}
                secondaryOpacity={secondaryOpacity}
                onSecondaryOpacity={setSecondaryOpacity}
                onSwap={() => {
                  setPrimary(secondary);
                  setSecondary(primary);
                }}
                original={original}
                onToggleOriginal={() => setOriginal((value) => !value)}
                onClose={() => setPopoverOpen(false)}
              />
            )}
          </div>
          <span className="demo-kind">{analysis.kind}</span>
        </div>
        {analysis.kind === "multicolor" && (
          <div className="demo-control-row">
            <span className="demo-control-label">Palette</span>
            <div className="swatches">
              {analysis.palette.map(({ color }) => (
                <label
                  key={color}
                  className="swatch custom-color"
                  style={{ background: overrides[color] ?? color }}
                  title={color}
                >
                  <input
                    type="color"
                    value={overrides[color] ?? (isHexColor(color) ? color : "#ffffff")}
                    aria-label={`Colour ${color}`}
                    onChange={(event) => setOverrides((current) => ({ ...current, [color]: event.target.value }))}
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
      <p className="demo-caption">
        Every layer is independently editable - the preview updates as you drag. Original colours are always one
        toggle away.
      </p>
    </div>
  );
}

const STROKE_SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M8 13.5l2.5 2.5L16 9.5" /></svg>`;

function StrokeDemo() {
  const [stroke, setStroke] = useState(2);
  const [size, setSize] = useState(72);
  const rendered = useMemo(() => renderSvg(STROKE_SAMPLE, { strokeWidth: stroke }), [stroke]);

  return (
    <div className="demo-card">
      <div className="demo-stage">
        <div
          className="demo-icon-stage"
          style={{ width: size, height: size, color: "#34c759" }}
          dangerouslySetInnerHTML={{ __html: rendered }}
        />
      </div>
      <div className="demo-controls">
        <div className="demo-control-row">
          <span className="demo-control-label">Stroke</span>
          <input
            type="range"
            min={1}
            max={5}
            step={0.5}
            value={stroke}
            aria-label="Stroke width"
            onChange={(event) => setStroke(Number(event.target.value))}
          />
          <span className="demo-value">{stroke}px</span>
        </div>
        <div className="demo-control-row">
          <span className="demo-control-label">Size</span>
          <input
            type="range"
            min={40}
            max={140}
            value={size}
            aria-label="Icon size"
            onChange={(event) => setSize(Number(event.target.value))}
          />
          <span className="demo-value">{size}px</span>
        </div>
      </div>
      <p className="demo-caption">Auto keeps each set&rsquo;s authored stroke; the sliders override it live.</p>
    </div>
  );
}

const EXPORT_SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3.4.9-4.5 2.4A5.4 5.4 0 0 0 7.5 3 5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z" /></svg>`;

function ExportDemo({ onToast }: { onToast: (message: string) => void }) {
  const color = "#34c759";
  const rendered = useMemo(() => renderSvg(EXPORT_SAMPLE, { primary: color }), []);
  const jsx = useMemo(() => toJsx(rendered), [rendered]);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(label);
    } catch {
      onToast("Could not access the clipboard");
    }
  };

  const downloadSvg = () => {
    const url = URL.createObjectURL(new Blob([rendered], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "heart.svg";
    link.click();
    URL.revokeObjectURL(url);
    onToast("SVG downloaded");
  };

  const downloadPng = () => {
    const svgText = materializeSvg(rendered, color);
    const box = /viewBox="([\d.\s-]+)"/.exec(svgText)?.[1]?.trim().split(/\s+/).map(Number);
    const ratio = box && box.length === 4 && box[2] > 0 ? box[3] / box[2] : 1;
    const width = 512;
    const height = Math.max(1, Math.round(width * ratio));
    const sized = svgText.replace(/<svg\b/, `<svg width="${width}" height="${height}"`);
    const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0, width, height);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "heart.png";
        link.click();
        URL.revokeObjectURL(link.href);
        onToast("PNG downloaded");
      }, "image/png");
      URL.revokeObjectURL(url);
    };
    image.src = url;
  };

  return (
    <div className="demo-card">
      <div className="demo-stage">
        <div
          className="demo-icon-stage"
          style={{ width: 90, height: 90 }}
          dangerouslySetInnerHTML={{ __html: rendered }}
        />
      </div>
      <div className="demo-actions">
        <button className="button primary" onClick={() => copy(rendered, "SVG copied")}>
          Copy SVG
        </button>
        <button className="button" onClick={() => copy(jsx, "JSX copied")}>
          Copy JSX
        </button>
        <button className="button" onClick={downloadSvg}>
          Download SVG
        </button>
        <button className="button" onClick={downloadPng}>
          Download PNG
        </button>
      </div>
      <p className="demo-caption">
        Exports keep the colour you picked. <span className="coming-soon-inline">Bulk download (zip) - coming soon</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Layout helpers                                                            */
/* ------------------------------------------------------------------------- */

function Feature({
  kicker,
  title,
  text,
  points,
  demo,
  flip,
}: {
  kicker: string;
  title: string;
  text: string;
  points?: string[];
  demo: React.ReactNode;
  flip?: boolean;
}) {
  return (
    <div className={`feature${flip ? " flip" : ""}`}>
      <div className="feature-copy">
        <p className="feature-kicker">{kicker}</p>
        <h3>{title}</h3>
        <p>{text}</p>
        {points && (
          <div className="feature-list">
            {points.map((point) => (
              <span key={point}>{point}</span>
            ))}
          </div>
        )}
      </div>
      <div className="feature-demo">{demo}</div>
    </div>
  );
}

const FAQ = [
  {
    q: "Is Iconbox really free?",
    a: "Yes. The catalog is free to browse and every icon in it comes from an openly licensed package. No account, no trial, no paid tier.",
  },
  {
    q: "Can I use the icons commercially?",
    a: "That depends on each set's license, not on Iconbox. Most sets are MIT, ISC or Apache-2.0, which allow commercial use; some ask for attribution. The license is shown on every icon and in the catalog footer.",
  },
  {
    q: "Do I have to install anything to use the site?",
    a: "No. Browsing, searching, recolouring and exporting all run in your browser. Installing only matters when you want the icons inside a project - see the Install guide.",
  },
  {
    q: "How do I get an icon into my app?",
    a: "Open any icon, pick its colours, then copy the SVG or JSX, or download it as SVG/PNG. The Install page has framework-specific snippets for React, React Native, Vue, Svelte, Angular and Flutter.",
  },
  {
    q: "Can I self-host Iconbox?",
    a: "Yes. The site is a static Next.js export: clone the repository, run npm install and npm run compile:icons, then npm run build. The output can be served from any static host.",
  },
  {
    q: "Is there a bulk download?",
    a: "Not yet - a zip of a whole selection is planned. Today you can download icons one at a time as SVG or PNG, or copy them as SVG/JSX.",
  },
  {
    q: "Is there an MCP server or Figma plugin?",
    a: "The Figma plugin is a free download on the Install page - import its manifest in the Figma desktop app. An MCP server is planned but not shipped. Right now you can also paste SVGs straight into Figma and point tools at the public manifest.json.",
  },
];

export default function FeaturesContent({ totals }: { totals: { icons: number; sets: number } }) {
  const [selected, setSelected] = useState<IconEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const open = (icon: IconEntry) => setSelected(icon);

  return (
    <>
      <section className="hero page-hero">
        <div className="hero-inner">
          <p className="t-subhead">Features</p>
          <h1 className="hero-title">Every tool you need to use an icon.</h1>
          <p className="hero-sub">
            {totals.icons > 0 ? `${numberFormat.format(totals.icons)} icons from ${totals.sets} open-source sets - ` : ""}
            search, filter, recolour, preview and export without leaving the page. Everything is free.
          </p>
          <div className="hero-actions">
            <a className="button primary" href={`${basePath}/`}>
              Browse icons
            </a>
            <a className="button" href={`${basePath}/install/`}>
              Install
            </a>
          </div>
        </div>
      </section>

      <section className="page-section">
        <Feature
          kicker="Search"
          title="Find it by meaning, not just by name."
          text="One search box covers names, categories, synonyms and every library. It expands your words through a synonym map, tolerates typos and ranks exact names first."
          points={["Semantic synonyms", "Typo tolerance", "Multi-word queries", "Ranked results"]}
          demo={<SearchDemo onOpen={open} />}
        />

        <Feature
          kicker="Categories"
          title="Filter the whole catalog down to what you need."
          text="Every icon is sorted into categories from its name, keywords and metadata - never its file name alone - and can live in several at once. Combine with a library filter when you know where an icon comes from."
          points={["31 categories", "Multi-category", "Subcategories", "Library filter"]}
          demo={<CategoryDemo onOpen={open} />}
          flip
        />

        <Feature
          kicker="Styles"
          title="Outline, filled, duotone, coloured, plain."
          text="Iconbox reads each icon's variant and name to bucket it by style, so you can switch between line, solid, two-tone and full-colour sets without hunting through libraries."
          points={["Outline", "Filled", "Duotone", "Colored", "Plain"]}
          demo={<StyleDemo />}
        />

        <Feature
          kicker="Colour"
          title="Advanced colour, down to the layer."
          text="Monotone icons take one colour. Duotone icons get independent primary and secondary colours, secondary opacity and a swap. Multicolour icons expose every detected colour for individual editing - and Original always brings the authored palette back."
          points={["Primary + secondary", "Secondary opacity", "Swap layers", "Original colours"]}
          demo={<ColorDemo />}
          flip
        />

        <Feature
          kicker="Stroke, size & corners"
          title="Tune the weight until it sits right."
          text="Override stroke width across the grid (or keep each set's authored weight), preview from 16 to 160px, and filter rounded against sharp corner languages."
          points={["Auto or 1-5px", "16-160px preview", "Rounded / sharp"]}
          demo={<StrokeDemo />}
        />

        <Feature
          kicker="Export"
          title="Copy or download, in the format you need."
          text="Every export keeps the colours you chose. Copy SVG or JSX straight into code, or download SVG and PNG at 512px wide - and the preview you see is the file you get."
          points={["SVG", "JSX", "PNG", "Copy or download"]}
          demo={<ExportDemo onToast={setToast} />}
          flip
        />
      </section>

      <section className="page-section">
        <div className="section-head">
          <p className="t-subhead">Developer integrations</p>
          <h2 className="section-title">Built to be plugged in.</h2>
          <p className="section-sub">
            No SDK, no key. Every icon is a static file and the catalog is one JSON manifest.
          </p>
        </div>
        <div className="card-grid">
          <a className="card" href={`${basePath}/install/#svg`}>
            <div className="card-top">
              <UiIcon name="grid" size={15} />
              <h3>CDN &amp; SVG</h3>
            </div>
            <p>Hotlink any icon from the GitHub Pages CDN, or inline the SVG and let it inherit currentColor.</p>
          </a>
          <a className="card" href={`${basePath}/install/#api`}>
            <div className="card-top">
              <UiIcon name="sliders" size={15} />
              <h3>JSON manifest</h3>
            </div>
            <p>One request returns every set, category and icon id - enough to build your own browser.</p>
          </a>
          <a className="card" href={`${basePath}/install/#react`}>
            <div className="card-top">
              <UiIcon name="copy" size={15} />
              <h3>Framework guides</h3>
            </div>
            <p>Copy-paste snippets for React, React Native, Vue, Svelte, Angular and Flutter.</p>
          </a>
        </div>
      </section>

      <section className="page-section">
        <div className="section-head">
          <p className="t-subhead">In practice</p>
          <h2 className="section-title">Where people use it.</h2>
        </div>
        <div className="card-grid">
          <div className="card">
            <h3>Product interfaces</h3>
            <p>Consistent toolbars, menus and empty states from one catalog instead of five different icon packages.</p>
          </div>
          <div className="card">
            <h3>Dashboards &amp; data</h3>
            <p>Status, finance and device glyphs that can all be recoloured to match a chart palette.</p>
          </div>
          <div className="card">
            <h3>Mobile apps</h3>
            <p>Export once as SVG, then load it from the CDN or bundle it with react-native-svg or flutter_svg.</p>
          </div>
          <div className="card">
            <h3>Brand &amp; marketing</h3>
            <p>Full-colour brand marks sit next to neutral UI icons, all with their licenses and attribution intact.</p>
          </div>
        </div>
      </section>

      <section className="page-section" id="faq">
        <div className="section-head">
          <p className="t-subhead">FAQ</p>
          <h2 className="section-title">Questions, answered.</h2>
        </div>
        <div className="faq">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p className="faq-body">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="free-band">
        <h2>Every icon. Every feature. Free.</h2>
        <p>No account, no trial, no watermark. Open-source icons under their own licenses.</p>
        <div className="hero-actions">
          <a className="button primary" href={`${basePath}/`}>
            Browse the catalog
          </a>
        </div>
      </section>

      {selected && (
        <IconDetail
          icon={selected}
          set={DEMO_SET_BY_ID.get(selected.set)}
          peers={[selected]}
          setsById={DEMO_SET_BY_ID}
          categories={selected.categories.map(categoryLabel)}
          strokeWidth={null}
          primary="#34c759"
          secondary={null}
          secondaryOpacity={null}
          originalMode={false}
          onSelect={setSelected}
          onClose={() => setSelected(null)}
          onToast={setToast}
        />
      )}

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
