"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { basePath } from "@/lib/basePath";
import { buildIndex, deriveIcons, fuzzySearch, searchIcons } from "@/lib/search";
import type { Category, IconEntry, IconSet, Manifest } from "@/lib/types";
import IconDetail from "./IconDetail";
import UiIcon from "./UiIcon";

const PAGE = 144;
const numberFormat = new Intl.NumberFormat("en");
const SIZES = [20, 24, 28, 32, 40, 48];
const GRID_COLORS = ["#34c759", "#0a84ff", "#ff453a", "#ff9f0a", "#bf5af2", "#ffffff"];

const STYLE_OPTIONS = [
  { id: "all", label: "All styles" },
  { id: "outline", label: "Outline" },
  { id: "filled", label: "Filled" },
  { id: "duotone", label: "Duotone" },
  { id: "plain", label: "Plain" },
] as const;

type StyleId = (typeof STYLE_OPTIONS)[number]["id"];

function styleBucket(variant: string): Exclude<StyleId, "all"> | "other" {
  const v = variant.toLowerCase();
  if (/duotone|two-?tone/.test(v)) return "duotone";
  if (/fill|solid|bold/.test(v)) return "filled";
  if (/outline|regular|line|light|thin|stroke/.test(v)) return "outline";
  return v ? "other" : "plain";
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

export default function Catalog({ sets, totals, ready }: { sets: IconSet[]; totals: { icons: number; sets: number }; ready: boolean }) {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [query, setQuery] = useState("");
  const [activeSet, setActiveSet] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeStyle, setActiveStyle] = useState<StyleId>("all");
  const [visible, setVisible] = useState(PAGE);
  const [selected, setSelected] = useState<IconEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [gridSize, setGridSize] = useState(28);
  const [gridColor, setGridColor] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<"category" | "style" | "size" | null>(null);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLFormElement>(null);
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
    () => (manifest?.categories ?? []).filter((category) => !category.parent && (categoryCounts.get(category.id) ?? 0) > 0),
    [manifest, categoryCounts],
  );

  const deferredQuery = useDeferredValue(query);

  // Search first (semantic expansion, ranked), then the filters.
  const searched = useMemo(() => {
    if (!index || !icons || !manifest) return null;
    if (!deferredQuery.trim()) return icons;
    const exact = searchIcons(index, deferredQuery, manifest.synonyms);
    return exact.length > 0 ? exact : fuzzySearch(index, deferredQuery);
  }, [index, icons, manifest, deferredQuery]);

  const filtered = useMemo(() => {
    if (!searched) return null;
    return searched.filter(
      (icon) =>
        (!activeSet || icon.set === activeSet) &&
        (!activeCategory || icon.categories.some((id) => id === activeCategory || categoriesById.get(id)?.parent === activeCategory)) &&
        (activeStyle === "all" || styleBucket(icon.variant) === activeStyle),
    );
  }, [searched, activeSet, activeCategory, activeStyle, categoriesById]);

  useEffect(() => {
    setVisible(PAGE);
  }, [deferredQuery, activeSet, activeCategory, activeStyle]);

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

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape") {
        setOpenMenu(null);
        setNavMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (event: PointerEvent) => {
      if (!controlsRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [openMenu]);

  useEffect(() => {
    if (!navMenuOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setNavMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [navMenuOpen]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  const shown = filtered?.slice(0, visible) ?? null;
  const activeSetInfo = activeSet ? setById.get(activeSet) : undefined;
  const activeCategoryInfo = activeCategory ? categoriesById.get(activeCategory) : undefined;
  const activeStyleInfo = STYLE_OPTIONS.find((option) => option.id === activeStyle);

  return (
    <div className="app">
      <header className="site-nav">
        <a className="brand" href="#top">
          <span className="brand-name">Iconbox</span>
        </a>
        <nav className="site-links" aria-label="Primary">
          <a href="#icons" className="active">
            Icons
          </a>
          <div className="nav-menu-wrap" ref={navRef}>
            <button className="nav-more" aria-haspopup="listbox" aria-expanded={navMenuOpen} onClick={() => setNavMenuOpen((open) => !open)}>
              More
              <UiIcon name="chevron" size={9} strokeWidth={2.8} />
            </button>
            {navMenuOpen && (
              <div className="menu nav-menu" role="listbox" aria-label="Icon sets">
                <div className="menu-head">Icon sets</div>
                <button
                  className="menu-item"
                  role="option"
                  aria-selected={activeSet === null}
                  onClick={() => {
                    setActiveSet(null);
                    setNavMenuOpen(false);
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
                      setNavMenuOpen(false);
                    }}
                  >
                    <span className="menu-item-set">{set.label}</span>
                    <span className="menu-item-license">{numberFormat.format(set.count)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>
        <div className="site-actions">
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

            <form className="commandbar" role="search" ref={controlsRef} onSubmit={(event) => event.preventDefault()}>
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
                <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "category"} onClick={() => setOpenMenu(openMenu === "category" ? null : "category")}>
                  <UiIcon name="grid" size={13} strokeWidth={1.8} />
                  <span className="command-value">{activeCategoryInfo?.label ?? "All categories"}</span>
                  <UiIcon name="chevron" size={10} className="chevron" />
                </button>
                {openMenu === "category" && (
                  <div className="menu command-menu" role="listbox" aria-label="Category">
                    <div className="menu-head">Filter by category</div>
                    <button
                      className="menu-item"
                      role="option"
                      aria-selected={activeCategory === null}
                      onClick={() => {
                        setActiveCategory(null);
                        setOpenMenu(null);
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
                          setOpenMenu(null);
                        }}
                      >
                        <span className="menu-item-set">{category.label}</span>
                        <span className="menu-item-license">{numberFormat.format(categoryCounts.get(category.id) ?? 0)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <span className="command-sep" />

              <div className="command-control">
                <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "style"} onClick={() => setOpenMenu(openMenu === "style" ? null : "style")}>
                  <UiIcon name="sliders" size={13} strokeWidth={1.8} />
                  <span className="command-value">{activeStyleInfo?.label ?? "All styles"}</span>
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
                        <span className="menu-item-set">{option.label}</span>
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

              <span className="command-sep" />

              <div className="command-control swatches" role="group" aria-label="Preview colour">
                <button className="swatch compact" data-active={gridColor === null || undefined} style={{ background: "var(--systemPrimary)" }} aria-label="Default colour" onClick={() => setGridColor(null)} />
                {GRID_COLORS.map((hex) => (
                  <button key={hex} className="swatch compact" data-active={gridColor === hex || undefined} style={{ background: hex }} aria-label={`Colour ${hex}`} onClick={() => setGridColor(hex)} />
                ))}
              </div>
            </form>
          </div>
        </section>

        <section className="catalog" id="icons">
          <div className="cat-row" role="navigation" aria-label="Categories">
            <button className="cat-chip" data-active={activeCategory === null || undefined} onClick={() => setActiveCategory(null)}>
              All icons
            </button>
            {topCategories.map((category: Category) => (
              <button
                key={category.id}
                className="cat-chip"
                data-active={activeCategory === category.id || undefined}
                onClick={() => setActiveCategory(activeCategory === category.id ? null : category.id)}
              >
                {category.label}
                <span className="cat-count">{numberFormat.format(categoryCounts.get(category.id) ?? 0)}</span>
              </button>
            ))}
          </div>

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
                {activeStyle !== "all" && (
                  <button className="chip" onClick={() => setActiveStyle("all")} title="Clear the style filter">
                    {activeStyleInfo?.label}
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
              <div className="grid" style={{ "--glyph-size": `${gridSize}px`, "--grid-color": gridColor ?? undefined } as React.CSSProperties}>
                {shown.map((icon) => (
                  <button
                    key={icon.id}
                    className="tile"
                    title={`${icon.set}: ${icon.name}`}
                    data-unified={(byName.get(icon.name)?.length ?? 0) > 1 || undefined}
                    onClick={() => setSelected(icon)}
                  >
                    <span className="tile-glyph" style={{ "--icon-url": `url("${basePath}/icons/${icon.id}.svg")` } as React.CSSProperties} aria-hidden="true" />
                    <span className="tile-name">{icon.name}</span>
                  </button>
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
                  setActiveStyle("all");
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
              <a href={set.source} target="_blank" rel="noreferrer">
                {set.label}
              </a>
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
