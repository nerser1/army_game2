import React, { useState } from 'react';
import { UPGRADES } from '@/data/upgrades.data';
import { UNIT_LIST } from '@/data/units.data';
import { useGame, useProgress } from '@/ui/GameContext';
import './UpgradeScreen.css';

type Tab = 'upgrades' | 'units';

export const UpgradeScreen: React.FC = () => {
  const { setPhase, progression, previousPhase } = useGame();
  const { progress } = useProgress();
  const [tab, setTab] = useState<Tab>('upgrades');

  return (
    <div className="screen upgrade-screen">
      <div className="screen-header">
        <button className="icon-btn" onClick={() => setPhase(previousPhase === 'paused' ? 'paused' : 'home')} aria-label="Back">
          ←
        </button>
        <h2 className="title">Army</h2>
        <div className="pill gold">🪙 {progress.coins}</div>
      </div>

      <div className="upgrade-tabs">
        <button className={`upgrade-tab ${tab === 'upgrades' ? 'is-active' : ''}`} onClick={() => setTab('upgrades')}>
          Upgrades
        </button>
        <button className={`upgrade-tab ${tab === 'units' ? 'is-active' : ''}`} onClick={() => setTab('units')}>
          Units
        </button>
      </div>

      <div className="upgrade-list">
        {tab === 'upgrades' &&
          UPGRADES.map((upgrade) => {
            const level = progression.getUpgradeLevel(upgrade.id);
            const maxed = level >= upgrade.maxLevel;
            const cost = progression.getUpgradeCost(upgrade.id);
            const affordable = progress.coins >= cost;
            return (
              <div key={upgrade.id} className="panel upgrade-card">
                <div className="upgrade-card-info">
                  <div className="upgrade-card-name">
                    {upgrade.name} <span className="upgrade-card-level">Lv {level}/{upgrade.maxLevel}</span>
                  </div>
                  <div className="upgrade-card-desc">{upgrade.description}</div>
                  <div className="upgrade-progress-track">
                    <div className="upgrade-progress-fill" style={{ width: `${(level / upgrade.maxLevel) * 100}%` }} />
                  </div>
                </div>
                <button
                  className="btn upgrade-buy"
                  disabled={maxed || !affordable}
                  onClick={() => progression.purchaseUpgrade(upgrade.id)}
                >
                  {maxed ? 'MAX' : `🪙 ${cost}`}
                </button>
              </div>
            );
          })}

        {tab === 'units' &&
          UNIT_LIST.map((unit) => {
            const unlocked = progress.unlockedUnits.includes(unit.id);
            const affordable = progress.coins >= unit.unlockCost;
            return (
              <div key={unit.id} className="panel upgrade-card">
                <div className="upgrade-card-info">
                  <div className="upgrade-card-name">{unit.name}</div>
                  <div className="upgrade-card-desc">{unit.description}</div>
                  {!unlocked && <div className="upgrade-card-hint">Unlocks automatically at Level {unit.unlockLevel}</div>}
                </div>
                {unlocked ? (
                  <span className="pill">Owned</span>
                ) : (
                  <button className="btn upgrade-buy" disabled={!affordable} onClick={() => progression.purchaseUnit(unit.id)}>
                    🪙 {unit.unlockCost}
                  </button>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
