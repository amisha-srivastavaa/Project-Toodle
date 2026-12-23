function Header({ statusLabel }: { statusLabel: string }) {
  return (
    <header className="popup-header">
      <div className="popup-brand">
        <div className="popup-logo" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 7h14" />
            <path d="M12 7v11" />
            <circle cx="12" cy="18" r="1.5" fill="currentColor" stroke="none" />
            <path d="M7.5 11.5 5 14l2.5 2.5" />
            <path d="M16.5 11.5 19 14l-2.5 2.5" />
          </svg>
        </div>
        <div>
          <h1>TOODLE</h1>
          <p>Competitive programming mentor</p>
        </div>
      </div>

      <span className="status-pill">
        <span className="status-dot" aria-hidden="true" />
        {statusLabel}
      </span>
    </header>
  );
}

export default Header;
