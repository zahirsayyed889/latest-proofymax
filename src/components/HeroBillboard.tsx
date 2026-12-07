import { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  Info,
  Play,
  Plus,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { I18N } from '../i18n/translations';
import {
  backdropUrl,
  genreNames,
  getTitle,
  getTrailerKey,
  getType,
  getYear,
  TMDB,
} from '../services/tmdb';
import type { LangCode, MediaItem, MediaType } from '../types/media';

interface HeroBillboardProps {
  slides: MediaItem[];
  lang: LangCode;
  loading?: boolean;
  autoplayTrailer: boolean;
  isSaved: (id: number, type: MediaType) => boolean;
  onPlay: (id: number, type: MediaType) => void;
  onOpenDetails: (id: number, type: MediaType) => void;
  onToggleWatchlist: (item: MediaItem) => void;
  onRetry?: () => void;
}

export function HeroBillboard({
  slides,
  lang,
  loading = false,
  autoplayTrailer,
  isSaved,
  onPlay,
  onOpenDetails,
  onToggleWatchlist,
  onRetry,
}: HeroBillboardProps) {
  const dict = I18N[lang];
  const [index, setIndex] = useState(0);
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);

  const visibleSlides = slides.slice(0, 6);
  const safeIndex = visibleSlides.length > 0 ? index % visibleSlides.length : 0;
  const active = visibleSlides[safeIndex];
  const nextIndex = visibleSlides.length > 1 ? (safeIndex + 1) % visibleSlides.length : -1;
  const nextSlide = nextIndex >= 0 ? visibleSlides[nextIndex] : null;

  useEffect(() => {
    if (visibleSlides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % visibleSlides.length);
    }, 7200);
    return () => window.clearInterval(timer);
  }, [visibleSlides.length, paused]);

  useEffect(() => {
    setTrailerKey(null);
    if (!autoplayTrailer || !active) return;
    let cancelled = false;
    const type = getType(active);
    const delay = window.setTimeout(() => {
      TMDB.videos(type, active.id, lang)
        .then((res) => {
          if (!cancelled) setTrailerKey(getTrailerKey(res));
        })
        .catch(() => {});
    }, 1500);
    return () => {
      cancelled = true;
      window.clearTimeout(delay);
    };
  }, [active, autoplayTrailer, lang]);

  if (!active) {
    if (!loading) {
      return (
        <section className="hero-cinema">
          <div className="hero-ambient-glow" />
          <div className="hero-scrim-bottom" />
          <div className="hero-inner">
            <span className="radar-pill">
              <span className="radar-dot-wrap">
                <span className="radar-dot-ping" />
                <span className="radar-dot-core" />
              </span>
              <span>PROOFYMAX SCREENING BOOTH</span>
            </span>
            <h1 className="hero-title">UNLIMITED CINEMA. ZERO ADS.</h1>
            <p className="hero-overview">
              Unable to load live TMDB highlights right now. Check connection and retry.
            </p>
            {onRetry && (
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" className="cta-hero-white" onClick={onRetry}>
                  Retry Connection
                </button>
              </div>
            )}
          </div>
        </section>
      );
    }

    return (
      <section className="hero-cinema" aria-busy="true">
        <div className="hero-ambient-glow" />
        <div className="hero-scrim-bottom" />
        <div className="hero-inner" style={{ width: '100%' }}>
          <div style={{ height: 24, width: 170, borderRadius: 999, background: 'rgba(246,242,233,0.08)' }} />
          <div style={{ height: 68, width: 'min(520px, 85vw)', borderRadius: 12, background: 'rgba(246,242,233,0.09)' }} />
          <div style={{ height: 48, width: 'min(480px, 90vw)', borderRadius: 10, background: 'rgba(246,242,233,0.06)' }} />
        </div>
      </section>
    );
  }

  const type = getType(active);
  const title = getTitle(active);
  const year = getYear(active);
  const rating = active.vote_average ? active.vote_average.toFixed(1) : null;
  const genres = genreNames(active.genre_ids);
  const bg = backdropUrl(active.backdrop_path, 'w1280');
  const saved = isSaved(active.id, type);

  return (
    <section
      className="hero-cinema"
      aria-label={`Featured: ${title}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="hero-backdrop-layer" key={active.id}>
        {bg && <img src={bg} alt={title} />}
        {autoplayTrailer && trailerKey && (
          <iframe
            title={`${title} trailer preview`}
            src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&mute=${
              muted ? 1 : 0
            }&controls=0&loop=1&playlist=${trailerKey}&modestbranding=1&rel=0`}
            allow="autoplay; encrypted-media"
          />
        )}
      </div>

      <div className="hero-ambient-glow" />
      <div className="hero-scrim-bottom" />

      <div className="hero-inner" key={`info_${active.id}`}>
        <div className="hero-eyebrow-line">
          <span className="radar-dot-wrap">
            <span className="radar-dot-ping" />
            <span className="radar-dot-core" />
          </span>
          <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
            SPOTLIGHT #{safeIndex + 1}
          </span>
          {year && <span>&middot; {year}</span>}
          <span>&middot; {type === 'tv' ? 'SERIES' : 'FILM'}</span>
          <span style={{ color: 'var(--ok)' }}>&middot; 4K</span>
          {rating && (
            <span style={{ color: 'var(--brass)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              &middot; <Star size={11} fill="currentColor" /> {rating}
            </span>
          )}
        </div>

        <h1 className="hero-title">{title}</h1>

        {genres && <p className="hero-editorial-sub">{genres}</p>}

        {active.overview && <p className="hero-overview">{active.overview}</p>}

        <div style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 9, paddingTop: 4 }}>
          <button type="button" className="cta-hero-white" onClick={() => onPlay(active.id, type)}>
            <Play size={17} fill="currentColor" />
            <span>{dict.play} Free</span>
          </button>

          <button
            type="button"
            className="cta-secondary"
            onClick={() => onOpenDetails(active.id, type)}
          >
            <Info size={16} />
            <span>{dict.moreInfo}</span>
          </button>

          <button
            type="button"
            className={`icon-btn${saved ? ' active' : ''}`}
            style={{ width: 44, minWidth: 44, height: 44, minHeight: 44 }}
            aria-label={saved ? 'Remove from Vault' : 'Add to Vault'}
            onClick={() => onToggleWatchlist(active)}
          >
            {saved ? <Check size={17} /> : <Plus size={17} />}
          </button>

          {autoplayTrailer && trailerKey && (
            <button
              type="button"
              className="icon-btn"
              style={{ width: 44, minWidth: 44, height: 44, minHeight: 44 }}
              aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          )}
        </div>
      </div>

      {/* ProofyMax Signature Desktop "Up Next" Projection Inset Card */}
      {nextSlide && (
        <button
          type="button"
          className="hero-next-card"
          onClick={() => setIndex(nextIndex)}
          aria-label={`Next highlight: ${getTitle(nextSlide)}`}
        >
          {nextSlide.backdrop_path && (
            <img
              className="hero-next-thumb"
              src={backdropUrl(nextSlide.backdrop_path, 'w300')}
              alt=""
            />
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--brass)', letterSpacing: '0.12em' }}>
              UP NEXT
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {getTitle(nextSlide)}
            </div>
          </div>
          <ChevronRight size={15} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
        </button>
      )}

      {visibleSlides.length > 1 && (
        <div className="hero-slider-dots">
          {visibleSlides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${i + 1}: ${getTitle(s)}`}
              className={`hero-slider-dot${i === safeIndex ? ' active' : ''}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
