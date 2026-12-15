/**
 * The icon set registry.
 *
 * Every entry is an npm package that ships raw .svg files and declares an
 * open-source license. The compiler reads the license from the package
 * metadata and refuses anything that is not on its allowlist, so a paid or
 * proprietary set can never slip in through this file.
 *
 * - pkg:      npm package name
 * - label:    display name on the site
 * - homepage: where the set lives
 * - root:     folder inside the package that holds the SVGs ('' = package root)
 * - include:  optional regex on the path relative to root, keeps matches only
 * - exclude:  optional regex on the path relative to root, drops matches
 */
export const SOURCES = [
  { pkg: 'lucide-static', label: 'Lucide', homepage: 'https://lucide.dev', root: 'icons' },
  { pkg: 'feather-icons', label: 'Feather', homepage: 'https://feathericons.com', root: 'dist/icons' },
  { pkg: 'heroicons', label: 'Heroicons', homepage: 'https://heroicons.com', root: '' },
  { pkg: 'bootstrap-icons', label: 'Bootstrap Icons', homepage: 'https://icons.getbootstrap.com', root: 'icons' },
  { pkg: 'simple-icons', label: 'Simple Icons', homepage: 'https://simpleicons.org', root: 'icons' },
  { pkg: '@tabler/icons', label: 'Tabler Icons', homepage: 'https://tabler.io/icons', root: 'icons' },
  { pkg: 'iconoir', label: 'Iconoir', homepage: 'https://iconoir.com', root: 'icons' },
  { pkg: '@phosphor-icons/core', label: 'Phosphor Icons', homepage: 'https://phosphoricons.com', root: 'assets' },
  { pkg: '@primer/octicons', label: 'Octicons', homepage: 'https://primer.style/octicons', root: 'build/svg' },
  { pkg: 'remixicon', label: 'Remix Icon', homepage: 'https://remixicon.com', root: 'icons' },
];
