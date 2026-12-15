/**
 * The sub-path the site is served from (GitHub project pages:
 * /iconbox). Inlined at build time; empty for local dev and custom domains.
 */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
