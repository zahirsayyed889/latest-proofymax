import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string; desc: string }> = [
  { keys: 'Cmd/Ctrl + K or /', desc: 'Open Spotlight Search' },
  { keys: 'H', desc: 'Go to Home Cinema' },
  { keys: 'B', desc: 'Browse Genres & Filters' },
  { keys: 'L', desc: 'Open My Vault List' },
  { keys: 'S', desc: 'Open Preferences' },
  { keys: 'N', desc: 'Toggle Episode Alerts' },
  { keys: 'C', desc: 'Toggle Theater Mode (Player)' },
  { keys: 'F', desc: 'Toggle Fullscreen (Player)' },
  { keys: 'Arrows / Enter', desc: 'Smart TV D-Pad Navigation' },
  { keys: '?', desc: 'Toggle Shortcuts' },
  { keys: 'Esc', desc: 'Close Modal or Drawer' },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Keyboard Shortcuts" onClick={onClose}>
      <div
        className="surface-panel"
        style={{ width: 'min(520px, 100%)', padding: 24, boxShadow: '0 26px 70px rgba(0,0,0,0.85)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Keyboard size={19} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.6rem', letterSpacing: '0.02em' }}>
              Keyboard &amp; TV Shortcuts
            </h2>
          </div>
          <button type="button" className="icon-btn" style={{ width: 34, minWidth: 34, height: 34, minHeight: 34 }} aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {SHORTCUTS.map((row) => (
            <div
              key={row.keys}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '9px 0',
                borderBottom: '1px solid var(--line)',
              }}
            >
              <span style={{ fontSize: '0.88rem', color: 'var(--ink-2)' }}>{row.desc}</span>
              <kbd className="kbd-chip" style={{ whiteSpace: 'nowrap', padding: '4px 8px' }}>
                {row.keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
