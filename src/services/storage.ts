import type {
  ContinueWatchingItem,
  LangCode,
  ProfileItem,
  ServerId,
  UserSettings,
  WatchlistItem,
} from '../types/media';

const KEYS = {
  watchlist: 'pm_wl',
  continueWatching: 'pm_cw',
  settings: 'pm_settings',
  profiles: 'pm_profiles',
  activeProfile: 'pm_active_profile',
  lang: 'pm_lang',
  server: 'pm_srv',
} as const;

const VALID_SERVERS: ServerId[] = ['bingr', 'vidlink', 'peachify', 'peachdub', 'vidsrcme', 'vidfast'];
const VALID_LANGS: LangCode[] = ['en', 'hi', 'mr', 'ko', 'ja'];

export const ACCENT_PRESETS: Array<{ name: string; hex: string }> = [
  { name: 'Signal Vermilion', hex: '#FF4D2D' },
  { name: 'Festival Brass', hex: '#E3B341' },
  { name: 'Celluloid Mint', hex: '#2EC492' },
  { name: '35mm Crimson', hex: '#E11D48' },
  { name: 'Electric Cobalt', hex: '#3B82F6' },
  { name: 'Monolith Ivory', hex: '#F2EDE2' },
];

export const AVATAR_IDS = [
  'monogram',
  'aperture',
  'film',
  'clapper',
  'tv',
  'compass',
  'crown',
  'flame',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export const PROFILE_SWATCHES: Array<{ bg: string; fg: string; border: string }> = [
  { bg: 'rgba(255, 77, 45, 0.18)', fg: '#FF7A61', border: 'rgba(255, 77, 45, 0.48)' },
  { bg: 'rgba(227, 179, 65, 0.18)', fg: '#F0C75E', border: 'rgba(227, 179, 65, 0.48)' },
  { bg: 'rgba(46, 196, 146, 0.18)', fg: '#5FE0B3', border: 'rgba(46, 196, 146, 0.48)' },
  { bg: 'rgba(225, 29, 72, 0.18)', fg: '#FB7185', border: 'rgba(225, 29, 72, 0.48)' },
  { bg: 'rgba(246, 242, 233, 0.16)', fg: '#F6F2E9', border: 'rgba(246, 242, 233, 0.42)' },
];

export const DEFAULT_PROFILES: ProfileItem[] = [
  { id: 'main', name: 'Main', colorIndex: 0, kind: 'main' },
  { id: 'kids', name: 'Kids', colorIndex: 1, kind: 'kids' },
];

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Cinephile',
  avatar: 'monogram',
  accentHex: '#FF4D2D',
  oledMode: false,
  reduceAnimations: false,
  compactMode: false,
  defaultServer: 'bingr',
  autoplayTrailer: false,
  showCWRow: true,
  notifications: true,
  adShieldDismissed: false,
  memberSince: Date.now(),
};

export function sanitizeServer(srv?: string | null): ServerId {
  if (srv === 'hindidub') return 'peachdub';
  if (srv === 'vidifypro') return 'vidfast';
  if (srv && VALID_SERVERS.includes(srv as ServerId)) {
    return srv as ServerId;
  }
  return 'bingr';
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Clear TMDB API cache entries first if quota is exceeded
    const keysToDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('pm_cache_')) keysToDelete.push(k);
    }
    keysToDelete.forEach((k) => localStorage.removeItem(k));
    try {
      localStorage.setItem(key, value);
    } catch {
      // Storage unavailable
    }
  }
}

/* ── Profiles ─────────────────────────────────────────── */

export function getProfiles(): ProfileItem[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(KEYS.profiles), null);
  if (!Array.isArray(parsed) || parsed.length === 0) {
    return [...DEFAULT_PROFILES];
  }
  const normalized: ProfileItem[] = parsed
    .filter((p): p is Partial<ProfileItem> => Boolean(p && typeof p === 'object'))
    .map((p, idx) => ({
      id: typeof p.id === 'string' && p.id ? p.id : `profile_${idx}`,
      name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 20) : `Profile ${idx + 1}`,
      colorIndex: typeof p.colorIndex === 'number' ? Math.abs(p.colorIndex) % PROFILE_SWATCHES.length : idx % PROFILE_SWATCHES.length,
      kind: p.kind === 'kids' ? 'kids' : p.kind === 'main' ? 'main' : 'custom',
    }));
  return normalized.length ? normalized : [...DEFAULT_PROFILES];
}

export function saveProfiles(profiles: ProfileItem[]): void {
  safeSetItem(KEYS.profiles, JSON.stringify(profiles.slice(0, 5)));
}

export function getActiveProfileId(): string {
  return localStorage.getItem(KEYS.activeProfile) || 'main';
}

export function setActiveProfileId(profileId: string): void {
  safeSetItem(KEYS.activeProfile, profileId);
}

/* ── Watchlist ────────────────────────────────────────── */

