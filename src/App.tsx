/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { ParkourViewport3D, TouchInput3D } from './components/ParkourViewport3D';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PauseModal, VictoryModal } from './components/ResultModal';
import { TitleScreen } from './components/TitleScreen';
import { MAPS } from './data/levels';
import { GameState, HudSnapshot, MapId, RecordsMap, RunResult } from './types/game';
import { sound } from './utils/sound';
import { loadRecords } from './utils/storage';

export default function App() {
  const [selectedMapId, setSelectedMapId] = useState<MapId>('kolay-1');
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [runId, setRunId] = useState<number>(1);
  const [muted, setMuted] = useState<boolean>(() => sound.isMuted());
  const [records, setRecords] = useState<RecordsMap>(() => loadRecords());
  const [victoryResult, setVictoryResult] = useState<RunResult | null>(null);
  const [webglError, setWebglError] = useState<boolean>(false);
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    elapsedTime: 0,
    progress: 0,
    score: 0,
    collectedCount: 0,
    totalCollectibles: MAPS['kolay-1'].collectibles.length,
    checkpointsReached: 0,
    totalCheckpoints: MAPS['kolay-1'].checkpoints.length,
    attempts: 1,
    speedKmh: 0,
    isWallRunning: false,
    isSliding: false,
    pointerLocked: false,
    inCar: false,
    nearCar: false,
    nitroPct: 100,
    onStreetLevel: false,
  }));

  const touchInputRef = useRef<TouchInput3D>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    jumpPressed: false,
    jumpHeld: false,
    slide: false,
    nitro: false,
    toggleCarRequested: false,
    warpToCheckpointRequested: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  const startRun = useCallback((targetMapId: MapId) => {
    setSelectedMapId(targetMapId);
    setVictoryResult(null);
    setRunId((n) => n + 1);
    setGameState('PLAYING');
  }, []);

  const handleRestart = useCallback(() => {
    setVictoryResult(null);
    setRunId((n) => n + 1);
    setGameState('PLAYING');
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = sound.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleVictory = useCallback((result: RunResult) => {
    setVictoryResult(result);
    setRecords(loadRecords());
    setGameState('VICTORY');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'KeyP') {
        if (gameState === 'PLAYING') {
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          setGameState('PLAYING');
        }
      } else if (e.code === 'KeyR') {
        if (gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'VICTORY') {
          handleRestart();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleRestart]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 select-none">
      {!webglError ? (
        <ParkourViewport3D
          mapId={selectedMapId}
          gameState={gameState}
          runId={runId}
          touchInputRef={touchInputRef}
          onHudUpdate={setHud}
          onVictory={handleVictory}
          onWebglError={() => setWebglError(true)}
        />
      ) : (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-950 p-6 text-center">
          <div className="max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="font-display text-xl font-bold text-white">
              3D Görüntü Başlatılamadı
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Tarayıcınızda WebGL desteği şu anda kullanılamıyor. Sayfayı yenileyerek tekrar deneyebilirsiniz.
            </p>
          </div>
        </div>
      )}

      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          selectedMapId={selectedMapId}
          records={records}
          muted={muted}
          onSelectMap={setSelectedMapId}
          onStart={() => startRun(selectedMapId)}
          onToggleMute={handleToggleMute}
        />
      )}

      {gameState !== 'TITLE_MENU' && (
        <GameHUD
          mapId={selectedMapId}
          hud={hud}
          muted={muted}
          touchInputRef={touchInputRef}
          onPause={() => setGameState('PAUSED')}
          onRestart={handleRestart}
          onToggleMute={handleToggleMute}
        />
      )}

      {gameState === 'PAUSED' && (
        <PauseModal
          mapId={selectedMapId}
          onResume={() => setGameState('PLAYING')}
          onRestart={handleRestart}
          onChangeMap={() => {
            setRecords(loadRecords());
            setGameState('TITLE_MENU');
          }}
        />
      )}

      {gameState === 'VICTORY' && victoryResult && (
        <VictoryModal
          result={victoryResult}
          onPlayAgain={handleRestart}
          onChangeMap={() => {
            setRecords(loadRecords());
            setGameState('TITLE_MENU');
          }}
          onNextMap={(nextId) => startRun(nextId)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
