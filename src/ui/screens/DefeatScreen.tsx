import React from 'react';
import { useGame } from '@/ui/GameContext';
import './Overlay.css';

export const DefeatScreen: React.FC = () => {
  const { lastDefeat, setPhase, goToLevel, currentLevelId, phaser } = useGame();
  if (!lastDefeat) return null;

  return (
    <div className="overlay">
      <div className="panel result-panel">
        <h2 className="result-title lose">Base Destroyed</h2>
        <p className="result-sub">Your line broke after {Math.round(lastDefeat.durationSec)}s. Try a different mix of units.</p>
        <div className="result-actions">
          <button className="btn" onClick={() => goToLevel(currentLevelId)}>
            ↻ Retry
          </button>
          <button className="btn secondary" onClick={() => setPhase('upgrades')}>
            ⬆ Upgrade Army
          </button>
          <button
            className="btn secondary"
            onClick={() => {
              phaser?.stopBattle();
              setPhase('levelSelect');
            }}
          >
            ☰ Level Select
          </button>
        </div>
      </div>
    </div>
  );
};