export function getWatchlist(): WatchlistItem[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(KEYS.watchlist), []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(
    (item): item is WatchlistItem =>
      Boolean(
        item &&
          typeof item === 'object' &&
          typeof (item as WatchlistItem).id === 'number' &&
          ((item as WatchlistItem).type === 'movie' || (item as WatchlistItem).type === 'tv')
      )
  );
}

export function saveWatchlist(list: WatchlistItem[]): void {
  safeSetItem(KEYS.watchlist, JSON.stringify(list));
}

export function isInWatchlist(list: WatchlistItem[], id: number, type: 'movie' | 'tv'): boolean {
  return list.some((item) => item.id === id && item.type === type);
}

export function toggleWatchlistItem(
  list: WatchlistItem[],
  item: Omit<WatchlistItem, 'addedAt'>
): { list: WatchlistItem[]; added: boolean } {
  const exists = isInWatchlist(list, item.id, item.type);
  if (exists) {
    const next = list.filter((w) => !(w.id === item.id && w.type === item.type));
    saveWatchlist(next);
    return { list: next, added: false };
  }
  const next: WatchlistItem[] = [{ ...item, addedAt: Date.now() }, ...list].slice(0, 120);
  saveWatchlist(next);
  return { list: next, added: true };
}

/* ── Continue Watching ────────────────────────────────── */

export function getContinueWatching(): ContinueWatchingItem[] {
  const parsed = safeParseJson<unknown>(localStorage.getItem(KEYS.continueWatching), []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter(
      (item): item is Partial<ContinueWatchingItem> & { id: number } =>
        Boolean(item && typeof item === 'object' && typeof (item as ContinueWatchingItem).id === 'number')
    )
    .map((item) => ({
      id: item.id,
      type: item.type === 'tv' ? ('tv' as const) : ('movie' as const),
      title: typeof item.title === 'string' && item.title ? item.title : 'Untitled',
      poster: typeof item.poster === 'string' ? item.poster : '',
      year: typeof item.year === 'string' ? item.year : '',
      imdb: typeof item.imdb === 'string' ? item.imdb : undefined,
      season: typeof item.season === 'number' && item.season > 0 ? item.season : 1,
      episode: typeof item.episode === 'number' && item.episode > 0 ? item.episode : 1,
      server: sanitizeServer(item.server),
      elapsedSeconds: typeof item.elapsedSeconds === 'number' && item.elapsedSeconds >= 0 ? item.elapsedSeconds : 0,
      runtimeMinutes: typeof item.runtimeMinutes === 'number' && item.runtimeMinutes > 0 ? item.runtimeMinutes : undefined,
      updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveContinueWatchingList(list: ContinueWatchingItem[]): void {
  safeSetItem(KEYS.continueWatching, JSON.stringify(list.slice(0, 24)));
}

export function upsertContinueWatching(
  current: ContinueWatchingItem[],
  entry: Omit<ContinueWatchingItem, 'updatedAt'>
): ContinueWatchingItem[] {
  const sanitized: ContinueWatchingItem = {
    ...entry,
    season: Math.max(1, entry.season || 1),
    episode: Math.max(1, entry.episode || 1),
    server: sanitizeServer(entry.server),
    elapsedSeconds: Math.max(0, entry.elapsedSeconds || 0),
    updatedAt: Date.now(),
  };
  const filtered = current.filter((c) => !(c.id === sanitized.id && c.type === sanitized.type));
  const next = [sanitized, ...filtered].slice(0, 24);
  saveContinueWatchingList(next);
  return next;
}

export function removeContinueWatchingItem(
  current: ContinueWatchingItem[],
  id: number,
  type: 'movie' | 'tv'
): ContinueWatchingItem[] {
  const next = current.filter((c) => !(c.id === id && c.type === type));
  saveContinueWatchingList(next);
  return next;
}

export function computeCWProgress(item: ContinueWatchingItem): number {
  const runtimeSec = (item.runtimeMinutes || (item.type === 'tv' ? 42 : 112)) * 60;
  if (item.elapsedSeconds <= 0) return 6;
  const pct = Math.round((item.elapsedSeconds / runtimeSec) * 100);
  return Math.max(6, Math.min(96, pct));
}

/* ── Settings & Preferences ───────────────────────────── */

export function getSettings(): UserSettings {
  const parsed = safeParseJson<Partial<UserSettings>>(localStorage.getItem(KEYS.settings), {});
  const memberSince =
    typeof parsed.memberSince === 'number' && parsed.memberSince > 0
      ? parsed.memberSince
      : Date.now();
  let accentHex = parsed.accentHex || DEFAULT_SETTINGS.accentHex;
  if (!localStorage.getItem('pm_v4_theme_migrated')) {
    if (accentHex.toUpperCase() === '#E11D48' || accentHex.toUpperCase() === '#3B82F6') {
      accentHex = DEFAULT_SETTINGS.accentHex;
    }
    safeSetItem('pm_v4_theme_migrated', '1');
  }
  const merged: UserSettings = {
    ...DEFAULT_SETTINGS,
    ...parsed,
    accentHex,
    defaultServer: sanitizeServer(parsed.defaultServer),
    memberSince,
  };
  if (!parsed.memberSince || parsed.accentHex !== accentHex) {
    safeSetItem(KEYS.settings, JSON.stringify(merged));
  }
  return merged;
}

export function saveSettings(next: UserSettings): void {
  safeSetItem(
    KEYS.settings,
    JSON.stringify({
      ...next,
      defaultServer: sanitizeServer(next.defaultServer),
    })
  );
}

export function getLang(): LangCode {
  const raw = localStorage.getItem(KEYS.lang);
  if (raw && VALID_LANGS.includes(raw as LangCode)) {
    return raw as LangCode;
  }
  return 'en';
}

export function saveLang(lang: LangCode): void {
  safeSetItem(KEYS.lang, lang);
}

export function getLastServer(fallback: ServerId = 'bingr'): ServerId {
  return sanitizeServer(localStorage.getItem(KEYS.server) || fallback);
}

export function saveLastServer(srv: ServerId): void {
  safeSetItem(KEYS.server, sanitizeServer(srv));
}

/* ── Backup & Storage Diagnostics ─────────────────────── */

export interface BackupPayload {
  version: number;
  exportedAt: string;
  watchlist: WatchlistItem[];
  continueWatching: ContinueWatchingItem[];
  settings: UserSettings;
  profiles: ProfileItem[];
  lang: LangCode;
}

export function exportBackup(): BackupPayload {
  return {
    version: 4,
    exportedAt: new Date().toISOString(),
    watchlist: getWatchlist(),
    continueWatching: getContinueWatching(),
    settings: getSettings(),
    profiles: getProfiles(),
    lang: getLang(),
  };
}

export function importBackup(jsonText: string): BackupPayload {
  const data = JSON.parse(jsonText) as Partial<BackupPayload>;
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid backup JSON');
  }
  if (Array.isArray(data.watchlist)) {
    saveWatchlist(data.watchlist);
  }
  if (Array.isArray(data.continueWatching)) {
    saveContinueWatchingList(
      data.continueWatching.map((c) => ({
        ...c,
        server: sanitizeServer(c.server),
      }))
    );
  }
  if (data.settings && typeof data.settings === 'object') {
    saveSettings({
      ...DEFAULT_SETTINGS,
      ...data.settings,
      defaultServer: sanitizeServer(data.settings.defaultServer),
    });
  }
  if (Array.isArray(data.profiles) && data.profiles.length > 0) {
    saveProfiles(data.profiles);
  }
  if (data.lang && VALID_LANGS.includes(data.lang)) {
    saveLang(data.lang);
  }
  return exportBackup();
}

export function clearTmdbCache(): number {
  let removed = 0;
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && (k.startsWith('pm_cache_') || k.startsWith('pm_'))) {
      if (k.startsWith('pm_cache_')) keys.push(k);
    }
  }
  keys.forEach((k) => {
    localStorage.removeItem(k);
    removed++;
  });
  return removed;
}

export function resetAllData(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('pm_')) keys.push(k);
  }
  keys.forEach((k) => localStorage.removeItem(k));
}

