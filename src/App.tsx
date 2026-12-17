import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  ChevronRight,
  Clock,
  Compass,
  Globe,
  Home,
  KeyRound,
  Search,
  Shuffle,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { AvatarBadge } from './components/AvatarBadge';
import { BrowseGenresView } from './components/BrowseGenresView';
import { DetailModal } from './components/DetailModal';
import { FaqView } from './components/FaqView';
import { HeroBillboard } from './components/HeroBillboard';
import { InstallModal } from './components/InstallModal';
import { MediaCard } from './components/MediaCard';
import { MediaRow } from './components/MediaRow';
import { PlayerView } from './components/PlayerView';
import { ProfileGate } from './components/ProfileGate';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ShortcutsModal } from './components/ShortcutsModal';
import { SpotlightModal } from './components/SpotlightModal';
import { StudioHubs } from './components/StudioHubs';
import { I18N, LANGS } from './i18n/translations';
import {
  getActiveProfileId,
  getContinueWatching,
  getLang,
  getLastServer,
  getProfiles,
  getSettings,
  getWatchlist,
  isInWatchlist,
  PROFILE_SWATCHES,
  removeContinueWatchingItem,
  saveLang,
  saveLastServer,
  saveProfiles,
  saveSettings,
  setActiveProfileId,
  toggleWatchlistItem,
  upsertContinueWatching,
} from './services/storage';
import {
  backdropUrl,
  BROWSE_GENRES,
  BROWSE_LANGUAGES,
  getTitle,
  getType,
  getYear,
  MissingApiKeyError,
  posterUrl,
  TMDB,
} from './services/tmdb';
import type {
  ContinueWatchingItem,
  LangCode,
  MediaItem,
  MediaType,
  NotificationItem,
  ProfileItem,
  ServerId,
  StudioHubDef,
  UserSettings,
  WatchlistItem,
} from './types/media';

type ViewMode =
  | 'home'
  | 'movies'
  | 'tv'
  | 'browse'
  | 'watchlist'
  | 'continue'
  | 'search'
  | 'player'
  | 'faq';

