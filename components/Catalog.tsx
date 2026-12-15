"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { basePath } from "@/lib/basePath";
import { buildIndex, deriveIcons, fuzzySearch, searchIcons } from "@/lib/search";
import type { IconEntry, IconSet, Manifest } from "@/lib/types";
import IconDetail from "./IconDetail";
import IconTile from "./IconTile";
import ColorPopover from "./ColorPicker";
import UiIcon from "./UiIcon";

const PAGE = 144;
const numberFormat = new Intl.NumberFormat("en");
const SIZES = [20, 24, 28, 32, 40, 48];
const STROKE_WIDTHS = [1, 1.25, 1.5, 1.75, 2];

const STYLE_OPTIONS = [
  { id: "outline", label: "Outline" },
  { id: "filled", label: "Filled" },
  { id: "duotone", label: "Duotone" },
  { id: "colored", label: "Colored" },
  { id: "plain", label: "Plain" },
] as const;

/** Corner language: rounded is the default, sharp is an explicit variant. */
const CORNER_OPTIONS = [
  { id: "rounded", label: "Rounded" },
  { id: "sharp", label: "Sharp" },
] as const;

type CornerId = (typeof CORNER_OPTIONS)[number]["id"];

/** Brand sets ship a glyph and a glyph-plus-wordmark version; pick which. */
const ICON_FORMS = [
  { id: "all", short: "All", label: "All icons" },
  { id: "icon", short: "Icon", label: "Original icon" },
  { id: "wordmark", short: "Wordmark", label: "Original icon with wordmark" },
] as const;

type IconFormId = (typeof ICON_FORMS)[number]["id"];

type StyleId = (typeof STYLE_OPTIONS)[number]["id"];

/** Which style bucket an icon falls in; Colored is read from its metadata. */
function styleOf(icon: IconEntry): StyleId {
  const v = `${icon.variant} ${icon.name}`.toLowerCase();
  const has = (word: string) => new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(v);
  // A duotone icon stays duotone even when it paints two real colours.
  if (has("duotone") || has("twotone") || has("two-tone")) return "duotone";
  if (icon.categories.includes("colored")) return "colored";
  if (has("fill") || has("filled") || has("solid") || has("bold")) return "filled";
  // Unstyled sets are line-drawn by default, so they count as outline.
  if (!icon.variant || has("outline") || has("outlined") || has("regular") || has("line") || has("light") || has("thin") || has("stroke")) return "outline";
  return "plain";
}

