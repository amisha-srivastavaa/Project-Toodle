
interface WelcomeCardProps {
  greeting: string;
  message: string;
  quote: string;
}

function WelcomeCard({
  greeting,
  message,
  quote
}: WelcomeCardProps) {
  return (
    <section className="welcome-card">
      <span className="eyebrow">
        YOUR DAILY CHECK-IN
      </span>

      <h2>{greeting}</h2>

      <p>{message}</p>

      <div className="quote">
        {quote}
      </div>
    </section>
  );
}

export default WelcomeCard;
