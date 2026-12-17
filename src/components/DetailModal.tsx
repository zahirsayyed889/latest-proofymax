import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clapperboard,
  Film,
  Play,
  Plus,
  Share2,
  Sparkles,
  Star,
  Tv,
  User,
  X,
} from 'lucide-react';
import { I18N } from '../i18n/translations';
import {
  backdropUrl,
  getMatchPct,
  getTitle,
  getTrailerKey,
  getType,
  getYear,
  posterUrl,
  stillUrl,
  TMDB,
} from '../services/tmdb';
import type {
  CastMember,
  LangCode,
  MediaDetails,
  MediaItem,
  MediaType,
  SeasonDetails,
} from '../types/media';

interface DetailModalProps {
  target: { id: number; type: MediaType } | null;
  lang: LangCode;
  isSaved: (id: number, type: MediaType) => boolean;
  onClose: () => void;
  onPlay: (id: number, type: MediaType, opts?: { season?: number; episode?: number }) => void;
  onOpenDetails: (id: number, type: MediaType) => void;
  onToggleWatchlist: (item: MediaItem) => void;
  onShare: (title: string, id: number, type: MediaType) => void;
  onSearchKeyword: (keyword: string) => void;
}

function formatMoney(amount?: number): string {
  if (!amount || amount <= 0) return '—';
  if (amount >= 1e9) return `$${(amount / 1e9).toFixed(2)}B`;
  if (amount >= 1e6) return `$${(amount / 1e6).toFixed(1)}M`;
  return `$${amount.toLocaleString()}`;
}

