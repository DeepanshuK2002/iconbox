/**
 * Iconbox's classification vocabulary.
 *
 * One taxonomy drives everything: the compiler assigns categories to every
 * icon from its name tokens, its folder/variant path and its set, and the
 * site ships the same data for search expansion and filtering.
 *
 * Assignment is multi-source on purpose - an icon's filename alone is never
 * the only signal: variant folders (Remix's "Finance", Material's "action"),
 * set-level hints (emoji/lib sets) and keyword groups all contribute.
 */

/**
 * The category list. `parent` groups a category under another for
 * navigation (subcategories); icons are assigned to leaves, and filtering by
 * a parent includes its children.
 */
export const CATEGORIES = [
  {
    id: 'arrows',
    label: 'Arrows',
    keywords: ['arrow', 'arrowhead', 'chevron', 'caret', 'diagonal', 'corner', 'redo', 'undo', 'swap', 'exchange', 'shuffle', 'repeat', 'retweet', 'refresh', 'rotate', 'sort', 'transfer'],
  },
  {
    id: 'navigation',
    label: 'Navigation',
    keywords: ['home', 'house', 'menu', 'compass', 'pin', 'location', 'gps', 'route', 'direction', 'navigate', 'external', 'link', 'anchor', 'signpost', 'breadcrumb', 'back', 'forward', 'next', 'previous'],
  },
  {
    id: 'communication',
    label: 'Communication',
    keywords: ['mail', 'email', 'envelope', 'message', 'chat', 'bubble', 'comment', 'phone', 'call', 'send', 'inbox', 'speech', 'quote', 'mention', 'reply', 'voicemail', 'fax', 'contact'],
  },
  {
    id: 'social',
    label: 'Social Media',
    parent: 'communication',
    keywords: ['share', 'like', 'heart', 'follow', 'social', 'post', 'feed', 'hashtag', 'retweet', 'repost', 'reaction', 'community'],
  },
  {
    id: 'technology',
    label: 'Technology',
    keywords: ['cpu', 'chip', 'device', 'laptop', 'computer', 'mobile', 'tablet', 'watch', 'bluetooth', 'wifi', 'signal', 'battery', 'router', 'printer', 'keyboard', 'mouse', 'monitor', 'headphones', 'hardware', 'gadget', 'smart', 'robot', 'ai', 'quantum', 'processor', 'memory', 'sensor', 'drone', 'vr', 'ar'],
  },
  {
    id: 'finance',
    label: 'Finance',
    keywords: ['money', 'wallet', 'bank', 'cash', 'currency', 'coin', 'dollar', 'euro', 'pound', 'yen', 'rupee', 'bitcoin', 'crypto', 'credit', 'card', 'payment', 'pay', 'invoice', 'receipt', 'tax', 'finance', 'financial', 'stock', 'invest', 'profit', 'price', 'discount', 'percent', 'chart', 'graph', 'analytics', 'report', 'balance', 'budget', 'atm'],
  },
  {
    id: 'business',
    label: 'Business',
    keywords: ['briefcase', 'office', 'building', 'company', 'work', 'job', 'career', 'meeting', 'team', 'presentation', 'project', 'contract', 'deal', 'handshake', 'badge', 'award', 'trophy', 'target', 'goal', 'strategy', 'hierarchy', 'org', 'enterprise', 'startup', 'department'],
  },
  {
    id: 'media',
    label: 'Media',
    keywords: ['play', 'pause', 'stop', 'record', 'music', 'note', 'audio', 'sound', 'volume', 'speaker', 'microphone', 'mic', 'podcast', 'radio', 'video', 'movie', 'film', 'clapper', 'gallery', 'image', 'photo', 'picture', 'camera', 'tv', 'stream', 'media', 'equalizer', 'subtitle', 'caption'],
  },
  {
    id: 'weather',
    label: 'Weather',
    keywords: ['sun', 'moon', 'cloud', 'rain', 'snow', 'storm', 'thunder', 'lightning', 'wind', 'fog', 'hail', 'sleet', 'drizzle', 'tornado', 'hurricane', 'thermometer', 'temperature', 'umbrella', 'rainbow', 'sunrise', 'sunset', 'weather', 'climate', 'frost', 'heat', 'cold'],
  },
  {
    id: 'nature',
    label: 'Nature',
    keywords: ['tree', 'leaf', 'plant', 'flower', 'forest', 'mountain', 'hill', 'wave', 'water', 'fire', 'flame', 'earth', 'globe', 'world', 'seed', 'cactus', 'animal', 'bird', 'fish', 'cat', 'dog', 'bug', 'insect', 'butterfly', 'paw', 'ocean', 'sea', 'nature', 'eco', 'recycle', 'sprout', 'petal', 'mushroom'],
  },
  {
    id: 'people',
    label: 'People',
    keywords: ['user', 'person', 'people', 'account', 'profile', 'avatar', 'head', 'face', 'smile', 'group', 'team', 'family', 'child', 'baby', 'man', 'woman', 'gender', 'accessibility', 'wheelchair', 'eye', 'hand', 'finger', 'body', 'brain', 'crowd', 'friend', 'member', 'customer'],
  },
  {
    id: 'objects',
    label: 'Objects',
    keywords: ['box', 'package', 'gift', 'key', 'lock', 'bag', 'backpack', 'book', 'coffee', 'cup', 'bottle', 'brush', 'hammer', 'wrench', 'tool', 'scissors', 'magnet', 'lightbulb', 'bulb', 'battery', 'plug', 'flag', 'crown', 'diamond', 'gem', 'ghost', 'skull', 'rocket', 'anchor', 'umbrella', 'glasses', 'ring', 'watch', 'ticket'],
  },
  {
    id: 'interface',
    label: 'Interface',
    keywords: ['search', 'magnifier', 'magnifyingglass', 'filter', 'sliders', 'settings', 'gear', 'cog', 'hamburger', 'grid', 'list', 'layout', 'window', 'panel', 'tab', 'toggle', 'checkbox', 'check', 'cross', 'close', 'plus', 'minus', 'edit', 'pencil', 'trash', 'delete', 'bin', 'eye', 'bell', 'notification', 'alert', 'info', 'help', 'question', 'warning', 'error', 'loading', 'spinner', 'cursor', 'pointer', 'drag', 'move', 'resize', 'expand', 'collapse', 'minimize', 'maximize', 'fullscreen', 'more', 'dots', 'ellipsis', 'kebab', 'action', 'toolbar', 'sidebar', 'drawer', 'modal', 'popup'],
  },
  {
    id: 'development',
    label: 'Development',
    keywords: ['code', 'terminal', 'console', 'command', 'bash', 'shell', 'git', 'branch', 'merge', 'commit', 'pull', 'request', 'bug', 'database', 'server', 'api', 'json', 'html', 'css', 'js', 'javascript', 'ts', 'typescript', 'python', 'java', 'rust', 'go', 'golang', 'php', 'ruby', 'swift', 'kotlin', 'docker', 'kubernetes', 'cloud', 'deploy', 'devops', 'regex', 'function', 'variable', 'binary', 'matrix', 'algorithm', 'debug', 'stack', 'queue', 'node', 'npm', 'react', 'vue', 'angular', 'svelte', 'nextjs', 'webpack', 'vite', 'linux', 'windows', 'apple', 'android', 'githubactions', 'repository', 'pipeline', 'compiler', 'script'],
  },
  {
    id: 'time',
    label: 'Time & Calendar',
    keywords: ['clock', 'time', 'timer', 'stopwatch', 'hourglass', 'calendar', 'date', 'schedule', 'event', 'alarm', 'history', 'recent', 'deadline', 'countdown'],
  },
  {
    id: 'security',
    label: 'Security',
    keywords: ['lock', 'unlock', 'shield', 'security', 'secure', 'privacy', 'password', 'key', 'fingerprint', 'scan', 'id', 'verified', 'certificate', 'encryption', 'firewall', 'guard', 'protect', 'spy', 'incognito', 'authentication', '2fa'],
  },
  {
    id: 'health',
    label: 'Health & Medical',
    keywords: ['health', 'heart', 'medical', 'medicine', 'pill', 'capsule', 'hospital', 'doctor', 'nurse', 'stethoscope', 'bandage', 'first', 'aid', 'virus', 'bacteria', 'mask', 'vaccine', 'syringe', 'tooth', 'dna', 'mental', 'fitness', 'dumbbell', 'run', 'yoga', 'pulse', 'wellness'],
  },
  {
    id: 'food',
    label: 'Food & Drink',
    keywords: ['food', 'eat', 'burger', 'pizza', 'cake', 'bread', 'coffee', 'tea', 'cup', 'drink', 'bottle', 'wine', 'beer', 'fruit', 'apple', 'banana', 'carrot', 'restaurant', 'fork', 'knife', 'spoon', 'chef', 'cook', 'kitchen', 'egg', 'rice', 'sushi', 'dessert', 'snack'],
  },
  {
    id: 'travel',
    label: 'Travel & Places',
    keywords: ['map', 'pin', 'location', 'plane', 'airplane', 'flight', 'ticket', 'passport', 'luggage', 'suitcase', 'hotel', 'beach', 'island', 'mountain', 'tent', 'camp', 'car', 'bus', 'train', 'ship', 'boat', 'bike', 'scooter', 'taxi', 'road', 'traffic', 'globe', 'earth', 'country', 'flag', 'place', 'city', 'landmark', 'monument'],
  },
  {
    id: 'home',
    label: 'Home & Buildings',
    keywords: ['home', 'house', 'apartment', 'door', 'window', 'chair', 'sofa', 'bed', 'lamp', 'bath', 'toilet', 'shower', 'garage', 'garden', 'fence', 'stairs', 'elevator', 'warehouse', 'factory', 'bank', 'hospital', 'school', 'store', 'shop', 'church', 'castle', 'tower', 'realestate', 'furniture'],
  },
  {
    id: 'education',
    label: 'Education',
    keywords: ['book', 'library', 'school', 'education', 'learn', 'study', 'student', 'teacher', 'backpack', 'ruler', 'graduation', 'certificate', 'diploma', 'notebook', 'homework', 'exam', 'quiz', 'knowledge', 'atom', 'science', 'microscope', 'telescope', 'math', 'formula'],
  },
  {
    id: 'transport',
    label: 'Transport',
    keywords: ['car', 'bus', 'truck', 'van', 'train', 'subway', 'metro', 'tram', 'bike', 'bicycle', 'motorcycle', 'scooter', 'plane', 'airplane', 'helicopter', 'ship', 'boat', 'sail', 'rocket', 'taxi', 'fuel', 'gas', 'charging', 'ev', 'traffic', 'road', 'parking', 'wheel', 'steering', 'trailer', 'tractor'],
  },
  {
    id: 'gaming',
    label: 'Gaming',
    keywords: ['game', 'gaming', 'gamepad', 'joystick', 'controller', 'dice', 'puzzle', 'chess', 'pawn', 'trophy', 'level', 'score', 'arcade', 'console', 'playstation', 'xbox', 'nintendo', 'steam', 'poker', 'card', 'quest', 'rpg'],
  },
  {
    id: 'emoji',
    label: 'Emoji & Faces',
    keywords: ['emoji', 'smile', 'happy', 'sad', 'angry', 'laugh', 'wink', 'face', 'ghost', 'poop', 'thumbsup', 'thumbsdown', 'clap', 'pray', 'wave', 'party', 'celebration', 'skull', 'alien', 'monster', 'cat', 'dog', 'unicorn', 'grin', 'cry', 'kiss', 'tongue'],
  },
  {
    id: 'brands',
    label: 'Brands & Logos',
    keywords: ['logo', 'brand', 'brands', 'google', 'microsoft', 'apple', 'amazon', 'meta', 'netflix', 'spotify', 'figma', 'notion', 'vercel', 'docker', 'react', 'vue', 'angular', 'svelte', 'node', 'python', 'java', 'php', 'ruby', 'rust', 'go', 'golang', 'wordpress', 'shopify', 'stripe', 'paypal', 'slack', 'discord', 'twitch', 'openai', 'anthropic', 'claude', 'gemini', 'huggingface', 'github', 'gitlab', 'twitter', 'facebook', 'instagram', 'linkedin', 'youtube', 'tiktok', 'reddit', 'whatsapp', 'telegram', 'snapchat', 'pinterest', 'medium'],
  },
  {
    id: 'files',
    label: 'Files & Folders',
    keywords: ['file', 'files', 'folder', 'directory', 'document', 'doc', 'pdf', 'csv', 'excel', 'word', 'ppt', 'archive', 'zip', 'rar', 'tar', 'disk', 'save', 'download', 'upload', 'import', 'export', 'backup', 'attachment', 'paperclip', 'clipboard', 'copy', 'paste', 'duplicate'],
  },
  {
    id: 'editing',
    label: 'Editing & Writing',
    keywords: ['edit', 'pencil', 'pen', 'write', 'text', 'font', 'typography', 'align', 'bold', 'italic', 'underline', 'strike', 'heading', 'paragraph', 'quote', 'indent', 'format', 'eraser', 'highlighter', 'marker', 'signature', 'spellcheck', 'language', 'translate'],
  },
  {
    id: 'layout',
    label: 'Layout & Design',
    keywords: ['layout', 'column', 'row', 'frame', 'crop', 'rotate', 'flip', 'scale', 'zoom', 'layers', 'component', 'shape', 'circle', 'square', 'triangle', 'hexagon', 'star', 'polygon', 'color', 'palette', 'paint', 'brush', 'fill', 'gradient', 'opacity', 'blur', 'shadow', 'mask'],
  },
  {
    id: 'commerce',
    label: 'Shopping & Commerce',
    keywords: ['cart', 'shopping', 'basket', 'sale', 'tag', 'coupon', 'order', 'checkout', 'delivery', 'shipping', 'marketplace', 'barcode', 'qrcode', 'storefront', 'retail', 'ecommerce'],
  },
  {
    id: 'misc',
    label: 'Miscellaneous',
    keywords: [],
  },
  {
    // Assigned by the compiler from the SVG itself (any colour that isn't
    // currentColor), never from keywords: these icons can't be recoloured.
    id: 'colored',
    label: 'Colored',
    keywords: [],
  },
];

