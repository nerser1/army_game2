import React from 'react';
import { useGame } from '@/ui/GameContext';
import { LevelManager } from '@/game/managers/LevelManager';
import './Overlay.css';

export const VictoryScreen: React.FC = () => {
  const { lastVictory, setPhase, goToLevel, currentLevelId, phaser } = useGame();
  if (!lastVictory) return null;

  const isLast = LevelManager.isLast(lastVictory.levelId);
  const next = () => {
    if (isLast) {
      phaser?.stopBattle();
      setPhase('levelSelect');
      return;
    }
    goToLevel(currentLevelId + 1);
  };

  return (
    <div className="overlay">
      <div className="panel result-panel">
        <h2 className="result-title win">Victory!</h2>
        <p className="result-sub">Enemy base destroyed in {Math.round(lastVictory.durationSec)}s</p>
        <div className="result-stars">⭐⭐⭐</div>
        <div className="result-rewards">
          <span className="pill gold">🪙 +{lastVictory.coins}</span>
          <span className="pill">✨ +{lastVictory.xp} XP</span>
        </div>
        <div className="result-actions">
          {!isLast && (
            <button className="btn" onClick={next}>
              ▶ Next Level
            </button>
          )}
          {isLast && (
            <button className="btn" onClick={next}>
              🏆 Campaign Complete
            </button>
          )}
          <button className="btn secondary" onClick={() => goToLevel(currentLevelId)}>
            ↻ Replay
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
