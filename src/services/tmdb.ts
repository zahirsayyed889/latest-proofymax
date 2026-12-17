import { LANGS } from '../i18n/translations';
import type {
  LangCode,
  MediaDetails,
  MediaItem,
  MediaType,
  SeasonDetails,
  ServerId,
  StudioHubDef,
  VideoItem,
} from '../types/media';

const PROXY = '/api/tmdb';
const IMG_BASE = 'https://image.tmdb.org/t/p';
const CACHE_PREFIX = 'pm_cache_v4_';
const CACHE_TTL = 12 * 3600 * 1000;
const CACHE_SHORT = 2 * 3600 * 1000;

export class MissingApiKeyError extends Error {
  constructor(message = 'TMDB_API_KEY is missing') {
    super(message);
    this.name = 'MissingApiKeyError';
  }
}

export const SERVERS: Array<{ id: ServerId; label: string; subtitle: string; tag?: string }> = [
  { id: 'bingr', label: 'Booth Prime', subtitle: 'Multi-Audio · Subtitles', tag: 'PRIMARY' },
  { id: 'vidlink', label: 'Atlas HD', subtitle: 'Ultra-Stable 1080p', tag: 'FAST' },
  { id: 'peachify', label: 'Noir Stream', subtitle: 'Low-Latency Node' },
  { id: 'peachdub', label: 'CineHindi', subtitle: 'Hindi Dubbed Audio', tag: 'HINDI' },
  { id: 'vidsrcme', label: 'Reel Vault', subtitle: 'Global Mirror', tag: 'HD' },
  { id: 'vidfast', label: 'Volt Express', subtitle: 'Turbo Mirror' },
];

export const STUDIO_HUBS: StudioHubDef[] = [
  {
    id: 'marvel',
    name: 'MARVEL',
    badge: 'MCU',
    kind: 'company',
    tmdbId: 420,
    accentHex: '#ed1d24',
    backdropQuery: 'Marvel',
    fallbackBackdrop: '/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg',
  },
  {
    id: 'hbo',
    name: 'HBO',
    badge: 'MAX',
    kind: 'network',
    tmdbId: 49,
    accentHex: '#a855f7',
    backdropQuery: 'HBO',
    fallbackBackdrop: '/u3bZgnGQ9T01sWNhyveQz0wH0Hl.jpg',
  },
  {
    id: 'wb',
    name: 'WARNER BROS.',
    badge: 'WB',
    kind: 'company',
    tmdbId: 174,
    accentHex: '#3b82f6',
    backdropQuery: 'Warner Bros',
    fallbackBackdrop: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
  },
  {
    id: 'a24',
    name: 'A24',
    badge: 'INDIE',
    kind: 'company',
    tmdbId: 41077,
    accentHex: '#e5e7eb',
    backdropQuery: 'A24',
    fallbackBackdrop: '/tt79dbOPd9Z9ykEOpvckttgYXwH.jpg',
  },
  {
    id: 'netflix',
    name: 'NETFLIX',
    badge: 'ORIGINAL',
    kind: 'network',
    tmdbId: 213,
    accentHex: '#e50914',
    backdropQuery: 'Netflix',
    fallbackBackdrop: '/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
  },
  {
    id: 'pixar',
    name: 'PIXAR',
    badge: 'ANIMATION',
    kind: 'company',
    tmdbId: 3,
    accentHex: '#fbbf24',
    backdropQuery: 'Pixar',
    fallbackBackdrop: '/r2J02Z2OpNTctfOSN1Ydgii51I3.jpg',
  },
  {
    id: 'ghibli',
    name: 'GHIBLI',
    badge: 'CLASSIC',
    kind: 'company',
    tmdbId: 10342,
    accentHex: '#10b981',
    backdropQuery: 'Ghibli',
    fallbackBackdrop: '/mSDsSDwaP3E7dEfUPWy4J0djt4O.jpg',
  },
  {
    id: 'disney',
    name: 'DISNEY+',
    badge: 'ORIGINALS',
    kind: 'network',
    tmdbId: 2739,
    accentHex: '#0ea5e9',
    backdropQuery: 'Disney',
    fallbackBackdrop: '/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg',
  },
  {
    id: 'appletv',
    name: 'APPLE TV+',
    badge: '4K HDR',
    kind: 'network',
    tmdbId: 2552,
    accentHex: '#cbd5e1',
    backdropQuery: 'Apple TV',
    fallbackBackdrop: '/s3TBrRGB1iav7gFOCNx3H31MoES.jpg',
  },
  {
    id: 'prime',
    name: 'PRIME',
    badge: 'AMAZON',
    kind: 'network',
    tmdbId: 1024,
    accentHex: '#38bdf8',
    backdropQuery: 'Amazon Prime',
    fallbackBackdrop: '/2u7zbn8EudG6kLlBzUYqP8RyFU4.jpg',
  },
  {
    id: 'hulu',
    name: 'HULU',
    badge: 'STREAM',
    kind: 'network',
    tmdbId: 453,
    accentHex: '#22c55e',
    backdropQuery: 'Hulu',
    fallbackBackdrop: '/uDgy6hyPd82kOHh6I95FLtLnj6p.jpg',
  },
  {
    id: 'anime',
    name: 'ANIME',
    badge: 'JAPAN',
    kind: 'anime',
    tmdbId: 16,
    accentHex: '#d946ef',
    backdropQuery: 'Anime',
    fallbackBackdrop: '/yGNnjoIGOdQy3douq60tULY8teK.jpg',
  },
];

