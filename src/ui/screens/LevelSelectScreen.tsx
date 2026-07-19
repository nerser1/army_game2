import React from 'react';
import { LEVELS } from '@/data/levels.data';
import { useGame, useProgress } from '@/ui/GameContext';
import './LevelSelectScreen.css';

export const LevelSelectScreen: React.FC = () => {
  const { setPhase, goToLevel } = useGame();
  const { progress } = useProgress();

  return (
    <div className="screen level-select-screen">
      <div className="screen-header">
        <button className="icon-btn" onClick={() => setPhase('home')} aria-label="Back">
          ←
        </button>
        <h2 className="title">Select Level</h2>
        <div className="pill gold">🪙 {progress.coins}</div>
      </div>

      <div className="level-grid">
        {LEVELS.map((level) => {
          const unlocked = progress.unlockedLevels.includes(level.id);
          const completed = progress.completedLevels.includes(level.id);
          return (
            <button
              key={level.id}
              className={`level-card panel ${unlocked ? '' : 'locked'} ${level.isBossLevel ? 'boss' : ''}`}
              disabled={!unlocked}
              onClick={() => unlocked && goToLevel(level.id)}
            >
              <div className="level-number">{completed ? '✓' : level.id}</div>
              <div className="level-info">
                <div className="level-name">{level.name}</div>
                <div className="level-desc">{unlocked ? level.description : 'Complete the previous level to unlock'}</div>
              </div>
              {!unlocked && <div className="level-lock">🔒</div>}
              {level.isBossLevel && unlocked && <div className="level-boss-tag">BOSS</div>}
            </button>
          );
        })}
      </div>
    </div>
  );
};
