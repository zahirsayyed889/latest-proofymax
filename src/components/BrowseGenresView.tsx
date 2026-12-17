import { useEffect, useState } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { I18N } from '../i18n/translations';
import { isInWatchlist } from '../services/storage';
import { BROWSE_GENRES, BROWSE_LANGUAGES, getTVGenreId, type ListResponse, TMDB } from '../services/tmdb';
import type {
  ContinueWatchingItem,
  LangCode,
  MediaItem,
  MediaType,
  StudioHubDef,
  WatchlistItem,
} from '../types/media';
import { MediaCard } from './MediaCard';

interface BrowseGenresViewProps {
  lang: LangCode;
  kidsMode: boolean;
  initialGenre?: number;
  initialLangFilter?: string;
  activeStudio?: StudioHubDef | null;
  watchlist: WatchlistItem[];
  onClearStudio?: () => void;
  onOpenDetails: (id: number, type: MediaType) => void;
  onPlay: (
    id: number,
    type: MediaType,
    opts?: { season?: number; episode?: number; server?: ContinueWatchingItem['server'] }
  ) => void;
  onToggleWatchlist: (item: MediaItem) => void;
}

export function BrowseGenresView({
  lang,
  kidsMode,
  initialGenre,
  initialLangFilter,
  activeStudio,
  watchlist,
  onClearStudio,
  onOpenDetails,
  onPlay,
  onToggleWatchlist,
}: BrowseGenresViewProps) {
  const dict = I18N[lang];

  const [mediaFilter, setMediaFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [selectedGenre, setSelectedGenre] = useState<number>(
    initialGenre ?? (kidsMode ? 10751 : 28)
  );
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [year, setYear] = useState('');
  const [rating, setRating] = useState('');
  const [langFilter, setLangFilter] = useState(initialLangFilter ?? '');

  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialGenre !== undefined) {
      setSelectedGenre(initialGenre);
    }
  }, [initialGenre]);

  useEffect(() => {
    if (initialLangFilter !== undefined) {
      setLangFilter(initialLangFilter);
      if (initialLangFilter) {
        setSelectedGenre(0);
      }
    }
  }, [initialLangFilter]);

  const loadPage = async (targetPage: number, append: boolean) => {
    setLoading(true);
    try {
      if (activeStudio) {
        let res: ListResponse;
        if (activeStudio.kind === 'network') {
          res = await TMDB.discoverByNetwork(activeStudio.tmdbId, targetPage, lang);
          setItems((prev) =>
            append
              ? [...prev, ...res.results.map((r) => ({ ...r, media_type: 'tv' as const }))]
              : res.results.map((r) => ({ ...r, media_type: 'tv' as const }))
          );
        } else if (activeStudio.kind === 'anime') {
          res = await TMDB.discoverFiltered(
            { type: 'tv', genre: 16, langFilter: 'ja', sort: 'popularity.desc' },
            targetPage,
            lang
          );
          setItems((prev) =>
            append
              ? [...prev, ...res.results.map((r) => ({ ...r, media_type: 'tv' as const }))]
              : res.results.map((r) => ({ ...r, media_type: 'tv' as const }))
          );
        } else {
          res = await TMDB.discoverByCompany(activeStudio.tmdbId, targetPage, lang);
          setItems((prev) =>
            append
              ? [...prev, ...res.results.map((r) => ({ ...r, media_type: 'movie' as const }))]
              : res.results.map((r) => ({ ...r, media_type: 'movie' as const }))
          );
        }
        setHasMore(targetPage < res.total_pages);
        setPage(targetPage);
        return;
      }

      const effectiveGenre = kidsMode && !selectedGenre ? 10751 : selectedGenre;
      if (mediaFilter === 'all') {
        const [movRes, tvRes] = await Promise.all([
          TMDB.discoverFiltered(
            {
              type: 'movie',
              genre: effectiveGenre || undefined,
              year,
              rating,
              langFilter,
              sort: sortBy,
            },
            targetPage,
            lang
          ),
          TMDB.discoverFiltered(
            {
              type: 'tv',
              genre: effectiveGenre ? getTVGenreId(effectiveGenre) : undefined,
              year,
              rating,
              langFilter,
              sort: sortBy === 'primary_release_date.desc' ? 'first_air_date.desc' : sortBy,
            },
            targetPage,
            lang
          ),
        ]);
        const merged: MediaItem[] = [];
        const maxLen = Math.max(movRes.results.length, tvRes.results.length);
        for (let i = 0; i < maxLen; i++) {
          if (movRes.results[i]) merged.push({ ...movRes.results[i], media_type: 'movie' });
          if (tvRes.results[i]) merged.push({ ...tvRes.results[i], media_type: 'tv' });
        }
        setItems((prev) => (append ? [...prev, ...merged] : merged));
        setHasMore(targetPage < Math.max(movRes.total_pages, tvRes.total_pages));
      } else {
        const isTV = mediaFilter === 'tv';
        const res = await TMDB.discoverFiltered(
          {
            type: mediaFilter,
            genre: effectiveGenre ? (isTV ? getTVGenreId(effectiveGenre) : effectiveGenre) : undefined,
            year,
            rating,
            langFilter,
            sort: isTV && sortBy === 'primary_release_date.desc' ? 'first_air_date.desc' : sortBy,
          },
          targetPage,
          lang
        );
        const tagged = res.results.map((r) => ({ ...r, media_type: mediaFilter }));
        setItems((prev) => (append ? [...prev, ...tagged] : tagged));
        setHasMore(targetPage < res.total_pages);
      }
      setPage(targetPage);
    } catch {
      if (!append) setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPage(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaFilter, selectedGenre, sortBy, year, rating, langFilter, lang, kidsMode, activeStudio?.id]);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => String(currentYear - i));

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--accent)' }}>
            {activeStudio ? `${activeStudio.badge} STUDIO ARCHIVE` : 'DISCOVERY CATALOG'}
          </div>
          <h1 className="page-title">
            {activeStudio ? `${activeStudio.name} VAULT` : dict.browseGenre}
          </h1>
        </div>

        {activeStudio ? (
          <button type="button" className="cta-secondary" onClick={onClearStudio}>
            <X size={15} />
            <span>Show All Genres</span>
          </button>
        ) : (
          <div className="segmented-pill" role="tablist" aria-label={dict.type}>
            <button
              type="button"
              className={mediaFilter === 'all' ? 'active' : ''}
              onClick={() => setMediaFilter('all')}
            >
              {dict.all}
            </button>
            <button
              type="button"
              className={mediaFilter === 'movie' ? 'active' : ''}
              onClick={() => setMediaFilter('movie')}
            >
              {dict.movies}
            </button>
            <button
              type="button"
              className={mediaFilter === 'tv' ? 'active' : ''}
              onClick={() => setMediaFilter('tv')}
            >
              {dict.tvShows}
            </button>
          </div>
        )}
      </div>

      {!activeStudio && (
        <>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            <button
              type="button"
              className={`filter-chip${selectedGenre === 0 ? ' active' : ''}`}
              onClick={() => setSelectedGenre(0)}
            >
              {dict.all}
            </button>
            {BROWSE_GENRES.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`filter-chip${selectedGenre === g.id ? ' active' : ''}`}
                onClick={() => setSelectedGenre(g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>

          <div className="filter-strip">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--ink-3)', fontSize: '0.82rem' }}>
              <SlidersHorizontal size={15} />
              <span>{dict.filter}:</span>
            </div>

            <select className="cinema-select" aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="popularity.desc">Most Popular</option>
              <option value="vote_average.desc">Highest Rated</option>
              <option value="primary_release_date.desc">Newest Release</option>
            </select>

            <select className="cinema-select" aria-label={dict.year} value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">Any {dict.year}</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select className="cinema-select" aria-label={dict.rating} value={rating} onChange={(e) => setRating(e.target.value)}>
              <option value="">Any {dict.rating}</option>
              <option value="8">8.0+ Stars</option>
              <option value="7">7.0+ Stars</option>
              <option value="6">6.0+ Stars</option>
            </select>

            <select className="cinema-select" aria-label={dict.language} value={langFilter} onChange={(e) => setLangFilter(e.target.value)}>
              <option value="">Any {dict.language}</option>
              {BROWSE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>

            {(year || rating || langFilter || sortBy !== 'popularity.desc') && (
              <button
                type="button"
                className="filter-chip"
                onClick={() => {
                  setSortBy('popularity.desc');
                  setYear('');
                  setRating('');
                  setLangFilter('');
                }}
              >
                <X size={13} />
                <span>{dict.clear}</span>
              </button>
            )}
          </div>
        </>
      )}

      {loading && items.length === 0 ? (
        <div className="media-grid">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="skeleton-card" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="surface-panel" style={{ padding: 36, textAlign: 'center', color: 'var(--ink-3)' }}>
          No matching titles found. Try adjusting your filters.
        </div>
      ) : (
        <>
          <div className="media-grid">
            {items.map((item, idx) => {
              const t: MediaType = item.media_type === 'tv' || (!item.release_date && item.first_air_date) ? 'tv' : 'movie';
              return (
                <MediaCard
                  key={`${t}_${item.id}_${idx}`}
                  item={item}
                  inWatchlist={isInWatchlist(watchlist, item.id, t)}
                  onOpenDetails={onOpenDetails}
                  onPlay={onPlay}
                  onToggleWatchlist={onToggleWatchlist}
                />
              );
            })}
          </div>

          {hasMore && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32 }}>
              <button type="button" className="cta-secondary" disabled={loading} onClick={() => loadPage(page + 1, true)}>
                <ChevronDown size={16} />
                <span>{loading ? 'Loading…' : 'Load More Titles'}</span>
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
