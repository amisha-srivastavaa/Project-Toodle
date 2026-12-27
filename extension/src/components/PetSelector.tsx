import type {
  PetAnimal,
  PetMovementMode,
  PetPreferences,
} from '../storage/petStorage';
import PetSprite from './PetSprite';

interface PetSelectorProps {
  prefs: PetPreferences;
  onChange: (next: PetPreferences) => void;
}

const COMPANION_LORE: Array<{
  id: PetAnimal;
  title: string;
  personality: string;
  cape: string;
  description: string;
}> = [
  {
    id: 'cat',
    title: 'The Arcane Cat',
    personality: 'Curious · Observant · Scholarly',
    cape: 'Midnight-Blue Cape & Arcane Wand',
    description:
      'A curious little scholar who loves discovering hidden patterns and forgotten secrets in your code.',
  },
  {
    id: 'bunny',
    title: 'The Enchanted Bunny',
    personality: 'Gentle · Thoughtful · Steady',
    cape: 'Emerald-Green Cape & Verdant Wand',
    description:
      'A calm and thoughtful guide who reminds you to check every edge case and take one steady hop at a time.',
  },
  {
    id: 'fox',
    title: 'The Mystic Fox',
    personality: 'Clever · Adventurous · Quick',
    cape: 'Burgundy Cape & Gilded Wand',
    description:
      'A clever adventurer with a sharp instinct for spotting shortcuts, invariants, and cleaner algorithms.',
  },
];

export default function PetSelector({ prefs, onChange }: PetSelectorProps) {
  const activeCompanion =
    COMPANION_LORE.find((c) => c.id === prefs.animal) || COMPANION_LORE[0];

  function setAnimal(animal: PetAnimal) {
    onChange({ ...prefs, animal });
  }

  function toggleEnabled() {
    onChange({ ...prefs, enabled: !prefs.enabled });
  }

  function setMovementMode(movementMode: PetMovementMode) {
    onChange({ ...prefs, movementMode });
  }

  return (
    <section className="workspace-band" aria-label="Choose Your Companion">
      <div className="band-header">
        <div>
          <span className="band-title" style={{ display: 'block' }}>
            Choose Your Companion
          </span>
          <span className="band-meta" style={{ fontSize: 11.5, marginTop: 2, display: 'block' }}>
            Every great coder needs a little magic. Choose the companion who will accompany you on your journey through the academy.
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="mini-toggle" role="group" aria-label="Movement mode">
            <button
              type="button"
              className={prefs.movementMode === 'roaming' ? 'active' : ''}
              onClick={() => setMovementMode('roaming')}
            >
              Roaming
            </button>
            <button
              type="button"
              className={prefs.movementMode === 'stationary' ? 'active' : ''}
              onClick={() => setMovementMode('stationary')}
            >
              Stationary
            </button>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={prefs.enabled}
            className={`ide-btn ${prefs.enabled ? 'ide-btn-primary' : ''}`}
            onClick={toggleEnabled}
          >
            {prefs.enabled ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </div>

      {/* Three Large Illustrated Companion Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 14,
          padding: '16px',
        }}
      >
        {COMPANION_LORE.map((option) => {
          const selected = prefs.animal === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setAnimal(option.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 8,
                padding: '18px 14px',
                borderRadius: 8,
                border: `1px solid ${selected ? '#f2cf7e' : 'rgba(212, 169, 77, 0.28)'}`,
                background: selected
                  ? 'linear-gradient(155deg, rgba(14, 165, 233, 0.14) 0%, rgba(19, 28, 49, 0.96) 100%)'
                  : 'linear-gradient(155deg, rgba(19, 28, 49, 0.85) 0%, rgba(7, 11, 20, 0.92) 100%)',
                boxShadow: selected ? '0 0 18px rgba(212, 169, 77, 0.18)' : 'none',
                color: '#f6efe2',
                cursor: 'pointer',
                transition: 'transform 0.16s ease, border-color 0.16s ease',
              }}
            >
              <PetSprite animal={option.id} state={selected ? 'happy' : 'idle'} mood="focused" size={62} />
              <strong style={{ fontFamily: 'Georgia, serif', fontSize: 15, color: '#f2cf7e' }}>
                {option.title}
              </strong>
              <span className="mono" style={{ fontSize: 10, color: '#bae6fd' }}>
                {option.personality}
              </span>
              <span style={{ fontSize: 11.5, lineHeight: 1.45, color: '#c9bfab' }}>
                {option.cape}
              </span>
              <span
                className="mono"
                style={{
                  marginTop: 4,
                  padding: '4px 10px',
                  borderRadius: 4,
                  fontSize: 10,
                  fontWeight: 700,
                  background: selected ? 'linear-gradient(135deg, #d4a94d 0%, #b5882c 100%)' : 'rgba(255,255,255,0.06)',
                  color: selected ? '#0b101b' : '#f6efe2',
                  border: `1px solid ${selected ? '#f2cf7e' : 'rgba(212,169,77,0.3)'}`,
                }}
              >
                {selected ? '✦ CHOSEN COMPANION' : 'Choose this companion'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Meet Your Companion Spotlight */}
      <div
        style={{
          margin: '0 16px 16px',
          padding: '14px 18px',
          borderRadius: 8,
          border: '1px solid rgba(212, 169, 77, 0.35)',
          background: 'rgba(7, 11, 20, 0.58)',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
        aria-live="polite"
      >
        <PetSprite animal={activeCompanion.id} state="idle" mood="celebrate" size={56} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <div className="mono" style={{ fontSize: 9.5, letterSpacing: '0.14em', color: '#38bdf8', textTransform: 'uppercase' }}>
            Meet Your Companion
          </div>
          <div style={{ fontFamily: 'Georgia, serif', fontSize: 16, fontWeight: 700, color: '#f2cf7e', marginTop: 2 }}>
            {activeCompanion.title} — <span style={{ fontSize: 12, fontFamily: 'ui-monospace, monospace', color: '#bae6fd', fontWeight: 500 }}>{activeCompanion.personality}</span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, lineHeight: 1.5, color: '#c9bfab' }}>
            {activeCompanion.description}
          </p>
        </div>
      </div>
    </section>
  );
}
