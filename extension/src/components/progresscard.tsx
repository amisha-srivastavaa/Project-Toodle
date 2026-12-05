
interface ProgressCardProps {
  icon: string;
  value: string;
  label: string;
}

function ProgressCard({
  icon,
  value,
  label
}: ProgressCardProps) {
  return (
    <div className="stat-card">
      <span>{icon}</span>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}

export default ProgressCard;
