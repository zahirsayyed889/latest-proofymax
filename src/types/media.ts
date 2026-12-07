export type MediaType = 'movie' | 'tv';

export type ServerId = 'bingr' | 'vidlink' | 'peachify' | 'peachdub' | 'vidsrcme' | 'vidfast';

export interface StudioHubDef {
  id: string;
  name: string;
  badge: string;
  kind: 'company' | 'network' | 'anime';
  tmdbId: number;
  accentHex: string;
  backdropQuery: string;
  fallbackBackdrop: string;
}

export type LangCode = 'en' | 'hi' | 'mr' | 'ko' | 'ja';

export interface MediaItem {
  id: number;
  media_type?: MediaType | 'person';
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
  genre_ids?: number[];
  adult?: boolean;
  original_language?: string;
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path?: string | null;
}

export interface CrewMember {
  id: number;
  name: string;
  job?: string;
}

export interface VideoItem {
  id: string;
  key: string;
  site: string;
  type: string;
  official?: boolean;
  name?: string;
}

export interface ReviewItem {
  id: string;
  author: string;
  content: string;
  author_details?: {
    rating?: number | null;
  };
}

export interface SeasonSummary {
  id: number;
  season_number: number;
  episode_count?: number;
  name: string;
}

export interface SeasonEpisode {
  id: number;
  episode_number: number;
  season_number: number;
  name: string;
  overview?: string;
  still_path?: string | null;
  air_date?: string;
  runtime?: number;
}

export interface SeasonDetails {
  id?: number;
  season_number: number;
  name: string;
  episodes: SeasonEpisode[];
}

export interface MediaDetails extends MediaItem {
  tagline?: string;
  runtime?: number;
  status?: string;
  budget?: number;
  revenue?: number;
  number_of_seasons?: number;
  number_of_episodes?: number;
  genres?: Array<{ id: number; name: string }>;
  production_companies?: Array<{ id: number; name: string }>;
  spoken_languages?: Array<{ english_name?: string; name?: string }>;
  created_by?: Array<{ id: number; name: string }>;
  seasons?: SeasonSummary[];
  last_episode_to_air?: {
    season_number: number;
    episode_number: number;
    air_date: string;
    name?: string;
  };
  external_ids?: {
    imdb_id?: string | null;
  };
  credits?: {
    cast?: CastMember[];
    crew?: CrewMember[];
  };
  videos?: {
    results?: VideoItem[];
  };
  reviews?: {
    results?: ReviewItem[];
  };
  similar?: {
    results?: MediaItem[];
  };
  keywords?: {
    keywords?: Array<{ id: number; name: string }>;
    results?: Array<{ id: number; name: string }>;
  };
  release_dates?: {
    results?: Array<{
      iso_3166_1: string;
      release_dates: Array<{ certification?: string }>;
    }>;
  };
  content_ratings?: {
    results?: Array<{
      iso_3166_1: string;
      rating?: string;
    }>;
  };
}

export interface ProfileItem {
  id: string;
  name: string;
  colorIndex: number;
  kind: 'main' | 'kids' | 'custom';
}

export interface WatchlistItem {
  id: number;
  type: MediaType;
  title: string;
  poster: string;
  year: string;
  imdb?: string;
  rating?: number;
  addedAt: number;
}

export interface ContinueWatchingItem {
  id: number;
  type: MediaType;
  title: string;
  poster: string;
  year: string;
  imdb?: string;
  season: number;
  episode: number;
  server: ServerId;
  elapsedSeconds: number;
  runtimeMinutes?: number;
  updatedAt: number;
}

export interface UserSettings {
  displayName: string;
  avatar: string;
  accentHex: string;
  oledMode: boolean;
  reduceAnimations: boolean;
  compactMode: boolean;
  defaultServer: ServerId;
  autoplayTrailer: boolean;
  showCWRow: boolean;
  notifications: boolean;
  adShieldDismissed: boolean;
  memberSince: number;
}

export interface NotificationItem {
  id: number;
  title: string;
  poster: string;
  year: string;
  imdb?: string;
  season: number;
  episode: number;
  airDate: string;
}

