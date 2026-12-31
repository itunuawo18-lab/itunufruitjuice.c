import { useState } from 'react';
import type { IllustrationKey } from '../types';

interface FruitVisualProps {
  imageUrl?: string;
  illustrationKey: IllustrationKey;
  alt: string;
  className?: string;
}

const PALETTES: Record<
  IllustrationKey,
  { bg: string; liquid: string; liquidHighlight: string; accent: string; leaf: string }
> = {
  orange: {
    bg: 'from-[#FFF0D8] via-[#FDE2B8] to-[#FAD496]',
    liquid: '#F97316',
    liquidHighlight: '#FDBA74',
    accent: '#EA580C',
    leaf: '#15803D',
  },
  mango: {
    bg: 'from-[#FEF6D6] via-[#FDE69C] to-[#FCD35E]',
    liquid: '#F59E0B',
    liquidHighlight: '#FDE68A',
    accent: '#D97706',
    leaf: '#166534',
  },
  watermelon: {
    bg: 'from-[#FFE8E6] via-[#FFD0CC] to-[#FBB6B2]',
    liquid: '#E11D48',
    liquidHighlight: '#FDA4AF',
    accent: '#BE123C',
    leaf: '#15803D',
  },
  pineapple: {
    bg: 'from-[#FEF9D4] via-[#FCEEA0] to-[#F7DE6A]',
    liquid: '#EAB308',
    liquidHighlight: '#FEF08A',
    accent: '#CA8A04',
    leaf: '#15803D',
  },
  strawberry: {
    bg: 'from-[#FFE7EC] via-[#FFCDD8] to-[#F9AEC0]',
    liquid: '#DC2626',
    liquidHighlight: '#FCA5A5',
    accent: '#991B1B',
    leaf: '#15803D',
  },
  apple: {
    bg: 'from-[#EEF9E3] via-[#DCF2C6] to-[#C3E6A1]',
    liquid: '#65A30D',
    liquidHighlight: '#D9F99D',
    accent: '#4D7C0F',
    leaf: '#15803D',
  },
  mixed: {
    bg: 'from-[#FFEBE0] via-[#FDD3BC] to-[#FAB898]',
    liquid: '#EA580C',
    liquidHighlight: '#FED7AA',
    accent: '#C2410C',
    leaf: '#15803D',
  },
  passion: {
    bg: 'from-[#FFF3DA] via-[#FBE0A8] to-[#F5C66A]',
    liquid: '#D97706',
    liquidHighlight: '#FDE68A',
    accent: '#6D28D9',
    leaf: '#15803D',
  },
  lemon: {
    bg: 'from-[#FEFCDB] via-[#FCF4A3] to-[#F7E868]',
    liquid: '#EAB308',
    liquidHighlight: '#FEF9C3',
    accent: '#A16207',
    leaf: '#15803D',
  },
  tropical: {
    bg: 'from-[#FFF0DB] via-[#FCE0AE] to-[#F5C97B]',
    liquid: '#F97316',
    liquidHighlight: '#FDE047',
    accent: '#15803D',
    leaf: '#166534',
  },
  custom: {
    bg: 'from-[#FFF3DF] via-[#FBE5BF] to-[#F5D095]',
    liquid: '#EA580C',
    liquidHighlight: '#FDE68A',
    accent: '#15803D',
    leaf: '#15803D',
  },
};

