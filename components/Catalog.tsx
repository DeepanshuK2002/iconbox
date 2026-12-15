"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { basePath } from "@/lib/basePath";
import type { IconEntry, IconSet } from "@/lib/types";
import IconDetail from "./IconDetail";

const PAGE = 144;
const numberFormat = new Intl.NumberFormat("en");
const SIZES = [20, 24, 28, 32, 40, 48];
const GRID_COLORS = ["#34c759", "#0a84ff", "#ff453a", "#ff9f0a", "#bf5af2", "#ffffff"];

/** The words an icon can be found by: set, variant and name, split up. */
function searchText(icon: IconEntry): string {
  return `${icon.id} ${icon.variant}`.replace(/[/_.-]+/g, " ").toLowerCase();
}

function Chevron() {
  return (
    <svg className="chevron" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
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
      {theme === "dark" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );
}

export default function Catalog({ sets, totals, ready }: { sets: IconSet[]; totals: { icons: number; sets: number }; ready: boolean }) {
  const [icons, setIcons] = useState<IconEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [activeSet, setActiveSet] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [selected, setSelected] = useState<IconEntry | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [gridSize, setGridSize] = useState(28);
  const [gridColor, setGridColor] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<"set" | "size" | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLFormElement>(null);

  // The icon index is a static file next to the icons; fetch it once.
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    fetch(`${basePath}/manifest.json`)
      .then((res) => res.json())
      .then((manifest: { icons: IconEntry[] }) => {
        if (alive) setIcons(manifest.icons);
      })
      .catch(() => {
        if (alive) setIcons([]);
      });
    return () => {
      alive = false;
    };
  }, [ready]);

  const index = useMemo(() => icons?.map((icon) => ({ icon, hay: searchText(icon) })) ?? null, [icons]);

  // The unified system: one entry per icon name, gathering every set/style
  // that ships that icon.
  const byName = useMemo(() => {
    const map = new Map<string, IconEntry[]>();
    for (const icon of icons ?? []) {
      const list = map.get(icon.name);
      if (list) list.push(icon);
      else map.set(icon.name, [icon]);
    }
    return map;
  }, [icons]);

  // A spread of icons for the decorative wall behind the hero.
  const wall = useMemo(() => {
    if (!icons?.length) return [];
    const count = 168;
    const step = Math.max(1, Math.floor(icons.length / count));
    const picked: IconEntry[] = [];
    for (let i = 0; i < icons.length && picked.length < count; i += step) picked.push(icons[i]);
    return picked;
  }, [icons]);

  const filtered = useMemo(() => {
    if (!index) return null;
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return index
      .filter(({ icon, hay }) => (!activeSet || icon.set === activeSet) && words.every((word) => hay.includes(word)))
      .map(({ icon }) => icon);
  }, [index, query, activeSet]);

  useEffect(() => {
    setVisible(PAGE);
  }, [query, activeSet]);

  const loadMore = useCallback(() => setVisible((count) => count + PAGE), []);

  // Infinite scroll: the sentinel only exists while there is more to show.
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

  // "/" or Cmd/Ctrl+K focuses the search field, as in the reference app.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        inputRef.current?.focus();
      }
      if (event.key === "Escape") setOpenMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A click anywhere outside the command bar closes its menus.
  useEffect(() => {
    if (!openMenu) return;
    const onDown = (event: PointerEvent) => {
      if (!controlsRef.current?.contains(event.target as Node)) setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [openMenu]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  const shown = filtered?.slice(0, visible) ?? null;
  const setById = useMemo(() => new Map(sets.map((set) => [set.id, set])), [sets]);
  const activeSetInfo = activeSet ? setById.get(activeSet) : undefined;

  return (
    <div className="app">
      <header className="site-nav">
        <a className="brand" href="#top">
          <span className="brand-mark" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path strokeLinecap="round" d="M3.304 6.132A4 4 0 0 1 7.209 3h9.582a4 4 0 0 1 3.905 3.132l.147.662a24 24 0 0 1 0 10.412l-.147.662A4 4 0 0 1 16.791 21H7.21a4 4 0 0 1-3.905-3.132l-.147-.662a24 24 0 0 1 0-10.412z" />
              <path d="M2.5 13h6.338c0 1 .973 3 3.405 3s3.406-2 3.406-3H21.5" />
            </svg>
          </span>
          <span className="brand-name">Iconbox</span>
        </a>
        <nav className="site-links" aria-label="Primary">
          <a href="#icons" className="active">
            Icons
          </a>
          <a href="#about">About</a>
          <a href="https://github.com/DeepanshuK2002/iconbox" target="_blank" rel="noreferrer" className="hide-sm">
            GitHub
          </a>
        </nav>
        <div className="site-actions">
          <ThemeToggle />
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="icon-wall" aria-hidden="true">
            {wall.map((icon) => (
              <span key={icon.id} className="wall-glyph" style={{ "--icon-url": `url("${basePath}/icons/${icon.id}.svg")` } as React.CSSProperties} />
            ))}
          </div>
          <div className="hero-inner">
            <h1 className="hero-title">
              Browse {numberFormat.format(totals.icons)} icons.
              <br />
              Find the right one.
              <br />
              Make it yours.
            </h1>
            <p className="hero-sub">
              Search every open-source set, switch between styles and sets, then tune the size and colour right here.
            </p>

            <form className="commandbar" role="search" ref={controlsRef} onSubmit={(event) => event.preventDefault()}>
              <div className="command-field">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  ref={inputRef}
                  type="search"
                  placeholder="Search"
                  aria-label="Search icons"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  spellCheck={false}
                  autoComplete="off"
                />
                {query ? (
                  <button type="button" className="command-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                ) : (
                  <kbd>Ctrl K</kbd>
                )}
              </div>

              <span className="command-sep" />

              <div className="command-control">
                <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "set"} onClick={() => setOpenMenu(openMenu === "set" ? null : "set")}>
                  <span className="swatch-dot" style={{ background: "var(--keyColor)" }} />
                  <span className="command-value">{activeSetInfo?.label ?? "All sets"}</span>
                  <Chevron />
                </button>
                {openMenu === "set" && (
                  <div className="menu command-menu" role="listbox" aria-label="Icon set">
                    <div className="menu-head">Filter by set</div>
                    <button className="menu-item" role="option" aria-selected={activeSet === null} onClick={() => { setActiveSet(null); setOpenMenu(null); }}>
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
                          setOpenMenu(null);
                        }}
                      >
                        <span className="menu-item-set">{set.label}</span>
                        <span className="menu-item-license">{numberFormat.format(set.count)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <span className="command-sep" />

              <div className="command-control">
                <button type="button" className="command-button" aria-haspopup="listbox" aria-expanded={openMenu === "size"} onClick={() => setOpenMenu(openMenu === "size" ? null : "size")}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <rect x="4" y="4" width="16" height="16" rx="2" />
                  </svg>
                  <span className="command-value">{gridSize}px</span>
                  <Chevron />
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
                <button
                  className="swatch compact"
                  data-active={gridColor === null || undefined}
                  style={{ background: "var(--systemPrimary)" }}
                  aria-label="Default colour"
                  onClick={() => setGridColor(null)}
                />
                {GRID_COLORS.map((hex) => (
                  <button
                    key={hex}
                    className="swatch compact"
                    data-active={gridColor === hex || undefined}
                    style={{ background: hex }}
                    aria-label={`Colour ${hex}`}
                    onClick={() => setGridColor(hex)}
                  />
                ))}
              </div>
            </form>
          </div>
        </section>

        <section className="catalog" id="icons">
          <div className="catalog-meta">
            {filtered ? (
              <>
                <span className="catalog-count">{numberFormat.format(filtered.length)} icons</span>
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
                Nothing matches {query ? <>&ldquo;{query}&rdquo;</> : "this filter"}
                {activeSetInfo ? ` in ${activeSetInfo.label}` : ""}.
              </p>
              <button
                className="button"
                onClick={() => {
                  setQuery("");
                  setActiveSet(null);
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="attribution" id="about">
        <h2>About</h2>
        <p className="about-text">
          Iconbox gathers the internet&rsquo;s open-source icon sets into one searchable catalog. Every icon keeps its original license and
          attribution, and paid or proprietary sets are never compiled in.
        </p>
        <ul className="about-links">
          <li>
            <a href="https://github.com/DeepanshuK2002/iconbox" target="_blank" rel="noreferrer">
              Iconbox on GitHub
            </a>
            <span>the source of this site</span>
          </li>
          <li>
            <a href="https://github.com/SpotyHi/SpotyHi-Windows" target="_blank" rel="noreferrer">
              SpotyHi
            </a>
            <span>the design language this interface borrows</span>
          </li>
          <li>
            <a href="https://github.com/andrewtavis/sf-symbols-online" target="_blank" rel="noreferrer">
              sf-symbols-online
            </a>
            <span>Apple&rsquo;s SF Symbols, browsable - proprietary, so not part of this catalog</span>
          </li>
        </ul>

        <h2 className="attribution-heading">Attribution</h2>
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
          Every icon is compiled from an openly licensed package and keeps its set&rsquo;s license and attribution. Paid and proprietary sets
          are rejected at compile time, so nothing here is ever behind a price tag.
        </p>
      </footer>

      {selected && (
        <IconDetail
          icon={selected}
          set={setById.get(selected.set)}
          peers={byName.get(selected.name) ?? [selected]}
          setsById={setById}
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
