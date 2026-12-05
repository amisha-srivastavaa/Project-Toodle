
import { useState, useEffect } from 'react';
import './App.css';

import Header from './components/Header';
import WelcomeCard from './components/welcomecard';
import ProgressCard from './components/progresscard';
import FocusCard from './components/focuscard';

function App() {
  // Load saved XP from localStorage
  const [xp, setXp] = useState(() => {
    return Number(localStorage.getItem('toodle-xp')) || 0;
  });

  // Load saved sessions from localStorage
  const [sessions, setSessions] = useState(() => {
    return Number(localStorage.getItem('toodle-sessions')) || 0;
  });

  // Save XP whenever it changes
  useEffect(() => {
    localStorage.setItem('toodle-xp', String(xp));
  }, [xp]);

  // Save sessions whenever they change
  useEffect(() => {
    localStorage.setItem('toodle-sessions', String(sessions));
  }, [sessions]);

  // Complete a practice session
  function completePracticeSession() {
    setXp(currentXp => currentXp + 10);
    setSessions(currentSessions => currentSessions + 1);
  }

  return (
    <main className="toodle-shell">

      {/* Header */}
      <Header />

      {/* Welcome section */}
      <WelcomeCard
        greeting="Hey, coder! ✨"
        message="Every problem you solve makes you a better problem solver. Let's grow together!"
        quote="Progress, not perfection."
      />

      {/* Progress section */}
      <section className="stats-section">
        <h3>Your progress</h3>

        <div className="stats-grid">
          <ProgressCard
            icon="🔥"
            value="0 days"
            label="Current streak"
          />

          <ProgressCard
            icon="⭐"
            value={`${xp} XP`}
            label="Learning points"
          />
        </div>
      </section>

      {/* Daily focus */}
      <FocusCard
        onComplete={completePracticeSession}
        sessions={sessions}
      />

      {/* Features */}
      <section className="features">
        <h3>What Toodle helps with</h3>

        <p>🧠 Understand your coding mistakes</p>
        <p>💡 Discover better problem-solving approaches</p>
        <p>📈 Track your learning journey</p>
      </section>

      {/* Footer */}
      <footer>
        GIVING UP IS NOT IN THE BLOOD SIR!
      </footer>

    </main>
  );
}

export default App;