/**
 * Words that describe a style or a size, never a subject. They must not
 * push an icon into a category.
 */
export const STYLE_STOPWORDS = new Set([
  'svg', 'icon', 'icons', 'outline', 'outlined', 'fill', 'filled', 'solid', 'regular', 'bold', 'light', 'thin', 'duotone', 'two', 'tone', 'twotone', 'round', 'rounded', 'sharp', 'stroke', 'line', 'linear', 'monochrome', 'color', 'colour', 'colored', 'glyph', 'default', 'alt', 'logo',
]);

/**
 * Per-set hints: what a set is about when its name doesn't say it.
 * Keyed by the set id (slug of the label).
 */
export const SET_HINTS = {
  twemoji: ['emoji'],
  'noto-emoji': ['emoji'],
  emojione: ['emoji'],
  'fluent-emoji': ['emoji'],
  openmoji: ['emoji'],
  devicon: ['development', 'brands'],
  'svg-logos': ['brands'],
  'simple-icons': ['brands'],
  thesvg: ['brands'],
  'font-awesome-brands': ['brands'],
  'skill-icons': ['development', 'brands'],
  'vs-code-icons': ['development', 'files'],
  'flag-icons': ['travel'],
  flagpack: ['travel'],
  'svg-loaders': ['interface'],
};