interface PlayerRoute {
  id: number;
  type: MediaType;
  season: number;
  episode: number;
  server: ServerId;
  startSeconds?: number;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(244, 244, 245, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

type MoodId = 'all' | 'mind' | 'adrenaline' | 'drama' | 'desi' | 'anime';

const MOODS: Array<{ id: MoodId; label: string }> = [
  { id: 'all', label: 'All Reels' },
  { id: 'mind', label: 'Mind-Bending' },
  { id: 'adrenaline', label: 'Pure Adrenaline' },
  { id: 'drama', label: 'Midnight Drama' },
  { id: 'desi', label: 'Bollywood & Desi' },
  { id: 'anime', label: 'Late-Night Anime' },
];

export function App() {
  // User & Profile State
  const [profiles, setProfiles] = useState<ProfileItem[]>(() => getProfiles());
  const [activeProfileId, setActiveProfileIdState] = useState<string>(() => getActiveProfileId());
  const [gateOpen, setGateOpen] = useState<boolean>(true);
  const [settings, setSettings] = useState<UserSettings>(() => getSettings());
  const [lang, setLang] = useState<LangCode>(() => getLang());
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => getWatchlist());
  const [cwList, setCwList] = useState<ContinueWatchingItem[]>(() => getContinueWatching());

  // Navigation & Overlays
  const [view, setView] = useState<ViewMode>('home');
  const [browseInitialGenre, setBrowseInitialGenre] = useState<number | undefined>(undefined);
  const [browseInitialLang, setBrowseInitialLang] = useState<string | undefined>(undefined);
  const [activeStudio, setActiveStudio] = useState<StudioHubDef | null>(null);
  const [discoverTab, setDiscoverTab] = useState<'moods' | 'genres' | 'languages'>('moods');
  const [activeMood, setActiveMood] = useState<MoodId>('all');
  const [playerRoute, setPlayerRoute] = useState<PlayerRoute | null>(null);
  const [detailTarget, setDetailTarget] = useState<{ id: number; type: MediaType } | null>(null);
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [installDismissed, setInstallDismissed] = useState<boolean>(
    () => localStorage.getItem('pm_install_dismissed') === '1'
  );
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as unknown as { standalone?: boolean }).standalone));
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [missingApiKey, setMissingApiKey] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogRetryNonce, setCatalogRetryNonce] = useState(0);

  // Full Search View State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchTypeFilter, setSearchTypeFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [searchYearFilter, setSearchYearFilter] = useState('');
  const [searchMinRating, setSearchMinRating] = useState('');

  // Home Catalog Rows
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [trending, setTrending] = useState<MediaItem[]>([]);
  const [popularMovies, setPopularMovies] = useState<MediaItem[]>([]);
  const [popularTV, setPopularTV] = useState<MediaItem[]>([]);
  const [topRated, setTopRated] = useState<MediaItem[]>([]);
  const [bollywood, setBollywood] = useState<MediaItem[]>([]);
  const [marathi, setMarathi] = useState<MediaItem[]>([]);
  const [anime, setAnime] = useState<MediaItem[]>([]);
  const [becauseTitle, setBecauseTitle] = useState<string | null>(null);
  const [becauseItems, setBecauseItems] = useState<MediaItem[]>([]);

  const dict = I18N[lang];
  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0];
  const kidsMode = activeProfile?.kind === 'kids';

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Dynamic Accent + Display Mode classes
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', settings.accentHex);
    root.style.setProperty('--accent-soft', hexToRgba(settings.accentHex, 0.16));
    root.style.setProperty('--accent-glow', hexToRgba(settings.accentHex, 0.38));

    document.body.classList.toggle('oled', settings.oledMode);
    document.body.classList.toggle('compact', settings.compactMode);
    document.body.classList.toggle('reduce-motion', settings.reduceAnimations);
  }, [settings]);

  // Modal Scroll Lock
  useEffect(() => {
    document.body.classList.toggle(
      'modal-open',
      Boolean(detailTarget || settingsOpen || shortcutsOpen || spotlightOpen || installModalOpen || gateOpen)
    );
  }, [detailTarget, settingsOpen, shortcutsOpen, spotlightOpen, installModalOpen, gateOpen]);

  // Scroll Progress Hairline & Nav Scroll State
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
      document.documentElement.style.setProperty('--scroll-progress', `${pct.toFixed(1)}%`);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // PWA Install Prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPwaPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Hash Routing (only react to mount/hashchange, never reload active player when cwList updates)
  const parseHashRoute = useCallback(() => {
    const h = window.location.hash.replace(/^#/, '');
    if (!h) return;
    if (h.startsWith('player/')) {
      const parts = h.split('/');
      const type = parts[1] === 'tv' ? 'tv' : 'movie';
      const id = Number(parts[2]);
      if (!Number.isNaN(id) && id > 0) {
        const sMatch = parts[3]?.match(/^s(\d+)$/i);
        const eMatch = parts[4]?.match(/^e(\d+)$/i);
        const existingCW = getContinueWatching().find((c) => c.id === id && c.type === type);
        const season = sMatch ? Number(sMatch[1]) : existingCW?.season || 1;
        const episode = eMatch ? Number(eMatch[1]) : existingCW?.episode || 1;
        const matchesSameEp =
          existingCW && (type === 'movie' || (existingCW.season === season && existingCW.episode === episode));
        setPlayerRoute({
          id,
          type,
          season,
          episode,
          server: existingCW?.server || getLastServer(getSettings().defaultServer),
          startSeconds: matchesSameEp ? existingCW.elapsedSeconds : 0,
        });
        setView('player');
        setGateOpen(false);
        return;
      }
    }
    const validViews: ViewMode[] = ['home', 'movies', 'tv', 'browse', 'watchlist', 'continue', 'faq'];
    if (validViews.includes(h as ViewMode)) {
      setView(h as ViewMode);
    }
  }, []);

  useEffect(() => {
    parseHashRoute();
    window.addEventListener('hashchange', parseHashRoute);
    return () => window.removeEventListener('hashchange', parseHashRoute);
  }, [parseHashRoute]);

  const navigate = useCallback(
    (nextView: ViewMode, genreId?: number, studio?: StudioHubDef | null, langCode?: string) => {
      if (studio !== undefined) setActiveStudio(studio);
      else if (nextView !== 'browse') setActiveStudio(null);

      if (genreId !== undefined) {
        setActiveStudio(null);
        setBrowseInitialGenre(genreId);
      }

      if (langCode !== undefined) {
        setActiveStudio(null);
        setBrowseInitialLang(langCode);
      } else if (nextView !== 'browse' || studio || genreId !== undefined) {
        setBrowseInitialLang('');
      }

      setView(nextView);
      setLangMenuOpen(false);
      setNotifOpen(false);
      if (nextView !== 'player') {
        window.history.replaceState(null, '', `#${nextView}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handlePlay = useCallback(
    (
      id: number,
      type: MediaType,
      opts?: { season?: number; episode?: number; server?: ServerId }
    ) => {
      const existing = cwList.find((c) => c.id === id && c.type === type);
      const season = Math.max(1, opts?.season ?? existing?.season ?? 1);
      const episode = Math.max(1, opts?.episode ?? existing?.episode ?? 1);
      const server = opts?.server ?? existing?.server ?? getLastServer(settings.defaultServer);
      const matchesSameEp =
        existing && (type === 'movie' || (existing.season === season && existing.episode === episode));

      setDetailTarget(null);
      setSpotlightOpen(false);
      setPlayerRoute({
        id,
        type,
        season,
        episode,
        server,
        startSeconds: matchesSameEp ? existing.elapsedSeconds : 0,
      });
      setView('player');
      const nextHash =
        type === 'tv' ? `#player/tv/${id}/s${season}/e${episode}` : `#player/movie/${id}`;
      window.history.replaceState(null, '', nextHash);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [cwList, settings.defaultServer]
  );

  // Fetch Home Catalog Rows
  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    setMissingApiKey(false);
    setCatalogError(null);

    const loadAll = async () => {
      try {
        if (kidsMode) {
          const [famMovies, animTV, topRes] = await Promise.all([
            TMDB.discoverFiltered({ type: 'movie', genre: 10751, sort: 'popularity.desc' }, 1, lang),
            TMDB.discoverFiltered({ type: 'tv', genre: 10762, sort: 'popularity.desc' }, 1, lang),
            TMDB.discoverFiltered({ type: 'movie', genre: 16, sort: 'vote_average.desc', rating: '7' }, 1, lang),
          ]);
          if (cancelled) return;
          setTrending(famMovies.results);
          setPopularMovies(famMovies.results);
          setPopularTV(animTV.results);
          setTopRated(topRes.results);
          setBollywood([]);
          setMarathi([]);
          setAnime(animTV.results);
        } else {
          const results = await Promise.allSettled([
            TMDB.trending(lang),
            TMDB.popularMovies(lang),
            TMDB.popularTV(lang),
            TMDB.topRated(lang),
            TMDB.indian(lang),
            TMDB.marathi(lang),
            TMDB.anime(lang),
          ]);
          if (cancelled) return;

          const missing = results.some(
            (r) => r.status === 'rejected' && r.reason instanceof MissingApiKeyError
          );
          if (missing) setMissingApiKey(true);

          const anySuccess = results.some((r) => r.status === 'fulfilled');
          if (!anySuccess && !missing) {
            const firstErr = results.find((r) => r.status === 'rejected');
            const msg =
              firstErr && firstErr.status === 'rejected' && firstErr.reason instanceof Error
                ? firstErr.reason.message
                : 'Failed to reach TMDB API';
            setCatalogError(msg);
          }

          if (results[0].status === 'fulfilled') setTrending(results[0].value.results);
          if (results[1].status === 'fulfilled') setPopularMovies(results[1].value.results);
          if (results[2].status === 'fulfilled') setPopularTV(results[2].value.results);
          if (results[3].status === 'fulfilled') setTopRated(results[3].value.results);
          if (results[4].status === 'fulfilled') setBollywood(results[4].value.results);
          if (results[5].status === 'fulfilled') setMarathi(results[5].value.results);
          if (results[6].status === 'fulfilled') setAnime(results[6].value.results);
        }
      } catch (e) {
        if (cancelled) return;
        if (e instanceof MissingApiKeyError) setMissingApiKey(true);
        else setCatalogError(e instanceof Error ? e.message : 'Failed to load catalog');
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [lang, kidsMode, catalogRetryNonce]);

  // Personalized Recommendations
  useEffect(() => {
    const seeds = [
      ...cwList.slice(0, 2).map((c) => ({ id: c.id, type: c.type, title: c.title })),
      ...watchlist.slice(0, 2).map((w) => ({ id: w.id, type: w.type, title: w.title })),
    ];
    if (seeds.length === 0 || kidsMode) {
      setBecauseTitle(null);
      setBecauseItems([]);
      return;
    }

    let cancelled = false;
    const primary = seeds[0];
    Promise.allSettled(
      seeds.slice(0, 2).map((s) => TMDB.recommendations(s.type, s.id, lang))
    ).then((resList) => {
      if (cancelled) return;
      const seen = new Set<number>();
      const collected: MediaItem[] = [];
      resList.forEach((r) => {
        if (r.status === 'fulfilled') {
          r.value.results.forEach((item) => {
            if (!seen.has(item.id) && item.poster_path) {
              seen.add(item.id);
              collected.push(item);
            }
          });
        }
      });
      setBecauseTitle(primary.title);
      setBecauseItems(collected.slice(0, 18));
    });

    return () => {
      cancelled = true;
    };
  }, [cwList, watchlist, lang, kidsMode]);

  // Episode Alert Notifications
  useEffect(() => {
    if (!settings.notifications) {
      setNotifications([]);
      return;
    }
    const tvSeeds = new Map<number, { id: number; title: string; poster: string; year: string }>();
    watchlist.filter((w) => w.type === 'tv').forEach((w) => tvSeeds.set(w.id, w));
    cwList.filter((c) => c.type === 'tv').forEach((c) => tvSeeds.set(c.id, c));

    const ids = Array.from(tvSeeds.values()).slice(0, 6);
    if (ids.length === 0) {
      setNotifications([]);
      return;
    }

    let cancelled = false;
    const twoWeeksAgo = Date.now() - 14 * 24 * 3600 * 1000;

    Promise.allSettled(ids.map((s) => TMDB.details('tv', s.id, lang))).then((resList) => {
      if (cancelled) return;
      const alerts: NotificationItem[] = [];
      resList.forEach((r) => {
        if (r.status === 'fulfilled' && r.value.last_episode_to_air) {
          const ep = r.value.last_episode_to_air;
          const airedTs = Date.parse(ep.air_date);
          if (!Number.isNaN(airedTs) && airedTs >= twoWeeksAgo && airedTs <= Date.now()) {
            alerts.push({
              id: r.value.id,
              title: getTitle(r.value),
              poster: posterUrl(r.value.poster_path, 'w185'),
              year: getYear(r.value),
              season: ep.season_number,
              episode: ep.episode_number,
              airDate: ep.air_date,
            });
          }
        }
      });
      setNotifications(alerts);
    });

    return () => {
      cancelled = true;
    };
  }, [settings.notifications, watchlist, cwList, lang]);

  const executeFullSearch = useCallback(
    async (queryText: string) => {
      const q = queryText.trim();
      if (!q) return;
      setSearchQuery(q);
      setView('search');
      setSearchLoading(true);
      try {
        const res = await TMDB.search(q, lang);
        setSearchResults(
          res.results.filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
        );
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    },
    [lang]
  );

  // Global Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const inInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotlightOpen((o) => !o);
        return;
      }

      if (e.key === 'Escape') {
        setSpotlightOpen(false);
        setLangMenuOpen(false);
        setNotifOpen(false);
        setSettingsOpen(false);
        setShortcutsOpen(false);
        setInstallModalOpen(false);
        return;
      }

      if (inInput) return;

      switch (e.key) {
        case '/':
          e.preventDefault();
          setSpotlightOpen(true);
          break;
        case '?':
          e.preventDefault();
          setShortcutsOpen((s) => !s);
          break;
        case 'h':
        case 'H':
          navigate('home');
          break;
        case 'b':
        case 'B':
          navigate('browse');
          break;
        case 'l':
        case 'L':
          navigate('watchlist');
          break;
        case 's':
        case 'S':
          setSettingsOpen((s) => !s);
          break;
        case 'n':
        case 'N':
          setNotifOpen((n) => !n);
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  const handleToggleWatchlist = useCallback(
    (item: MediaItem) => {
      const type = getType(item);
      const title = getTitle(item);
      const res = toggleWatchlistItem(watchlist, {
        id: item.id,
        type,
        title,
        poster: posterUrl(item.poster_path, 'w342'),
        year: getYear(item),
        rating: item.vote_average,
      });
      setWatchlist(res.list);
      showToast(res.added ? `Saved "${title}"` : `Removed "${title}"`);
    },
    [watchlist, showToast]
  );

  const handleShare = useCallback(
    async (title: string, id: number, type: MediaType) => {
      const shareUrl = `${window.location.origin}/#player/${type}/${id}`;
      try {
        if (navigator.share) {
          await navigator.share({ title: `Watch ${title} on ProofyMax`, url: shareUrl });
        } else {
          await navigator.clipboard.writeText(shareUrl);
          showToast('Stream link copied to clipboard.');
        }
      } catch {
        // Ignored
      }
    },
    [showToast]
  );

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleReloadAllLocalState = useCallback(() => {
    setSettings(getSettings());
    setWatchlist(getWatchlist());
    setCwList(getContinueWatching());
    setProfiles(getProfiles());
    setActiveProfileIdState(getActiveProfileId());
    setLang(getLang());
  }, []);

  const cwItemsAsMedia: MediaItem[] = useMemo(
    () =>
      cwList.map((c) => ({
        id: c.id,
        media_type: c.type,
        title: c.title,
        name: c.title,
        release_date: c.type === 'movie' ? c.year : undefined,
        first_air_date: c.type === 'tv' ? c.year : undefined,
      })),
    [cwList]
  );

  const cwMap = useMemo(() => {
    const m = new Map<string, ContinueWatchingItem>();
    cwList.forEach((c) => m.set(`${c.type}_${c.id}`, c));
    return m;
  }, [cwList]);

  const filteredSearchResults = useMemo(() => {
    return searchResults.filter((item) => {
      const t = getType(item);
      if (searchTypeFilter !== 'all' && t !== searchTypeFilter) return false;
      if (searchYearFilter && getYear(item) !== searchYearFilter) return false;
      if (searchMinRating && (item.vote_average || 0) < Number(searchMinRating)) return false;
      return true;
    });
  }, [searchResults, searchTypeFilter, searchYearFilter, searchMinRating]);

  const heroSlides = useMemo(
    () => (kidsMode ? popularMovies : trending).filter((i) => i.backdrop_path),
    [kidsMode, popularMovies, trending]
  );

  const moodItems = useMemo(() => {
    if (activeMood === 'all') return [];
    const pool = [...trending, ...popularMovies, ...popularTV, ...topRated, ...bollywood, ...anime];
    const unique = pool.filter((m, idx, arr) => arr.findIndex((x) => x.id === m.id) === idx);
    switch (activeMood) {
      case 'mind':
        return unique.filter((m) => m.genre_ids?.some((g) => g === 878 || g === 9648 || g === 53 || g === 10765));
      case 'adrenaline':
        return unique.filter((m) => m.genre_ids?.some((g) => g === 28 || g === 80 || g === 10759));
      case 'drama':
        return unique.filter((m) => m.genre_ids?.some((g) => g === 18 || g === 10749));
      case 'desi':
        return [...bollywood, ...marathi];
      case 'anime':
        return anime;
      default:
        return [];
    }
  }, [activeMood, trending, popularMovies, popularTV, topRated, bollywood, marathi, anime]);

  const handleSurprise = useCallback(() => {
    const pool = [
      ...trending,
      ...popularMovies,
      ...popularTV,
      ...topRated,
      ...(kidsMode ? [] : [...bollywood, ...anime]),
    ].filter((i) => (i.vote_average || 0) >= 6.8 && i.poster_path);
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const type = getType(pick);
    showToast(`Reel Pick: ${getTitle(pick)}`);
    setDetailTarget({ id: pick.id, type });
  }, [trending, popularMovies, popularTV, topRated, bollywood, anime, kidsMode, showToast]);

  const isSavedLookup = useCallback(
    (id: number, type: MediaType) => isInWatchlist(watchlist, id, type),
    [watchlist]
  );

  return (
    <>
      <div className="scroll-hairline" aria-hidden="true">
        <div className="scroll-hairline-fill" />
      </div>

      {/* Who's Watching with Living Poster Wall Backdrop */}
      {gateOpen && (
        <ProfileGate
          profiles={profiles}
          posterWallItems={[...trending, ...popularMovies]}
          onSelectProfile={(p) => {
            setActiveProfileId(p.id);
            setActiveProfileIdState(p.id);
            setGateOpen(false);
          }}
          onAddProfile={(name, colorIndex) => {
            const created: ProfileItem = {
              id: `p_${Date.now()}`,
              name,
              colorIndex,
              kind: 'custom',
            };
            const next = [...profiles, created].slice(0, 5);
            setProfiles(next);
            saveProfiles(next);
            showToast(`Created profile "${name}"`);
          }}
          onDeleteProfile={(id) => {
            if (profiles.length <= 1) return;
            const next = profiles.filter((p) => p.id !== id);
            setProfiles(next);
            saveProfiles(next);
            if (activeProfileId === id) {
              setActiveProfileId(next[0].id);
              setActiveProfileIdState(next[0].id);
            }
          }}
        />
      )}

      {/* Floating Centered Navigation Capsule (Hidden in Theater Player) */}
      {view !== 'player' && (
      <div className="floating-nav-wrap">
        <header className={`floating-nav${scrolled ? ' scrolled' : ''}`}>
          <button
            type="button"
            className="logo-glow"
            style={{ fontSize: '1.18rem' }}
            onClick={() => navigate('home')}
          >
            <span className="brand-shimmer">PROOFYMAX</span>
          </button>

          <nav className="nav-pills" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-pill-btn${view === 'home' ? ' active' : ''}`}
              onClick={() => navigate('home')}
            >
              {dict.home}
            </button>
            <button
              type="button"
              className={`nav-pill-btn${view === 'movies' ? ' active' : ''}`}
              onClick={() => navigate('movies')}
            >
              {dict.movies}
            </button>
            <button
              type="button"
              className={`nav-pill-btn${view === 'tv' ? ' active' : ''}`}
              onClick={() => navigate('tv')}
            >
              {dict.tvShows}
            </button>
            <button
              type="button"
              className={`nav-pill-btn${view === 'browse' ? ' active' : ''}`}
              onClick={() => navigate('browse')}
            >
              {dict.browse}
            </button>
            <button
              type="button"
              className={`nav-pill-btn${view === 'watchlist' ? ' active' : ''}`}
              onClick={() => navigate('watchlist')}
            >
              <span>{dict.myList}</span>
              {watchlist.length > 0 && (
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    padding: '1px 6px',
                    borderRadius: 999,
                    background: 'var(--accent)',
                    color: '#fff',
                  }}
                >
                  {watchlist.length}
                </span>
              )}
            </button>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="search-trigger-btn desktop-only-search"
              aria-label="Open Search (Cmd+K)"
              onClick={() => setSpotlightOpen(true)}
            >
              <Search size={14} />
              <span>{dict.search}</span>
              <span className="kbd-chip">⌘K</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              style={{ width: 36, minWidth: 36, height: 36, minHeight: 36 }}
              title="Surprise Me (Random Pick)"
              aria-label="Surprise Me"
              onClick={handleSurprise}
            >
              <Shuffle size={14} />
            </button>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 36, minWidth: 36, height: 36, minHeight: 36 }}
                aria-label={dict.language}
                title={LANGS[lang].label}
                onClick={() => {
                  setLangMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
              >
                <Globe size={15} />
              </button>

              {langMenuOpen && (
                <div
                  className="surface-panel"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: 168,
                    overflow: 'hidden',
                    zIndex: 700,
                    boxShadow: '0 20px 48px rgba(0,0,0,0.8)',
                  }}
                >
                  {(Object.keys(LANGS) as LangCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setLang(code);
                        saveLang(code);
                        setLangMenuOpen(false);
                        showToast(`Language: ${LANGS[code].label}`);
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: lang === code ? 'var(--surface-2)' : 'transparent',
                        borderBottom: '1px solid var(--line)',
                        fontSize: '0.85rem',
                      }}
                    >
                      <span>{LANGS[code].label}</span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-3)' }}>
                        {LANGS[code].flag}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 36, minWidth: 36, height: 36, minHeight: 36 }}
                aria-label={dict.notifications}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setLangMenuOpen(false);
                }}
              >
                <Bell size={15} />
                {notifications.length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 7,
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: 'var(--accent)',
                    }}
                  />
                )}
              </button>

              {notifOpen && (
                <div
                  className="surface-panel"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    right: 0,
                    width: 'min(310px, 86vw)',
                    padding: 12,
                    zIndex: 700,
                    boxShadow: '0 20px 48px rgba(0,0,0,0.8)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <strong style={{ fontSize: '0.86rem' }}>{dict.notifications}</strong>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-4)' }}>
                      LAST 14D
                    </span>
                  </div>

                  {notifications.length === 0 ? (
                    <p style={{ margin: '8px 0 4px', fontSize: '0.82rem', color: 'var(--ink-3)' }}>
                      {dict.noNotifications}
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {notifications.map((n) => (
                        <button
                          key={`${n.id}_${n.season}_${n.episode}`}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            handlePlay(n.id, 'tv', { season: n.season, episode: n.episode });
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: 7,
                            borderRadius: 10,
                            background: 'var(--surface-2)',
                            textAlign: 'left',
                          }}
                        >
                          {n.poster && (
                            <img src={n.poster} alt="" style={{ width: 34, height: 48, borderRadius: 6, objectFit: 'cover' }} />
                          )}
                          <div>
                            <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>{n.title}</div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--accent)' }}>
                              {dict.newEpisode}: S{n.season}·E{n.episode}
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-4)' }}>
                              {n.airDate}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Open Preferences"
              style={{ padding: 0, borderRadius: 999 }}
              onClick={() => setSettingsOpen(true)}
            >
              <AvatarBadge
                avatar={settings.avatar}
                name={settings.displayName || activeProfile?.name}
                size={36}
                accentColor={PROFILE_SWATCHES[activeProfile?.colorIndex || 0]?.fg}
              />
            </button>
          </div>
        </header>
      </div>
      )}

      {/* Banners */}
      {missingApiKey && (
        <div
          className="surface-panel"
          style={{
            margin: '86px var(--pad-x) 0',
            padding: '12px 16px',
            borderColor: 'rgba(245, 158, 11, 0.45)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: '0.86rem',
          }}
        >
          <KeyRound size={18} style={{ color: 'var(--gold)', flexShrink: 0 }} />
          <span>
            Add <code>TMDB_API_KEY</code> to <code>.env.local</code> or Vercel Environment Variables.
          </span>
        </div>
      )}

      {catalogError && !missingApiKey && (
        <div
          className="surface-panel"
          style={{
            margin: '86px var(--pad-x) 0',
            padding: '12px 16px',
            borderColor: 'rgba(239, 68, 68, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: '0.86rem',
          }}
        >
          <span>
            <strong>TMDB Connection Issue:</strong> {catalogError}
          </span>
          <button
            type="button"
            className="filter-chip active"
            onClick={() => setCatalogRetryNonce((n) => n + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main>
        {view === 'home' && (
          <>
            <HeroBillboard
              slides={heroSlides}
              lang={lang}
              loading={catalogLoading}
              autoplayTrailer={settings.autoplayTrailer}
              isSaved={isSavedLookup}
              onPlay={handlePlay}
              onOpenDetails={(id, type) => setDetailTarget({ id, type })}
              onToggleWatchlist={handleToggleWatchlist}
              onRetry={() => setCatalogRetryNonce((n) => n + 1)}
            />

            {/* Unified Single-Row Apple Discover Bar (Moods / Genres / Languages) */}
            {!kidsMode && (
              <div className="discover-dock" aria-label="Discover filters">
                <div className="segmented-pill" role="tablist" aria-label="Discover category" style={{ flexShrink: 0 }}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={discoverTab === 'moods'}
                    className={discoverTab === 'moods' ? 'active' : ''}
                    onClick={() => setDiscoverTab('moods')}
                  >
                    Moods
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={discoverTab === 'genres'}
                    className={discoverTab === 'genres' ? 'active' : ''}
                    onClick={() => setDiscoverTab('genres')}
                  >
                    Genres
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={discoverTab === 'languages'}
                    className={discoverTab === 'languages' ? 'active' : ''}
                    onClick={() => setDiscoverTab('languages')}
                  >
                    Languages
                  </button>
                </div>

                <div className="discover-pills-scroll scrollbar-hide">
                  {discoverTab === 'moods' &&
                    MOODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`mood-pill${activeMood === m.id ? ' active' : ''}`}
                        onClick={() => setActiveMood(m.id)}
                      >
                        {m.label}
                      </button>
                    ))}

                  {discoverTab === 'genres' && (
                    <>
                      {BROWSE_GENRES.slice(0, 10).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          className="filter-chip"
                          onClick={() => navigate('browse', g.id)}
                        >
                          {g.name}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="filter-chip active"
                        onClick={() => navigate('browse')}
                      >
                        <span>All</span>
                        <ChevronRight size={13} />
                      </button>
                    </>
                  )}

                  {discoverTab === 'languages' &&
                    BROWSE_LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        className="lang-hub-pill"
                        onClick={() => navigate('browse', 0, null, l.code)}
                      >
                        <span className="lang-hub-code">{l.tag}</span>
                        <span>{l.name}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="shelves-stack">
              {activeMood !== 'all' && moodItems.length > 0 && (
                <MediaRow
                  kicker="Mood Selection"
                  title={MOODS.find((m) => m.id === activeMood)?.label || 'Curated'}
                  items={moodItems}
                  watchlist={watchlist}
                  onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                  onPlay={handlePlay}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              )}
              {settings.showCWRow && cwItemsAsMedia.length > 0 && (
                <MediaRow
                  kicker="Resume Playback"
                  title={dict.continueWatching}
                  items={cwItemsAsMedia}
                  cwMap={cwMap}
                  watchlist={watchlist}
                  onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                  onPlay={handlePlay}
                  onToggleWatchlist={handleToggleWatchlist}
                  onRemoveCW={(id, type) => {
                    setCwList((prev) => removeContinueWatchingItem(prev, id, type));
                    showToast('Removed from Continue Watching');
                  }}
                />
              )}

              {becauseTitle && becauseItems.length > 0 && (
                <MediaRow
                  kicker="Matched For You"
                  title={`${dict.becauseYouWatched} ${becauseTitle}`}
                  items={becauseItems}
                  watchlist={watchlist}
                  onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                  onPlay={handlePlay}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              )}

              <MediaRow
                kicker="Global Charts"
                title={dict.top10}
                top10
                items={trending.slice(0, 10)}
                loading={catalogLoading}
                watchlist={watchlist}
                onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                onPlay={handlePlay}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRow
                kicker="Live Stream"
                title={dict.trending}
                items={trending}
                loading={catalogLoading}
                watchlist={watchlist}
                onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                onPlay={handlePlay}
                onToggleWatchlist={handleToggleWatchlist}
              />

              {/* Channels & Studios Single-Row Rail */}
              {!kidsMode && (
                <StudioHubs
                  onSelectStudio={(hub) => navigate('browse', undefined, hub)}
                />
              )}

              <MediaRow
                kicker="Feature Cinema"
                title={dict.popularMovies}
                items={popularMovies}
                loading={catalogLoading}
                watchlist={watchlist}
                onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                onPlay={handlePlay}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRow
                kicker="Series"
                title={dict.popularTV}
                items={popularTV}
                loading={catalogLoading}
                watchlist={watchlist}
                onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                onPlay={handlePlay}
                onToggleWatchlist={handleToggleWatchlist}
              />

              <MediaRow
                kicker="Highest Rated"
                title={dict.topRated}
                items={topRated}
                loading={catalogLoading}
                watchlist={watchlist}
                onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                onPlay={handlePlay}
                onToggleWatchlist={handleToggleWatchlist}
              />

              {!kidsMode && (
                <>
                  <MediaRow
                    kicker="Indian Hits"
                    title={dict.bollywood}
                    items={bollywood}
                    loading={catalogLoading}
                    watchlist={watchlist}
                    onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                    onPlay={handlePlay}
                    onToggleWatchlist={handleToggleWatchlist}
                  />

                  <MediaRow
                    kicker="Regional Spotlight"
                    title={dict.marathiCinema}
                    items={marathi}
                    loading={catalogLoading}
                    watchlist={watchlist}
                    onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                    onPlay={handlePlay}
                    onToggleWatchlist={handleToggleWatchlist}
                  />
                </>
              )}

              <MediaRow
                kicker="Japanese Animation"
                title={dict.anime}
                items={anime}
                loading={catalogLoading}
                watchlist={watchlist}
                onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                onPlay={handlePlay}
                onToggleWatchlist={handleToggleWatchlist}
              />
            </div>
          </>
        )}

        {view === 'movies' && (
          <section className="page-shell">
            <div className="page-header">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Cinema Catalog
                </div>
                <h1 className="page-title">{dict.movies}</h1>
              </div>
              <button type="button" className="cta-secondary" onClick={() => navigate('browse')}>
                <SlidersHorizontal size={15} />
                <span>Genre Filters</span>
              </button>
            </div>
            <div className="media-grid">
              {[...popularMovies, ...topRated, ...bollywood]
                .filter((m, idx, arr) => arr.findIndex((x) => x.id === m.id) === idx)
                .map((m) => (
                  <MediaCard
                    key={`m_${m.id}`}
                    item={{ ...m, media_type: 'movie' }}
                    inWatchlist={isSavedLookup(m.id, 'movie')}
                    onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                    onPlay={handlePlay}
                    onToggleWatchlist={handleToggleWatchlist}
                  />
                ))}
            </div>
          </section>
        )}

        {view === 'tv' && (
          <section className="page-shell">
            <div className="page-header">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Television &amp; Anime
                </div>
                <h1 className="page-title">{dict.tvShows}</h1>
              </div>
              <button type="button" className="cta-secondary" onClick={() => navigate('browse')}>
                <SlidersHorizontal size={15} />
                <span>Genre Filters</span>
              </button>
            </div>
            <div className="media-grid">
              {[...popularTV, ...anime]
                .filter((m, idx, arr) => arr.findIndex((x) => x.id === m.id) === idx)
                .map((m) => (
                  <MediaCard
                    key={`tv_${m.id}`}
                    item={{ ...m, media_type: 'tv' }}
                    inWatchlist={isSavedLookup(m.id, 'tv')}
                    onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                    onPlay={handlePlay}
                    onToggleWatchlist={handleToggleWatchlist}
                  />
                ))}
            </div>
          </section>
        )}

        {view === 'browse' && (
          <BrowseGenresView
            lang={lang}
            kidsMode={kidsMode}
            initialGenre={browseInitialGenre}
            initialLangFilter={browseInitialLang}
            activeStudio={activeStudio}
            watchlist={watchlist}
            onClearStudio={() => setActiveStudio(null)}
            onOpenDetails={(id, type) => setDetailTarget({ id, type })}
            onPlay={handlePlay}
            onToggleWatchlist={handleToggleWatchlist}
          />
        )}

        {view === 'watchlist' && (
          <section className="page-shell">
            <div className="page-header">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Personal Vault
                </div>
                <h1 className="page-title">{dict.myList}</h1>
              </div>
              {cwList.length > 0 && (
                <button type="button" className="cta-secondary" onClick={() => navigate('continue')}>
                  <Clock size={15} />
                  <span>{dict.continueWatching} ({cwList.length})</span>
                </button>
              )}
            </div>

            {watchlist.length === 0 ? (
              <div className="surface-panel" style={{ padding: 40, textAlign: 'center' }}>
                <Sparkles size={26} style={{ color: 'var(--gold)', marginBottom: 10 }} />
                <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '1.7rem' }}>{dict.emptyList}</h2>
                <p style={{ margin: 0, color: 'var(--ink-3)' }}>{dict.emptyListSub}</p>
              </div>
            ) : (
              <div className="media-grid">
                {watchlist.map((w) => {
                  const posterRel = w.poster.replace('https://image.tmdb.org/t/p/w342', '');
                  const mediaItem: MediaItem = {
                    id: w.id,
                    media_type: w.type,
                    title: w.title,
                    name: w.title,
                    poster_path: posterRel || null,
                    release_date: w.year,
                    vote_average: w.rating,
                  };
                  return (
                    <MediaCard
                      key={`wl_${w.type}_${w.id}`}
                      item={mediaItem}
                      inWatchlist
                      onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                      onPlay={handlePlay}
                      onToggleWatchlist={handleToggleWatchlist}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}

        {view === 'continue' && (
          <section className="page-shell">
            <div className="page-header">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Playback History
                </div>
                <h1 className="page-title">{dict.continueWatching}</h1>
              </div>
            </div>

            {cwList.length === 0 ? (
              <div className="surface-panel" style={{ padding: 40, textAlign: 'center' }}>
                <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '1.7rem' }}>{dict.emptyCW}</h2>
                <p style={{ margin: 0, color: 'var(--ink-3)' }}>{dict.emptyCWSub}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                {cwList.map((c) => {
                  const mediaItem: MediaItem = {
                    id: c.id,
                    media_type: c.type,
                    title: c.title,
                    name: c.title,
                    release_date: c.year,
                  };
                  return (
                    <MediaCard
                      key={`cw_${c.type}_${c.id}`}
                      item={mediaItem}
                      cwItem={c}
                      inWatchlist={isSavedLookup(c.id, c.type)}
                      onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                      onPlay={handlePlay}
                      onToggleWatchlist={handleToggleWatchlist}
                      onRemoveCW={(id, type) => {
                        setCwList((prev) => removeContinueWatchingItem(prev, id, type));
                        showToast('Removed from Continue Watching');
                      }}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}

        {view === 'search' && (
          <section className="page-shell">
            <div className="page-header">
              <div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em', color: 'var(--accent)', textTransform: 'uppercase' }}>
                  Search Catalog
                </div>
                <h1 className="page-title">{dict.searchResults}</h1>
              </div>

              <button type="button" className="cta-secondary" onClick={() => setSpotlightOpen(true)}>
                <Search size={15} />
                <span>New Search ({searchQuery || '⌘K'})</span>
              </button>
            </div>

            <div className="filter-strip">
              <div className="segmented-pill">
                <button
                  type="button"
                  className={searchTypeFilter === 'all' ? 'active' : ''}
                  onClick={() => setSearchTypeFilter('all')}
                >
                  {dict.all}
                </button>
                <button
                  type="button"
                  className={searchTypeFilter === 'movie' ? 'active' : ''}
                  onClick={() => setSearchTypeFilter('movie')}
                >
                  {dict.movies}
                </button>
                <button
                  type="button"
                  className={searchTypeFilter === 'tv' ? 'active' : ''}
                  onClick={() => setSearchTypeFilter('tv')}
                >
                  {dict.tvShows}
                </button>
              </div>

              <select
                className="cinema-select"
                value={searchYearFilter}
                onChange={(e) => setSearchYearFilter(e.target.value)}
              >
                <option value="">Any {dict.year}</option>
                {Array.from({ length: 30 }, (_, i) => String(new Date().getFullYear() - i)).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>

              <select
                className="cinema-select"
                value={searchMinRating}
                onChange={(e) => setSearchMinRating(e.target.value)}
              >
                <option value="">Any {dict.rating}</option>
                <option value="8">8.0+ Stars</option>
                <option value="7">7.0+ Stars</option>
                <option value="6">6.0+ Stars</option>
              </select>
            </div>

            {searchLoading ? (
              <div className="media-grid">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="skeleton-card" />
                ))}
              </div>
            ) : filteredSearchResults.length === 0 ? (
              <div className="surface-panel" style={{ padding: 36, textAlign: 'center', color: 'var(--ink-3)' }}>
                {searchQuery.trim()
                  ? `${dict.noResults} "${searchQuery}"`
                  : 'Press ⌘K or click Search above to look up any movie, series, or anime.'}
              </div>
            ) : (
              <div className="media-grid">
                {filteredSearchResults.map((item) => {
                  const t = getType(item);
                  return (
                    <MediaCard
                      key={`sr_${t}_${item.id}`}
                      item={item}
                      inWatchlist={isSavedLookup(item.id, t)}
                      onOpenDetails={(id, type) => setDetailTarget({ id, type })}
                      onPlay={handlePlay}
                      onToggleWatchlist={handleToggleWatchlist}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}

        {view === 'player' && playerRoute && (
          <PlayerView
            id={playerRoute.id}
            type={playerRoute.type}
            initialSeason={playerRoute.season}
            initialEpisode={playerRoute.episode}
            initialServer={playerRoute.server}
            initialElapsedSeconds={playerRoute.startSeconds}
            watchlist={watchlist}
            lang={lang}
            accentHex={settings.accentHex}
            adShieldDismissed={settings.adShieldDismissed}
            isSaved={isSavedLookup}
            onDismissAdShield={() => handleUpdateSettings({ adShieldDismissed: true })}
            onBack={() => navigate('home')}
            onPlay={handlePlay}
            onOpenDetails={(id, type) => setDetailTarget({ id, type })}
            onToggleWatchlist={handleToggleWatchlist}
            onShare={handleShare}
            onServerChange={(srv) => saveLastServer(srv)}
            onSaveProgress={(entry) =>
              setCwList((prev) => upsertContinueWatching(prev, entry))
            }
          />
        )}

        {view === 'faq' && <FaqView />}
      </main>

      {view === 'home' && !isStandalone && !installDismissed && (
        <div className="install-shortcut-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                display: 'grid',
                placeItems: 'center',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                flexShrink: 0,
              }}
            >
              <Smartphone size={18} />
            </span>
            <div>
              <strong style={{ fontSize: '0.9rem', color: 'var(--ink)', display: 'block' }}>
                Use ProofyMax like an App
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-3)' }}>
                Create a 1-tap Home Screen / Desktop shortcut for instant fullscreen access.
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
            <button
              type="button"
              className="cta-hero-white"
              style={{ minHeight: 36, padding: '0 16px', fontSize: '0.82rem' }}
              onClick={async () => {
                if (deferredPwaPrompt) {
                  await deferredPwaPrompt.prompt();
                  setDeferredPwaPrompt(null);
                } else {
                  setInstallModalOpen(true);
                }
              }}
            >
              Create Shortcut
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 34, minWidth: 34, height: 34, minHeight: 34 }}
              aria-label="Dismiss install banner"
              onClick={() => {
                setInstallDismissed(true);
                try {
                  localStorage.setItem('pm_install_dismissed', '1');
                } catch {
                  // Ignored
                }
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {view !== 'player' && (
        <footer className="site-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="brand-shimmer" style={{ fontSize: '0.92rem' }}>PROOFYMAX</span>
            <span>
              &middot; Proofy Production &amp;{' '}
              <a
                href="https://proofystudio.netlify.app"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#fff', textDecoration: 'underline', textUnderlineOffset: 3 }}
              >
                Proofy Studio
              </a>
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            <button type="button" onClick={() => navigate('browse')}>
              {dict.browse}
            </button>
            <button type="button" onClick={() => navigate('continue')}>
              {dict.continueWatching}
            </button>
            <button type="button" onClick={() => setInstallModalOpen(true)}>
              Create Shortcut
            </button>
            <button type="button" onClick={() => navigate('faq')}>
              FAQ
            </button>
            <button type="button" onClick={() => setShortcutsOpen(true)}>
              Shortcuts (?)
            </button>
          </div>
        </footer>
      )}

      {/* Mobile App Dock */}
      <nav className="mobile-dock" aria-label="Mobile navigation">
        <button
          type="button"
          className={`dock-tab${view === 'home' ? ' active' : ''}`}
          onClick={() => navigate('home')}
        >
          <Home size={19} />
          <span>{dict.home}</span>
        </button>

        <button
          type="button"
          className={`dock-tab${view === 'browse' ? ' active' : ''}`}
          onClick={() => navigate('browse')}
        >
          <Compass size={19} />
          <span>{dict.browse}</span>
        </button>

        <button
          type="button"
          className={`dock-tab${spotlightOpen || view === 'search' ? ' active' : ''}`}
          onClick={() => setSpotlightOpen(true)}
        >
          <Search size={19} />
          <span>{dict.search}</span>
        </button>

        <button
          type="button"
          className={`dock-tab${view === 'watchlist' ? ' active' : ''}`}
          onClick={() => navigate('watchlist')}
        >
          <Bookmark size={19} />
          <span>{dict.myList}</span>
        </button>

        <button
          type="button"
          className={`dock-tab${settingsOpen ? ' active' : ''}`}
          onClick={() => setSettingsOpen(true)}
        >
          <Tv size={19} />
          <span>Studio</span>
        </button>
      </nav>

      {/* Modals & Drawers */}
      <SpotlightModal
        open={spotlightOpen}
        lang={lang}
        initialQuery={searchQuery}
        onClose={() => setSpotlightOpen(false)}
        onOpenDetails={(id, type) => setDetailTarget({ id, type })}
        onPlay={handlePlay}
        onSubmitFullSearch={executeFullSearch}
        onOpenBrowse={() => navigate('browse')}
      />

      <DetailModal
        target={detailTarget}
        lang={lang}
        isSaved={isSavedLookup}
        onClose={() => setDetailTarget(null)}
        onPlay={handlePlay}
        onOpenDetails={(id, type) => setDetailTarget({ id, type })}
        onToggleWatchlist={handleToggleWatchlist}
        onShare={handleShare}
        onSearchKeyword={executeFullSearch}
      />

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        activeProfile={activeProfile}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onSwitchProfileGate={() => setGateOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenFaq={() => navigate('faq')}
        onOpenInstall={() => setInstallModalOpen(true)}
        onDataImported={handleReloadAllLocalState}
        onToast={showToast}
      />

      <InstallModal
        open={installModalOpen}
        canNativeInstall={Boolean(deferredPwaPrompt)}
        onNativeInstall={async () => {
          if (!deferredPwaPrompt) return;
          await deferredPwaPrompt.prompt();
          setDeferredPwaPrompt(null);
        }}
        onClose={() => setInstallModalOpen(false)}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {toast && (
        <div className="toast-bar" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      {heroSlides[0]?.backdrop_path && (
        <link rel="preload" as="image" href={backdropUrl(heroSlides[0].backdrop_path, 'w1280')} />
      )}
    </>
  );
}

export default App;