export const BROWSE_LANGUAGES: Array<{ code: string; name: string; tag: string }> = [
  { code: 'hi', name: 'Hindi', tag: 'HI' },
  { code: 'mr', name: 'Marathi', tag: 'MR' },
  { code: 'ta', name: 'Tamil', tag: 'TA' },
  { code: 'te', name: 'Telugu', tag: 'TE' },
  { code: 'ml', name: 'Malayalam', tag: 'ML' },
  { code: 'kn', name: 'Kannada', tag: 'KN' },
  { code: 'bn', name: 'Bengali', tag: 'BN' },
  { code: 'ko', name: 'Korean', tag: 'KO' },
  { code: 'ja', name: 'Japanese', tag: 'JA' },
  { code: 'es', name: 'Spanish', tag: 'ES' },
  { code: 'en', name: 'English', tag: 'EN' },
];

export const GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10762: 'Kids',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
};

export const BROWSE_GENRES: Array<{ id: number; name: string }> = [
  { id: 28, name: 'Action' },
  { id: 35, name: 'Comedy' },
  { id: 27, name: 'Horror' },
  { id: 878, name: 'Sci-Fi' },
  { id: 10749, name: 'Romance' },
  { id: 53, name: 'Thriller' },
  { id: 18, name: 'Drama' },
  { id: 16, name: 'Animation' },
  { id: 80, name: 'Crime' },
  { id: 14, name: 'Fantasy' },
  { id: 9648, name: 'Mystery' },
  { id: 12, name: 'Adventure' },
  { id: 10752, name: 'War' },
  { id: 36, name: 'History' },
  { id: 10751, name: 'Family' },
  { id: 99, name: 'Documentary' },
];

export function getTVGenreId(movieGenreId: number): number {
  const map: Record<number, number> = {
    28: 10759,
    12: 10759,
    878: 10765,
    14: 10765,
    10752: 10768,
    53: 9648,
    27: 9648,
    36: 18,
    10749: 18,
  };
  return map[movieGenreId] || movieGenreId;
}

export function lsSafe(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    // Properly target CACHE_PREFIX entries (fixes v3 pm_tmdb_ bug)
    const cacheKeys: Array<{ key: string; ts: number }> = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      let ts = 0;
      try {
        ts = (JSON.parse(localStorage.getItem(k) || '{}') as { ts?: number }).ts || 0;
      } catch {
        ts = 0;
      }
      cacheKeys.push({ key: k, ts });
    }
    cacheKeys.sort((a, b) => a.ts - b.ts);
    cacheKeys.slice(0, Math.max(1, Math.ceil(cacheKeys.length / 2))).forEach((c) => {
      localStorage.removeItem(c.key);
    });
    try {
      localStorage.setItem(key, val);
    } catch {
      // Ignore if storage still restricted
    }
  }
}

export function posterUrl(path?: string | null, size = 'w500'): string {
  return path ? `${IMG_BASE}/${size}${path}` : '';
}

export function backdropUrl(path?: string | null, size = 'w1280'): string {
  return path ? `${IMG_BASE}/${size}${path}` : '';
}

export function stillUrl(path?: string | null, size = 'w342'): string {
  return path ? `${IMG_BASE}/${size}${path}` : '';
}

export function getTitle(item: MediaItem): string {
  return item.title || item.name || item.original_title || item.original_name || 'Untitled';
}

export function getYear(item: MediaItem): string {
  return (item.release_date || item.first_air_date || '').slice(0, 4);
}

