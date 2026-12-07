import { Download, Monitor, Share, Smartphone, X } from 'lucide-react';

interface InstallModalProps {
  open: boolean;
  canNativeInstall: boolean;
  onNativeInstall: () => void;
  onClose: () => void;
}

export function InstallModal({
  open,
  canNativeInstall,
  onNativeInstall,
  onClose,
}: InstallModalProps) {
  if (!open) return null;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Create App Shortcut"
      onClick={onClose}
    >
      <div
        className="surface-panel"
        style={{
          width: 'min(480px, 100%)',
          padding: 22,
          boxShadow: '0 26px 70px rgba(0,0,0,0.88)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--brass)' }}>
              App Mode &middot; 1-Tap Launch
            </div>
            <h2 style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.65rem', letterSpacing: '0.02em' }}>
              Create Shortcut / Install
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 34, minWidth: 34, height: 34, minHeight: 34 }}
            aria-label="Close"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--ink-2)', lineHeight: 1.55 }}>
          Add ProofyMax directly to your home screen or desktop app dock for instant fullscreen cinema without browser bars.
        </p>

        {canNativeInstall && (
          <button
            type="button"
            className="cta-hero-white"
            style={{ width: '100%' }}
            onClick={() => {
              onNativeInstall();
              onClose();
            }}
          >
            <Download size={17} />
            <span>Install / Create Shortcut Now</span>
          </button>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(!isIos || isAndroid) && (
            <div className="surface-panel" style={{ padding: 13, background: 'var(--surface-2)', display: 'flex', gap: 11, alignItems: 'flex-start' }}>
              <Smartphone size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.83rem', color: 'var(--ink-2)', lineHeight: 1.45 }}>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 2 }}>Android Chrome / Brave</strong>
                Tap browser menu <strong>(&#8942;)</strong> &rarr; <strong>Add to home screen</strong> &rarr; tap <strong>Install</strong> or <strong>Create shortcut</strong>.
              </div>
            </div>
          )}

          {(isIos || !isAndroid) && (
            <div className="surface-panel" style={{ padding: 13, background: 'var(--surface-2)', display: 'flex', gap: 11, alignItems: 'flex-start' }}>
              <Share size={18} style={{ color: 'var(--brass)', flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.83rem', color: 'var(--ink-2)', lineHeight: 1.45 }}>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 2 }}>iPhone / iPad Safari</strong>
                Tap the bottom <strong>Share</strong> icon &rarr; scroll and choose <strong>Add to Home Screen</strong>.
              </div>
            </div>
          )}

          {!isIos && !isAndroid && (
            <div className="surface-panel" style={{ padding: 13, background: 'var(--surface-2)', display: 'flex', gap: 11, alignItems: 'flex-start' }}>
              <Monitor size={18} style={{ color: 'var(--ok)', flexShrink: 0, marginTop: 2 }} />
              <div style={{ fontSize: '0.83rem', color: 'var(--ink-2)', lineHeight: 1.45 }}>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 2 }}>Desktop Chrome / Edge</strong>
                Click the install icon in the address bar, or open <strong>(&#8942;) &rarr; Cast, save, and share &rarr; Create shortcut / Install ProofyMax</strong>.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
