interface AcademyHeroProps {
  academyPoints: number;
  streakDays: number;
  accomplishmentsUnlocked: number;
  accomplishmentsTotal: number;
  questsDone: number;
  questsTotal: number;
  onEnterAcademy: () => void;
  onOpenSpellbook: () => void;
}

export default function AcademyHero({
  academyPoints,
  streakDays,
  accomplishmentsUnlocked,
  accomplishmentsTotal,
  questsDone,
  questsTotal,
  onEnterAcademy,
  onOpenSpellbook,
}: AcademyHeroProps) {
  return (
    <section className="academy-hero" aria-label="Toodle — The Academy of Code">
      <div className="academy-stars" aria-hidden="true" />
      <div className="academy-hero-inner">
        <div>
          <span className="academy-eyebrow">
            <span>✦</span>
            <span>TOODLE · THE ACADEMY OF CODE</span>
          </span>
          <h1 className="academy-title">
            Master the Craft of Independent Problem Solving.
          </h1>
          <p className="academy-subtitle">
            Step through enchanted halls of Data Structures and Algorithms,
            consult your progressive Spellbook without spoiling the answer, and
            travel with your chosen academy companion.
          </p>
          <div className="academy-cta-row">
            <button
              type="button"
              className="academy-btn-gold"
              onClick={onEnterAcademy}
            >
              Enter the Academy →
            </button>
            <button
              type="button"
              className="academy-btn-ghost"
              onClick={onOpenSpellbook}
            >
              Open Spellbook (Inspector)
            </button>
          </div>
        </div>

        <aside className="academy-crest-panel" aria-label="Academy journey summary">
          <svg
            width="54"
            height="54"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            style={{ margin: '0 auto', display: 'block' }}
          >
            <path
              d="M32 6L54 16v18c0 12.5-9.2 21.8-22 25-12.8-3.2-22-12.5-22-25V16L32 6Z"
              fill="rgba(14,165,233,0.12)"
              stroke="#d4a94d"
              strokeWidth="2"
            />
            <path d="M22 24h20M32 24v20" stroke="#f2cf7e" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="32" cy="45" r="2.5" fill="#38bdf8" />
            <path d="M25 32l-4 4 4 4M39 32l4 4-4 4" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          <div className="academy-stat-grid">
            <div className="academy-stat">
              <span className="academy-stat-val">{academyPoints}</span>
              <span className="academy-stat-key">Academy Pts</span>
            </div>
            <div className="academy-stat">
              <span className="academy-stat-val">{streakDays}d</span>
              <span className="academy-stat-key">Study Streak</span>
            </div>
            <div className="academy-stat">
              <span className="academy-stat-val">
                {accomplishmentsUnlocked}/{accomplishmentsTotal}
              </span>
              <span className="academy-stat-key">Accomplish.</span>
            </div>
            <div className="academy-stat">
              <span className="academy-stat-val">
                {questsDone}/{questsTotal}
              </span>
              <span className="academy-stat-key">Quests</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