export function DetailModal({
  target,
  lang,
  isSaved,
  onClose,
  onPlay,
  onOpenDetails,
  onToggleWatchlist,
  onShare,
  onSearchKeyword,
}: DetailModalProps) {
  const dict = I18N[lang];
  const scrollRef = useRef<HTMLDivElement>(null);
  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [activeSeason, setActiveSeason] = useState(1);
  const [seasonData, setSeasonData] = useState<SeasonDetails | null>(null);
  const [loadingSeason, setLoadingSeason] = useState(false);

  const [activeActor, setActiveActor] = useState<{
    member: CastMember;
    credits: MediaItem[];
    loading: boolean;
  } | null>(null);

  useEffect(() => {
    if (!target) {
      setDetails(null);
      setTrailerOpen(false);
      setActiveActor(null);
      setSeasonData(null);
      setScrolled(false);
      return;
    }

    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    setScrolled(false);
    setActiveSeason(1);

    let cancelled = false;
    setLoading(true);
    setError(null);
    setTrailerOpen(false);
    setActiveActor(null);

    TMDB.details(target.type, target.id, lang)
      .then((data) => {
        if (!cancelled) {
          setDetails(data);
          if (target.type === 'tv') {
            const firstSeason =
              data.seasons?.find((s) => s.season_number > 0)?.season_number || 1;
            setActiveSeason(firstSeason);
          }
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target, lang]);

  useEffect(() => {
    if (!target || target.type !== 'tv') {
      setSeasonData(null);
      return;
    }
    let cancelled = false;
    setLoadingSeason(true);
    TMDB.tvSeason(target.id, activeSeason, lang)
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
  }, [target, activeSeason, lang]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (trailerOpen) setTrailerOpen(false);
        else if (activeActor) setActiveActor(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, trailerOpen, activeActor, onClose]);

  if (!target) return null;

  const title = details ? getTitle(details) : 'Loading…';
  const year = details ? getYear(details) : '';
  const match = details ? getMatchPct(details) : 0;
  const rating = details?.vote_average ? details.vote_average.toFixed(1) : null;
  const trailerKey = details ? getTrailerKey(details.videos) : null;
  const saved = isSaved(target.id, target.type);

  const certification = (() => {
    if (!details) return '';
    if (target.type === 'movie' && details.release_dates?.results) {
      const us =
        details.release_dates.results.find((r) => r.iso_3166_1 === 'US') ||
        details.release_dates.results.find((r) => r.iso_3166_1 === 'IN') ||
        details.release_dates.results[0];
      return us?.release_dates.find((d) => d.certification)?.certification || '';
    }
    if (target.type === 'tv' && details.content_ratings?.results) {
      const us =
        details.content_ratings.results.find((r) => r.iso_3166_1 === 'US') ||
        details.content_ratings.results[0];
      return us?.rating || '';
    }
    return '';
  })();

  const directorNames = (() => {
    if (!details) return '';
    if (target.type === 'tv' && details.created_by?.length) {
      return details.created_by
        .slice(0, 2)
        .map((c) => c.name)
        .join(', ');
    }
    const dirs = (details.credits?.crew || [])
      .filter((c) => c.job === 'Director')
      .slice(0, 2)
      .map((c) => c.name);
    return dirs.join(', ');
  })();

  const castList = (details?.credits?.cast || []).slice(0, 16);
  const similarList = (details?.similar?.results || []).slice(0, 14);
  const reviewsList = (details?.reviews?.results || []).slice(0, 3);
  const keywordList = (details?.keywords?.keywords || details?.keywords?.results || []).slice(0, 12);
  const validSeasons = (details?.seasons || []).filter((s) => s.season_number > 0).slice(0, 16);
  const seasonEpisodes = seasonData?.episodes || [];
  const todayIso = new Date().toISOString().slice(0, 10);
  const studiosText = (details?.production_companies || [])
    .slice(0, 2)
    .map((c) => c.name)
    .join(', ');
  const languagesText = (details?.spoken_languages || [])
    .slice(0, 3)
    .map((l) => l.english_name || l.name)
    .filter(Boolean)
    .join(', ');

  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, Math.max(0, match)) / 100);

  const handleOpenActor = (member: CastMember) => {
    setActiveActor({ member, credits: [], loading: true });
    TMDB.personCredits(member.id, lang)
      .then((res) => {
        const sorted = (res.cast || [])
          .filter((item) => item.poster_path && (item.media_type === 'movie' || item.media_type === 'tv'))
          .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
          .slice(0, 16);
        setActiveActor((prev) => (prev ? { ...prev, credits: sorted, loading: false } : null));
      })
      .catch(() => {
        setActiveActor((prev) => (prev ? { ...prev, loading: false } : null));
      });
  };

  return (
    <div
      ref={scrollRef}
      className="detail-page-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 280)}
    >
      {/* Top Floating Scroll-Aware Apple Dynamic Capsule */}
      <div className={`detail-topbar${scrolled ? ' scrolled' : ''}`}>
        <button
          type="button"
          className="cta-secondary"
          style={{ minHeight: 36, padding: '0 14px', fontSize: '0.84rem' }}
          onClick={onClose}
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>

        {scrolled && (
          <div className="detail-topbar-title">
            <span>{title}</span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {scrolled && (
            <button
              type="button"
              className="cta-hero-white"
              style={{ minHeight: 34, padding: '0 14px', fontSize: '0.82rem' }}
              onClick={() => {
                onClose();
                onPlay(target.id, target.type);
              }}
            >
              <Play size={13} fill="currentColor" />
              <span>{dict.play}</span>
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            style={{ width: 36, minWidth: 36, height: 36, minHeight: 36 }}
            aria-label={dict.share}
            onClick={() => onShare(title, target.id, target.type)}
          >
            <Share2 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 36, minWidth: 36, height: 36, minHeight: 36 }}
            aria-label={dict.close}
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Full-Bleed Apple TV+ Hero Stage */}
      <header className="detail-hero">
        {details?.backdrop_path && (
          <img
            src={backdropUrl(details.backdrop_path, 'w1280')}
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center top',
              transformOrigin: 'center top',
              filter: 'brightness(0.76)',
              animation: 'pmKenBurns 18s ease-out forwards',
            }}
          />
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0.1) 40%, #000000 100%), linear-gradient(90deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.44) 56%, transparent 100%)',
          }}
        />

        <div className="detail-hero-inner">
          {details?.poster_path && (
            <img
              className="detail-hero-poster"
              src={posterUrl(details.poster_path, 'w500')}
              alt={title}
            />
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            {details?.tagline && (
              <p
                style={{
                  margin: '0 0 8px',
                  fontFamily: 'var(--font-editorial)',
                  fontStyle: 'italic',
                  fontSize: 'clamp(0.98rem, 1.4vw, 1.22rem)',
                  color: 'var(--ink-2)',
                }}
              >
                {details.tagline}
              </p>
            )}

            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: 'clamp(2.4rem, 5.4vw, 4.6rem)',
                letterSpacing: '-0.028em',
                lineHeight: 1.02,
                color: '#ffffff',
                textShadow: '0 10px 32px rgba(0,0,0,0.65)',
              }}
            >
              {title}
            </h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 14 }}>
              {match > 0 && (
                <span
                  className="meta-pill"
                  style={{
                    background: 'rgba(48, 209, 88, 0.16)',
                    borderColor: 'rgba(48, 209, 88, 0.34)',
                    color: '#30D158',
                  }}
                >
                  {match}% Match
                </span>
              )}
              {rating && (
                <span className="meta-pill" style={{ color: '#FFD60A' }}>
                  <Star size={12} fill="currentColor" /> {rating}
                </span>
              )}
              {year && <span className="meta-pill">{year}</span>}
              {certification && <span className="meta-pill">{certification}</span>}
              {details?.runtime ? <span className="meta-pill">{details.runtime}m</span> : null}
              {details?.number_of_seasons ? (
                <span className="meta-pill">
                  {details.number_of_seasons} Season{details.number_of_seasons > 1 ? 's' : ''}
                </span>
              ) : null}
              <span className="meta-pill">4K HDR</span>
              {details?.genres?.slice(0, 3).map((g) => (
                <span key={g.id} className="meta-pill">
                  {g.name}
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 22 }}>
              <button
                type="button"
                className="cta-hero-white"
                onClick={() => {
                  onClose();
                  onPlay(target.id, target.type);
                }}
              >
                <Play size={18} fill="currentColor" />
                <span>{dict.play} Free</span>
              </button>

              {trailerKey && (
                <button type="button" className="cta-secondary" onClick={() => setTrailerOpen(true)}>
                  <Film size={16} />
                  <span>{dict.trailer}</span>
                </button>
              )}

              <button
                type="button"
                className={`cta-secondary${saved ? ' active' : ''}`}
                onClick={() =>
                  details &&
                  onToggleWatchlist({
                    ...details,
                    id: target.id,
                    media_type: target.type,
                  })
                }
              >
                {saved ? <Check size={16} /> : <Plus size={16} />}
                <span>{saved ? 'Saved' : dict.myList}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Full-Page Body */}
      <div className="detail-body">
        {loading && <p style={{ color: 'var(--ink-3)', margin: 0 }}>Loading details…</p>}
        {error && <p style={{ color: '#FF453A', margin: 0 }}>{error}</p>}

        {/* Editorial Bento Highlight Strip */}
        {details && (
          <div className="detail-bento-strip">
            <div className="detail-bento-card">
              <svg width="56" height="56" viewBox="0 0 56 56" style={{ flexShrink: 0 }}>
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke={match >= 70 ? '#34D399' : '#F4F4F5'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 28 28)"
                />
                <text
                  x="28"
                  y="32"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontWeight="700"
                >
                  {match > 0 ? `${match}%` : '—'}
                </text>
              </svg>
              <div>
                <div className="bento-kicker">Audience Score</div>
                <div className="bento-val">{rating ? `★ ${rating} / 10` : 'Unrated'}</div>
              </div>
            </div>

            {directorNames && (
              <div className="detail-bento-card">
                <span className="bento-icon-box">
                  <Clapperboard size={18} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="bento-kicker">
                    {target.type === 'tv' ? 'Created By' : 'Directed By'}
                  </div>
                  <div className="bento-val" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {directorNames}
                  </div>
                </div>
              </div>
            )}

            <div className="detail-bento-card">
              <span className="bento-icon-box">
                <Sparkles size={18} />
              </span>
              <div>
                <div className="bento-kicker">Format &amp; Length</div>
                <div className="bento-val">
                  4K HDR
                  {details.runtime
                    ? ` · ${details.runtime} min`
                    : details.number_of_episodes
                    ? ` · ${details.number_of_episodes} eps`
                    : ''}
                </div>
              </div>
            </div>

            <div className="detail-bento-card">
              <span className="bento-icon-box">
                <Tv size={18} />
              </span>
              <div style={{ minWidth: 0 }}>
                <div className="bento-kicker">
                  {target.type === 'movie' && (details.revenue || details.budget)
                    ? 'Box Office'
                    : 'Studio'}
                </div>
                <div className="bento-val" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {target.type === 'movie' && details.revenue
                    ? formatMoney(details.revenue)
                    : target.type === 'movie' && details.budget
                    ? `Budget ${formatMoney(details.budget)}`
                    : studiosText || details.status || 'ProofyMax Original'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Overview & Apple TV+ Info Spec Card */}
        {details && (
          <div className="detail-overview-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {details.overview && (
                <div>
                  <div className="detail-section-label">About</div>
                  <p style={{ margin: 0, fontSize: '1.08rem', lineHeight: 1.74, color: 'var(--ink-2)' }}>
                    {details.overview}
                  </p>
                </div>
              )}

              {keywordList.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {keywordList.map((kw) => (
                    <button
                      key={kw.id}
                      type="button"
                      className="filter-chip"
                      onClick={() => {
                        onClose();
                        onSearchKeyword(kw.name);
                      }}
                    >
                      #{kw.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <aside className="detail-info-card" aria-label="Information">
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff' }}>Information</div>
              {year && (
                <div className="detail-info-row">
                  <span style={{ color: 'var(--ink-3)' }}>Released</span>
                  <span style={{ color: '#ffffff', fontWeight: 600 }}>{year}</span>
                </div>
              )}
              {details.status && (
                <div className="detail-info-row">
                  <span style={{ color: 'var(--ink-3)' }}>Status</span>
                  <span style={{ color: '#ffffff', fontWeight: 600 }}>{details.status}</span>
                </div>
              )}
              {languagesText && (
                <div className="detail-info-row">
                  <span style={{ color: 'var(--ink-3)' }}>Languages</span>
                  <span style={{ color: '#ffffff', fontWeight: 600, textAlign: 'right' }}>{languagesText}</span>
                </div>
              )}
              {studiosText && (
                <div className="detail-info-row">
                  <span style={{ color: 'var(--ink-3)' }}>Studio</span>
                  <span style={{ color: '#ffffff', fontWeight: 600, textAlign: 'right' }}>{studiosText}</span>
                </div>
              )}
              {target.type === 'movie' && ((details.budget || 0) > 0 || (details.revenue || 0) > 0) && (
                <>
                  <div className="detail-info-row">
                    <span style={{ color: 'var(--ink-3)' }}>{dict.budget}</span>
                    <span style={{ color: '#ffffff', fontWeight: 600 }}>{formatMoney(details.budget)}</span>
                  </div>
                  <div className="detail-info-row">
                    <span style={{ color: 'var(--ink-3)' }}>{dict.worldwide}</span>
                    <span style={{ color: '#ffffff', fontWeight: 600 }}>{formatMoney(details.revenue)}</span>
                  </div>
                  {details.budget && details.revenue ? (
                    <div className="detail-info-row">
                      <span style={{ color: 'var(--ink-3)' }}>{dict.profit}</span>
                      <span
                        style={{
                          fontWeight: 700,
                          color: details.revenue - details.budget >= 0 ? 'var(--ok)' : '#FF453A',
                        }}
                      >
                        {details.revenue - details.budget >= 0 ? '+' : '-'}
                        {formatMoney(Math.abs(details.revenue - details.budget))}
                      </span>
                    </div>
                  ) : null}
                </>
              )}
            </aside>
          </div>
        )}

        {/* Inline TV Seasons & Episodes Shelf */}
        {target.type === 'tv' && validSeasons.length > 0 && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
              <div className="detail-section-label" style={{ marginBottom: 0 }}>{dict.episodes}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {validSeasons.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`filter-chip${activeSeason === s.season_number ? ' active' : ''}`}
                    style={{ minHeight: 38, padding: '0 16px' }}
                    onClick={() => setActiveSeason(s.season_number)}
                  >
                    <span>{s.name || `${dict.season} ${s.season_number}`}</span>
                    {s.episode_count ? (
                      <span style={{ fontFamily: 'var(--font-mono)', opacity: 0.72 }}>({s.episode_count})</span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            {loadingSeason ? (
              <p style={{ color: 'var(--ink-3)', margin: 0 }}>Loading Season {activeSeason} episodes…</p>
            ) : (
              <div className="episodes-grid">
                {seasonEpisodes.map((ep) => {
                  const isUnreleased = Boolean(ep.air_date && ep.air_date > todayIso);
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      className="episode-card"
                      style={isUnreleased ? { opacity: 0.7 } : undefined}
                      onClick={() => {
                        onClose();
                        onPlay(target.id, 'tv', { season: activeSeason, episode: ep.episode_number });
                      }}
                    >
                      <div className="episode-thumb">
                        {ep.still_path ? (
                          <img src={stillUrl(ep.still_path, 'w342')} alt={ep.name} loading="lazy" />
                        ) : (
                          <div className="poster-fallback">Episode {ep.episode_number}</div>
                        )}
                        <span className="mini-tag" style={{ position: 'absolute', bottom: 8, left: 8 }}>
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
                              background: 'rgba(244, 244, 245, 0.92)',
                              color: '#09090b',
                            }}
                          >
                            <Calendar size={10} />
                            Soon · {ep.air_date}
                          </span>
                        )}
                      </div>
                      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <strong style={{ fontSize: '0.94rem', color: '#ffffff' }}>
                          {ep.episode_number}. {ep.name}
                        </strong>
                        {ep.overview && (
                          <span
                            style={{
                              fontSize: '0.8rem',
                              color: 'var(--ink-3)',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden',
                              lineHeight: 1.45,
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

        {/* Cast & Crew — Apple TV+ Portrait Tiles */}
        {castList.length > 0 && (
          <div>
            <div className="detail-section-label">{dict.cast}</div>
            <div className="scrollbar-hide" style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 6 }}>
              {castList.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  className="cast-portrait-card"
                  onClick={() => handleOpenActor(member)}
                >
                  {member.profile_path ? (
                    <img src={posterUrl(member.profile_path, 'w342')} alt={member.name} loading="lazy" />
                  ) : (
                    <div className="poster-fallback">
                      <User size={28} />
                    </div>
                  )}
                  <div className="cast-portrait-scrim" />
                  <div className="cast-portrait-meta">
                    <div className="cast-portrait-name">{member.name}</div>
                    {member.character && <div className="cast-portrait-role">{member.character}</div>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeActor && (
          <div className="surface-panel" style={{ padding: 20, borderRadius: 22, background: 'var(--surface-1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700 }}>
                {activeActor.member.name} — Credits
              </strong>
              <button type="button" className="icon-btn" style={{ width: 34, minWidth: 34, height: 34, minHeight: 34 }} onClick={() => setActiveActor(null)}>
                <X size={16} />
              </button>
            </div>
            {activeActor.loading ? (
              <p style={{ color: 'var(--ink-3)', margin: 0 }}>Loading filmography…</p>
            ) : (
              <div className="scrollbar-hide" style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 6 }}>
                {activeActor.credits.map((c) => {
                  const cType = getType(c);
                  return (
                    <button
                      key={`${cType}_${c.id}`}
                      type="button"
                      onClick={() => onOpenDetails(c.id, cType)}
                      style={{ flex: '0 0 144px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 7 }}
                    >
                      <img
                        src={posterUrl(c.poster_path, 'w342')}
                        alt={getTitle(c)}
                        style={{ width: 144, height: 216, objectFit: 'cover', borderRadius: 14, border: '1px solid var(--line)' }}
                      />
                      <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#ffffff', lineHeight: 1.25 }}>{getTitle(c)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Reviews */}
        {reviewsList.length > 0 && (
          <div>
            <div className="detail-section-label">{dict.reviews}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
              {reviewsList.map((rev) => (
                <div key={rev.id} className="surface-panel" style={{ padding: 18, borderRadius: 20, background: 'var(--surface-1)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.9rem' }}>
                    <strong>{rev.author}</strong>
                    {rev.author_details?.rating ? (
                      <span style={{ color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                        <Star size={13} fill="currentColor" /> {rev.author_details.rating}/10
                      </span>
                    ) : null}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-2)', lineHeight: 1.6, maxHeight: 120, overflow: 'hidden' }}>
                    {rev.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* More Like This */}
        {similarList.length > 0 && (
          <div>
            <div className="detail-section-label">{dict.similar}</div>
            <div className="scrollbar-hide" style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 8 }}>
              {similarList.map((sim) => {
                const sType = sim.media_type === 'tv' ? 'tv' : target.type;
                if (!sim.poster_path) return null;
                return (
                  <button
                    key={sim.id}
                    type="button"
                    onClick={() => onOpenDetails(sim.id, sType)}
                    style={{ flex: '0 0 168px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}
                  >
                    <img
                      src={posterUrl(sim.poster_path, 'w342')}
                      alt={getTitle(sim)}
                      style={{
                        width: 168,
                        height: 252,
                        objectFit: 'cover',
                        borderRadius: 16,
                        border: '1px solid var(--line)',
                        boxShadow: '0 10px 26px rgba(0,0,0,0.5)',
                      }}
                    />
                    <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#ffffff', lineHeight: 1.28 }}>
                      {getTitle(sim)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Trailer Lightbox */}
      {trailerOpen && trailerKey && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 900 }}
          onClick={(e) => {
            e.stopPropagation();
            setTrailerOpen(false);
          }}
        >
          <div className="surface-panel" style={{ width: 'min(980px, 100%)', borderRadius: 20, overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid var(--line)' }}>
              <span style={{ fontWeight: 600 }}>
                {title} — {dict.trailer}
              </span>
              <button type="button" className="icon-btn" style={{ width: 34, minWidth: 34, height: 34, minHeight: 34 }} onClick={() => setTrailerOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <div style={{ aspectRatio: '16 / 9', background: '#000' }}>
              <iframe
                title={`${title} trailer`}
                src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0`}
                style={{ width: '100%', height: '100%', border: 'none' }}
                allow="autoplay; fullscreen; encrypted-media"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
