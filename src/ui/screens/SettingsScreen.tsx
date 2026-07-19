import React, { useState } from 'react';
import { useGame, useProgress } from '@/ui/GameContext';
import './SettingsScreen.css';

export const SettingsScreen: React.FC = () => {
  const { setPhase, progression, previousPhase } = useGame();
  const { progress } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);

  const back = () => setPhase(previousPhase === 'paused' ? 'paused' : 'home');

  return (
    <div className="screen settings-screen">
      <div className="screen-header">
        <button className="icon-btn" onClick={back} aria-label="Back">
          ←
        </button>
        <h2 className="title">Settings</h2>
        <div />
      </div>

      <div className="panel settings-panel">
        <label className="settings-row">
          <span>Music Volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={progress.settings.musicVolume}
            onChange={(e) => progression.updateSettings({ musicVolume: Number(e.target.value) })}
          />
        </label>
        <label className="settings-row">
          <span>SFX Volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={progress.settings.sfxVolume}
            onChange={(e) => progression.updateSettings({ sfxVolume: Number(e.target.value) })}
          />
        </label>
        <label className="settings-row settings-row--toggle">
          <span>Haptics</span>
          <input
            type="checkbox"
            checked={progress.settings.hapticsEnabled}
            onChange={(e) => progression.updateSettings({ hapticsEnabled: e.target.checked })}
          />
        </label>
        <label className="settings-row settings-row--toggle">
          <span>Reduced Effects (battery saver)</span>
          <input
            type="checkbox"
            checked={progress.settings.reducedEffects}
            onChange={(e) => progression.updateSettings({ reducedEffects: e.target.checked })}
          />
        </label>
      </div>

      <div className="panel settings-panel">
        <div className="settings-stat-row">
          <span>Battles Played</span>
          <span>{progress.stats.battlesPlayed}</span>
        </div>
        <div className="settings-stat-row">
          <span>Battles Won</span>
          <span>{progress.stats.battlesWon}</span>
        </div>
        <div className="settings-stat-row">
          <span>Units Deployed</span>
          <span>{progress.stats.unitsDeployed}</span>
        </div>
        <div className="settings-stat-row">
          <span>Total Damage Dealt</span>
          <span>{progress.stats.totalDamageDealt.toLocaleString()}</span>
        </div>
      </div>

      <div className="settings-fill" />

      {!confirmReset ? (
        <button className="btn danger" onClick={() => setConfirmReset(true)}>
          Reset Progress
        </button>
      ) : (
        <div className="reset-confirm panel">
          <p>This deletes all coins, upgrades and level progress. This cannot be undone.</p>
          <div className="result-actions">
            <button
              className="btn danger"
              onClick={() => {
                progression.resetProgress();
                setConfirmReset(false);
                setPhase('home');
              }}
            >
              Confirm Reset
            </button>
            <button className="btn secondary" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
