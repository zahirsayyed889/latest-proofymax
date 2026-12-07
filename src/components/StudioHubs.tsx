import type { CSSProperties } from 'react';
import { backdropUrl, STUDIO_HUBS } from '../services/tmdb';
import type { StudioHubDef } from '../types/media';

interface StudioHubsProps {
  onSelectStudio: (hub: StudioHubDef) => void;
}

export function StudioHubs({ onSelectStudio }: StudioHubsProps) {
  return (
    <section className="studios-section" aria-label="Entertainment Hubs">
      <div className="shelf-head" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <div className="shelf-title-wrap">
          <div className="shelf-accent-bar" />
          <h2 className="shelf-heading">Entertainment Hubs</h2>
        </div>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.7rem',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--ink-4)',
          }}
        >
          Curated Studios
        </span>
      </div>

      <div className="studios-grid scrollbar-hide">
        {STUDIO_HUBS.map((hub, idx) => (
          <button
            key={hub.id}
            type="button"
            className="studio-card"
            style={{ '--studio-accent': hub.accentHex } as CSSProperties}
            onClick={() => onSelectStudio(hub)}
          >
            <span className="studio-idx">{String(idx + 1).padStart(2, '0')}</span>
            <img
              className="studio-card-bg"
              src={backdropUrl(hub.fallbackBackdrop, 'w780')}
              alt={hub.name}
              loading="lazy"
            />
            <div className="studio-card-scrim" />
            <div className="studio-card-brand">
              <span className="studio-wordmark">{hub.name}</span>
            </div>
            <span className="studio-card-tag">{hub.badge}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