function BotanicalIllustration({ illustrationKey }: { illustrationKey: IllustrationKey }) {
  const palette = PALETTES[illustrationKey] || PALETTES.custom;

  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${palette.bg} flex items-center justify-center relative overflow-hidden`}
    >
      {/* Subtle studio stone shelf */}
      <div className="absolute bottom-0 inset-x-0 h-[22%] bg-[#FFFBF2]/65 border-t border-white/50" />
      {/* Soft radial sunlight */}
      <div className="absolute -top-8 -right-8 w-44 h-44 rounded-full bg-white/40 blur-2xl" />

      <svg
        viewBox="0 0 280 210"
        className="w-full h-full relative z-10 max-w-[260px]"
        aria-hidden="true"
      >
        {/* Ground shadow */}
        <ellipse cx="132" cy="176" rx="68" ry="8" fill="#44403C" opacity="0.12" />

        {/* Bottle silhouette */}
        <g transform="translate(88, 24)">
          {/* Cap */}
          <rect x="20" y="0" width="38" height="12" rx="4" fill="#D6C7B2" stroke="#78716C" strokeWidth="1.2" />
          {/* Neck */}
          <path
            d="M23 12 H55 V34 C55 44 74 52 74 74 V142 C74 148 69 152 62 152 H16 C9 152 4 148 4 142 V74 C4 52 23 44 23 34 Z"
            fill="#FFFFFF"
            fillOpacity="0.62"
            stroke="#57534E"
            strokeOpacity="0.22"
            strokeWidth="1.6"
          />
          {/* Juice fill */}
          <path
            d="M24 38 H54 C54 47 70 55 70 76 V140 C70 144 66 147 60 147 H18 C12 147 8 144 8 140 V76 C8 55 24 47 24 38 Z"
            fill={palette.liquid}
          />
          {/* Vertical liquid reflection */}
          <path
            d="M17 78 C17 60 28 52 28 43 V139 C22 139 17 137 17 133 Z"
            fill={palette.liquidHighlight}
            opacity="0.48"
          />
          {/* Subtle glass glint */}
          <rect x="56" y="72" width="5" height="60" rx="2.5" fill="#FFFFFF" opacity="0.42" />
          {/* Condensation droplets */}
          <circle cx="29" cy="86" r="2.2" fill="#FFFFFF" opacity="0.55" />
          <circle cx="34" cy="108" r="1.6" fill="#FFFFFF" opacity="0.5" />
          <circle cx="48" cy="96" r="2" fill="#FFFFFF" opacity="0.52" />
          <circle cx="44" cy="126" r="1.8" fill="#FFFFFF" opacity="0.45" />
          {/* Minimal kraft collar */}
          <rect x="20" y="21" width="38" height="4" rx="2" fill="#FFFBF2" opacity="0.7" />
        </g>

        {/* Fruit garnish per flavor */}
        {illustrationKey === 'strawberry' && (
          <g transform="translate(166, 114)">
            <path d="M24 10 C42 10 46 30 24 58 C2 30 6 10 24 10 Z" fill="#DC2626" />
            <path d="M24 10 C18 2 10 4 12 12 C18 10 22 14 24 16 C26 14 30 10 36 12 C38 4 30 2 24 10 Z" fill="#15803D" />
            <circle cx="17" cy="24" r="1.6" fill="#FEF08A" />
            <circle cx="29" cy="24" r="1.6" fill="#FEF08A" />
            <circle cx="23" cy="34" r="1.6" fill="#FEF08A" />
            <circle cx="18" cy="42" r="1.4" fill="#FEF08A" />
            <circle cx="29" cy="41" r="1.4" fill="#FEF08A" />
            {/* Second smaller berry */}
            <g transform="translate(26, 20) scale(0.72)">
              <path d="M24 10 C42 10 46 30 24 58 C2 30 6 10 24 10 Z" fill="#B91C1C" />
              <path d="M24 10 C16 2 10 5 12 13 L24 16 L36 13 C38 5 32 2 24 10 Z" fill="#166534" />
              <circle cx="18" cy="26" r="1.6" fill="#FEF08A" />
              <circle cx="30" cy="26" r="1.6" fill="#FEF08A" />
              <circle cx="24" cy="37" r="1.6" fill="#FEF08A" />
            </g>
          </g>
        )}

        {illustrationKey === 'apple' && (
          <g transform="translate(162, 114)">
            <circle cx="28" cy="34" r="26" fill="#84CC16" />
            <circle cx="20" cy="26" r="9" fill="#D9F99D" opacity="0.55" />
            <path d="M28 10 Q30 -2 36 0" stroke="#78350F" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M30 8 Q46 -4 48 12 Q36 16 30 8 Z" fill="#15803D" />
            {/* Crisp slice */}
            <path d="M18 44 A22 22 0 0 0 60 44 Z" fill="#FEFCE8" stroke="#65A30D" strokeWidth="3.5" />
            <circle cx="34" cy="49" r="1.6" fill="#78350F" />
            <circle cx="43" cy="49" r="1.6" fill="#78350F" />
          </g>
        )}

        {illustrationKey === 'passion' && (
          <g transform="translate(160, 112)">
            {/* Back whole fruit */}
            <circle cx="46" cy="28" r="22" fill="#5B21B6" />
            <circle cx="40" cy="22" r="7" fill="#7C3AED" opacity="0.45" />
            {/* Halved passion fruit */}
            <circle cx="26" cy="40" r="24" fill="#6D28D9" />
            <circle cx="26" cy="40" r="19" fill="#FEF3C7" />
            <circle cx="26" cy="40" r="15" fill="#F59E0B" />
            <circle cx="20" cy="35" r="2.1" fill="#451A03" />
            <circle cx="31" cy="34" r="2.1" fill="#451A03" />
            <circle cx="26" cy="43" r="2.1" fill="#451A03" />
            <circle cx="19" cy="45" r="1.8" fill="#451A03" />
            <circle cx="33" cy="45" r="1.8" fill="#451A03" />
          </g>
        )}

        {illustrationKey === 'lemon' && (
          <g transform="translate(162, 114)">
            {/* Whole lemon */}
            <ellipse cx="44" cy="26" rx="22" ry="17" fill="#FACC15" transform="rotate(-14 44 26)" />
            <path d="M22 14 Q16 0 32 4 Q32 14 22 14 Z" fill="#15803D" />
            {/* Citrus slice */}
            <circle cx="26" cy="42" r="22" fill="#EAB308" />
            <circle cx="26" cy="42" r="18" fill="#FEF9C3" />
            <g stroke="#FACC15" strokeWidth="4">
              <line x1="26" y1="26" x2="26" y2="58" />
              <line x1="10" y1="42" x2="42" y2="42" />
              <line x1="15" y1="31" x2="37" y2="53" />
              <line x1="37" y1="31" x2="15" y2="53" />
            </g>
            <circle cx="26" cy="42" r="3" fill="#FEF9C3" />
          </g>
        )}

        {(illustrationKey === 'tropical' || illustrationKey === 'mixed' || illustrationKey === 'custom') && (
          <g transform="translate(158, 108)">
            {/* Leaves */}
            <path d="M36 44 Q58 10 68 28 Q56 48 36 44 Z" fill="#15803D" />
            <path d="M28 46 Q20 12 8 28 Q16 48 28 46 Z" fill="#166534" />
            {/* Citrus wheel */}
            <circle cx="28" cy="46" r="22" fill="#EA580C" />
            <circle cx="28" cy="46" r="18" fill="#FFF7ED" />
            <circle cx="28" cy="46" r="15" fill="#F97316" />
            <g stroke="#FFF7ED" strokeWidth="2.5">
              <line x1="28" y1="31" x2="28" y2="61" />
              <line x1="13" y1="46" x2="43" y2="46" />
              <line x1="17" y1="35" x2="39" y2="57" />
              <line x1="39" y1="35" x2="17" y2="57" />
            </g>
            {/* Mango slice */}
            <path d="M36 66 Q58 66 64 46 Q46 38 36 66 Z" fill="#FACC15" />
          </g>
        )}

        {/* Fallback fruits for orange/mango/watermelon/pineapple if image fails */}
        {(illustrationKey === 'orange' ||
          illustrationKey === 'mango' ||
          illustrationKey === 'watermelon' ||
          illustrationKey === 'pineapple') && (
          <g transform="translate(166, 118)">
            <circle cx="28" cy="34" r="23" fill={palette.accent} />
            <circle cx="28" cy="34" r="19" fill={palette.liquidHighlight} opacity="0.45" />
            <path d="M28 12 Q42 0 48 14 Q36 20 28 12 Z" fill={palette.leaf} />
          </g>
        )}

        {/* Small balancing mint leaf on left */}
        <g transform="translate(52, 138)">
          <path d="M34 34 Q6 32 8 10 Q28 10 34 34 Z" fill="#15803D" />
          <path d="M34 34 Q18 22 10 12" stroke="#DCFCE7" strokeWidth="1.2" fill="none" opacity="0.7" />
          <path d="M34 36 Q24 14 40 8 Q46 24 34 36 Z" fill="#166534" />
        </g>
      </svg>
    </div>
  );
}

export function FruitVisual({ imageUrl, illustrationKey, alt, className = '' }: FruitVisualProps) {
  const [imageError, setImageError] = useState(false);

  if (!imageUrl || imageError) {
    return (
      <div className={`w-full h-full ${className}`} role="img" aria-label={alt}>
        <BotanicalIllustration illustrationKey={illustrationKey} />
      </div>
    );
  }

  return (
    <img
      src={imageUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImageError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
