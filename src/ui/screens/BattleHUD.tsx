import React from 'react';
import { UNIT_LIST } from '@/data/units.data';
import { bus } from '@/core/EventBus';
import { useGame, useProgress } from '@/ui/GameContext';
import { useBattleState } from '@/ui/hooks/useBattleState';
import type { UnitId } from '@/core/types';
import './BattleHUD.css';

const HealthBar: React.FC<{ current: number; max: number; team: 'player' | 'enemy'; label: string }> = ({ current, max, team, label }) => {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  return (
    <div className={`base-bar base-bar--${team}`}>
      <div className="base-bar-label">{label}</div>
      <div className="base-bar-track">
        <div className="base-bar-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const BattleHUD: React.FC<{ frozen?: boolean }> = ({ frozen }) => {
  const { setPhase, progression } = useGame();
  const { progress } = useProgress();
  const battle = useBattleState();

  const timeLeft = Math.max(0, Math.ceil(battle.timeLimitSec - battle.elapsedSec));
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  const deploy = (unitId: UnitId) => {
    if (frozen) return;
    bus.emit('unit:deployRequest', { unitId });
  };

  const unlockedRoster = UNIT_LIST.filter((u) => progress.unlockedUnits.includes(u.id));

  return (
    <div className={`battle-hud ${frozen ? 'is-frozen' : ''}`}>
      <div className="hud-top">
        <button className="icon-btn" onClick={() => { bus.emit('battle:pause', undefined); setPhase('paused'); }} aria-label="Pause">
          ⏸
        </button>
        <div className="hud-timer">
          {minutes}:{seconds.toString().padStart(2, '0')}
        </div>
        <div className="hud-spacer" />
      </div>

      <HealthBar current={battle.enemyBase.current} max={battle.enemyBase.max} team="enemy" label="Blue Base" />

      <div className="hud-fill" />

      <HealthBar current={battle.playerBase.current} max={battle.playerBase.max} team="player" label="Red Base" />

      <div className="hud-energy">
        <div className="hud-energy-label">⚡ {Math.floor(battle.playerEnergy.current)}/{battle.playerEnergy.max}</div>
        <div className="hud-energy-track">
          <div
            className="hud-energy-fill"
            style={{ width: `${(battle.playerEnergy.current / battle.playerEnergy.max) * 100}%` }}
          />
        </div>
      </div>

      <div className="hud-deploy-row">
        {unlockedRoster.map((unit) => {
          const stats = progression.getEffectiveStats(unit);
          const affordable = battle.playerEnergy.current >= stats.energyCost;
          return (
            <button
              key={unit.id}
              className={`deploy-btn ${affordable ? '' : 'is-disabled'}`}
              disabled={!affordable || frozen}
              onClick={() => deploy(unit.id)}
            >
              <span className="deploy-btn-name">{unit.name}</span>
              <span className="deploy-btn-cost">⚡{stats.energyCost}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
