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

const ANIMAL_OPTIONS: Array<{ id: PetAnimal; label: string }> = [
  { id: 'cat', label: 'Cat' },
  { id: 'bunny', label: 'Bunny' },
  { id: 'fox', label: 'Fox' },
];

export default function PetSelector({ prefs, onChange }: PetSelectorProps) {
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
    <section className="workspace-band" aria-label="Virtual pet companion settings">
      <div className="band-header">
        <span className="band-title">Companion Pet</span>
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 10,
          padding: '12px 16px',
        }}
      >
        {ANIMAL_OPTIONS.map((option) => {
          const selected = prefs.animal === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setAnimal(option.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 6,
                border: `1px solid ${selected ? '#0ea5e9' : '#e2e8f0'}`,
                background: selected ? '#f0f9ff' : '#ffffff',
                color: '#0f172a',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <PetSprite animal={option.id} state="idle" mood="focused" size={34} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <strong style={{ fontSize: 12.5 }}>{option.label}</strong>
                <span className="mono" style={{ fontSize: 10, color: selected ? '#0284c7' : '#64748b' }}>
                  {selected ? 'SELECTED' : 'SELECT'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
