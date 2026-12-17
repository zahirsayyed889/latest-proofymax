import { useRef, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { backdropUrl, STUDIO_HUBS } from '../services/tmdb';
import type { StudioHubDef } from '../types/media';

interface StudioHubsProps {
  onSelectStudio: (hub: StudioHubDef) => void;
}

export function StudioHubs({ onSelectStudio }: StudioHubsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scrollRow = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: dir * distance, behavior: 'smooth' });
  };

  return (
    <section className="studios-section" aria-label="Channels and Studios">
      <div className="shelf-head" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <div className="shelf-title-wrap">
          <div className="shelf-accent-bar" />
          <div>
            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.64rem',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--ink-4)',
              }}
            >
              Curated Networks
            </div>
            <h2 className="shelf-heading">Channels &amp; Studios</h2>
          </div>
        </div>

        <div className="shelf-arrows">
          <button
            type="button"
            className="icon-btn"
            aria-label="Scroll studios left"
            onClick={() => scrollRow(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Scroll studios right"
            onClick={() => scrollRow(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="studios-rail scrollbar-hide" ref={scrollerRef}>
        {STUDIO_HUBS.map((hub) => (
          <button
            key={hub.id}
            type="button"
            className="studio-card"
            style={{ '--studio-accent': hub.accentHex } as CSSProperties}
            onClick={() => onSelectStudio(hub)}
          >
            <img
              className="studio-card-bg"
              src={backdropUrl(hub.fallbackBackdrop, 'w780')}
              alt={hub.name}
              loading="lazy"
            />
            <div className="studio-card-scrim" />
            <div className="studio-card-brand">
              <span className="studio-wordmark">{hub.name}</span>
              <span className="studio-sub-tag">{hub.badge}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
