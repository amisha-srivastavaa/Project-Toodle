
interface FocusCardProps {
  onComplete: () => void;
  sessions: number;
}

function FocusCard({ onComplete, sessions }: FocusCardProps) {
  return (
    <section className="focus-card">
      <span>TODAY'S FOCUS</span>

      <h3>Think before you code.</h3>

      <p>
        Understand the problem, find your approach,
        and learn from every mistake.
      </p>

      <button onClick={onComplete}>
        Complete a practice session ✨
      </button>

      <p>
        Practice sessions completed: {sessions}
      </p>
    </section>
  );
}

export default FocusCard;
