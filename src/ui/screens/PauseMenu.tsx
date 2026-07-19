import React from 'react';
import { bus } from '@/core/EventBus';
import { useGame } from '@/ui/GameContext';
import './Overlay.css';

export const PauseMenu: React.FC = () => {
  const { setPhase, phaser, currentLevelId, goToLevel } = useGame();

  const resume = () => {
    bus.emit('battle:resume', undefined);
    setPhase('battle');
  };

  const restart = () => {
    goToLevel(currentLevelId);
  };

  const quit = () => {
    phaser?.stopBattle();
    setPhase('home');
  };

  return (
    <div className="overlay">
      <div className="panel result-panel">
        <h2 className="title" style={{ textAlign: 'center' }}>
          Paused
        </h2>
        <div className="result-actions">
          <button className="btn" onClick={resume}>
            ▶ Resume
          </button>
          <button className="btn secondary" onClick={restart}>
            ↻ Restart Level
          </button>
          <button className="btn secondary" onClick={() => setPhase('settings')}>
            ⚙ Settings
          </button>
          <button className="btn danger" onClick={quit}>
            ✕ Quit to Home
          </button>
        </div>
      </div>
    </div>
  );
};
