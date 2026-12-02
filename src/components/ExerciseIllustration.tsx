import React from 'react';

interface Props {
  illustrationKey: string;
  className?: string;
}

export const ExerciseIllustration: React.FC<Props> = ({ illustrationKey, className = 'w-full h-36' }) => {
  const strokeMain = '#0F766E';
  const strokeAccent = '#D97706';
  const jointFill = '#FFFFFF';
  const equipStroke = '#334155';

  const renderPose = () => {
    switch (illustrationKey) {
      case 'squat':
        return (
          <g>
            <line x1="20" y1="115" x2="180" y2="115" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            {/* Ghost standing guide */}
            <path d="M72 35 L72 68 L72 112" stroke="#CBD5E1" strokeWidth="3" strokeDasharray="4 4" fill="none" />
            <circle cx="72" cy="24" r="7" stroke="#CBD5E1" strokeWidth="2" fill="none" />
            {/* Active squat posture */}
            <circle cx="118" cy="40" r="8" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M115 48 L100 78 L126 84 L120 113" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M113 55 L134 62" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            {/* Dumbbell/Weight cue */}
            <circle cx="137" cy="63" r="4" fill={equipStroke} />
            {/* Depth arrow */}
            <path d="M150 55 L150 82" stroke={strokeAccent} strokeWidth="2" strokeLinecap="round" markerEnd="url(#arrow)" />
            <text x="155" y="72" fontSize="9" fill={strokeAccent} fontWeight="600">90°</text>
          </g>
        );
      case 'lunge':
        return (
          <g>
            <line x1="20" y1="115" x2="180" y2="115" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="102" cy="34" r="8" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M102 42 L100 74" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" />
            {/* Front leg */}
            <path d="M100 74 L132 82 L134 114" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Back leg */}
            <path d="M100 74 L76 96 L56 113" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Arms */}
            <path d="M101 50 L114 68" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <text x="140" y="96" fontSize="9" fill={strokeAccent} fontWeight="600">90°/90°</text>
          </g>
        );
      case 'bridge':
        return (
          <g>
            <line x1="20" y1="115" x2="180" y2="115" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            {/* Shoulders on mat, hips lifted */}
            <circle cx="48" cy="100" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M58 108 L108 74 L138 78 L146 113" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M62 110 L95 113" stroke={strokeMain} strokeWidth="3" strokeLinecap="round" />
            {/* Upward hip thrust arrow */}
            <path d="M110 64 L110 50" stroke={strokeAccent} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M105 55 L110 49 L115 55" stroke={strokeAccent} strokeWidth="2" fill="none" strokeLinecap="round" />
            <text x="86" y="43" fontSize="9" fill={strokeAccent} fontWeight="600">Squeeze</text>
          </g>
        );
      case 'hinge':
        return (
          <g>
            <line x1="20" y1="115" x2="180" y2="115" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="128" cy="52" r="8" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M120 58 L78 72 L86 113" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Arms holding dumbbells close to shins */}
            <path d="M114 60 L108 94" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <rect x="102" y="94" width="12" height="6" rx="2" fill={equipStroke} />
            {/* Hip hinge arrow */}
            <path d="M72 70 L56 70" stroke={strokeAccent} strokeWidth="2" strokeLinecap="round" />
            <text x="42" y="64" fontSize="9" fill={strokeAccent} fontWeight="600">Hinge</text>
          </g>
        );
      case 'plank':
        return (
          <g>
            <line x1="20" y1="112" x2="180" y2="112" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="145" cy="70" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            {/* Straight body plank line */}
            <path d="M44 108 L136 78" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            {/* Forearm support */}
            <path d="M133 80 L133 108 L148 108" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="50" y1="70" x2="132" y2="70" stroke={strokeAccent} strokeWidth="1.5" strokeDasharray="4 4" />
            <text x="72" y="64" fontSize="9" fill={strokeAccent} fontWeight="600">Aligned core</text>
          </g>
        );
      case 'pushup':
        return (
          <g>
            <line x1="20" y1="112" x2="180" y2="112" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="146" cy="58" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M42 108 L138 66" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M134 68 L136 108" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M158 68 L158 88" stroke={strokeAccent} strokeWidth="2" strokeLinecap="round" />
            <text x="150" y="99" fontSize="9" fill={strokeAccent} fontWeight="600">45°</text>
          </g>
        );
      case 'pulldown':
        return (
          <g>
            {/* Cable frame */}
            <line x1="100" y1="12" x2="100" y2="30" stroke={equipStroke} strokeWidth="2.5" />
            <line x1="65" y1="30" x2="135" y2="30" stroke={equipStroke} strokeWidth="3.5" strokeLinecap="round" />
            {/* Seated figure */}
            <rect x="78" y="88" width="44" height="8" rx="3" fill="#CBD5E1" />
            <circle cx="100" cy="48" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M100 56 L100 88" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M100 60 L72 44 L68 31" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M100 60 L128 44 L132 31" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M52 38 L52 56" stroke={strokeAccent} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'row':
        return (
          <g>
            <line x1="20" y1="112" x2="180" y2="112" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <rect x="44" y="88" width="54" height="8" rx="3" fill="#CBD5E1" />
            <circle cx="72" cy="46" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M72 54 L66 88 L116 88" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M72 60 L102 68 L138 68" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <line x1="140" y1="68" x2="168" y2="68" stroke={equipStroke} strokeWidth="2" strokeDasharray="3 3" />
            <path d="M98 54 L80 54" stroke={strokeAccent} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'shoulder_press':
      case 'press':
        return (
          <g>
            <rect x="82" y="88" width="36" height="8" rx="3" fill="#CBD5E1" />
            <circle cx="100" cy="52" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M100 60 L100 88" stroke={strokeMain} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M100 64 L74 52 L74 28" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M100 64 L126 52 L126 28" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <rect x="66" y="23" width="16" height="6" rx="2" fill={equipStroke} />
            <rect x="118" y="23" width="16" height="6" rx="2" fill={equipStroke} />
            <path d="M55 46 L55 24" stroke={strokeAccent} strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'curl':
      case 'tricep':
      case 'fly':
        return (
          <g>
            <line x1="20" y1="115" x2="180" y2="115" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="100" cy="30" r="8" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M100 38 L100 76 L90 113 M100 76 L110 113" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M100 46 L72 60 L66 44" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M100 46 L128 60 L134 44" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="65" cy="40" r="4.5" fill={equipStroke} />
            <circle cx="135" cy="40" r="4.5" fill={equipStroke} />
          </g>
        );
      case 'core_mat':
        return (
          <g>
            <line x1="20" y1="110" x2="180" y2="110" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="48" cy="96" r="7" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M56 102 L106 102 L114 70 L144 70" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M84 102 L92 64" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <text x="122" y="56" fontSize="9" fill={strokeAccent} fontWeight="600">Brace</text>
          </g>
        );
      case 'cardio':
        return (
          <g>
            <line x1="20" y1="114" x2="180" y2="114" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="106" cy="30" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M104 38 L94 72 L118 92 L110 112" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M94 72 L72 98 L60 110" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M101 46 L122 58 M101 46 L80 56" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M140 50 Q148 42 156 50 Q164 42 172 50 L156 68 Z" fill="none" stroke={strokeAccent} strokeWidth="2" />
          </g>
        );
      default:
        // mobility / kickback / abduction / leg_press / leg_extension / hamstring_curl
        return (
          <g>
            <line x1="20" y1="112" x2="180" y2="112" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            <circle cx="78" cy="54" r="7.5" stroke={strokeMain} strokeWidth="3" fill={jointFill} />
            <path d="M84 62 Q104 72 114 98 L148 106" stroke={strokeMain} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M82 64 L54 96 L40 108" stroke={strokeMain} strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M96 52 Q115 44 130 56" stroke={strokeAccent} strokeWidth="2" fill="none" strokeDasharray="3 3" />
          </g>
        );
    }
  };

  return (
    <div className={`rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center overflow-hidden ${className}`}>
      <svg viewBox="0 0 200 130" className="w-full h-full max-h-40" aria-hidden="true">
        {renderPose()}
      </svg>
    </div>
  );
};
