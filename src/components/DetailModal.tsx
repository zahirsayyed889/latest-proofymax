import { useEffect, useState } from 'react';
import {
  Check,
  Film,
  Play,
  Plus,
  Share2,
  Star,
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
  TMDB,
} from '../services/tmdb';
import type {
  CastMember,
  LangCode,
  MediaDetails,
  MediaItem,
  MediaType,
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
  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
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
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setTrailerOpen(false);
    setActiveActor(null);

    TMDB.details(target.type, target.id, lang)
      .then((data) => {
        if (!cancelled) setDetails(data);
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

  const castList = (details?.credits?.cast || []).slice(0, 14);
  const similarList = (details?.similar?.results || []).slice(0, 10);
  const reviewsList = (details?.reviews?.results || []).slice(0, 3);
  const keywordList = (details?.keywords?.keywords || details?.keywords?.results || []).slice(0, 12);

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
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="detail-dialog" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="icon-btn"
          aria-label={dict.close}
          onClick={onClose}
          style={{
            position: 'sticky',
            top: 14,
            left: 'calc(100% - 54px)',
            zIndex: 10,
            background: 'rgba(10, 11, 16, 0.85)',
          }}
        >
          <X size={18} />
        </button>

        {/* Backdrop Header */}
        <div
          style={{
            position: 'relative',
            marginTop: -40,
            minHeight: 280,
            display: 'flex',
            alignItems: 'flex-end',
            padding: '82px 26px 24px',
            overflow: 'hidden',
            borderBottom: '1px solid var(--line)',
          }}
        >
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
                filter: 'brightness(0.5)',
              }}
            />
          )}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(12,13,20,0.18) 0%, var(--surface-1) 100%)',
            }}
          />

          <div style={{ position: 'relative', zIndex: 2, width: '100%' }}>
            {details?.tagline && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--cyan)', marginBottom: 6 }}>
                {details.tagline}
              </div>
            )}

            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.2rem, 4.8vw, 3.6rem)',
                letterSpacing: '0.02em',
                lineHeight: 0.98,
                color: '#fff',
              }}
            >
              {title}
            </h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12 }}>
              {match > 0 && (
                <span className="meta-pill" style={{ background: 'rgba(16,185,129,0.18)', borderColor: 'rgba(16,185,129,0.34)', color: '#34d399' }}>
                  {match}% Match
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
              {details?.genres?.slice(0, 3).map((g) => (
                <span key={g.id} className="meta-pill">
                  {g.name}
                </span>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
              <button
                type="button"
                className="cta-hero-white"
                onClick={() => {
                  onClose();
                  onPlay(target.id, target.type);
                }}
              >
                <Play size={17} fill="currentColor" />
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

              <button
                type="button"
                className="icon-btn"
                style={{ width: 46, minWidth: 46, height: 46, minHeight: 46 }}
                aria-label={dict.share}
                onClick={() => onShare(title, target.id, target.type)}
              >
                <Share2 size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 26px 34px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          {loading && <p style={{ color: 'var(--ink-3)', margin: 0 }}>Loading details…</p>}
          {error && <p style={{ color: '#f87171', margin: 0 }}>{error}</p>}

          {details?.overview && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 6 }}>
                {dict.overview}
              </div>
              <p style={{ margin: 0, lineHeight: 1.65, color: 'var(--ink-2)' }}>{details.overview}</p>
            </div>
          )}

          {target.type === 'tv' && details?.seasons && details.seasons.filter((s) => s.season_number > 0).length > 0 && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 8 }}>
                {dict.episodes}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {details.seasons
                  .filter((s) => s.season_number > 0)
                  .slice(0, 14)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="filter-chip"
                      onClick={() => {
                        onClose();
                        onPlay(target.id, 'tv', { season: s.season_number, episode: 1 });
                      }}
                    >
                      <span>{s.name || `${dict.season} ${s.season_number}`}</span>
                      {s.episode_count ? (
                        <span style={{ fontFamily: 'var(--font-mono)', opacity: 0.65 }}>({s.episode_count})</span>
                      ) : null}
                    </button>
                  ))}
              </div>
            </div>
          )}

          {target.type === 'movie' && ((details?.budget || 0) > 0 || (details?.revenue || 0) > 0) && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 8 }}>
                {dict.boxOffice}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <div className="surface-panel" style={{ padding: 13, background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-4)', fontFamily: 'var(--font-mono)' }}>{dict.budget}</div>
                  <div style={{ fontSize: '1.12rem', fontWeight: 700, marginTop: 3 }}>{formatMoney(details?.budget)}</div>
                </div>
                <div className="surface-panel" style={{ padding: 13, background: 'var(--surface-2)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-4)', fontFamily: 'var(--font-mono)' }}>{dict.worldwide}</div>
                  <div style={{ fontSize: '1.12rem', fontWeight: 700, marginTop: 3 }}>{formatMoney(details?.revenue)}</div>
                </div>
                {details?.budget && details?.revenue ? (
                  <div className="surface-panel" style={{ padding: 13, background: 'var(--surface-2)' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--ink-4)', fontFamily: 'var(--font-mono)' }}>{dict.profit}</div>
                    <div
                      style={{
                        fontSize: '1.12rem',
                        fontWeight: 700,
                        marginTop: 3,
                        color: details.revenue - details.budget >= 0 ? 'var(--ok)' : '#f87171',
                      }}
                    >
                      {details.revenue - details.budget >= 0 ? '+' : ''}
                      {formatMoney(Math.abs(details.revenue - details.budget))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {castList.length > 0 && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 10 }}>
                {dict.cast}
              </div>
              <div className="scrollbar-hide" style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
                {castList.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => handleOpenActor(member)}
                    style={{ flex: '0 0 96px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
                  >
                    <div
                      style={{
                        width: 78,
                        height: 78,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: 'var(--surface-2)',
                        border: '2px solid rgba(255,255,255,0.12)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {member.profile_path ? (
                        <img src={posterUrl(member.profile_path, 'w185')} alt={member.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <User size={24} style={{ color: 'var(--ink-3)' }} />
                      )}
                    </div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff', lineHeight: 1.2 }}>{member.name}</div>
                    {member.character && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--ink-3)', lineHeight: 1.2 }}>{member.character}</div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeActor && (
            <div className="surface-panel" style={{ padding: 16, background: 'var(--surface-2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', letterSpacing: '0.02em' }}>
                  {activeActor.member.name} — Credits
                </strong>
                <button type="button" className="icon-btn" style={{ width: 32, minWidth: 32, height: 32, minHeight: 32 }} onClick={() => setActiveActor(null)}>
                  <X size={15} />
                </button>
              </div>
              {activeActor.loading ? (
                <p style={{ color: 'var(--ink-3)', margin: 0 }}>Loading filmography…</p>
              ) : (
                <div className="scrollbar-hide" style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
                  {activeActor.credits.map((c) => {
                    const cType = getType(c);
                    return (
                      <button
                        key={`${cType}_${c.id}`}
                        type="button"
                        onClick={() => onOpenDetails(c.id, cType)}
                        style={{ flex: '0 0 106px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 5 }}
                      >
                        <img
                          src={posterUrl(c.poster_path, 'w185')}
                          alt={getTitle(c)}
                          style={{ width: 106, height: 156, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--line)' }}
                        />
                        <span style={{ fontSize: '0.76rem', color: '#fff', lineHeight: 1.2 }}>{getTitle(c)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {keywordList.length > 0 && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 8 }}>
                {dict.keywords}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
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
            </div>
          )}

          {reviewsList.length > 0 && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 8 }}>
                {dict.reviews}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {reviewsList.map((rev) => (
                  <div key={rev.id} className="surface-panel" style={{ padding: 14, background: 'var(--surface-2)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.84rem' }}>
                      <strong>{rev.author}</strong>
                      {rev.author_details?.rating ? (
                        <span style={{ color: 'var(--gold)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Star size={12} fill="currentColor" /> {rev.author_details.rating}/10
                        </span>
                      ) : null}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-2)', lineHeight: 1.55, maxHeight: 108, overflow: 'hidden' }}>
                      {rev.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {similarList.length > 0 && (
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 10 }}>
                {dict.similar}
              </div>
              <div className="scrollbar-hide" style={{ display: 'flex', gap: 10, overflowX: 'auto' }}>
                {similarList.map((sim) => {
                  const sType = sim.media_type === 'tv' ? 'tv' : target.type;
                  if (!sim.poster_path) return null;
                  return (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => onOpenDetails(sim.id, sType)}
                      style={{ flex: '0 0 116px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 5 }}
                    >
                      <img
                        src={posterUrl(sim.poster_path, 'w185')}
                        alt={getTitle(sim)}
                        style={{ width: 116, height: 170, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--line)' }}
                      />
                      <span style={{ fontSize: '0.78rem', color: '#fff', lineHeight: 1.25 }}>{getTitle(sim)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {trailerOpen && trailerKey && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 900 }}
          onClick={(e) => {
            e.stopPropagation();
            setTrailerOpen(false);
          }}
        >
          <div className="surface-panel" style={{ width: 'min(920px, 100%)', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
              <span style={{ fontWeight: 600 }}>
                {title} — {dict.trailer}
              </span>
              <button type="button" className="icon-btn" style={{ width: 32, minWidth: 32, height: 32, minHeight: 32 }} onClick={() => setTrailerOpen(false)}>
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
