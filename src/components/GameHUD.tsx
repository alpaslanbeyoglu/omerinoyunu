import React, { useRef } from 'react';
import {
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Car,
  CornerUpLeft,
  Zap,
} from 'lucide-react';
import { MAPS } from '../data/levels';
import { HudSnapshot, MapId } from '../types/game';
import { formatTime } from '../utils/storage';
import { TouchInput3D } from './ParkourViewport3D';

interface GameHUDProps {
  mapId: MapId;
  hud: HudSnapshot;
  muted: boolean;
  touchInputRef: React.MutableRefObject<TouchInput3D>;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  mapId,
  hud,
  muted,
  touchInputRef,
  onPause,
  onRestart,
  onToggleMute,
}) => {
  const level = MAPS[mapId];
  const lastTouchRef = useRef<{ x: number; y: number } | null>(null);

  const setTouchFlag = (
    key: 'forward' | 'backward' | 'left' | 'right' | 'jumpHeld' | 'slide' | 'nitro',
    val: boolean
  ) => {
    touchInputRef.current[key] = val;
    if (key === 'jumpHeld') {
      touchInputRef.current.jumpPressed = val;
    }
  };

  const triggerCarToggle = () => {
    touchInputRef.current.toggleCarRequested = true;
  };

  const triggerWarpToRoof = () => {
    touchInputRef.current.warpToCheckpointRequested = true;
  };

  return (
    <>
      {/* Top Unobtrusive HUD (solid translucent surface, no backdrop-blur over WebGL) */}
      <header className="fixed top-0 left-0 right-0 z-10 pointer-events-none p-3 sm:p-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-slate-950/85 px-4 py-2.5 pointer-events-auto">
          {/* Mode & Progress */}
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-sm font-bold text-white whitespace-nowrap shrink-0 truncate max-w-[140px] sm:max-w-none">
              {level.name}
            </span>
            <span aria-hidden="true" className="text-slate-600 hidden sm:inline">·</span>
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-orange-500 transition-[width] duration-100"
                  style={{ width: `${Math.round(hud.progress)}%` }}
                />
              </div>
              <span className="font-mono-tabular text-xs text-slate-300">
                %{Math.round(hud.progress)}
              </span>
            </div>
          </div>

          {/* Center Telemetry Metrics */}
          <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm">
            <div className="flex items-baseline gap-1.5">
              <span className="text-slate-400 hidden md:inline">Süre</span>
              <span className="font-mono-tabular text-base font-bold text-white">
                {formatTime(hud.elapsedTime)}
              </span>
            </div>

            <span aria-hidden="true" className="text-slate-700">·</span>

            <div className="flex items-baseline gap-1.5">
              <span className="text-slate-400 hidden sm:inline">Yıldız</span>
              <span className="font-mono-tabular font-semibold text-amber-300">
                {hud.collectedCount}/{hud.totalCollectibles}
              </span>
            </div>

            <span aria-hidden="true" className="text-slate-700 hidden sm:inline">·</span>

            <div className="hidden sm:flex items-baseline gap-1.5">
              <span className="text-slate-400">Hız</span>
              <span className="font-mono-tabular font-semibold text-slate-100">
                {hud.speedKmh} km/s
              </span>
            </div>

            {hud.inCar && (
              <>
                <span aria-hidden="true" className="text-slate-700 hidden md:inline">·</span>
                <div className="hidden md:flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-sky-400" />
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-sky-400 transition-[width] duration-75"
                      style={{ width: `${hud.nitroPct}%` }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {hud.onStreetLevel && level.difficulty !== 'serbest' && (
              <button
                type="button"
                onClick={triggerWarpToRoof}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-950/70 px-2.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-900 whitespace-nowrap shrink-0"
                title="Kayıt Noktasına Dön (T)"
              >
                <CornerUpLeft className="h-3.5 w-3.5" />
                <span>Çatıya Dön (T)</span>
              </button>
            )}

            {hud.inCar && (
              <button
                type="button"
                onClick={triggerCarToggle}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-orange-500/60 bg-orange-950/70 px-2.5 text-xs font-semibold text-orange-200 transition-colors hover:bg-orange-900 whitespace-nowrap shrink-0"
                title="Arabadan İn (F)"
              >
                <Car className="h-3.5 w-3.5" />
                <span>İn (F)</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-orange-500"
              aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
              title={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-orange-500"
              aria-label="Baştan Başlat"
              title="Baştan Başlat (R)"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onPause}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-500"
              aria-label="Duraklat"
            >
              <Pause className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Duraklat</span>
            </button>
          </div>
        </div>
      </header>

      {/* First-Person Center Reticle & Contextual Prompts */}
      <div className="fixed inset-0 z-10 flex items-center justify-center pointer-events-none">
        <div className="flex flex-col items-center gap-2.5">
          {!hud.inCar && (
            <div
              className={`h-2 w-2 rounded-full border transition-transform duration-100 ${
                hud.isWallRunning
                  ? 'scale-150 border-orange-400 bg-orange-500/70'
                  : hud.isSliding
                  ? 'scale-125 border-sky-300 bg-sky-400/60'
                  : 'border-white/80 bg-white/40'
              }`}
            />
          )}

          {(hud.isWallRunning || hud.isSliding) && !hud.inCar && (
            <span className="font-display text-xs font-bold text-white bg-slate-950/80 px-2.5 py-0.5 rounded">
              {hud.isWallRunning ? 'Duvar Koşusu · Zıpla' : 'Kayma'}
            </span>
          )}

          {!hud.inCar && hud.nearCar && (
            <button
              type="button"
              onClick={triggerCarToggle}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-orange-500/80 bg-slate-950/90 px-4 py-2 text-xs font-bold text-orange-300 shadow-lg hover:bg-orange-600 hover:text-white"
            >
              <Car className="h-4 w-4" />
              <span>Arabaya Bin (F)</span>
            </button>
          )}
        </div>
      </div>

      {/* Subtle Bottom Helper Banner on Desktop */}
      {!hud.pointerLocked && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 hidden md:flex items-center gap-3 rounded-lg border border-slate-800/80 bg-slate-950/85 px-4 py-2 text-xs text-slate-300 pointer-events-none whitespace-nowrap">
          {hud.inCar ? (
            <>
              <span>W/S: Gaz/Fren · A/D: Direksiyon · Shift/C: Nitro ({hud.nitroPct}%) · Boşluk: El Freni · F: Arabadan İn</span>
            </>
          ) : (
            <>
              <span>Etrafa bakmak için ekrana tıkla veya sürükle</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>W/A/S/D: Koş · Boşluk: Zıpla · Shift/C: Kay · F: Araba · T: Çatıya Dön</span>
            </>
          )}
        </div>
      )}

      {/* Touch Look Surface (Right upper half on mobile) */}
      <div
        className="fixed inset-y-20 right-0 left-1/2 z-0 md:hidden"
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) lastTouchRef.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchMove={(e) => {
          const t = e.touches[0];
          if (t && lastTouchRef.current) {
            touchInputRef.current.lookDeltaX += t.clientX - lastTouchRef.current.x;
            touchInputRef.current.lookDeltaY += t.clientY - lastTouchRef.current.y;
            lastTouchRef.current = { x: t.clientX, y: t.clientY };
          }
        }}
        onTouchEnd={() => {
          lastTouchRef.current = null;
        }}
      />

      {/* Mobile Touch D-Pad & Action Buttons */}
      <div className="fixed bottom-4 left-4 right-4 z-10 flex items-end justify-between pointer-events-none md:hidden">
        <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
          <div />
          <button
            type="button"
            onPointerDown={() => setTouchFlag('forward', true)}
            onPointerUp={() => setTouchFlag('forward', false)}
            onPointerLeave={() => setTouchFlag('forward', false)}
            onPointerCancel={() => setTouchFlag('forward', false)}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/85 text-white active:bg-orange-600"
            aria-label={hud.inCar ? 'Gaz' : 'İleri'}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <div />
          <button
            type="button"
            onPointerDown={() => setTouchFlag('left', true)}
            onPointerUp={() => setTouchFlag('left', false)}
            onPointerLeave={() => setTouchFlag('left', false)}
            onPointerCancel={() => setTouchFlag('left', false)}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/85 text-white active:bg-orange-600"
            aria-label="Sola"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchFlag('backward', true)}
            onPointerUp={() => setTouchFlag('backward', false)}
            onPointerLeave={() => setTouchFlag('backward', false)}
            onPointerCancel={() => setTouchFlag('backward', false)}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/85 text-white active:bg-orange-600"
            aria-label={hud.inCar ? 'Fren ve Geri' : 'Geri'}
          >
            <ArrowDown className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchFlag('right', true)}
            onPointerUp={() => setTouchFlag('right', false)}
            onPointerLeave={() => setTouchFlag('right', false)}
            onPointerCancel={() => setTouchFlag('right', false)}
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/85 text-white active:bg-orange-600"
            aria-label="Sağa"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            {hud.onStreetLevel && level.difficulty !== 'serbest' && (
              <button
                type="button"
                onClick={triggerWarpToRoof}
                className="flex h-10 px-3 items-center justify-center gap-1 rounded-xl border border-sky-500/70 bg-sky-950/90 text-xs font-bold text-sky-200 active:bg-sky-700"
              >
                <CornerUpLeft className="h-3.5 w-3.5" />
                <span>Çatı</span>
              </button>
            )}

            {(hud.inCar || hud.nearCar) && (
              <button
                type="button"
                onClick={triggerCarToggle}
                className="flex h-10 px-3.5 items-center justify-center gap-1.5 rounded-xl border border-orange-500/80 bg-slate-900/90 text-xs font-bold text-orange-300 active:bg-orange-600 active:text-white"
              >
                <Car className="h-4 w-4" />
                <span>{hud.inCar ? 'İn' : 'Bin'}</span>
              </button>
            )}
          </div>

          {hud.inCar ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={() => setTouchFlag('jumpHeld', true)}
                onPointerUp={() => setTouchFlag('jumpHeld', false)}
                onPointerLeave={() => setTouchFlag('jumpHeld', false)}
                onPointerCancel={() => setTouchFlag('jumpHeld', false)}
                className="flex h-14 px-4 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-xs font-bold text-white active:bg-rose-600"
              >
                Fren
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchFlag('nitro', true)}
                onPointerUp={() => setTouchFlag('nitro', false)}
                onPointerLeave={() => setTouchFlag('nitro', false)}
                onPointerCancel={() => setTouchFlag('nitro', false)}
                className="flex h-14 px-4 items-center justify-center gap-1 rounded-xl border border-sky-400/80 bg-sky-600/90 text-xs font-bold text-white active:bg-sky-500"
              >
                <Zap className="h-4 w-4" />
                <span>Nitro</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={() => setTouchFlag('slide', true)}
                onPointerUp={() => setTouchFlag('slide', false)}
                onPointerLeave={() => setTouchFlag('slide', false)}
                onPointerCancel={() => setTouchFlag('slide', false)}
                className="flex h-14 px-4 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-xs font-bold text-white active:bg-sky-600"
                aria-label="Kay"
              >
                Kay
              </button>
              <button
                type="button"
                onPointerDown={() => setTouchFlag('jumpHeld', true)}
                onPointerUp={() => setTouchFlag('jumpHeld', false)}
                onPointerLeave={() => setTouchFlag('jumpHeld', false)}
                onPointerCancel={() => setTouchFlag('jumpHeld', false)}
                className="flex h-14 px-5 items-center justify-center rounded-xl border border-orange-500/80 bg-orange-600/90 text-xs font-bold text-white active:bg-orange-500"
                aria-label="Zıpla"
              >
                Zıpla
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
