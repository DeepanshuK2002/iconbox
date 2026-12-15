import { basePath } from "@/lib/basePath";

/** Footer for the static pages; the catalog page keeps its full attribution
 * list of every set. */
export default function SiteFooter() {
  return (
    <footer className="attribution page-footer">
      <div className="page-footer-brand">
        <span className="brand-name">Iconbox</span>
        <span className="fine">Every open-source icon, in one place. Free forever.</span>
      </div>
      <nav className="page-footer-links" aria-label="Footer">
        <a href={`${basePath}/`}>Browse icons</a>
        <a href={`${basePath}/features/`}>Features</a>
        <a href={`${basePath}/install/`}>Install</a>
        <a href={`${basePath}/about/`}>About</a>
        <a href="https://github.com/DeepanshuK2002/iconbox" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </nav>
      <p className="fine">Each icon keeps its set&rsquo;s open license and attribution. Nothing here is paid or proprietary.</p>
    </footer>
  );
}
