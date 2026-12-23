import type { ReactNode } from 'react';

interface ProgressCardProps {
  icon: ReactNode;
  value: string;
  label: string;
}

function ProgressCard({ icon, value, label }: ProgressCardProps) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <span style={{ fontSize: 11 }}>{label}</span>
        {icon}
      </div>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}

export default ProgressCard;
