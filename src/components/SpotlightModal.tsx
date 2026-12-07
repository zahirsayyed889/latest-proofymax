import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Film, Play, Search, Star, X } from 'lucide-react';
import { I18N } from '../i18n/translations';
import { getTitle, getType, getYear, posterUrl, TMDB } from '../services/tmdb';
import type { LangCode, MediaItem, MediaType } from '../types/media';

interface SpotlightModalProps {
  open: boolean;
  lang: LangCode;
  initialQuery: string;
  onClose: () => void;
  onOpenDetails: (id: number, type: MediaType) => void;
  onPlay: (id: number, type: MediaType) => void;
  onSubmitFullSearch: (query: string) => void;
  onOpenBrowse: () => void;
}

export function SpotlightModal({
  open,
  lang,
  initialQuery,
  onClose,
  onOpenDetails,
  onPlay,
  onSubmitFullSearch,
  onOpenBrowse,
}: SpotlightModalProps) {
  const dict = I18N[lang];
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setQuery(initialQuery);
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      TMDB.search(q, lang)
        .then((res) => {
          if (cancelled) return;
          setResults(
            res.results
              .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
              .slice(0, 8)
          );
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, lang, open]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: 'min(14vh, 110px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight Search"
      onClick={onClose}
    >
      <div className="spotlight-modal" onClick={(e) => e.stopPropagation()}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) {
              onSubmitFullSearch(query);
              onClose();
            }
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 18px',
            borderBottom: '1px solid var(--line)',
          }}
        >
          <Search size={20} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={dict.searchPlaceholder}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: '1.05rem',
              color: '#ffffff',
            }}
          />
          {query && (
            <button type="button" className="icon-btn" style={{ width: 32, minWidth: 32, height: 32, minHeight: 32 }} onClick={() => setQuery('')}>
              <X size={14} />
            </button>
          )}
          <span className="kbd-chip">ESC</span>
        </form>

        <div style={{ maxHeight: '60vh', overflowY: 'auto', padding: 10 }}>
          {loading ? (
            <p style={{ padding: '18px 12px', margin: 0, color: 'var(--ink-3)', textAlign: 'center' }}>
              Searching catalog…
            </p>
          ) : query.trim().length < 2 ? (
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-4)', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
                Quick Navigation
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {['Inception', 'Interstellar', 'Breaking Bad', 'Solo Leveling', 'Avengers', 'Sairat'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="filter-chip"
                    onClick={() => setQuery(s)}
                  >
                    {s}
                  </button>
                ))}
                <button
                  type="button"
                  className="filter-chip active"
                  onClick={() => {
                    onClose();
                    onOpenBrowse();
                  }}
                >
                  <span>Explore Genre Filters</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ) : results.length === 0 ? (
            <p style={{ padding: '24px 12px', margin: 0, color: 'var(--ink-3)', textAlign: 'center' }}>
              {dict.noResults} &ldquo;{query}&rdquo;
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {results.map((item) => {
                const t = getType(item);
                const title = getTitle(item);
                const year = getYear(item);
                const rating = item.vote_average ? item.vote_average.toFixed(1) : null;
                return (
                  <div
                    key={`${t}_${item.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: 8,
                      borderRadius: 'var(--r-sm)',
                      background: 'rgba(255,255,255,0.025)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenDetails(item.id, t);
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        textAlign: 'left',
                      }}
                    >
                      {item.poster_path ? (
                        <img
                          src={posterUrl(item.poster_path, 'w185')}
                          alt={title}
                          style={{ width: 42, height: 62, objectFit: 'cover', borderRadius: 7, flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 42,
                            height: 62,
                            borderRadius: 7,
                            background: 'var(--surface-2)',
                            display: 'grid',
                            placeItems: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Film size={16} />
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.94rem', color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {title}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.73rem', color: 'var(--ink-3)', display: 'flex', gap: 8, marginTop: 2 }}>
                          <span>{t === 'tv' ? 'TV Series' : 'Movie'}</span>
                          {year && <span>· {year}</span>}
                          {rating && (
                            <span style={{ color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              · <Star size={11} fill="currentColor" /> {rating}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Play ${title}`}
                      onClick={() => {
                        onClose();
                        onPlay(item.id, t);
                      }}
                    >
                      <Play size={14} fill="currentColor" style={{ marginLeft: 1 }} />
                    </button>
                  </div>
                );
              })}

              <button
                type="button"
                className="filter-chip active"
                style={{ justifyContent: 'center', marginTop: 6, minHeight: 40 }}
                onClick={() => {
                  onSubmitFullSearch(query);
                  onClose();
                }}
              >
                <span>Open Full Results &amp; Filters for &ldquo;{query}&rdquo;</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
