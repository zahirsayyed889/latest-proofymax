import { useRef, useState } from 'react';
import {
  Download,
  HelpCircle,
  Keyboard,
  Smartphone,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  ACCENT_PRESETS,
  AVATAR_IDS,
  clearTmdbCache,
  exportBackup,
  getStorageStats,
  importBackup,
  resetAllData,
} from '../services/storage';
import { SERVERS } from '../services/tmdb';
import type { ProfileItem, ServerId, UserSettings } from '../types/media';
import { AvatarBadge } from './AvatarBadge';

interface SettingsDrawerProps {
  open: boolean;
  settings: UserSettings;
  activeProfile: ProfileItem;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSwitchProfileGate: () => void;
  onOpenShortcuts: () => void;
  onOpenFaq: () => void;
  onOpenInstall: () => void;
  onDataImported: () => void;
  onToast: (msg: string) => void;
}

export function SettingsDrawer({
  open,
  settings,
  activeProfile,
  onClose,
  onUpdateSettings,
  onSwitchProfileGate,
  onOpenShortcuts,
  onOpenFaq,
  onOpenInstall,
  onDataImported,
  onToast,
}: SettingsDrawerProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const stats = getStorageStats();

  const handleExport = () => {
    const payload = exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `proofymax-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Backup JSON downloaded.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importBackup(text);
      onDataImported();
      onToast('Backup restored successfully.');
    } catch {
      onToast('Invalid backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const toggleRow = (
    label: string,
    desc: string,
    checked: boolean,
    onChange: (val: boolean) => void
  ) => (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '10px 0',
        borderBottom: '1px solid var(--line)',
        cursor: 'pointer',
      }}
    >
      <div>
        <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--ink-4)' }}>{desc}</div>
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ width: 18, height: 18, accentColor: 'var(--accent)', cursor: 'pointer' }}
      />
    </label>
  );

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Settings">
      <aside className="settings-drawer" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--accent)' }}>
              Control Center
            </div>
            <h2 style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.75rem', letterSpacing: '0.02em' }}>
              Preferences
            </h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close settings" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        {/* Profile Identity */}
        <div className="surface-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, background: 'var(--surface-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <AvatarBadge avatar={settings.avatar} name={settings.displayName} size={42} />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{settings.displayName || activeProfile.name}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-4)' }}>
                  PROFILE: {activeProfile.name.toUpperCase()}
                </div>
              </div>
            </div>
            <button type="button" className="filter-chip" onClick={() => { onClose(); onSwitchProfileGate(); }}>
              <Users size={13} />
              <span>Switch</span>
            </button>
          </div>

          <input
            type="text"
            maxLength={24}
            value={settings.displayName}
            onChange={(e) => onUpdateSettings({ displayName: e.target.value })}
            placeholder="Display name"
            style={{
              minHeight: 38,
              padding: '0 12px',
              borderRadius: 'var(--r-sm)',
              border: '1px solid var(--line)',
              background: 'var(--bg)',
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            {AVATAR_IDS.map((av) => (
              <button
                key={av}
                type="button"
                onClick={() => onUpdateSettings({ avatar: av })}
                aria-label={`Select ${av} avatar`}
                style={{
                  padding: 2,
                  borderRadius: 999,
                  border: settings.avatar === av ? '2px solid #fff' : '2px solid transparent',
                }}
              >
                <AvatarBadge avatar={av} name={settings.displayName} size={30} />
              </button>
            ))}
          </div>
        </div>

        {/* Accent Swatches */}
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 8 }}>
            Theme Glow Accent
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {ACCENT_PRESETS.map((preset) => (
              <button
                key={preset.hex}
                type="button"
                title={preset.name}
                aria-label={preset.name}
                onClick={() => onUpdateSettings({ accentHex: preset.hex })}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: preset.hex,
                  border:
                    settings.accentHex.toLowerCase() === preset.hex.toLowerCase()
                      ? '2.5px solid #fff'
                      : '2px solid rgba(255,255,255,0.2)',
                  boxShadow:
                    settings.accentHex.toLowerCase() === preset.hex.toLowerCase()
                      ? `0 0 14px ${preset.hex}`
                      : 'none',
                }}
              />
            ))}
          </div>
        </div>

        {/* Default Streaming Node */}
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-4)', marginBottom: 6 }}>
            Default Streaming Node
          </div>
          <select
            className="cinema-select"
            style={{ width: '100%' }}
            value={settings.defaultServer}
            onChange={(e) => onUpdateSettings({ defaultServer: e.target.value as ServerId })}
          >
            {SERVERS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label} — {s.subtitle}
              </option>
            ))}
          </select>
        </div>

        <div>
          {toggleRow('OLED Pitch-Black', 'Pure #000000 stage for OLED screens', settings.oledMode, (oledMode) =>
            onUpdateSettings({ oledMode })
          )}
          {toggleRow('Compact Density', 'Tighter poster cards and shelves', settings.compactMode, (compactMode) =>
            onUpdateSettings({ compactMode })
          )}
          {toggleRow('Reduce Motion', 'Minimize card springs and keyframes', settings.reduceAnimations, (reduceAnimations) =>
            onUpdateSettings({ reduceAnimations })
          )}
          {toggleRow('Hero Trailer Autoplay', 'Muted preview trailer inside Hero', settings.autoplayTrailer, (autoplayTrailer) =>
            onUpdateSettings({ autoplayTrailer })
          )}
          {toggleRow('Continue Watching Shelf', 'Display resume cards on Home', settings.showCWRow, (showCWRow) =>
            onUpdateSettings({ showCWRow })
          )}
          {toggleRow('Episode Notifications', 'Check saved TV shows for recent airs', settings.notifications, (notifications) =>
            onUpdateSettings({ notifications })
          )}
        </div>

        {/* Backup & Cache */}
        <div className="surface-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--surface-2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
            <span style={{ color: 'var(--ink-2)' }}>Browser Storage</span>
            <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--ink-3)' }}>{stats.formattedTotal}</span>
          </div>
          <div style={{ height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
            <div style={{ width: `${stats.percentOf5MB}%`, height: '100%', background: 'var(--accent)' }} />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            <button type="button" className="filter-chip" onClick={handleExport}>
              <Download size={13} />
              <span>Export</span>
            </button>
            <button type="button" className="filter-chip" onClick={() => fileRef.current?.click()}>
              <Upload size={13} />
              <span>Import</span>
            </button>
            <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImport} />
            <button
              type="button"
              className="filter-chip"
              onClick={() => {
                const count = clearTmdbCache();
                onToast(`Cleared ${count} cached records.`);
              }}
            >
              <span>Clear Cache</span>
            </button>
          </div>

          <button
            type="button"
            className="filter-chip"
            style={{
              justifyContent: 'center',
              borderColor: confirmReset ? 'var(--accent)' : undefined,
              color: confirmReset ? '#f87171' : 'var(--ink-3)',
            }}
            onClick={() => {
              if (!confirmReset) {
                setConfirmReset(true);
                window.setTimeout(() => setConfirmReset(false), 4000);
                return;
              }
              resetAllData();
              setConfirmReset(false);
              onDataImported();
              onToast('All local ProofyMax data reset.');
            }}
          >
            <Trash2 size={13} />
            <span>{confirmReset ? 'Tap again to Reset All Data' : 'Reset Local Data'}</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="filter-chip" onClick={() => { onClose(); onOpenShortcuts(); }}>
            <Keyboard size={14} />
            <span>Shortcuts</span>
          </button>

          <button type="button" className="filter-chip" onClick={() => { onClose(); onOpenFaq(); }}>
            <HelpCircle size={14} />
            <span>FAQ</span>
          </button>

          <button type="button" className="filter-chip active" onClick={() => { onClose(); onOpenInstall(); }}>
            <Smartphone size={14} />
            <span>Create Shortcut / Install</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
