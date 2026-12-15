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

  // --- company sets, round 2 ---------------------------------------------
  { pkg: 'material-design-icons', label: 'Material Icons', homepage: 'https://fonts.google.com/icons', root: '', exclude: /^(sprites|iconfont)\// },
  { pkg: '@iconify-json/icon-park', label: 'IconPark', homepage: 'https://iconpark.oceanengine.com', format: 'iconify' },
  { pkg: '@fluentui/svg-icons', label: 'Fluent UI Icons', homepage: 'https://fluent2.microsoft.design/icons', root: 'icons', include: /_(20|24)_(filled|regular)\.svg$/i },
  { pkg: '@carbon/icons', label: 'Carbon Icons', homepage: 'https://carbondesignsystem.com/elements/icons', root: 'svg/32' },
  { pkg: '@ant-design/icons-svg', label: 'Ant Design Icons', homepage: 'https://ant.design/components/icon', root: 'inline-svg' },
  { pkg: '@atlaskit/icon', label: 'Atlassian Icons', homepage: 'https://atlassian.design/components/icon', root: 'svgs' },
  { pkg: 'devicon', label: 'Devicon', homepage: 'https://devicon.dev', root: 'icons' },
  { pkg: 'flag-icons', label: 'Flag Icons', homepage: 'https://flagicons.lipis.dev', root: 'flags' },
  { pkg: 'svg-loaders', label: 'SVG Loaders', homepage: 'https://github.com/SamHerbert/SVG-Loaders', root: '' },

  // --- more Iconify collections ------------------------------------------
  { pkg: '@iconify-json/mdi', label: 'Material Design Icons', homepage: 'https://pictogrammers.com/library/mdi', format: 'iconify' },
  { pkg: '@iconify-json/logos', label: 'SVG Logos', homepage: 'https://svglogos.dev', format: 'iconify' },
  { pkg: '@iconify-json/vscode-icons', label: 'VS Code Icons', homepage: 'https://github.com/microsoft/vscode-icons', format: 'iconify' },
  { pkg: '@iconify-json/skill-icons', label: 'Skill Icons', homepage: 'https://github.com/tandpfun/skill-icons', format: 'iconify' },
  { pkg: '@iconify-json/noto', label: 'Noto Emoji', homepage: 'https://fonts.google.com/noto', format: 'iconify' },
  { pkg: '@iconify-json/twemoji', label: 'Twemoji', homepage: 'https://github.com/jdecked/twemoji', format: 'iconify' },
  { pkg: '@iconify-json/emojione', label: 'EmojiOne', homepage: 'https://www.emojione.com', format: 'iconify' },
  { pkg: '@iconify-json/fluent-emoji-flat', label: 'Fluent Emoji', homepage: 'https://github.com/microsoft/fluentui-emoji', format: 'iconify' },
  { pkg: '@iconify-json/pajamas', label: 'Pajamas (GitLab)', homepage: 'https://design.gitlab.com', format: 'iconify' },
  { pkg: '@iconify-json/radix-icons', label: 'Radix Icons', homepage: 'https://www.radix-ui.com/icons', format: 'iconify' },

  // --- company sets by country -------------------------------------------
  // China
  { pkg: '@iconify-json/tdesign', label: 'TDesign', homepage: 'https://tdesign.tencent.com', format: 'iconify' },
  // Japan
  { pkg: '@ubie/ubie-icons', label: 'Ubie', homepage: 'https://ubie.app', root: 'dist' },
  // India
  { pkg: '@freshworks/crayons', label: 'Freshworks Crayons', homepage: 'https://crayons.freshworks.com', root: 'dist/crayons' },
];
