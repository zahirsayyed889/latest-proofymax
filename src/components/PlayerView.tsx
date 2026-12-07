import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sun,
  Tv,
  X,
} from 'lucide-react';
import { I18N } from '../i18n/translations';
import {
  backdropUrl,
  buildServerEmbedUrl,
  getTitle,
  getYear,
  posterUrl,
  SERVERS,
  stillUrl,
  TMDB,
} from '../services/tmdb';
import type {
  ContinueWatchingItem,
  LangCode,
  MediaDetails,
  MediaItem,
  MediaType,
  SeasonDetails,
  ServerId,
} from '../types/media';

interface PlayerViewProps {
  id: number;
  type: MediaType;
  initialSeason: number;
  initialEpisode: number;
  initialServer: ServerId;
  lang: LangCode;
  accentHex?: string;
  adShieldDismissed: boolean;
  isSaved: (id: number, type: MediaType) => boolean;
  onDismissAdShield: () => void;
  onBack: () => void;
  onOpenDetails: (id: number, type: MediaType) => void;
  onToggleWatchlist: (item: MediaItem) => void;
  onShare: (title: string, id: number, type: MediaType) => void;
  onSaveProgress: (entry: Omit<ContinueWatchingItem, 'updatedAt'>) => void;
  onServerChange: (srv: ServerId) => void;
}