/**
 * Synonym groups: every member expands to the rest of its group during
 * search, so "money" also finds wallet, bank, cash and currency icons.
 */
export const SYNONYM_GROUPS = [
  ['money', 'wallet', 'bank', 'cash', 'currency', 'coin', 'dollar', 'payment', 'credit-card', 'finance'],
  ['delete', 'trash', 'bin', 'remove', 'garbage', 'discard'],
  ['settings', 'gear', 'cog', 'preferences', 'sliders', 'tune', 'options', 'configure'],
  ['search', 'find', 'magnifier', 'magnifyingglass', 'zoom', 'lookup'],
  ['home', 'house', 'residence', 'dashboard'],
  ['user', 'person', 'account', 'profile', 'avatar', 'member', 'customer'],
  ['mail', 'email', 'envelope', 'inbox', 'letter'],
  ['chat', 'message', 'bubble', 'comment', 'speech', 'conversation', 'feedback'],
  ['edit', 'pencil', 'pen', 'write', 'compose', 'draft'],
  ['close', 'cross', 'cancel', 'dismiss', 'exit', 'x'],
  ['check', 'tick', 'done', 'success', 'ok', 'confirm', 'approve'],
  ['warning', 'alert', 'caution', 'exclamation', 'danger', 'attention'],
  ['info', 'information', 'help', 'question', 'hint', 'tip'],
  ['music', 'audio', 'sound', 'note', 'song', 'melody', 'track'],
  ['image', 'photo', 'picture', 'gallery', 'album', 'artwork'],
  ['video', 'movie', 'film', 'camera', 'record', 'clip'],
  ['star', 'favorite', 'favourite', 'bookmark', 'rating', 'rank'],
  ['heart', 'love', 'like', 'favorite', 'favourite'],
  ['lock', 'secure', 'security', 'password', 'private', 'protect', 'shield'],
  ['clock', 'time', 'timer', 'history', 'recent', 'schedule'],
  ['calendar', 'date', 'schedule', 'event', 'agenda', 'planner'],
  ['chart', 'graph', 'analytics', 'statistics', 'data', 'metrics', 'report', 'dashboard'],
  ['code', 'terminal', 'console', 'command', 'developer', 'programming', 'script'],
  ['database', 'server', 'storage', 'backend', 'data', 'hosting'],
  ['wifi', 'network', 'signal', 'internet', 'connection', 'wireless'],
  ['phone', 'call', 'telephone', 'mobile', 'contact', 'ring'],
  ['location', 'map', 'pin', 'place', 'marker', 'gps', 'address', 'navigate'],
  ['link', 'url', 'chain', 'anchor', 'href', 'connect'],
  ['download', 'save', 'import', 'receive'],
  ['upload', 'export', 'share', 'send', 'publish'],
  ['notification', 'bell', 'alert', 'reminder'],
  ['cart', 'shopping', 'bag', 'basket', 'store', 'checkout'],
  ['gift', 'present', 'reward', 'surprise'],
  ['food', 'restaurant', 'fork', 'kitchen', 'meal', 'dining'],
  ['coffee', 'tea', 'cup', 'drink', 'cafe', 'mug'],
  ['weather', 'climate', 'forecast', 'meteorology'],
  ['sun', 'sunny', 'light', 'day', 'brightness'],
  ['moon', 'night', 'dark', 'sleep'],
  ['rain', 'water', 'drop', 'wet', 'drizzle'],
  ['snow', 'winter', 'cold', 'freeze', 'frost'],
  ['fire', 'flame', 'hot', 'burn', 'trending'],
  ['tree', 'plant', 'leaf', 'nature', 'forest', 'eco', 'green'],
  ['arrow', 'direction', 'pointer', 'indicator'],
  ['up', 'top', 'ascend', 'increase', 'rise'],
  ['down', 'bottom', 'descend', 'decrease', 'fall'],
  ['left', 'back', 'previous', 'undo'],
  ['right', 'forward', 'next', 'redo'],
  ['play', 'start', 'resume'],
  ['pause', 'stop', 'hold'],
  ['eye', 'view', 'visible', 'show', 'preview'],
  ['hide', 'invisible', 'hidden', 'conceal'],
  ['plus', 'add', 'new', 'create', 'insert'],
  ['minus', 'subtract', 'reduce'],
  ['refresh', 'reload', 'sync', 'update', 'restart'],
  ['loading', 'spinner', 'wait', 'progress', 'pending'],
  ['grid', 'layout', 'dashboard', 'apps', 'tiles'],
  ['list', 'menu', 'rows', 'index', 'items'],
  ['folder', 'directory', 'files', 'archive'],
  ['file', 'document', 'doc', 'page', 'paper'],
  ['copy', 'duplicate', 'clone'],
  ['paste', 'clipboard'],
  ['cut', 'scissors', 'trim'],
  ['bold', 'strong', 'weight'],
  ['language', 'translate', 'international', 'globe', 'world'],
  ['shield', 'protect', 'defense', 'guard', 'safety'],
  ['key', 'password', 'access', 'credential'],
  ['fingerprint', 'biometric', 'identity', 'scan'],
  ['trophy', 'award', 'winner', 'achievement', 'medal', 'prize'],
  ['rocket', 'launch', 'startup', 'space', 'boost'],
  ['plane', 'flight', 'airplane', 'travel', 'trip'],
  ['car', 'vehicle', 'auto', 'drive', 'transport'],
  ['train', 'rail', 'transit', 'subway'],
  ['bike', 'bicycle', 'cycle', 'scooter'],
  ['ship', 'boat', 'sail', 'cruise'],
  ['building', 'office', 'company', 'bank', 'corporate'],
  ['briefcase', 'work', 'job', 'business', 'career'],
  ['tag', 'label', 'price', 'category'],
  ['percent', 'discount', 'sale', 'offer', 'deal'],
  ['crown', 'king', 'queen', 'premium', 'royal'],
  ['gem', 'diamond', 'luxury', 'jewel'],
  ['dice', 'game', 'random', 'luck'],
  ['chess', 'strategy', 'tactics', 'puzzle'],
  ['robot', 'ai', 'bot', 'automation', 'machine'],
  ['chip', 'cpu', 'processor', 'hardware', 'semiconductor'],
  ['cloud', 'saas', 'hosting', 'serverless'],
  ['window', 'app', 'application', 'gui'],
  ['browser', 'web', 'globe', 'internet', 'website'],
  ['volume', 'speaker', 'mute', 'loud', 'sound'],
  ['microphone', 'mic', 'record', 'voice'],
  ['camera', 'lens', 'photography', 'snapshot'],
  ['heart', 'health', 'medical', 'wellness', 'care'],
  ['pill', 'medicine', 'drug', 'pharmacy', 'treatment'],
  ['hospital', 'clinic', 'emergency', 'doctor'],
  ['book', 'read', 'library', 'study', 'learn'],
  ['school', 'education', 'university', 'college', 'academic'],
  ['gradient', 'fade', 'blend'],
  ['palette', 'color', 'paint', 'swatch', 'theme'],
  ['crop', 'frame', 'trim', 'resize'],
  ['rotate', 'turn', 'flip', 'orientation'],
  ['layer', 'stack', 'overlay', 'group'],
  ['component', 'module', 'block', 'widget'],
  ['shape', 'geometry', 'figure'],
  ['circle', 'dot', 'round', 'ellipse'],
  ['square', 'box', 'rectangle', 'card'],
  ['triangle', 'delta', 'warning'],
  ['star', 'sparkle', 'shine', 'magic'],
  ['zap', 'bolt', 'lightning', 'flash', 'energy'],
];

