import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutGrid,
  List,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Search,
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
  WatchlistItem,
} from '../types/media';
import { MediaRow } from './MediaRow';

interface PlayerViewProps {
  id: number;
  type: MediaType;
  initialSeason: number;
  initialEpisode: number;
  initialServer: ServerId;
  initialElapsedSeconds?: number;
  watchlist: WatchlistItem[];
  lang: LangCode;
  accentHex?: string;
  adShieldDismissed: boolean;
  isSaved: (id: number, type: MediaType) => boolean;
  onDismissAdShield: () => void;
  onBack: () => void;
  onPlay: (
    id: number,
    type: MediaType,
    opts?: { season?: number; episode?: number; server?: ServerId }
  ) => void;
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
  initialElapsedSeconds = 0,
  watchlist,
  lang,
  accentHex = '#F4F4F5',
  adShieldDismissed,
  isSaved,
  onDismissAdShield,
  onBack,
  onPlay,
  onOpenDetails,
  onToggleWatchlist,
  onShare,
  onSaveProgress,
  onServerChange,
}: PlayerViewProps) {
  const dict = I18N[lang];
  const stageRef = useRef<HTMLDivElement>(null);
  const hasLiveProgressRef = useRef(false);
  const lastLiveCommitRef = useRef(0);

  const [server, setServer] = useState<ServerId>(initialServer);
  const [season, setSeason] = useState(Math.max(1, initialSeason));
  const [episode, setEpisode] = useState(Math.max(1, initialEpisode));
  const [resumeSeconds, setResumeSeconds] = useState(Math.max(0, Math.floor(initialElapsedSeconds)));
  const [reloadNonce, setReloadNonce] = useState(0);
  const [cinemaMode, setCinemaMode] = useState(false);
  const [lightsDimmed, setLightsDimmed] = useState(false);
  const [episodeQuery, setEpisodeQuery] = useState('');
  const [episodeLayout, setEpisodeLayout] = useState<'grid' | 'list'>('grid');

  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [seasonData, setSeasonData] = useState<SeasonDetails | null>(null);
  const [loadingSeason, setLoadingSeason] = useState(false);

  useEffect(() => {
    setSeason(Math.max(1, initialSeason));
    setEpisode(Math.max(1, initialEpisode));
    setServer(initialServer);
    setResumeSeconds(Math.max(0, Math.floor(initialElapsedSeconds)));
    setEpisodeQuery('');
    hasLiveProgressRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    hasLiveProgressRef.current = false;
    let elapsed = Math.max(45, resumeSeconds);
    const commit = (secs: number, durationSecs?: number) => {
      const runtimeMins =
        durationSecs && durationSecs > 60
          ? Math.round(durationSecs / 60)
          : details.runtime || seasonData?.episodes?.[episode - 1]?.runtime;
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
        elapsedSeconds: Math.max(0, Math.floor(secs)),
        runtimeMinutes: runtimeMins,
      });
    };

    commit(elapsed);
    const timer = window.setInterval(() => {
      if (hasLiveProgressRef.current) return;
      elapsed += 15;
      commit(elapsed);
    }, 15000);

    const onPlayerMessage = (e: MessageEvent) => {
      const msg = e.data as {
        type?: string;
        data?: {
          currentTime?: number;
          duration?: number;
          watched?: number;
          event?: string;
        };
      } | null;
      if (!msg || typeof msg !== 'object') return;
      if (
        msg.type !== 'VIDLY_PLAYER_EVENT' &&
        msg.type !== 'SYNC_HISTORY' &&
        msg.type !== 'PLAYER_EVENT'
      ) {
        return;
      }
      const d = msg.data;
      if (!d || typeof d !== 'object') return;
      const secs =
        typeof d.currentTime === 'number'
          ? d.currentTime
          : typeof d.watched === 'number'
          ? d.watched
          : null;
      if (secs === null || !Number.isFinite(secs) || secs < 1) return;
      hasLiveProgressRef.current = true;
      const now = Date.now();
      if (now - lastLiveCommitRef.current < 4000 && d.event !== 'pause' && d.event !== 'ended') {
        return;
      }
      lastLiveCommitRef.current = now;
      commit(secs, typeof d.duration === 'number' ? d.duration : undefined);
    };

    window.addEventListener('message', onPlayerMessage);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('message', onPlayerMessage);
    };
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
  const embedBaseUrl = buildServerEmbedUrl(server, type, id, season, episode, accentHex, resumeSeconds);
  const embedSrc =
    reloadNonce > 0
      ? `${embedBaseUrl}${embedBaseUrl.includes('?') ? '&' : '?'}r=${reloadNonce}`
      : embedBaseUrl;

  const episodes = seasonData?.episodes || [];
  const todayIso = new Date().toISOString().slice(0, 10);
  const filteredEpisodes = useMemo(() => {
    const q = episodeQuery.trim().toLowerCase();
    if (!q) return episodes;
    return episodes.filter(
      (ep) =>
        ep.name.toLowerCase().includes(q) ||
        (ep.overview || '').toLowerCase().includes(q) ||
        String(ep.episode_number).includes(q)
    );
  }, [episodes, episodeQuery]);
  const similarItems = useMemo(
    () => (details?.similar?.results || []).slice(0, 14),
    [details?.similar?.results]
  );
  const validSeasons = (details?.seasons || []).filter((s) => s.season_number > 0);
  const saved = isSaved(id, type);
  const bgUrl = details?.backdrop_path ? backdropUrl(details.backdrop_path, 'w1280') : '';

  const selectEpisode = (nextSeason: number, nextEpisode: number) => {
    setSeason(nextSeason);
    setEpisode(nextEpisode);
    setResumeSeconds(0);
    hasLiveProgressRef.current = false;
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

      {/* Player Header — macOS Floating Dynamic Capsule */}
      <div className="player-dynamic-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', minWidth: 0 }}>
          <button type="button" className="cta-secondary" style={{ minHeight: 36, padding: '0 14px', fontSize: '0.84rem' }} onClick={onBack}>
            <ArrowLeft size={15} />
            <span>Back</span>
          </button>

          <button
            type="button"
            className="brand-shimmer"
            style={{ fontSize: '1.08rem', padding: '0 2px', flexShrink: 0 }}
            onClick={onBack}
            aria-label="ProofyMax Home"
          >
            PROOFYMAX
          </button>

          <span
            aria-hidden="true"
            style={{
              width: 1,
              height: 18,
              background: 'rgba(255, 255, 255, 0.16)',
              flexShrink: 0,
            }}
          />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              minWidth: 0,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: 'var(--ok)',
                boxShadow: '0 0 8px rgba(52, 211, 153, 0.6)',
                flexShrink: 0,
              }}
            />
            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-sans)',
                fontWeight: 600,
                fontSize: '0.9rem',
                lineHeight: 1.2,
                letterSpacing: '-0.01em',
                color: '#f4f4f5',
                maxWidth: '28ch',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {title}
            </h1>
            {type === 'tv' && (
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  color: 'var(--ink-3)',
                  flexShrink: 0,
                }}
              >
                S{String(season).padStart(2, '0')}·E{String(episode).padStart(2, '0')}
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          {details && (
            <button
              type="button"
              className={`cta-secondary${saved ? ' active' : ''}`}
              style={{ minHeight: 36, padding: '0 13px', fontSize: '0.82rem' }}
              onClick={() => onToggleWatchlist({ ...details, id, media_type: type })}
            >
              {saved ? <Check size={14} /> : <Plus size={14} />}
              <span>{saved ? 'Saved' : dict.myList}</span>
            </button>
          )}

          <button
            type="button"
            className={`cta-secondary${lightsDimmed ? ' active' : ''}`}
            style={{ minHeight: 36, padding: '0 12px', fontSize: '0.82rem' }}
            title="Dim room lights"
            onClick={() => setLightsDimmed((d) => !d)}
          >
            {lightsDimmed ? <Sun size={14} /> : <Moon size={14} />}
            <span className="btn-label-hide-xs">{lightsDimmed ? 'Lights On' : 'Dim'}</span>
          </button>

          <button
            type="button"
            className={`cta-secondary${cinemaMode ? ' active' : ''}`}
            style={{ minHeight: 36, padding: '0 12px', fontSize: '0.82rem' }}
            onClick={() => setCinemaMode((c) => !c)}
          >
            {cinemaMode ? <Minimize2 size={14} /> : <Monitor size={14} />}
            <span className="btn-label-hide-xs">{dict.cinema}</span>
          </button>

          <button type="button" className="icon-btn" style={{ width: 36, minWidth: 36, height: 36, minHeight: 36 }} aria-label="Fullscreen" onClick={toggleFullscreen}>
            <Maximize2 size={15} />
          </button>

          <button type="button" className="icon-btn" style={{ width: 36, minWidth: 36, height: 36, minHeight: 36 }} aria-label={dict.share} onClick={() => onShare(title, id, type)}>
            <Share2 size={15} />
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
        padding: '8px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        borderColor: 'rgba(255, 255, 255, 0.14)',
        background: 'rgba(24, 24, 28, 0.72)',
      }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.8rem', color: 'var(--ink-2)' }}>
            <ShieldAlert size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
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
                            ? '#ffffff'
                            : srv.tag === 'HINDI'
                            ? 'rgba(52, 211, 153, 0.16)'
                            : 'rgba(255,255,255,0.12)',
                        color:
                          srv.tag === 'PRIMARY'
                            ? '#09090b'
                            : srv.tag === 'HINDI'
                            ? '#6ee7b7'
                            : '#ffffff',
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

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <Search size={13} style={{ position: 'absolute', left: 10, color: 'var(--ink-4)', pointerEvents: 'none' }} />
                <input
                  type="text"
                  value={episodeQuery}
                  onChange={(e) => setEpisodeQuery(e.target.value)}
                  placeholder="Search episodes..."
                  aria-label="Search episodes"
                  style={{
                    minHeight: 34,
                    width: 170,
                    padding: '0 10px 0 30px',
                    borderRadius: 'var(--r-pill)',
                    border: '1px solid var(--line)',
                    background: 'var(--surface-1)',
                    fontSize: '0.8rem',
                    outline: 'none',
                  }}
                />
              </div>

              <div className="segmented-pill" role="group" aria-label="Episode layout">
                <button
                  type="button"
                  className={episodeLayout === 'grid' ? 'active' : ''}
                  aria-label="Grid view"
                  onClick={() => setEpisodeLayout('grid')}
                  style={{ minHeight: 28, padding: '0 10px', display: 'grid', placeItems: 'center' }}
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  className={episodeLayout === 'list' ? 'active' : ''}
                  aria-label="List view"
                  onClick={() => setEpisodeLayout('list')}
                  style={{ minHeight: 28, padding: '0 10px', display: 'grid', placeItems: 'center' }}
                >
                  <List size={14} />
                </button>
              </div>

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
          ) : filteredEpisodes.length === 0 ? (
            <p style={{ color: 'var(--ink-3)', margin: 0 }}>No episodes match &ldquo;{episodeQuery}&rdquo;.</p>
          ) : (
            <div className={episodeLayout === 'list' ? 'episodes-list' : 'episodes-grid'}>
              {filteredEpisodes.map((ep) => {
                const isActive = ep.episode_number === episode;
                const isUnreleased = Boolean(ep.air_date && ep.air_date > todayIso);
                return (
                  <button
                    key={ep.id}
                    type="button"
                    className={`episode-card${isActive ? ' active' : ''}`}
                    style={isUnreleased ? { opacity: 0.7 } : undefined}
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
                      {isUnreleased && (
                        <span
                          className="mini-tag"
                          style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: 'rgba(255, 255, 255, 0.9)',
                            color: '#09090b',
                          }}
                        >
                          <Calendar size={10} />
                          Soon · {ep.air_date}
                        </span>
                      )}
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

      {!cinemaMode && similarItems.length > 0 && (
        <div style={{ position: 'relative', zIndex: 2, marginTop: 8 }}>
          <MediaRow
            kicker="Up Next"
            title={dict.similar}
            items={similarItems}
            watchlist={watchlist}
            onOpenDetails={onOpenDetails}
            onPlay={(nextId, nextType, opts) => onPlay(nextId, nextType, opts)}
            onToggleWatchlist={onToggleWatchlist}
          />
        </div>
      )}
    </section>
  );
}
