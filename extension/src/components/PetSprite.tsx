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

function WizardWand({ x = 18, y = 11, tipColor = '#38bdf8' }: { x?: number; y?: number; tipColor?: string }) {
  return (
    <g className="pet-wand">
      {/* Wooden wand shaft */}
      <rect x={x} y={y + 1} width="1.4" height="5.5" transform={`rotate(22 ${x} ${y + 3})`} fill="#78350f" />
      <rect x={x} y={y + 1} width="0.6" height="5" transform={`rotate(22 ${x} ${y + 3})`} fill="#b45309" />
      {/* Gold ferrule + glowing tip */}
      <rect x={x + 0.8} y={y - 0.2} width="1.8" height="1.8" fill={tipColor} />
      <rect x={x + 1.2} y={y + 0.2} width="1" height="1" fill="#f6efe2" />
    </g>
  );
}

function CatSvg({ state, mood, size }: { state: PetState; mood: PetMood; size: number }) {
  const eyeColor = getEyeColor(mood);
  const fur = '#0f172a';
  const furLight = '#334155';
  const innerEar = '#38bdf8';
  const cape = '#1e3a8a'; // midnight-blue wizard cape
  const gold = '#d4a94d';

  if (state === 'sleep') {
    return (
      <svg width={size} height={Math.round(size * 0.85)} viewBox="0 0 26 20" fill="none" shapeRendering="crispEdges" aria-hidden="true">
        {/* Resting wand beside sleeping cat */}
        <rect x="20" y="15" width="4.5" height="1.2" fill="#78350f" />
        <rect x="23.5" y="14.5" width="1.5" height="1.5" fill="#38bdf8" />
        {/* Flowing cape blanket */}
        <rect x="5" y="10" width="13" height="7" fill={cape} />
        <rect x="5" y="16" width="13" height="1" fill={gold} />
        <rect x="6" y="10" width="10" height="5" fill={fur} />
        <rect x="6" y="8" width="2" height="2" fill={fur} />
        <rect x="10" y="8" width="2" height="2" fill={fur} />
        <rect x="7" y="9" width="1" height="1" fill={innerEar} />
        <rect x="10" y="9" width="1" height="1" fill={innerEar} />
        <rect x="7" y="12" width="2" height="1" fill={eyeColor} />
        <rect x="10" y="12" width="1" height="1" fill={eyeColor} />
        <rect x="11" y="13.5" width="1.5" height="1.5" fill={gold} />
        <rect x="5" y="17.5" width="15" height="1" fill="rgba(15, 23, 42, 0.16)" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 26 24" fill="none" shapeRendering="crispEdges" className={state === 'walk' ? 'pet-svg-walk' : ''} aria-hidden="true">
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
      {/* Midnight-blue wizard cape with gold trim */}
      <rect x="6" y="12.2" width="12" height="7.3" fill={cape} />
      <rect x="5" y="14" width="2" height="5.5" fill="#172554" />
      <rect x="6" y="18.5" width="12" height="1" fill={gold} />
      <rect x="8" y="12" width="8" height="1.5" fill={gold} />
      <rect x="11.2" y="13" width="1.8" height="1.8" fill="#f2cf7e" />
      <rect x="9" y="14" width="6" height="4.5" fill={fur} />
      <rect x="10.5" y="15" width="3" height="3" fill="#1e293b" />
      <g className={state === 'walk' ? 'pet-paw-a' : ''}>
        <rect x="7" y="19.5" width="2.5" height="2.5" fill={fur} />
        <rect x="7" y="21" width="2.5" height="1" fill={furLight} />
      </g>
      <g className={state === 'walk' ? 'pet-paw-b' : ''}>
        <rect x="14.5" y="19.5" width="2.5" height="2.5" fill={fur} />
        <rect x="14.5" y="21" width="2.5" height="1" fill={furLight} />
      </g>
      {/* Magic wand held in paw */}
      <WizardWand x={18.5} y={10.5} tipColor="#38bdf8" />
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
  const cape = '#047857'; // emerald-green wizard cape
  const gold = '#d4a94d';

  if (state === 'sleep') {
    return (
      <svg width={size} height={Math.round(size * 0.85)} viewBox="0 0 26 20" fill="none" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="20" y="15" width="4.5" height="1.2" fill="#78350f" />
        <rect x="23.5" y="14.5" width="1.5" height="1.5" fill="#10b981" />
        <rect x="5" y="10" width="13" height="7" fill={cape} />
        <rect x="5" y="16" width="13" height="1" fill={gold} />
        <rect x="6" y="10" width="11" height="5" fill={fur} />
        <rect x="6" y="6" width="3" height="4" fill={fur} />
        <rect x="7" y="7" width="1" height="3" fill={innerEar} />
        <rect x="10" y="7" width="3" height="3" fill={fur} />
        <rect x="11" y="8" width="1" height="2" fill={innerEar} />
        <rect x="7" y="12" width="2" height="1" fill={eyeColor} />
        <rect x="11" y="12" width="1" height="1" fill={eyeColor} />
        <rect x="18" y="13" width="2" height="3" fill="#ffffff" />
        <rect x="5" y="17.5" width="15" height="1" fill="rgba(15, 23, 42, 0.16)" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 26 24" fill="none" shapeRendering="crispEdges" className={state === 'walk' ? 'pet-svg-walk' : ''} aria-hidden="true">
      <g className={state === 'happy' ? 'pet-ears-perk' : ''}>
        <rect x="8" y="1" width="2.5" height="6" fill={fur} />
        <rect x="8.8" y="2" width="1" height="4" fill={innerEar} />
        <rect x="13.5" y="1" width="2.5" height="6" fill={fur} />
        <rect x="14.2" y="2" width="1" height="4" fill={innerEar} />
      </g>
      <g className={state === 'walk' ? 'pet-tail-walk' : 'pet-tail-idle'}>
        <rect x="3.5" y="15" width="3" height="3" fill="#ffffff" />
        <rect x="3.5" y="15" width="1" height="1" fill={furShade} />
      </g>
      <rect x="8" y="7" width="8" height="5.5" fill={fur} />
      <rect x="7" y="8" width="1" height="4" fill={outline} />
      <rect x="16" y="8" width="1" height="4" fill={outline} />
      <rect x="8" y="6.5" width="8" height="1" fill={outline} />
      <g className="pet-eyes">
        <rect x="9" y="9" width="2" height="2" fill={outline} />
        <rect x="13" y="9" width="2" height="2" fill={outline} />
        <rect x="9" y="9" width="1" height="1" fill={eyeColor} />
        <rect x="13" y="9" width="1" height="1" fill={eyeColor} />
      </g>
      <rect x="11.5" y="10.8" width="1.2" height="1" fill="#fb7185" />
      {/* Emerald-green wizard cape with gold trim */}
      <rect x="6" y="12.6" width="12" height="7" fill={cape} />
      <rect x="5" y="14.5" width="2" height="5" fill="#065f46" />
      <rect x="6" y="18.6" width="12" height="1" fill={gold} />
      <rect x="8" y="12.5" width="8" height="1.5" fill={gold} />
      <rect x="9" y="14.5" width="6" height="4" fill={fur} />
      <rect x="10.5" y="15.5" width="3" height="2.8" fill="#f8fafc" />
      <g className={state === 'walk' ? 'pet-paw-a' : ''}>
        <rect x="7" y="19.5" width="3" height="2.5" fill={furShade} />
      </g>
      <g className={state === 'walk' ? 'pet-paw-b' : ''}>
        <rect x="14" y="19.5" width="3" height="2.5" fill={furShade} />
      </g>
      <WizardWand x={18.5} y={10.5} tipColor="#10b981" />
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
  const cape = '#7f1d1d'; // rich burgundy wizard cape
  const gold = '#d4a94d';

  if (state === 'sleep') {
    return (
      <svg width={size} height={Math.round(size * 0.85)} viewBox="0 0 26 20" fill="none" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="20" y="15" width="4.5" height="1.2" fill="#78350f" />
        <rect x="23.5" y="14.5" width="1.5" height="1.5" fill="#f2cf7e" />
        <rect x="5" y="10" width="13" height="7" fill={cape} />
        <rect x="5" y="16" width="13" height="1" fill={gold} />
        <rect x="6" y="10" width="11" height="5" fill={coat} />
        <rect x="6" y="7" width="2" height="3" fill={dark} />
        <rect x="10" y="7" width="2" height="3" fill={dark} />
        <rect x="7" y="12" width="2" height="1" fill={eyeColor} />
        <rect x="10" y="12" width="1" height="1" fill={eyeColor} />
        <rect x="15" y="14" width="4" height="2" fill={coatLight} />
        <rect x="18" y="14" width="2" height="2" fill={cream} />
        <rect x="5" y="17.5" width="15" height="1" fill="rgba(15, 23, 42, 0.16)" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 26 24" fill="none" shapeRendering="crispEdges" className={state === 'walk' ? 'pet-svg-walk' : ''} aria-hidden="true">
      <g className={state === 'walk' ? 'pet-tail-walk' : 'pet-tail-idle'}>
        <rect x="3" y="13" width="4" height="4" fill={coat} />
        <rect x="2" y="11" width="3" height="3" fill={coatLight} />
        <rect x="1" y="10" width="2" height="2" fill={cream} />
      </g>
      <g className={state === 'happy' ? 'pet-ears-perk' : ''}>
        <rect x="7" y="3" width="3" height="4" fill={coat} />
        <rect x="7" y="3" width="2" height="1.5" fill={dark} />
        <rect x="14" y="3" width="3" height="4" fill={coat} />
        <rect x="15" y="3" width="2" height="1.5" fill={dark} />
      </g>
      <rect x="8" y="6" width="8" height="6" fill={coat} />
      <rect x="7" y="8" width="2" height="4" fill={cream} />
      <rect x="15" y="8" width="2" height="4" fill={cream} />
      <rect x="9" y="6" width="6" height="1" fill={coatLight} />
      <g className="pet-eyes">
        <rect x="9" y="8" width="2" height="2" fill={dark} />
        <rect x="13" y="8" width="2" height="2" fill={dark} />
        <rect x="9" y="8" width="1" height="1" fill={eyeColor} />
        <rect x="13" y="8" width="1" height="1" fill={eyeColor} />
      </g>
      <rect x="11.5" y="10.2" width="1.2" height="1" fill={dark} />
      {/* Burgundy wizard cape with gold trim */}
      <rect x="6" y="12.2" width="12" height="7.3" fill={cape} />
      <rect x="5" y="14" width="2" height="5.5" fill="#450a0a" />
      <rect x="6" y="18.5" width="12" height="1" fill={gold} />
      <rect x="8" y="12" width="8" height="1.5" fill={gold} />
      <rect x="9" y="14" width="6" height="4.5" fill={coat} />
      <rect x="10.5" y="14.8" width="3" height="3.7" fill={cream} />
      <g className={state === 'walk' ? 'pet-paw-a' : ''}>
        <rect x="7" y="19.5" width="2.5" height="2.5" fill={dark} />
      </g>
      <g className={state === 'walk' ? 'pet-paw-b' : ''}>
        <rect x="14.5" y="19.5" width="2.5" height="2.5" fill={dark} />
      </g>
      <WizardWand x={18.5} y={10.5} tipColor="#f2cf7e" />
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
