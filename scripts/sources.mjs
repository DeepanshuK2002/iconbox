/**
 * The icon set registry.
 *
 * Every entry is an npm package that ships raw .svg files (or an Iconify
 * collection) and declares an open-source license. The compiler reads the
 * license from the package metadata and refuses anything that is not on its
 * allowlist, so a paid or proprietary set can never slip in through this file.
 * Sets that are "free + paid" are taken from their free package only.
 *
 * - pkg:      npm package name
 * - label:    display name on the site
 * - homepage: where the set lives
 * - root:     folder inside the package that holds the SVGs ('' = package root)
 * - include:  optional regex on the path relative to root, keeps matches only
 * - exclude:  optional regex on the path relative to root, drops matches
 * - format:   'iconify' for Iconify JSON collections (icons.json + info.json)
 */
export const SOURCES = [
  // --- the original catalog ----------------------------------------------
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

  // --- from the toools.design free/open-source icon list ------------------
  { pkg: 'ionicons', label: 'Ionicons', homepage: 'https://ionic.io/ionicons', root: 'dist/svg' },
  { pkg: 'boxicons', label: 'Boxicons', homepage: 'https://boxicons.com', root: 'svg' },
  { pkg: 'mingcute_icon', label: 'MingCute Icons', homepage: 'https://www.mingcute.com', root: 'svg' },
  { pkg: 'eva-icons', label: 'Eva Icons', homepage: 'https://akveo.github.io/eva-icons', root: '', include: /^(fill|outline)\/svg\// },
  { pkg: 'flowbite-icons', label: 'Flowbite Icons', homepage: 'https://flowbite.com/icons', root: 'src' },
  { pkg: 'line-awesome', label: 'Line Awesome', homepage: 'https://icons8.com/line-awesome', root: 'svg' },
  { pkg: 'humbleicons', label: 'Humbleicons', homepage: 'https://humbleicons.com', root: 'icons' },
  { pkg: 'sargam-icons', label: 'Sargam Icons', homepage: 'https://sargamicons.com', root: 'Icons' },
  { pkg: 'majesticons', label: 'Majesticons', homepage: 'https://www.majesticons.com', root: '' },
  { pkg: 'pixelarticons', label: 'Pixelarticons', homepage: 'https://pixelarticons.com', root: 'svg' },
  { pkg: 'openmoji', label: 'OpenMoji', homepage: 'https://openmoji.org', root: 'black/svg' },
  { pkg: 'flagpack', label: 'Flagpack', homepage: 'https://www.flagpack.xyz', root: 'flags' },
  { pkg: 'basicons', label: 'Basicons', homepage: 'https://www.basicons.com', root: 'lib/assets' },
  { pkg: 'lineicons', label: 'Lineicons', homepage: 'https://lineicons.com', root: 'assets/svgs' },

  // --- sets whose assets only ship as Iconify collections -----------------
  { pkg: '@iconify-json/material-symbols', label: 'Material Symbols', homepage: 'https://fonts.google.com/icons', format: 'iconify' },
  { pkg: '@iconify-json/akar-icons', label: 'Akar Icons', homepage: 'https://akaricons.com', format: 'iconify' },
  { pkg: '@iconify-json/circum', label: 'Circum', homepage: 'https://circumicons.com', format: 'iconify' },
  { pkg: '@iconify-json/coolicons', label: 'Coolicons', homepage: 'https://coolicons.cool', format: 'iconify' },
  { pkg: '@iconify-json/griddy-icons', label: 'Griddy Icons', homepage: 'https://griddyicons.com', format: 'iconify' },
  { pkg: '@iconify-json/iconaut', label: 'Iconaut', homepage: 'https://www.iconaut.design', format: 'iconify' },
  { pkg: '@iconify-json/streamline', label: 'Streamline Freebies', homepage: 'https://streamlinehq.com/freebies', format: 'iconify' },
  { pkg: '@iconify-json/thesvg', label: 'theSVG', homepage: 'https://thesvg.org', format: 'iconify' },
  { pkg: '@iconify-json/fa6-solid', label: 'Font Awesome Solid', homepage: 'https://fontawesome.com', format: 'iconify' },
  { pkg: '@iconify-json/fa6-regular', label: 'Font Awesome Regular', homepage: 'https://fontawesome.com', format: 'iconify' },
  { pkg: '@iconify-json/fa6-brands', label: 'Font Awesome Brands', homepage: 'https://fontawesome.com', format: 'iconify' },
];