export function PlayerView({
  id,
  type,
  initialSeason,
  initialEpisode,
  initialServer,
  lang,
  accentHex = '#FF4D2D',
  adShieldDismissed,
  isSaved,
  onDismissAdShield,
  onBack,
  onOpenDetails,
  onToggleWatchlist,
  onShare,
  onSaveProgress,
  onServerChange,
}: PlayerViewProps) {
  const dict = I18N[lang];
  const stageRef = useRef<HTMLDivElement>(null);

  const [server, setServer] = useState<ServerId>(initialServer);
  const [season, setSeason] = useState(Math.max(1, initialSeason));
  const [episode, setEpisode] = useState(Math.max(1, initialEpisode));
  const [reloadNonce, setReloadNonce] = useState(0);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [lightsDimmed, setLightsDimmed] = useState(false);

  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [seasonData, setSeasonData] = useState<SeasonDetails | null>(null);
  const [loadingSeason, setLoadingSeason] = useState(false);

  useEffect(() => {
    setSeason(Math.max(1, initialSeason));
    setEpisode(Math.max(1, initialEpisode));
    setServer(initialServer);
  }, [id, type, initialSeason, initialEpisode, initialServer]);

  useEffect(() => {
    let cancelled = false;
    TMDB.details(type, id, lang)
      .then((d) => {
        if (!cancelled) setDetails(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, type, lang]);

  useEffect(() => {
    if (type !== 'tv') {
      setSeasonData(null);
      return;
    }
    let cancelled = false;
    setLoadingSeason(true);
    TMDB.tvSeason(id, season, lang)
      .then((data) => {
        if (!cancelled) setSeasonData(data);
      })
      .catch(() => {
        if (!cancelled) setSeasonData(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSeason(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, type, season, lang]);

  useEffect(() => {
    if (!details) return;
    let elapsed = 45;
    const commit = (secs: number) => {
      onSaveProgress({
        id,
        type,
        title: getTitle(details),
        poster: posterUrl(details.poster_path, 'w342'),
        year: getYear(details),
        imdb: details.external_ids?.imdb_id || undefined,
        season,
        episode,
        server,
        elapsedSeconds: secs,
        runtimeMinutes: details.runtime || seasonData?.episodes?.[episode - 1]?.runtime,
      });
    };

    commit(elapsed);
    const timer = window.setInterval(() => {
      elapsed += 15;
      commit(elapsed);
    }, 15000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, type, season, episode, server, details?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setCinemaMode((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      try {
        (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
      } catch {
        // Ignored
      }
    } else {
      el.requestFullscreen?.()
        .then(() => {
          try {
            (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })
              ?.lock?.('landscape')
              .catch(() => {});
          } catch {
            // Ignored
          }
        })
        .catch(() => {});
    }
  };

  const title = details ? getTitle(details) : `Title #${id}`;
  const embedBaseUrl = buildServerEmbedUrl(server, type, id, season, episode, accentHex);
  const embedSrc =
    reloadNonce > 0
      ? `${embedBaseUrl}${embedBaseUrl.includes('?') ? '&' : '?'}r=${reloadNonce}`
      : embedBaseUrl;

  const episodes = seasonData?.episodes || [];
  const validSeasons = (details?.seasons || []).filter((s) => s.season_number > 0);
  const saved = isSaved(id, type);
  const bgUrl = details?.backdrop_path ? backdropUrl(details.backdrop_path, 'w1280') : '';

  const selectEpisode = (nextSeason: number, nextEpisode: number) => {
    setSeason(nextSeason);
    setEpisode(nextEpisode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className={`player-shell${cinemaMode ? ' cinema-mode' : ''}`} aria-label={title}>
      {bgUrl && (
        <div
          className="player-ambient-bg"
          aria-hidden="true"
          style={{ backgroundImage: `url('${bgUrl}')` }}
        />
      )}
      {lightsDimmed && <div className="lights-dim-scrim" aria-hidden="true" />}

      {/* Player Header */}
      <div
        className="player-pad"
        style={{
          position: 'relative',
          zIndex: 6,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="cta-secondary" style={{ minHeight: 40, padding: '0 16px' }} onClick={onBack}>
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>

          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                letterSpacing: '0.12em',
                color: 'var(--brass)',
                textTransform: 'uppercase',
              }}
            >
              {dict.nowPlaying}
              {type === 'tv' ? ` · S${String(season).padStart(2, '0')} · E${String(episode).padStart(2, '0')}` : ''}
            </div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3.4vw, 2.5rem)', lineHeight: 1, letterSpacing: '0.02em' }}>
              {title}
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {details && (
            <button
              type="button"
              className={`cta-secondary${saved ? ' active' : ''}`}
              style={{ minHeight: 40, padding: '0 16px' }}
              onClick={() => onToggleWatchlist({ ...details, id, media_type: type })}
            >
              {saved ? <Check size={15} /> : <Plus size={15} />}
              <span>{saved ? 'Saved' : dict.myList}</span>
            </button>
          )}

          <button
            type="button"
            className={`cta-secondary${lightsDimmed ? ' active' : ''}`}
            style={{ minHeight: 40, padding: '0 14px' }}
            title="Dim room lights"
            onClick={() => setLightsDimmed((d) => !d)}
          >
            {lightsDimmed ? <Sun size={15} /> : <Moon size={15} />}
            <span className="btn-label-hide-xs">{lightsDimmed ? 'Lights On' : 'Dim'}</span>
          </button>

          <button
            type="button"
            className={`cta-secondary${cinemaMode ? ' active' : ''}`}
            style={{ minHeight: 40, padding: '0 14px' }}
            onClick={() => setCinemaMode((c) => !c)}
          >
            {cinemaMode ? <Minimize2 size={15} /> : <Monitor size={15} />}
            <span className="btn-label-hide-xs">{dict.cinema}</span>
          </button>

          <button type="button" className="icon-btn" aria-label="Fullscreen" onClick={toggleFullscreen}>
            <Maximize2 size={16} />
          </button>

          <button type="button" className="icon-btn" aria-label={dict.share} onClick={() => onShare(title, id, type)}>
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {/* Dismissable Ad-Shield Tip */}
      {!adShieldDismissed && (
        <div
          className="surface-panel player-box-mobile-margin"
          style={{
            position: 'relative',
            zIndex: 2,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            borderColor: 'rgba(245, 158, 11, 0.35)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.83rem', color: 'var(--ink-2)' }}>
            <ShieldAlert size={16} style={{ color: 'var(--gold)', flexShrink: 0 }} />
            <span>
              Tip: If one mirror buffers or opens a popup, try Booth Prime, Atlas HD, or CineHindi below, or pair with Brave Browser / uBlock Origin.
            </span>
          </div>
          <button type="button" className="icon-btn" style={{ width: 32, minWidth: 32, height: 32, minHeight: 32 }} aria-label="Dismiss tip" onClick={onDismissAdShield}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Video Player Frame */}
      <div className="player-stage" ref={stageRef} style={{ zIndex: lightsDimmed ? 5 : 2 }}>
        <iframe
          key={embedSrc}
          src={embedSrc}
          title={`${title} video player`}
          referrerPolicy="origin"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>

      {/* Interactive Animated Streaming Servers Grid */}
      <div className="player-pad" style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-3)' }}>
            Streaming Nodes ({SERVERS.length})
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--ink-4)' }}>{dict.switchHint}</span>
            <button type="button" className="icon-btn" style={{ width: 32, minWidth: 32, height: 32, minHeight: 32 }} title="Reload mirror" aria-label="Reload mirror" onClick={() => setReloadNonce((n) => n + 1)}>
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        <div className="servers-grid">
          {SERVERS.map((srv) => {
            const isActive = server === srv.id;
            return (
              <button
                key={srv.id}
                type="button"
                className={`server-card${isActive ? ' active' : ''}`}
                onClick={() => {
                  setServer(srv.id);
                  onServerChange(srv.id);
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ fontSize: '0.9rem', fontWeight: 700, color: isActive ? '#fff' : 'inherit' }}>
                    {srv.label}
                  </strong>
                  {srv.tag && (
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: 5,
                        background:
                          srv.tag === 'PRIMARY'
                            ? 'var(--accent)'
                            : srv.tag === 'HINDI'
                            ? 'rgba(227, 179, 65, 0.22)'
                            : 'rgba(255,255,255,0.12)',
                        color: srv.tag === 'HINDI' ? 'var(--brass)' : '#ffffff',
                      }}
                    >
                      {srv.tag}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.72rem', opacity: 0.72, marginTop: 3 }}>
                  {srv.subtitle}
                </div>
                <div className="server-card-bar" />
              </button>
            );
          })}
        </div>
      </div>

      {/* TV Episode Browser */}
      {type === 'tv' && (
        <div className="player-pad" style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 14, marginTop: 6 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Tv size={18} style={{ color: 'var(--accent)' }} />
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.65rem', letterSpacing: '0.03em' }}>
                {dict.episodes}
              </strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginLeft: 8 }}>
                {validSeasons.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`filter-chip${season === s.season_number ? ' active' : ''}`}
                    onClick={() => selectEpisode(s.season_number, 1)}
                  >
                    S{String(s.season_number).padStart(2, '0')}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="cta-secondary"
                style={{ minHeight: 36, padding: '0 14px', opacity: episode <= 1 ? 0.45 : 1 }}
                disabled={episode <= 1}
                onClick={() => episode > 1 && selectEpisode(season, episode - 1)}
              >
                <ChevronLeft size={15} />
                <span>Prev</span>
              </button>
              <button
                type="button"
                className="cta-secondary"
                style={{ minHeight: 36, padding: '0 14px', opacity: episodes.length > 0 && episode >= episodes.length ? 0.45 : 1 }}
                disabled={episodes.length > 0 && episode >= episodes.length}
                onClick={() => selectEpisode(season, episode + 1)}
              >
                <span>Next</span>
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          {loadingSeason ? (
            <p style={{ color: 'var(--ink-3)', margin: 0 }}>Loading season episodes…</p>
          ) : (
            <div className="episodes-grid">
              {episodes.map((ep) => {
                const isActive = ep.episode_number === episode;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    className={`episode-card${isActive ? ' active' : ''}`}
                    onClick={() => selectEpisode(season, ep.episode_number)}
                  >
                    <div className="episode-thumb">
                      {ep.still_path ? (
                        <img src={stillUrl(ep.still_path, 'w342')} alt={ep.name} loading="lazy" />
                      ) : (
                        <div className="poster-fallback">Episode {ep.episode_number}</div>
                      )}
                      <span
                        className="mini-tag"
                        style={{ position: 'absolute', bottom: 8, left: 8 }}
                      >
                        E{String(ep.episode_number).padStart(2, '0')}
                        {ep.runtime ? ` · ${ep.runtime}m` : ''}
                      </span>
                    </div>
                    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <strong style={{ fontSize: '0.9rem', color: '#ffffff' }}>
                        {ep.episode_number}. {ep.name}
                      </strong>
                      {ep.overview && (
                        <span
                          style={{
                            fontSize: '0.78rem',
                            color: 'var(--ink-3)',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            lineHeight: 1.4,
                          }}
                        >
                          {ep.overview}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {details && !cinemaMode && (
        <div
          className="surface-panel player-box-mobile-margin"
          style={{
            position: 'relative',
            zIndex: 2,
            padding: 20,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
          }}
        >
          <div style={{ maxWidth: 740 }}>
            <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '1.5rem', letterSpacing: '0.02em' }}>
              About {title}
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: '0.9rem', lineHeight: 1.55 }}>
              {details.overview || 'No synopsis available.'}
            </p>
          </div>
          <button type="button" className="cta-secondary" onClick={() => onOpenDetails(id, type)}>
            <Info size={16} />
            <span>Full Credits &amp; Info</span>
          </button>
        </div>
      )}
    </section>
  );
}
