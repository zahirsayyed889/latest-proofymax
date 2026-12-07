import { useState } from 'react';
import { Check, Film, Info, Play, Plus, Star, X } from 'lucide-react';
import { computeCWProgress } from '../services/storage';
import { backdropUrl, getTitle, getType, getYear, posterUrl } from '../services/tmdb';
import type { ContinueWatchingItem, MediaItem, MediaType } from '../types/media';

interface MediaCardProps {
  item: MediaItem;
  rank?: number;
  cwItem?: ContinueWatchingItem;
  inWatchlist: boolean;
  onOpenDetails: (id: number, type: MediaType) => void;
  onPlay: (
    id: number,
    type: MediaType,
    opts?: { season?: number; episode?: number; server?: ContinueWatchingItem['server'] }
  ) => void;
  onToggleWatchlist: (item: MediaItem) => void;
  onRemoveCW?: (id: number, type: MediaType) => void;
}

export function MediaCard({
  item,
  rank,
  cwItem,
  inWatchlist,
  onOpenDetails,
  onPlay,
  onToggleWatchlist,
  onRemoveCW,
}: MediaCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const type: MediaType = cwItem ? cwItem.type : getType(item);
  const title = cwItem ? cwItem.title : getTitle(item);
  const year = cwItem ? cwItem.year : getYear(item);

  // Landscape Continue Watching Card
  if (cwItem) {
    const thumbSrc =
      (item.backdrop_path ? backdropUrl(item.backdrop_path, 'w780') : '') ||
      cwItem.poster ||
      posterUrl(item.poster_path, 'w342');
    const progress = computeCWProgress(cwItem);

    return (
      <article className="cw-card">
        <div
          className="cw-thumb"
          role="button"
          tabIndex={0}
          aria-label={`Resume ${title}`}
          onClick={() =>
            onPlay(cwItem.id, cwItem.type, {
              season: cwItem.season,
              episode: cwItem.episode,
              server: cwItem.server,
            })
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPlay(cwItem.id, cwItem.type, {
                season: cwItem.season,
                episode: cwItem.episode,
                server: cwItem.server,
              });
            }
          }}
        >
          {thumbSrc && !imgFailed ? (
            <img
              src={thumbSrc}
              alt={title}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="poster-fallback">
              <Film size={22} />
            </div>
          )}

          {onRemoveCW && (
            <button
              type="button"
              className="icon-btn"
              aria-label={`Remove ${title}`}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 28,
                minWidth: 28,
                height: 28,
                minHeight: 28,
                background: 'rgba(7, 7, 11, 0.85)',
              }}
              onClick={(e) => {
                e.stopPropagation();
                onRemoveCW(cwItem.id, cwItem.type);
              }}
            >
              <X size={13} />
            </button>
          )}

          <div className="cw-progress-track">
            <div className="cw-progress-bar" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <h3 className="card-title">{title}</h3>
            <div className="card-sub">
              <span>
                {cwItem.type === 'tv'
                  ? `S${String(cwItem.season).padStart(2, '0')}·E${String(cwItem.episode).padStart(2, '0')}`
                  : year || 'Movie'}
              </span>
              <span>· {progress}%</span>
            </div>
          </div>

          <button
            type="button"
            className="icon-btn"
            style={{ width: 34, minWidth: 34, height: 34, minHeight: 34, background: 'rgba(255,255,255,0.1)' }}
            aria-label={`Resume ${title}`}
            onClick={() =>
              onPlay(cwItem.id, cwItem.type, {
                season: cwItem.season,
                episode: cwItem.episode,
                server: cwItem.server,
              })
            }
          >
            <Play size={14} fill="currentColor" style={{ marginLeft: 1 }} />
          </button>
        </div>
      </article>
    );
  }

  const imgSrc = posterUrl(item.poster_path, 'w342');
  const rating = item.vote_average ? item.vote_average.toFixed(1) : null;

  const cardInner = (
    <article className="media-card">
      <div
        className="poster-frame"
        role="button"
        tabIndex={0}
        aria-label={`${title}${year ? ` (${year})` : ''}`}
        onClick={() => onOpenDetails(item.id, type)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenDetails(item.id, type);
          }
        }}
      >
        {imgSrc && !imgFailed ? (
          <img
            src={imgSrc}
            alt={title}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="poster-fallback">
            <Film size={22} strokeWidth={1.5} />
            <span>{title}</span>
          </div>
        )}

        <div className="poster-badges">
          <span className="mini-tag">{type === 'tv' ? 'TV' : 'HD'}</span>
          {rating && (
            <span className="mini-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <Star size={10} fill="currentColor" style={{ color: 'var(--gold)' }} />
              {rating}
            </span>
          )}
        </div>

        <div className="poster-overlay">
          <button
            type="button"
            className="cta-hero-white"
            style={{ minHeight: 34, padding: '0 13px', fontSize: '0.78rem' }}
            onClick={(e) => {
              e.stopPropagation();
              onPlay(item.id, type);
            }}
          >
            <Play size={13} fill="currentColor" />
            <span>Play</span>
          </button>

          <div style={{ display: 'flex', gap: 5 }}>
            <button
              type="button"
              className={`icon-btn${inWatchlist ? ' active' : ''}`}
              style={{ width: 34, minWidth: 34, height: 34, minHeight: 34 }}
              aria-label={inWatchlist ? `Remove ${title}` : `Save ${title}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatchlist(item);
              }}
            >
              {inWatchlist ? <Check size={14} /> : <Plus size={14} />}
            </button>

            <button
              type="button"
              className="icon-btn"
              style={{ width: 34, minWidth: 34, height: 34, minHeight: 34 }}
              aria-label={`Details for ${title}`}
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetails(item.id, type);
              }}
            >
              <Info size={14} />
            </button>
          </div>
        </div>
      </div>

      <div>
        <h3 className="card-title">{title}</h3>
        <div className="card-sub">
          <span>{year || (type === 'tv' ? 'Series' : 'Movie')}</span>
          {rating && <span>· ★ {rating}</span>}
        </div>
      </div>
    </article>
  );

  if (rank !== undefined) {
    return (
      <div className="top10-item">
        <div className="top10-num-col">
          <span className="top10-numeral">{rank}</span>
        </div>
        {cardInner}
      </div>
    );
  }

  return cardInner;
}
