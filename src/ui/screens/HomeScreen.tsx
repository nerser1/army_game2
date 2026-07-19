import React from 'react';
import { useGame, useProgress } from '@/ui/GameContext';
import './HomeScreen.css';

export const HomeScreen: React.FC = () => {
  const { setPhase } = useGame();
  const { progress } = useProgress();

  return (
    <div className="screen home-screen">
      <div className="home-topbar">
        <div className="pill gold">🪙 {progress.coins}</div>
        <div className="pill">Lv {progress.playerLevel}</div>
        <button className="icon-btn" onClick={() => setPhase('settings')} aria-label="Settings">
          ⚙️
        </button>
      </div>

      <div className="home-hero">
        <h1 className="title-hero">Crimson Line</h1>
        <p className="subtitle">Red Army vs Blue Army — Endless Base War</p>
      </div>

      <div className="home-armies">
        <div className="army-badge red">RED ARMY</div>
        <div className="vs-mark">VS</div>
        <div className="army-badge blue">BLUE ARMY</div>
      </div>

      <div className="home-actions panel">
        <button className="btn" onClick={() => setPhase('levelSelect')}>
          ▶ Play
        </button>
        <button className="btn secondary" onClick={() => setPhase('upgrades')}>
          ⬆ Upgrades &amp; Units
        </button>
      </div>

      <p className="home-footer">{progress.completedLevels.length} / 10 levels cleared</p>
    </div>
  );
};
