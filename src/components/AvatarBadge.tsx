import {
  Aperture,
  Clapperboard,
  Compass,
  Crown,
  Film,
  Flame,
  Tv,
} from 'lucide-react';

interface AvatarBadgeProps {
  avatar: string;
  name?: string;
  size?: number;
  accentColor?: string;
}

export function AvatarBadge({
  avatar,
  name = 'User',
  size = 34,
  accentColor,
}: AvatarBadgeProps) {
  const initial = (name.trim()[0] || 'P').toUpperCase();
  const iconSize = Math.max(14, Math.round(size * 0.48));

  const renderGlyph = () => {
    switch (avatar) {
      case 'aperture':
        return <Aperture size={iconSize} strokeWidth={1.9} />;
      case 'film':
        return <Film size={iconSize} strokeWidth={1.9} />;
      case 'clapper':
        return <Clapperboard size={iconSize} strokeWidth={1.9} />;
      case 'tv':
        return <Tv size={iconSize} strokeWidth={1.9} />;
      case 'compass':
        return <Compass size={iconSize} strokeWidth={1.9} />;
      case 'crown':
        return <Crown size={iconSize} strokeWidth={1.9} />;
      case 'flame':
        return <Flame size={iconSize} strokeWidth={1.9} />;
      default:
        return (
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 600,
              fontSize: Math.round(size * 0.46),
              lineHeight: 1,
            }}
          >
            {initial}
          </span>
        );
    }
  };

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: size >= 48 ? 16 : 999,
        display: 'inline-grid',
        placeItems: 'center',
        flexShrink: 0,
        color: '#ffffff',
        background: accentColor
          ? `linear-gradient(150deg, ${accentColor}, rgba(14,16,22,0.9))`
          : 'linear-gradient(150deg, var(--accent), rgba(14,16,22,0.92))',
        border: '1px solid rgba(255,255,255,0.22)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28)',
      }}
    >
      {renderGlyph()}
    </span>
  );
}
