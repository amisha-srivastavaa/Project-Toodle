import type { PetAnimal } from '../storage/petStorage';

export type PetMood = 'celebrate' | 'debug' | 'nudge' | 'focused';
export type PetState = 'walk' | 'idle' | 'happy' | 'sleep';

interface PetSpriteProps {
  animal: PetAnimal;
  state?: PetState;
  mood?: PetMood;
  size?: number;
}

function getEyeColor(mood: PetMood): string {
  if (mood === 'celebrate') return '#10b981';
  if (mood === 'debug') return '#f43f5e';
  if (mood === 'nudge') return '#0ea5e9';
  return '#38bdf8';
}

function CatSvg({ state, mood, size }: { state: PetState; mood: PetMood; size: number }) {
  const eyeColor = getEyeColor(mood);
  const collarColor = '#0ea5e9';
  const fur = '#0f172a';
  const furLight = '#334155';
  const innerEar = '#38bdf8';

  if (state === 'sleep') {
    return (
      <svg width={size} height={Math.round(size * 0.85)} viewBox="0 0 24 20" fill="none" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="6" y="10" width="12" height="7" fill={fur} />
        <rect x="5" y="11" width="1" height="5" fill={fur} />
        <rect x="18" y="11" width="1" height="5" fill={fur} />
        <rect x="7" y="9" width="10" height="1" fill={furLight} />
        <rect x="6" y="8" width="2" height="2" fill={fur} />
        <rect x="10" y="8" width="2" height="2" fill={fur} />
        <rect x="7" y="9" width="1" height="1" fill={innerEar} />
        <rect x="10" y="9" width="1" height="1" fill={innerEar} />
        <rect x="7" y="12" width="2" height="1" fill={eyeColor} />
        <rect x="10" y="12" width="1" height="1" fill={eyeColor} />
        <rect x="12" y="14" width="2" height="1" fill={collarColor} />
        <rect x="15" y="15" width="4" height="2" fill={furLight} />
        <rect x="18" y="14" width="1" height="1" fill={eyeColor} />
        <rect x="5" y="17" width="14" height="1" fill="rgba(15, 23, 42, 0.14)" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" shapeRendering="crispEdges" className={state === 'walk' ? 'pet-svg-walk' : ''} aria-hidden="true">
      <g className={state === 'walk' ? 'pet-tail-walk' : 'pet-tail-idle'}>
        <rect x="4" y="13" width="2" height="5" fill={fur} />
        <rect x="3" y="11" width="2" height="3" fill={fur} />
        <rect x="2" y="10" width="2" height="2" fill={furLight} />
        <rect x="2" y="10" width="1" height="1" fill={eyeColor} />
      </g>
      <g className={state === 'happy' ? 'pet-ears-perk' : ''}>
        <rect x="8" y="4" width="2" height="3" fill={fur} />
        <rect x="9" y="5" width="1" height="2" fill={innerEar} />
        <rect x="14" y="4" width="2" height="3" fill={fur} />
        <rect x="14" y="5" width="1" height="2" fill={innerEar} />
      </g>
      <rect x="8" y="6" width="8" height="6" fill={fur} />
      <rect x="7" y="7" width="1" height="4" fill={fur} />
      <rect x="16" y="7" width="1" height="4" fill={fur} />
      <rect x="9" y="6" width="6" height="1" fill={furLight} />
      <g className="pet-eyes">
        <rect x="9" y="8" width="2" height="2" fill={eyeColor} />
        <rect x="13" y="8" width="2" height="2" fill={eyeColor} />
        <rect x="9" y="8" width="1" height="1" fill="#e0f2fe" />
        <rect x="13" y="8" width="1" height="1" fill="#e0f2fe" />
      </g>
      <rect x="11.5" y="10.2" width="1" height="1" fill="#94a3b8" />
      <rect x="8" y="12" width="8" height="1.5" fill={collarColor} />
      <rect x="11.5" y="13" width="1.5" height="1.5" fill="#bae6fd" />
      <rect x="7" y="13.5" width="10" height="6" fill={fur} />
      <rect x="6" y="14.5" width="1" height="4" fill={fur} />
      <rect x="17" y="14.5" width="1" height="4" fill={fur} />
      <rect x="10" y="15" width="4" height="3.5" fill="#1e293b" />
      <g className={state === 'walk' ? 'pet-paw-a' : ''}>
        <rect x="7" y="19.5" width="2.5" height="2.5" fill={fur} />
        <rect x="7" y="21" width="2.5" height="1" fill={furLight} />
      </g>
      <g className={state === 'walk' ? 'pet-paw-b' : ''}>
        <rect x="14.5" y="19.5" width="2.5" height="2.5" fill={fur} />
        <rect x="14.5" y="21" width="2.5" height="1" fill={furLight} />
      </g>
      <rect x="6" y="22.5" width="12" height="1" fill="rgba(15, 23, 42, 0.14)" />
    </svg>
  );
}

function BunnySvg({ state, mood, size }: { state: PetState; mood: PetMood; size: number }) {
  const eyeColor = getEyeColor(mood);
  const fur = '#e2e8f0';
  const furShade = '#94a3b8';
  const innerEar = '#38bdf8';
  const outline = '#334155';

  if (state === 'sleep') {
    return (
      <svg width={size} height={Math.round(size * 0.85)} viewBox="0 0 24 20" fill="none" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="6" y="10" width="12" height="7" fill={fur} />
        <rect x="5" y="11" width="1" height="5" fill={outline} />
        <rect x="18" y="11" width="1" height="5" fill={outline} />
        <rect x="6" y="6" width="3" height="4" fill={fur} />
        <rect x="7" y="7" width="1" height="3" fill={innerEar} />
        <rect x="10" y="7" width="3" height="3" fill={fur} />
        <rect x="11" y="8" width="1" height="2" fill={innerEar} />
        <rect x="7" y="12" width="2" height="1" fill={eyeColor} />
        <rect x="11" y="12" width="1" height="1" fill={eyeColor} />
        <rect x="18" y="13" width="2" height="3" fill="#ffffff" />
        <rect x="5" y="17" width="14" height="1" fill="rgba(15, 23, 42, 0.14)" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" shapeRendering="crispEdges" className={state === 'walk' ? 'pet-svg-walk' : ''} aria-hidden="true">
      {/* Tall bunny ears */}
      <g className={state === 'happy' ? 'pet-ears-perk' : ''}>
        <rect x="8" y="1" width="2.5" height="6" fill={fur} />
        <rect x="8.8" y="2" width="1" height="4" fill={innerEar} />
        <rect x="13.5" y="1" width="2.5" height="6" fill={fur} />
        <rect x="14.2" y="2" width="1" height="4" fill={innerEar} />
      </g>
      {/* Cotton tail */}
      <g className={state === 'walk' ? 'pet-tail-walk' : 'pet-tail-idle'}>
        <rect x="4" y="15" width="3" height="3" fill="#ffffff" />
        <rect x="4" y="15" width="1" height="1" fill={furShade} />
      </g>
      {/* Head */}
      <rect x="8" y="7" width="8" height="5.5" fill={fur} />
      <rect x="7" y="8" width="1" height="4" fill={outline} />
      <rect x="16" y="8" width="1" height="4" fill={outline} />
      <rect x="8" y="6.5" width="8" height="1" fill={outline} />
      {/* Eyes */}
      <g className="pet-eyes">
        <rect x="9" y="9" width="2" height="2" fill={outline} />
        <rect x="13" y="9" width="2" height="2" fill={outline} />
        <rect x="9" y="9" width="1" height="1" fill={eyeColor} />
        <rect x="13" y="9" width="1" height="1" fill={eyeColor} />
      </g>
      {/* Nose */}
      <rect x="11.5" y="10.8" width="1.2" height="1" fill="#fb7185" />
      {/* Scarf accent */}
      <rect x="8" y="12.5" width="8" height="1.5" fill="#0ea5e9" />
      {/* Body */}
      <rect x="7" y="14" width="10" height="5.5" fill={fur} />
      <rect x="6" y="15" width="1" height="4" fill={outline} />
      <rect x="17" y="15" width="1" height="4" fill={outline} />
      <rect x="10" y="15.5" width="4" height="3.5" fill="#f8fafc" />
      {/* Paws */}
      <g className={state === 'walk' ? 'pet-paw-a' : ''}>
        <rect x="7" y="19.5" width="3" height="2.5" fill={furShade} />
      </g>
      <g className={state === 'walk' ? 'pet-paw-b' : ''}>
        <rect x="14" y="19.5" width="3" height="2.5" fill={furShade} />
      </g>
      <rect x="6" y="22.5" width="12" height="1" fill="rgba(15, 23, 42, 0.14)" />
    </svg>
  );
}

function FoxSvg({ state, mood, size }: { state: PetState; mood: PetMood; size: number }) {
  const eyeColor = getEyeColor(mood);
  const coat = '#ea580c';
  const coatLight = '#f97316';
  const cream = '#ffedd5';
  const dark = '#1e293b';

  if (state === 'sleep') {
    return (
      <svg width={size} height={Math.round(size * 0.85)} viewBox="0 0 24 20" fill="none" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="6" y="10" width="12" height="7" fill={coat} />
        <rect x="5" y="11" width="1" height="5" fill={dark} />
        <rect x="18" y="11" width="1" height="5" fill={dark} />
        <rect x="7" y="9" width="10" height="1" fill={coatLight} />
        <rect x="6" y="7" width="2" height="3" fill={dark} />
        <rect x="10" y="7" width="2" height="3" fill={dark} />
        <rect x="7" y="12" width="2" height="1" fill={eyeColor} />
        <rect x="10" y="12" width="1" height="1" fill={eyeColor} />
        <rect x="15" y="14" width="4" height="2" fill={coatLight} />
        <rect x="18" y="14" width="2" height="2" fill={cream} />
        <rect x="5" y="17" width="14" height="1" fill="rgba(15, 23, 42, 0.14)" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" shapeRendering="crispEdges" className={state === 'walk' ? 'pet-svg-walk' : ''} aria-hidden="true">
      {/* Bushy white-tipped tail */}
      <g className={state === 'walk' ? 'pet-tail-walk' : 'pet-tail-idle'}>
        <rect x="3" y="13" width="4" height="4" fill={coat} />
        <rect x="2" y="11" width="3" height="3" fill={coatLight} />
        <rect x="1" y="10" width="2" height="2" fill={cream} />
      </g>
      {/* Pointed dark-tipped ears */}
      <g className={state === 'happy' ? 'pet-ears-perk' : ''}>
        <rect x="7" y="3" width="3" height="4" fill={coat} />
        <rect x="7" y="3" width="2" height="1.5" fill={dark} />
        <rect x="14" y="3" width="3" height="4" fill={coat} />
        <rect x="15" y="3" width="2" height="1.5" fill={dark} />
      </g>
      {/* Head */}
      <rect x="8" y="6" width="8" height="6" fill={coat} />
      <rect x="7" y="8" width="2" height="4" fill={cream} />
      <rect x="15" y="8" width="2" height="4" fill={cream} />
      <rect x="9" y="6" width="6" height="1" fill={coatLight} />
      {/* Eyes */}
      <g className="pet-eyes">
        <rect x="9" y="8" width="2" height="2" fill={dark} />
        <rect x="13" y="8" width="2" height="2" fill={dark} />
        <rect x="9" y="8" width="1" height="1" fill={eyeColor} />
        <rect x="13" y="8" width="1" height="1" fill={eyeColor} />
      </g>
      {/* Nose */}
      <rect x="11.5" y="10.2" width="1.2" height="1" fill={dark} />
      {/* Collar */}
      <rect x="8" y="12" width="8" height="1.5" fill="#0ea5e9" />
      {/* Body */}
      <rect x="7" y="13.5" width="10" height="6" fill={coat} />
      <rect x="10" y="14.5" width="4" height="4.5" fill={cream} />
      {/* Dark paws */}
      <g className={state === 'walk' ? 'pet-paw-a' : ''}>
        <rect x="7" y="19.5" width="2.5" height="2.5" fill={dark} />
      </g>
      <g className={state === 'walk' ? 'pet-paw-b' : ''}>
        <rect x="14.5" y="19.5" width="2.5" height="2.5" fill={dark} />
      </g>
      <rect x="6" y="22.5" width="12" height="1" fill="rgba(15, 23, 42, 0.14)" />
    </svg>
  );
}

export default function PetSprite({
  animal,
  state = 'idle',
  mood = 'focused',
  size = 40,
}: PetSpriteProps) {
  if (animal === 'bunny') return <BunnySvg state={state} mood={mood} size={size} />;
  if (animal === 'fox') return <FoxSvg state={state} mood={mood} size={size} />;
  return <CatSvg state={state} mood={mood} size={size} />;
}
