"use client";

import { basePath } from "@/lib/basePath";
import GitHubIcon from "./GitHubIcon";
import ThemeToggle from "./ThemeToggle";

/** The top bar for the static pages (install, features). The catalog page has
 * its own header with the live category/set menus. */
export default function SiteHeader({ active }: { active?: "features" | "install" | "about" }) {
  return (
    <header className="site-nav">
      <a className="brand" href={`${basePath}/`}>
        <img className="brand-mark" src={`${basePath}/brand-mark.png`} alt="" width={22} height={22} />
        <span className="brand-name">Iconbox</span>
      </a>
      <div className="site-actions">
        <nav className="page-nav" aria-label="Pages">
          <a className="nav-more" href={`${basePath}/features/`} aria-current={active === "features" ? "page" : undefined}>
            Features
          </a>
          <a className="nav-more" href={`${basePath}/install/`} aria-current={active === "install" ? "page" : undefined}>
            Install
          </a>
          <a className="nav-more" href={`${basePath}/about/`} aria-current={active === "about" ? "page" : undefined}>
            About
          </a>
        </nav>
        <a
          className="icon-button"
          href="https://github.com/DeepanshuK2002/iconbox"
          target="_blank"
          rel="noreferrer"
          aria-label="Iconbox on GitHub"
        >
          <GitHubIcon />
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