function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("iconbox:theme", next);
    } catch {}
    setTheme(next);
  };

  return (
    <button className="icon-button" onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} appearance`}>
      <UiIcon name={theme === "dark" ? "moon" : "sunMax"} />
    </button>
  );
}

/** The little style previews in the style menu; Duotone is the stacked pair. */
function StyleGlyph({ id }: { id: StyleId }) {
  if (id === "colored") return <span className="style-glyph style-glyph-colored" aria-hidden="true" />;
  return (
    <span className="style-glyph" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24">
        {id === "duotone" ? (
          <>
            <rect x="10" y="10" width="11" height="11" rx="3" fill="currentColor" opacity="0.25" />
            <rect x="3" y="3" width="12.5" height="12.5" rx="3.5" fill="currentColor" />
          </>
        ) : id === "filled" ? (
          <rect x="4" y="4" width="16" height="16" rx="4" fill="currentColor" />
        ) : id === "outline" ? (
          <rect x="4.75" y="4.75" width="14.5" height="14.5" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
        ) : (
          <rect x="4.75" y="4.75" width="14.5" height="14.5" rx="4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.5 2.5" />
        )}
      </svg>
    </span>
  );
}

export default function Catalog({ sets, totals, ready }: { sets: IconSet[]; totals: { icons: number; sets: number }; ready: boolean }) {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [query, setQuery] = useState("");
  const [activeSet, setActiveSet] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeStyle, setActiveStyle] = useState<StyleId>("outline");
  const [corner, setCorner] = useState<CornerId>("rounded");
  const [strokeWidth, setStrokeWidth] = useState<number | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [selected, setSelected] = useState<IconEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [gridSize, setGridSize] = useState(28);
  const [iconForm, setIconForm] = useState<IconFormId>("all");
  const [primary, setPrimary] = useState<string | null>(null);
  const [secondary, setSecondary] = useState<string | null>(null);
  const [secondaryOpacity, setSecondaryOpacity] = useState<number | null>(null);
  const [originalMode, setOriginalMode] = useState(false);
  const [openMenu, setOpenMenu] = useState<"style" | "corner" | "stroke" | "size" | "form" | "color" | null>(null);
  const [navMenu, setNavMenu] = useState<"sets" | "categories" | null>(null);
  const [compactSearch, setCompactSearch] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const compactInputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLFormElement>(null);
  const searchAnchorRef = useRef<HTMLFormElement | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  // The manifest holds every icon plus the taxonomy and synonym map; fetch once.
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    fetch(`${basePath}/manifest.json`)
      .then((res) => res.json())
      .then((data: Manifest) => {
        if (alive) setManifest(data);
      })
      .catch(() => {
        if (alive) setManifest({ generatedAt: "", totals: { icons: 0, sets: 0 }, categories: [], synonyms: {}, sets: [], icons: [] });
      });
    return () => {
      alive = false;
    };
  }, [ready]);

  const setById = useMemo(() => new Map(sets.map((set) => [set.id, set])), [sets]);
  const categoriesById = useMemo(() => new Map((manifest?.categories ?? []).map((category) => [category.id, category])), [manifest]);

  const icons = useMemo(() => (manifest ? deriveIcons(manifest.icons, manifest.categories) : null), [manifest]);

  const index = useMemo(
    () => (icons && manifest ? buildIndex(icons, categoriesById, setById) : null),
    [icons, manifest, categoriesById, setById],
  );

  // The unified system: one entry per icon name, gathering every set/style.
  const byName = useMemo(() => {
    const map = new Map<string, IconEntry[]>();
    for (const icon of icons ?? []) {
      const list = map.get(icon.name);
      if (list) list.push(icon);
      else map.set(icon.name, [icon]);
    }
    return map;
  }, [icons]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const icon of icons ?? []) for (const id of icon.categories) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
  }, [icons]);

  const topCategories = useMemo(
    () =>
      (manifest?.categories ?? []).filter(
        // Colored is offered as a style, not a category.
        (category) => !category.parent && category.id !== "colored" && (categoryCounts.get(category.id) ?? 0) > 0,
      ),
    [manifest, categoryCounts],
  );

  const deferredQuery = useDeferredValue(query);

  // One colour configuration shared by the grid, the preview and the exports.
  const colorOptions = useMemo(
    () => ({ mode: originalMode ? ("original" as const) : ("auto" as const), primary, secondary, secondaryOpacity, strokeWidth }),
    [originalMode, primary, secondary, secondaryOpacity, strokeWidth],
  );

  // Search first (semantic expansion, ranked), then the filters.
  const searched = useMemo(() => {
    if (!index || !icons || !manifest) return null;
    if (!deferredQuery.trim()) return icons;
    const exact = searchIcons(index, deferredQuery, manifest.synonyms);
    return exact.length > 0 ? exact : fuzzySearch(index, deferredQuery);
  }, [index, icons, manifest, deferredQuery]);

  const filtered = useMemo(() => {
    if (!searched) return null;
    return searched.filter((icon) => {
      const hasWordmark = /wordmark/i.test(`${icon.variant} ${icon.name}`);
      const isSharp = /sharp/i.test(`${icon.variant} ${icon.name}`);
      return (
        (!activeSet || icon.set === activeSet) &&
        (!activeCategory ||
          icon.categories.some((id) => id === activeCategory || categoriesById.get(id)?.parent === activeCategory)) &&
        styleOf(icon) === activeStyle &&
        (corner === "rounded" ? !isSharp : isSharp) &&
        (iconForm === "all" || (iconForm === "wordmark" ? hasWordmark : !hasWordmark))
      );
    });
  }, [searched, activeSet, activeCategory, activeStyle, corner, iconForm, categoriesById]);

  useEffect(() => {
    setVisible(PAGE);
  }, [deferredQuery, activeSet, activeCategory, activeStyle, corner, iconForm]);

  const loadMore = useCallback(() => setVisible((count) => count + PAGE), []);

  useEffect(() => {
    const element = sentinelRef.current;
    if (!element || !filtered || visible >= filtered.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "800px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [filtered, visible, loadMore]);

  // Once the hero search scrolls under the top bar, a compact copy takes its
  // place there so search is always one glance away.
  useEffect(() => {
    const element = searchAnchorRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Only when it has scrolled out above the bar - not while it is
        // still below the fold during the first render.
        setCompactSearch(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { rootMargin: "-68px 0px 0px 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        (compactSearch ? compactInputRef : inputRef).current?.focus();
      }
      if (event.key === "Escape") {
        setOpenMenu(null);
        setNavMenu(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compactSearch]);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (event: PointerEvent) => {
      if (!controlsRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [openMenu]);

  useEffect(() => {
    if (!navMenu) return;
    const onDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setNavMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [navMenu]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  const shown = filtered?.slice(0, visible) ?? null;
  const activeSetInfo = activeSet ? setById.get(activeSet) : undefined;
  const activeCategoryInfo = activeCategory ? categoriesById.get(activeCategory) : undefined;
  const activeStyleInfo = STYLE_OPTIONS.find((option) => option.id === activeStyle);
  const activeFormInfo = ICON_FORMS.find((option) => option.id === iconForm);

  return (
    <div className="app">
      <header className="site-nav">
        <a className="brand" href="#top">
          <img className="brand-mark" src={`${basePath}/brand-mark.png`} alt="" width={22} height={22} />
          <span className="brand-name">Iconbox</span>
        </a>
        <div className="site-actions">
          {compactSearch && (
            <div className="nav-search">
              <UiIcon name="search" size={13} strokeWidth={2.2} />
              <input
                ref={compactInputRef}
                type="search"
                placeholder="Search"
                aria-label="Search icons"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                spellCheck={false}
                autoComplete="off"
              />
              {query && (
                <button type="button" className="clear" aria-label="Clear search" onClick={() => setQuery("")}>
                  <UiIcon name="xmarkCircleFill" size={14} />
                </button>
              )}
            </div>
          )}
          <div className="nav-menus" ref={navRef}>
            <div className="nav-menu-wrap">
              <button className="nav-more" aria-haspopup="listbox" aria-expanded={navMenu === "categories"} onClick={() => setNavMenu(navMenu === "categories" ? null : "categories")}>
                {activeCategoryInfo?.label ?? "Categories"}
                <UiIcon name="chevron" size={9} strokeWidth={2.8} />
              </button>
              {navMenu === "categories" && (
                <div className="menu nav-menu" role="listbox" aria-label="Categories">
                  <div className="menu-head">Categories</div>
                  <button
                    className="menu-item"
                    role="option"
                    aria-selected={activeCategory === null}
                    onClick={() => {
                      setActiveCategory(null);
                      setNavMenu(null);
                    }}
                  >
                    <span className="menu-item-set">All categories</span>
                    <span className="menu-item-license">{numberFormat.format(totals.icons)}</span>
                  </button>
                  {topCategories.map((category) => (
                    <button
                      key={category.id}
                      className="menu-item"
                      role="option"
                      aria-selected={activeCategory === category.id}
                      onClick={() => {
                        setActiveCategory(category.id);
                        setNavMenu(null);
                      }}
                    >
                      <span className="menu-item-set">{category.label}</span>
                      <span className="menu-item-license">{numberFormat.format(categoryCounts.get(category.id) ?? 0)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="nav-menu-wrap">
              <button className="nav-more" aria-haspopup="listbox" aria-expanded={navMenu === "sets"} onClick={() => setNavMenu(navMenu === "sets" ? null : "sets")}>
                More
                <UiIcon name="chevron" size={9} strokeWidth={2.8} />
              </button>
              {navMenu === "sets" && (
                <div className="menu nav-menu" role="listbox" aria-label="Icon sets">
                  <div className="menu-head">Icon sets</div>
                  <button
                    className="menu-item"
                    role="option"
                    aria-selected={activeSet === null}
                    onClick={() => {
                      setActiveSet(null);
                      setNavMenu(null);
                    }}
                  >
                    <span className="menu-item-set">All sets</span>
                    <span className="menu-item-license">{numberFormat.format(totals.icons)}</span>
                  </button>
                  {sets.map((set) => (
                    <button
                      key={set.id}
                      className="menu-item"
                      role="option"
                      aria-selected={activeSet === set.id}
                      onClick={() => {
                        setActiveSet(set.id);
                        setNavMenu(null);
                      }}
                    >
                      <span className="menu-item-set">{set.label}</span>
                      <span className="menu-item-license">{numberFormat.format(set.count)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <a className="icon-button" href="https://github.com/DeepanshuK2002/iconbox" target="_blank" rel="noreferrer" aria-label="Iconbox on GitHub">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-inner">
            <h1 className="hero-title">
              Browse {numberFormat.format(totals.icons)} icons.
              <br />
              Find the right one.
              <br />
              Make it yours.
            </h1>
            <p className="hero-sub">
              Search every open-source set by name, category or meaning, then filter by library and style.
            </p>

            <form
              className="commandbar"
              role="search"
              ref={(element) => {
                controlsRef.current = element;
                searchAnchorRef.current = element;
              }}
              onSubmit={(event) => event.preventDefault()}
            >
              <div className="command-field">
                <UiIcon name="search" size={15} strokeWidth={2.2} />
                <input
                  ref={inputRef}
                  type="search"
                  placeholder="Search icons, categories, meanings"
                  aria-label="Search icons"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                />
                {query ? (
                  <button type="button" className="command-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                    <UiIcon name="xmarkCircleFill" size={16} />
                  </button>
                ) : (
                  <kbd>Ctrl K</kbd>
                )}
              </div>

              <span className="command-sep" />

              <div className="command-control">
                <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "style"} onClick={() => setOpenMenu(openMenu === "style" ? null : "style")}>
                  <span className="command-value">{activeStyleInfo?.label}</span>
                  <UiIcon name="chevron" size={10} className="chevron" />
                </button>
                {openMenu === "style" && (
                  <div className="menu command-menu narrow" role="listbox" aria-label="Icon style">
                    <div className="menu-head">Filter by style</div>
                    {STYLE_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        className="menu-item"
                        role="option"
                        aria-selected={activeStyle === option.id}
                        onClick={() => {
                          setActiveStyle(option.id);
                          setOpenMenu(null);
                        }}
                      >
                        <StyleGlyph id={option.id} />
                        <span className="menu-item-set">{option.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {activeStyle !== "colored" && (
                <>
                  <span className="command-sep" />

                  <div className="command-control">
                    <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "corner"} onClick={() => setOpenMenu(openMenu === "corner" ? null : "corner")}>
                      <span className="command-value">{corner === "rounded" ? "Rounded" : "Sharp"}</span>
                      <UiIcon name="chevron" size={10} className="chevron" />
                    </button>
                    {openMenu === "corner" && (
                      <div className="menu command-menu narrow" role="listbox" aria-label="Corner style">
                        <div className="menu-head">Corners</div>
                        {CORNER_OPTIONS.map((option) => (
                          <button
                            key={option.id}
                            className="menu-item"
                            role="option"
                            aria-selected={corner === option.id}
                            onClick={() => {
                              setCorner(option.id);
                              setOpenMenu(null);
                            }}
                          >
                            <span className={`corner-glyph ${option.id}`} aria-hidden="true" />
                            <span className="menu-item-set">{option.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              <span className="command-sep" />

              <div className="command-control">
                <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "stroke"} onClick={() => setOpenMenu(openMenu === "stroke" ? null : "stroke")}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth ?? 1.5} strokeLinecap="round" aria-hidden="true">
                    <path d="M3 12h18" />
                  </svg>
                  <span className="command-value">{strokeWidth === null ? "Auto" : `${strokeWidth}px`}</span>
                  <UiIcon name="chevron" size={10} className="chevron" />
                </button>
                {openMenu === "stroke" && (
                  <div className="menu command-menu narrow" role="listbox" aria-label="Stroke width">
                    <div className="menu-head">Stroke width</div>
                    <button className="menu-item" role="option" aria-selected={strokeWidth === null} onClick={() => { setStrokeWidth(null); setOpenMenu(null); }}>
                      <span className="stroke-line" style={{ height: 1.5, opacity: 0.4 }} />
                      <span className="menu-item-set">Auto (as authored)</span>
                    </button>
                    {STROKE_WIDTHS.map((width) => (
                      <button
                        key={width}
                        className="menu-item"
                        role="option"
                        aria-selected={strokeWidth === width}
                        onClick={() => {
                          setStrokeWidth(width);
                          setOpenMenu(null);
                        }}
                      >
                        <span className="stroke-line" style={{ height: width }} />
                        <span className="menu-item-set">{width}px</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <span className="command-sep" />

              <div className="command-control">
                <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "size"} onClick={() => setOpenMenu(openMenu === "size" ? null : "size")}>
                  <UiIcon name="resize" size={13} strokeWidth={1.8} />
                  <span className="command-value">{gridSize}px</span>
                  <UiIcon name="chevron" size={10} className="chevron" />
                </button>
                {openMenu === "size" && (
                  <div className="menu command-menu narrow" role="listbox" aria-label="Preview size">
                    <div className="menu-head">Preview size</div>
                    {SIZES.map((size) => (
                      <button key={size} className="menu-item" role="option" aria-selected={gridSize === size} onClick={() => { setGridSize(size); setOpenMenu(null); }}>
                        <span className="menu-item-set">{size}px</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {activeStyle === "colored" && (
                <>
                  <span className="command-sep" />

                  <div className="command-control">
                    <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "form"} onClick={() => setOpenMenu(openMenu === "form" ? null : "form")}>
                      <span className="command-value">{activeFormInfo?.short}</span>
                      <UiIcon name="chevron" size={10} className="chevron" />
                    </button>
                    {openMenu === "form" && (
                      <div className="menu command-menu narrow" role="listbox" aria-label="Icon form">
                        <div className="menu-head">Icon form</div>
                        {ICON_FORMS.map((option) => (
                          <button
                            key={option.id}
                            className="menu-item"
                            role="option"
                            aria-selected={iconForm === option.id}
                            onClick={() => {
                              setIconForm(option.id);
                              setOpenMenu(null);
                            }}
                          >
                            <span className="menu-item-set">{option.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeStyle !== "colored" && (
                <>
                  <span className="command-sep" />

                  <div className="command-control">
                    <button
                      type="button"
                      className="swatch-stack"
                      aria-label="Colour"
                      aria-haspopup="dialog"
                      aria-expanded={openMenu === "color"}
                      onClick={() => setOpenMenu(openMenu === "color" ? null : "color")}
                    >
                      <span className="swatch compact back" style={{ background: secondary ?? primary ?? "color-mix(in srgb, var(--systemPrimary) 25%, transparent)" }} />
                      <span className="swatch compact front" style={{ background: primary ?? "var(--systemPrimary)" }} />
                    </button>
                    {openMenu === "color" && (
                      <ColorPopover
                        duotone
                        line={primary}
                        fill={secondary}
                        onChangeLine={setPrimary}
                        onChangeFill={setSecondary}
                        secondaryOpacity={secondaryOpacity}
                        onSecondaryOpacity={setSecondaryOpacity}
                        onSwap={() => {
                          setPrimary(secondary);
                          setSecondary(primary);
                        }}
                        original={originalMode}
                        onToggleOriginal={() => setOriginalMode((value) => !value)}
                        onClose={() => setOpenMenu(null)}
                      />
                    )}
                  </div>
                </>
              )}
            </form>
          </div>
        </section>

        <section className="catalog" id="icons">
          <div className="catalog-meta">
            {filtered ? (
              <>
                <span className="catalog-count">{numberFormat.format(filtered.length)} icons</span>
                {activeCategoryInfo && (
                  <button className="chip" onClick={() => setActiveCategory(null)} title="Clear the category filter">
                    {activeCategoryInfo.label}
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                )}
                {activeSetInfo && (
                  <button className="chip" onClick={() => setActiveSet(null)} title="Clear the set filter">
                    {activeSetInfo.label}
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                )}
                {query && <span className="text-tertiary">matching &ldquo;{query}&rdquo;</span>}
              </>
            ) : ready ? (
              <span>Loading the catalog&hellip;</span>
            ) : (
              <span>Catalog not compiled yet</span>
            )}
          </div>

          {shown && shown.length > 0 && (
            <>
              <div className="grid" style={{ "--glyph-size": `${gridSize}px` } as React.CSSProperties}>
                {shown.map((icon) => (
                  <IconTile
                    key={icon.id}
                    icon={icon}
                    glyphSize={gridSize}
                    colorOptions={colorOptions}
                    unified={(byName.get(icon.name)?.length ?? 0) > 1}
                    onOpen={() => setSelected(icon)}
                  />
                ))}
              </div>
              <div ref={sentinelRef} />
              {visible < (filtered?.length ?? 0) && (
                <div className="load-more">
                  <button onClick={loadMore}>Load more</button>
                </div>
              )}
            </>
          )}

          {!filtered && ready && (
            <div className="grid" aria-hidden="true">
              {Array.from({ length: 48 }, (_, i) => (
                <div key={i} className="skeleton skeleton-tile" />
              ))}
            </div>
          )}

          {!ready && (
            <div className="empty">
              <p className="t-title2">The catalog hasn&rsquo;t been compiled yet</p>
              <p>
                Run <code>npm run compile:icons</code> to download the open-source sets, then reload.
              </p>
            </div>
          )}

          {ready && filtered && filtered.length === 0 && (
            <div className="empty">
              <p className="t-title2">No icons match</p>
              <p>
                Nothing matches {query ? <>&ldquo;{query}&rdquo;</> : "these filters"}
                {activeCategoryInfo ? ` in ${activeCategoryInfo.label}` : ""}
                {activeSetInfo ? ` from ${activeSetInfo.label}` : ""}.
              </p>
              <button
                className="button"
                onClick={() => {
                  setQuery("");
                  setActiveSet(null);
                  setActiveCategory(null);
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="attribution">
        <h2>Attribution</h2>
        <ul className="set-list">
          {sets.map((set) => (
            <li key={set.id}>
              {set.source ? (
                <a href={set.source} target="_blank" rel="noreferrer">
                  {set.label}
                </a>
              ) : (
                <span>{set.label}</span>
              )}
              <span className="license">{set.license}</span>
            </li>
          ))}
        </ul>
        <p className="fine">
          Every icon is compiled from an openly licensed package and keeps its set&rsquo;s license and attribution. Paid and proprietary sets are
          rejected at compile time, so nothing here is ever behind a price tag.
        </p>
      </footer>

      {selected && (
        <IconDetail
          icon={selected}
          set={setById.get(selected.set)}
          peers={byName.get(selected.name) ?? [selected]}
          setsById={setById}
          categories={selected.categories.map((id) => categoriesById.get(id)?.label ?? id)}
          strokeWidth={strokeWidth}
          primary={primary}
          secondary={secondary}
          secondaryOpacity={secondaryOpacity}
          originalMode={originalMode}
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
    </div>
  );
}
