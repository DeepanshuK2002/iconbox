/**
 * Convert an SVG string to JSX: class -> className, kebab attributes to
 * camelCase, style strings to style objects, xlink:href -> href.
 */
export function toJsx(svg: string): string {
  return svg
    .replace(/<\?xml[^>]*\?>\s*/g, "")
    .replace(/\sxmlns:xlink="[^"]*"/g, "")
    .replace(/\sxlink:href=/g, " href=")
    .replace(/\sclass=/g, " className=")
    // Baked style attributes become JSX objects: style={{ fill: "#fff" }}.
    .replace(/\sstyle="([^"]*)"/g, (_m, css: string) => {
      const entries = css
        .split(";")
        .map((part) => part.trim())
        .filter((decl) => decl.includes(":"))
        .map((decl) => {
          const colon = decl.indexOf(":");
          const key = decl
            .slice(0, colon)
            .trim()
            .replace(/-([a-z])/g, (_x, c: string) => c.toUpperCase());
          return `${key}: ${JSON.stringify(decl.slice(colon + 1).trim())}`;
        });
      return entries.length ? ` style={{ ${entries.join(", ")} }}` : "";
    })
    .replace(
      /\s([a-z]+)-([a-z-]+)=/g,
      (_m, a: string, b: string) => ` ${a}${b.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("")}=`,
    )
    .trim();
}
