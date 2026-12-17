import { useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { PROFILE_SWATCHES, playStartupSound } from '../services/storage';
import { posterUrl } from '../services/tmdb';
import type { MediaItem, ProfileItem } from '../types/media';

interface ProfileGateProps {
  profiles: ProfileItem[];
  posterWallItems?: MediaItem[];
  onSelectProfile: (profile: ProfileItem) => void;
  onAddProfile: (name: string, colorIndex: number) => void;
  onDeleteProfile: (id: string) => void;
}

const FALLBACK_WALL_POSTERS = [
  '/7WsyChQLEftFiDOVTGkv3hFpyyt.jpg',
  '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
  '/1E5baAaEse26fej7uHcjOgEE2t2.jpg',
  '/rCzpDGLbOoPwLjy3OAm5NUPOTrC.jpg',
  '/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
  '/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg',
  '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg',
  '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
  '/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg',
  '/62HCnUTziyWcpDaBO2i1DX17ljH.jpg',
];

export function ProfileGate({
  profiles,
  posterWallItems = [],
  onSelectProfile,
  onAddProfile,
  onDeleteProfile,
}: ProfileGateProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [colorIdx, setColorIdx] = useState(2);

  const wallPaths = Array.from(
    new Set(
      posterWallItems
        .map((m) => m.poster_path)
        .filter((p): p is string => Boolean(p))
    )
  );
  const pool = wallPaths.length >= 10 ? wallPaths : FALLBACK_WALL_POSTERS;
  const cols = [0, 1, 2, 3, 4].map((c) => {
    const slice = Array.from({ length: 6 }, (_, i) => pool[(c * 3 + i) % pool.length]);
    return [...slice, ...slice];
  });

  const handleChoose = (profile: ProfileItem) => {
    playStartupSound();
    onSelectProfile(profile);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddProfile(trimmed, colorIdx);
    setNewName('');
    setCreating(false);
  };

  return (
    <div className="profile-gate" role="dialog" aria-modal="true" aria-label="Select profile">
      {/* Living Scrolling Backdrop Poster Waterfall */}
      <div className="poster-wall-backdrop" aria-hidden="true">
        {cols.map((colPosters, idx) => (
          <div key={idx} className={`poster-wall-col ${idx % 2 === 0 ? 'up' : 'down'}`}>
            {colPosters.map((p, pIdx) => (
              <img key={pIdx} src={posterUrl(p, 'w342')} alt="" loading="lazy" />
            ))}
          </div>
        ))}
      </div>
      <div className="poster-wall-vignette" />
      <div className="profile-gate-glow" aria-hidden="true" />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          textAlign: 'center',
          maxWidth: 700,
          padding: '22px 28px',
          borderRadius: 28,
          background: 'rgba(28, 28, 30, 0.62)',
          backdropFilter: 'blur(26px) saturate(180%)',
          WebkitBackdropFilter: 'blur(26px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.14)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 15px',
            borderRadius: 999,
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            marginBottom: 14,
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: '#f5f5f7',
          }}
        >
          <span className="radar-dot-wrap">
            <span className="radar-dot-ping" />
            <span className="radar-dot-core" />
          </span>
          <span className="brand-shimmer" style={{ fontSize: '0.84rem' }}>PROOFYMAX</span>
        </div>

        <h1
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: 'clamp(2.3rem, 5.2vw, 3.8rem)',
            letterSpacing: '-0.025em',
            lineHeight: 1.04,
            color: '#ffffff',
            textShadow: '0 6px 24px rgba(0, 0, 0, 0.55)',
          }}
        >
          Who&apos;s Watching?
        </h1>
        <p style={{ margin: '10px 0 0', color: 'var(--ink-2)', fontSize: '0.96rem' }}>
          Zero accounts. Instant 4K HD playback. Your watch history stays local.
        </p>
      </div>

      <div className="profile-grid">
        {profiles.map((p) => {
          const swatch = PROFILE_SWATCHES[p.colorIndex % PROFILE_SWATCHES.length];
          const letter = (p.name[0] || 'P').toUpperCase();
          return (
            <div
              key={p.id}
              className="profile-tile"
              style={{ borderColor: swatch.border }}
            >
              {profiles.length > 1 && p.id !== 'main' && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Delete ${p.name}`}
                  style={{ position: 'absolute', top: 8, right: 8, width: 26, minWidth: 26, height: 26, minHeight: 26 }}
                  onClick={() => onDeleteProfile(p.id)}
                >
                  <Trash2 size={12} />
                </button>
              )}

              <button
                type="button"
                onClick={() => handleChoose(p)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                }}
              >
                <span
                  style={{
                    width: 74,
                    height: 74,
                    borderRadius: 20,
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '2.1rem',
                    background: swatch.bg,
                    color: swatch.fg,
                    border: `1px solid ${swatch.border}`,
                    boxShadow: '0 10px 26px rgba(0, 0, 0, 0.32)',
                  }}
                >
                  {p.kind === 'kids' ? <Sparkles size={24} /> : letter}
                </span>
                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#fff' }}>{p.name}</span>
                {p.kind === 'kids' && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: swatch.fg, letterSpacing: '0.1em' }}>
                    FAMILY MODE
                  </span>
                )}
              </button>
            </div>
          );
        })}

        {profiles.length < 5 && !creating && (
          <button
            type="button"
            className="profile-tile"
            style={{ justifyContent: 'center', borderStyle: 'dashed' }}
            onClick={() => setCreating(true)}
          >
            <span
              style={{
                width: 74,
                height: 74,
                borderRadius: 20,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.12)',
              }}
            >
              <Plus size={22} />
            </span>
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-2)', fontWeight: 600 }}>Add Profile</span>
          </button>
        )}
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className="surface-panel"
          style={{
            position: 'relative',
            zIndex: 2,
            marginTop: 22,
            padding: 16,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
            maxWidth: 440,
            width: '100%',
            background: 'rgba(14,15,22,0.94)',
          }}
        >
          <input
            type="text"
            autoFocus
            maxLength={20}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Profile name..."
            style={{
              flex: '1 1 160px',
              minHeight: 38,
              padding: '0 12px',
              borderRadius: 'var(--r-sm)',
              border: '1px solid var(--line-strong)',
              background: 'var(--bg)',
              outline: 'none',
            }}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            {PROFILE_SWATCHES.map((sw, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Color ${idx + 1}`}
                onClick={() => setColorIdx(idx)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: sw.fg,
                  border: idx === colorIdx ? '2.5px solid #fff' : '2px solid transparent',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
            <button type="button" className="cta-secondary" style={{ minHeight: 36, padding: '0 14px' }} onClick={() => setCreating(false)}>
              Cancel
            </button>
            <button type="submit" className="cta-hero-white" style={{ minHeight: 36, padding: '0 18px' }}>
              Create
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
