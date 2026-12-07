import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { isInWatchlist } from '../services/storage';
import type { ContinueWatchingItem, MediaItem, MediaType, WatchlistItem } from '../types/media';
import { MediaCard } from './MediaCard';

interface MediaRowProps {
  title: string;
  kicker?: string;
  items: MediaItem[];
  top10?: boolean;
  cwMap?: Map<string, ContinueWatchingItem>;
  watchlist: WatchlistItem[];
  loading?: boolean;
  onOpenDetails: (id: number, type: MediaType) => void;
  onPlay: (
    id: number,
    type: MediaType,
    opts?: { season?: number; episode?: number; server?: ContinueWatchingItem['server'] }
  ) => void;
  onToggleWatchlist: (item: MediaItem) => void;
  onRemoveCW?: (id: number, type: MediaType) => void;
}

export function MediaRow({
  title,
  kicker,
  items,
  top10,
  cwMap,
  watchlist,
  loading,
  onOpenDetails,
  onPlay,
  onToggleWatchlist,
  onRemoveCW,
}: MediaRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollRow = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: dir * distance, behavior: 'smooth' });
  };

  if (!loading && items.length === 0) return null;

  return (
    <section aria-label={title}>
      <div className="shelf-head">
        <div className="shelf-title-wrap">
          <div className="shelf-accent-bar" />
          <div>
            {kicker && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ink-4)' }}>
                {kicker}
              </div>
            )}
            <h2 className="shelf-heading">{title}</h2>
          </div>
        </div>

        <div className="shelf-arrows">
          <button
            type="button"
            className="icon-btn"
            aria-label={`Scroll ${title} left`}
            onClick={() => scrollRow(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Scroll ${title} right`}
            onClick={() => scrollRow(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="row-scroller scrollbar-hide" ref={scrollerRef}>
        {loading
          ? Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="media-card">
                <div className="skeleton-card" />
              </div>
            ))
          : items.map((item, idx) => {
              const type = item.media_type === 'tv' || (!item.release_date && item.first_air_date) ? 'tv' : 'movie';
              const cw = cwMap?.get(`${type}_${item.id}`);
              return (
                <MediaCard
                  key={`${type}_${item.id}_${idx}`}
                  item={item}
                  rank={top10 ? idx + 1 : undefined}
                  cwItem={cw}
                  inWatchlist={isInWatchlist(watchlist, item.id, cw?.type || type)}
                  onOpenDetails={onOpenDetails}
                  onPlay={onPlay}
                  onToggleWatchlist={onToggleWatchlist}
                  onRemoveCW={onRemoveCW}
                />
              );
            })}
      </div>
    </section>
  );
}