export function getType(item: MediaItem): MediaType {
  if (item.media_type === 'tv' || (!item.release_date && Boolean(item.first_air_date))) {
    return 'tv';
  }
  return 'movie';
}

export function getMatchPct(item: MediaItem): number {
  return item.vote_average ? Math.round(item.vote_average * 10) : 0;
}

export function genreNames(ids?: number[]): string {
  if (!ids) return '';
  return ids
    .slice(0, 3)
    .map((id) => GENRES[id] || '')
    .filter(Boolean)
    .join(' · ');
}

export function getTrailerKey(videos?: { results?: VideoItem[] }): string | null {
  if (!videos?.results) return null;
  const yt = videos.results.filter((v) => v.site === 'YouTube');
  const match =
    yt.find((v) => v.type === 'Trailer' && v.official) ||
    yt.find((v) => v.type === 'Trailer') ||
    yt.find((v) => v.type === 'Teaser') ||
    yt[0];
  return match?.key || null;
}

export function buildServerEmbedUrl(
  srv: ServerId,
  type: MediaType,
  id: number | string,
  season = 1,
  episode = 1,
  accentHex = '#f4f4f5',
  startSeconds = 0
): string {
  const isMovie = type === 'movie';
  const cleanAccent = accentHex.replace('#', '') || 'f4f4f5';
  const resumeSec = startSeconds > 15 ? Math.floor(startSeconds) : 0;
  switch (srv) {
    case 'bingr': {
      const base = isMovie
        ? `https://vidly.pro/movie/${id}?color=${cleanAccent}`
        : `https://vidly.pro/tv/${id}/${season}/${episode}?color=${cleanAccent}`;
      return resumeSec > 0 ? `${base}&t=${resumeSec}` : base;
    }
    case 'vidlink':
      return isMovie
        ? `https://vidlink.pro/movie/${id}?primaryColor=${cleanAccent}`
        : `https://vidlink.pro/tv/${id}/${season}/${episode}?primaryColor=${cleanAccent}`;
    case 'peachify':
      return isMovie
        ? `https://peachify.net/embed/movie/${id}?autoplay=false&redirect=false&color=${encodeURIComponent('#' + cleanAccent)}`
        : `https://peachify.net/embed/tv/${id}/${season}/${episode}?autoplay=false&redirect=false&color=${encodeURIComponent('#' + cleanAccent)}`;
    case 'peachdub':
      return isMovie
        ? `https://peachify.net/embed/movie/${id}?autoplay=false&dub=hindi&redirect=false&color=${encodeURIComponent('#' + cleanAccent)}`
        : `https://peachify.net/embed/tv/${id}/${season}/${episode}?autoplay=false&dub=hindi&redirect=false&color=${encodeURIComponent('#' + cleanAccent)}`;
    case 'vidfast': {
      const base = isMovie
        ? `https://player.vidfast.vc/movie/${id}?autoPlay=true&theme=${cleanAccent}`
        : `https://player.vidfast.vc/tv/${id}/${season}/${episode}?autoPlay=true&theme=${cleanAccent}`;
      return resumeSec > 0 ? `${base}&startAt=${resumeSec}` : base;
    }
    case 'vidsrcme':
    default:
      return isMovie
        ? `https://vidsrc.cc/v2/embed/movie/${id}`
        : `https://vidsrc.cc/v2/embed/tv/${id}/${season}/${episode}`;
  }
}

async function tmdbGet<T>(
  endpoint: string,
  lang: LangCode = 'en',
  shortCache = false
): Promise<T> {
  const sep = endpoint.includes('?') ? '&' : '?';
  const ep = `${endpoint}${sep}language=${LANGS[lang]?.code || 'en-US'}`;
  const ck = CACHE_PREFIX + ep.replace(/[^a-z0-9]/gi, '_').slice(0, 88);
  const ttl = shortCache ? CACHE_SHORT : CACHE_TTL;

  try {
    const cached = localStorage.getItem(ck);
    if (cached) {
      const parsed = JSON.parse(cached) as { d: T; ts: number };
      if (Date.now() - parsed.ts < ttl) return parsed.d;
    }
  } catch {
    // Ignore parse error
  }

  const res = await fetch(`${PROXY}?endpoint=${encodeURIComponent(ep)}`, {
    signal: AbortSignal.timeout(9500),
  });

  if (!res.ok) {
    try {
      const errJson = (await res.json()) as { missingKey?: boolean; error?: string };
      if (errJson.missingKey) throw new MissingApiKeyError(errJson.error);
      throw new Error(errJson.error || `HTTP ${res.status}`);
    } catch (e) {
      if (e instanceof MissingApiKeyError) throw e;
      throw new Error(`TMDB HTTP ${res.status}`);
    }
  }

  const data = (await res.json()) as T;
  lsSafe(ck, JSON.stringify({ d: data, ts: Date.now() }));
  return data;
}