/** Words may be joined by -, _, ., / or camelCase boundaries. */
export function splitWords(text) {
  return String(text)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const CATEGORY_BY_ID = new Map(CATEGORIES.map((category, index) => [category.id, { ...category, index }]));

export function categoryIndex(id) {
  return CATEGORY_BY_ID.get(id)?.index ?? -1;
}

/**
 * Assign categories to one icon. Name tokens weigh most, then variant
 * folders, then set hints; style words never count.
 *
 * Returns the category ids, most relevant first (at least "misc").
 */
export function assignCategories({ name, variant = '', setLabel = '', setId = '' }) {
  const nameTokens = splitWords(name).filter((token) => !STYLE_STOPWORDS.has(token));
  const contextTokens = [...splitWords(variant), ...splitWords(setLabel), ...splitWords(setId)].filter(
    (token) => !STYLE_STOPWORDS.has(token),
  );

  const scores = new Map();
  const add = (categoryId, weight) => scores.set(categoryId, (scores.get(categoryId) ?? 0) + weight);

  for (const category of CATEGORIES) {
    if (category.keywords.length === 0) continue;
    const keywords = new Set(category.keywords);
    for (const token of nameTokens) if (keywords.has(token)) add(category.id, 3);
    for (const token of contextTokens) if (keywords.has(token)) add(category.id, 1);
  }

  for (const hint of SET_HINTS[setId] ?? []) add(hint, 1);

  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);

  // Keep the strongest few; every icon is discoverable, the tail is noise.
  const kept = ranked.slice(0, 5);
  return kept.length > 0 ? kept : ['misc'];
}

/** The symmetric expansion map the site ships for semantic search. */
export function buildSynonymMap() {
  const map = {};
  for (const group of SYNONYM_GROUPS) {
    for (const word of group) {
      const others = group.filter((other) => other !== word);
      map[word] = [...new Set([...(map[word] ?? []), ...others])];
    }
  }
  return map;
}
