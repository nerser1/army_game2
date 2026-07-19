import React, { useEffect } from 'react';
import { GameProvider, useGame } from './GameContext';
import { LoadingScreen } from './screens/LoadingScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LevelSelectScreen } from './screens/LevelSelectScreen';
import { BattleHUD } from './screens/BattleHUD';
import { PauseMenu } from './screens/PauseMenu';
import { VictoryScreen } from './screens/VictoryScreen';
import { DefeatScreen } from './screens/DefeatScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { UpgradeScreen } from './screens/UpgradeScreen';

const GAME_VISIBLE_PHASES = new Set(['battle', 'paused', 'victory', 'defeat']);

const Shell: React.FC = () => {
  const { phase } = useGame();

  useEffect(() => {
    const root = document.getElementById('game-root');
    if (!root) return;
    root.classList.toggle('is-active', GAME_VISIBLE_PHASES.has(phase));
  }, [phase]);

  return (
    <div className="app-shell">
      {phase === 'boot' && <LoadingScreen />}
      {phase === 'home' && <HomeScreen />}
      {phase === 'levelSelect' && <LevelSelectScreen />}
      {phase === 'settings' && <SettingsScreen />}
      {phase === 'upgrades' && <UpgradeScreen />}
      {phase === 'battle' && <BattleHUD />}
      {phase === 'paused' && (
        <>
          <BattleHUD frozen />
          <PauseMenu />
        </>
      )}
      {phase === 'victory' && <VictoryScreen />}
      {phase === 'defeat' && <DefeatScreen />}
    </div>
  );
};

export const App: React.FC = () => (
  <GameProvider>
    <Shell />
  </GameProvider>
);
