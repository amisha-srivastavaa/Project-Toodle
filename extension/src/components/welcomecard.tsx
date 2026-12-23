import { Activity } from 'lucide-react';

interface WelcomeCardProps {
  greeting: string;
  message: string;
  quote: string;
  latestVerdict?: string | null;
}

function WelcomeCard({
  greeting,
  message,
  quote,
  latestVerdict,
}: WelcomeCardProps) {
  return (
    <section className="welcome-card">
      <span className="eyebrow">SESSION TELEMETRY</span>
      <h2>{greeting}</h2>
      <p>{message}</p>
      <div className="quote">
        <span>{quote}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Activity size={12} strokeWidth={2} />
          {latestVerdict ? `Last: ${latestVerdict}` : 'Ready'}
        </span>
      </div>
    </section>
  );
}

export default WelcomeCard;
