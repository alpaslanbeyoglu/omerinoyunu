import React from 'react';
import { ArrowRight, Play, RotateCcw, SlidersHorizontal, Star } from 'lucide-react';
import { MAP_IDS, MAPS } from '../data/levels';
import { MapId, RunResult } from '../types/game';
import { formatTime } from '../utils/storage';

interface PauseModalProps {
  mapId: MapId;
  onResume: () => void;
  onRestart: () => void;
  onChangeMap: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  mapId,
  onResume,
  onRestart,
  onChangeMap,
}) => {
  const level = MAPS[mapId];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <p className="text-xs font-semibold text-orange-400">
          {level.difficultyLabel} · {level.name}
        </p>
        <h2 id="pause-title" className="mt-1 font-display text-2xl font-bold text-white">
          Oyun Duraklatıldı
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          Kaldığın yerden devam edebilir, haritayı sıfırlayabilir veya başka bir harita seçebilirsin.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-500 whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Devam Et</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Baştan Başla</span>
          </button>

          <button
            type="button"
            onClick={onChangeMap}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 px-5 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/60 hover:text-white whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Harita Seçimine Dön</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  result: RunResult;
  onPlayAgain: () => void;
  onChangeMap: () => void;
  onNextMap: (next: MapId) => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  result,
  onPlayAgain,
  onChangeMap,
  onNextMap,
}) => {
  const level = MAPS[result.mapId];
  const currentIdx = MAP_IDS.indexOf(result.mapId);
  const nextMapId =
    currentIdx >= 0 && currentIdx < MAP_IDS.length - 1 ? MAP_IDS[currentIdx + 1] : null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-emerald-400">
              {level.difficultyLabel} · {level.name}
            </p>
            <h2 id="victory-title" className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
              Parkur Tamamlandı!
            </h2>
          </div>

          <div className="flex items-center gap-1" aria-label={`${result.stars} yıldız kazanıldı`}>
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-6 w-6 ${
                  s <= result.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Süre</span>
            <span className="mt-1 block font-mono-tabular text-base font-bold text-white">
              {formatTime(result.elapsedTime)}
            </span>
            {result.isNewBestTime && (
              <span className="mt-0.5 block text-[11px] font-semibold text-emerald-400">
                Yeni Rekor
              </span>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Skor</span>
            <span className="mt-1 block font-mono-tabular text-base font-bold text-white">
              {result.score}
            </span>
            {result.isNewBestScore && (
              <span className="mt-0.5 block text-[11px] font-semibold text-orange-400">
                En Yüksek
              </span>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Yıldızlar</span>
            <span className="mt-1 block font-mono-tabular text-base font-bold text-amber-300">
              {result.collectedCount}/{result.totalCollectibles}
            </span>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Deneme</span>
            <span className="mt-1 block font-mono-tabular text-base font-bold text-slate-100">
              {result.attempts}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          {nextMapId && (
            <button
              type="button"
              onClick={() => onNextMap(nextMapId)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-500 whitespace-nowrap"
            >
              <span>Sonraki: {MAPS[nextMapId].name}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onPlayAgain}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold transition-colors whitespace-nowrap ${
              nextMapId
                ? 'border border-slate-700 bg-slate-800 text-white hover:bg-slate-700'
                : 'flex-1 bg-orange-600 text-white hover:bg-orange-500'
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Tekrar Oyna</span>
          </button>

          <button
            type="button"
            onClick={onChangeMap}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-800 px-4 py-3 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Haritalar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