export interface ListResponse {
  page: number;
  total_pages: number;
  results: MediaItem[];
}

export const TMDB = {
  trending: (lang: LangCode) =>
    tmdbGet<ListResponse>('/trending/all/week?include_adult=false', lang),

  popularMovies: (lang: LangCode) =>
    tmdbGet<ListResponse>('/movie/popular?include_adult=false', lang),

  popularTV: (lang: LangCode) =>
    tmdbGet<ListResponse>('/tv/popular?include_adult=false', lang),

  topRated: (lang: LangCode) =>
    tmdbGet<ListResponse>('/movie/top_rated?include_adult=false', lang),

  indian: (lang: LangCode) =>
    tmdbGet<ListResponse>(
      '/discover/movie?with_original_language=hi&sort_by=popularity.desc&vote_count.gte=100&include_adult=false',
      lang
    ),

  marathi: (lang: LangCode) =>
    tmdbGet<ListResponse>(
      '/discover/movie?with_original_language=mr&sort_by=popularity.desc&vote_count.gte=20&include_adult=false',
      lang
    ),

  anime: (lang: LangCode) =>
    tmdbGet<ListResponse>(
      '/discover/tv?with_genres=16&with_original_language=ja&sort_by=popularity.desc&include_adult=false&vote_count.gte=300&without_keywords=18006,155477',
      lang
    ),

  search: (q: string, lang: LangCode) =>
    tmdbGet<ListResponse>(
      `/search/multi?query=${encodeURIComponent(q)}&include_adult=false`,
      lang,
      true
    ),

  details: (type: MediaType, id: number, lang: LangCode) =>
    tmdbGet<MediaDetails>(
      `/${type}/${id}?append_to_response=external_ids,similar,credits,videos,reviews,keywords,${
        type === 'movie' ? 'release_dates' : 'content_ratings'
      }`,
      lang,
      true
    ),

  videos: (type: MediaType, id: number, lang: LangCode) =>
    tmdbGet<{ results?: VideoItem[] }>(`/${type}/${id}/videos`, lang, true),

  tvSeason: (tvId: number, seasonNum: number, lang: LangCode) =>
    tmdbGet<SeasonDetails>(`/tv/${tvId}/season/${seasonNum}`, lang, true),

  recommendations: (type: MediaType, id: number, lang: LangCode) =>
    tmdbGet<ListResponse>(`/${type}/${id}/recommendations?include_adult=false`, lang, true),

  personCredits: (personId: number, lang: LangCode) =>
    tmdbGet<{ cast?: MediaItem[] }>(`/person/${personId}/combined_credits`, lang, true),

  discoverByCompany: (companyId: number, page: number, lang: LangCode) =>
    tmdbGet<ListResponse>(
      `/discover/movie?with_companies=${companyId}&sort_by=popularity.desc&include_adult=false&page=${page}`,
      lang,
      true
    ),

  discoverByNetwork: (networkId: number, page: number, lang: LangCode) =>
    tmdbGet<ListResponse>(
      `/discover/tv?with_networks=${networkId}&sort_by=popularity.desc&include_adult=false&page=${page}`,
      lang,
      true
    ),

  discoverFiltered: (
    opts: {
      type: MediaType;
      genre?: string | number;
      year?: string;
      rating?: string;
      langFilter?: string;
      sort?: string;
    },
    page: number,
    uiLang: LangCode
  ) => {
    const sort = opts.sort || 'popularity.desc';
    let ep = `/discover/${opts.type}?sort_by=${sort}&include_adult=false&page=${page}`;
    if (opts.genre) ep += `&with_genres=${opts.genre}`;
    if (opts.year) {
      ep +=
        opts.type === 'movie'
          ? `&primary_release_year=${opts.year}`
          : `&first_air_date_year=${opts.year}`;
    }
    if (opts.rating) ep += `&vote_average.gte=${opts.rating}&vote_count.gte=50`;
    if (opts.langFilter) ep += `&with_original_language=${opts.langFilter}`;
    return tmdbGet<ListResponse>(ep, uiLang, true);
  },
};
