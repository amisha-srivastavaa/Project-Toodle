import { CheckCircle2 } from 'lucide-react';

interface FocusCardProps {
  onComplete: () => void;
  sessions: number;
}

function FocusCard({ onComplete, sessions }: FocusCardProps) {
  return (
    <section className="focus-card">
      <span className="eyebrow">READINESS CHECK</span>
      <h3>Think before you submit.</h3>
      <p>
        Classify the pattern, validate edge cases, and keep hint levels low.
      </p>
      <div className="focus-actions">
        <button type="button" onClick={onComplete}>
          <CheckCircle2 size={14} strokeWidth={2} />
          Log session (+10 XP)
        </button>
        <span className="focus-meta">{sessions} logged</span>
      </div>
    </section>
  );
}

export default FocusCard;
