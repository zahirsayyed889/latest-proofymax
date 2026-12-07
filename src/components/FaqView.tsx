import { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';

const FAQS = [
  {
    q: 'Why does a stream fail to load or buffer?',
    a: 'Third-party streaming mirrors vary by region and ISP. Switch immediately between Booth Prime, Atlas HD, Noir Stream, CineHindi, Reel Vault, or Volt Express right below the player.',
  },
  {
    q: 'Do I need an account or subscription?',
    a: 'No. ProofyMax requires zero sign-up. Profiles, Continue Watching progress, Vault lists, and display preferences live locally inside your own browser storage.',
  },
  {
    q: 'How do I block external player popups?',
    a: 'Pairing ProofyMax with Brave Browser or uBlock Origin removes popup redirects from third-party embeds. Try Booth Prime or Atlas HD first.',
  },
  {
    q: 'Can I install ProofyMax on Android or iOS?',
    a: 'Yes. Open Preferences → Install App (or Chrome "Add to Home Screen") to run ProofyMax as a standalone progressive web app.',
  },
  {
    q: 'How is TMDB metadata fetched on Vercel?',
    a: 'Requests pass through /api/tmdb using the TMDB_API_KEY Vercel Environment Variable, protecting credentials server-side.',
  },
];

export function FaqView() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="page-shell">
      <div className="page-header">
        <div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--accent)' }}>
            Support &amp; Info
          </div>
          <h1 className="page-title">Frequently Asked Questions</h1>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 820 }}>
        {FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={item.q} className="surface-panel" style={{ overflow: 'hidden' }}>
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                style={{
                  width: '100%',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  textAlign: 'left',
                  fontWeight: 600,
                }}
              >
                <span>{item.q}</span>
                <ChevronDown
                  size={18}
                  style={{
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease',
                    flexShrink: 0,
                  }}
                />
              </button>
              {isOpen && (
                <div style={{ padding: '0 20px 18px', color: 'var(--ink-2)', fontSize: '0.91rem', lineHeight: 1.6 }}>
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div
        className="surface-panel"
        style={{
          marginTop: 28,
          maxWidth: 820,
          padding: 20,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', letterSpacing: '0.02em' }}>
            ProofyMax &middot; Proofy Production
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--ink-3)' }}>
            Multi-node streaming architecture powered by TMDB &amp; crafted by Proofy Studio.
          </p>
        </div>

        <a
          href="https://proofystudio.netlify.app"
          target="_blank"
          rel="noopener noreferrer"
          className="cta-secondary"
          style={{ minHeight: 40, padding: '0 18px' }}
        >
          <span>Proofy Studio</span>
          <ExternalLink size={14} />
        </a>
      </div>
    </section>
  );
}