export function getStorageStats(): {
  totalBytes: number;
  cacheBytes: number;
  userBytes: number;
  formattedTotal: string;
  percentOf5MB: number;
} {
  let totalBytes = 0;
  let cacheBytes = 0;
  let userBytes = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k) continue;
    const v = localStorage.getItem(k) || '';
    const bytes = (k.length + v.length) * 2;
    totalBytes += bytes;
    if (k.startsWith('pm_cache_')) {
      cacheBytes += bytes;
    } else if (k.startsWith('pm_')) {
      userBytes += bytes;
    }
  }
  const kb = totalBytes / 1024;
  const formattedTotal = kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.round(kb)} KB`;
  const percentOf5MB = Math.min(100, Math.max(1, Math.round((totalBytes / (5 * 1024 * 1024)) * 100)));
  return { totalBytes, cacheBytes, userBytes, formattedTotal, percentOf5MB };
}

/* ── Cinema Audio Chord ───────────────────────────────── */

export function playStartupSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 1.45);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.14, now + 0.14);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

    filter.connect(master);
    master.connect(ctx.destination);

    // Warm A24 / Apple TV+ open-fifth cinema chord (D3, A3, E4)
    const freqs = [146.83, 220.0, 329.63];
    freqs.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(hz, now);
      osc.detune.setValueAtTime(idx === 1 ? -4 : idx === 2 ? 4 : 0, now);
      osc.connect(filter);
      osc.start(now + idx * 0.04);
      osc.stop(now + 1.55);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1800);
  } catch {
    // Ignore autoplay restriction
  }
}
