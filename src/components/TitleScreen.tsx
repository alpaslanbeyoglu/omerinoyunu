import React, { useState } from 'react';
import { Volume2, VolumeX, Play, Star, Smartphone } from 'lucide-react';
import { MAP_LIST, MAPS } from '../data/levels';
import { Difficulty, MapId, RecordsMap } from '../types/game';
import { formatTime } from '../utils/storage';
import { PlayStoreGuideModal } from './PlayStoreGuideModal';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  selectedMapId: MapId;
  records: RecordsMap;
  muted: boolean;
  onSelectMap: (mapId: MapId) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

type FilterTab = 'all' | Difficulty;

const DIFFICULTY_ACCENT: Record<Difficulty, { ring: string; tag: string }> = {
  serbest: {
    ring: 'border-sky-400/85 bg-slate-900/95',
    tag: 'text-sky-400',
  },
  kolay: {
    ring: 'border-emerald-400/85 bg-slate-900/95',
    tag: 'text-emerald-400',
  },
  orta: {
    ring: 'border-amber-400/85 bg-slate-900/95',
    tag: 'text-amber-400',
  },
  zor: {
    ring: 'border-rose-400/85 bg-slate-900/95',
    tag: 'text-rose-400',
  },
};

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedMapId,
  records,
  muted,
  onSelectMap,
  onStart,
  onToggleMute,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [showPlayGuide, setShowPlayGuide] = useState(false);

  const activeMap = MAPS[selectedMapId];
  const visibleMaps =
    filter === 'all' ? MAP_LIST : MAP_LIST.filter((m) => m.difficulty === filter);

  const totalStars = MAP_LIST.reduce((acc, m) => acc + (records[m.id]?.stars ?? 0), 0);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-slate-950/65 p-4 sm:p-6 overflow-y-auto">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Çatı Parkuru 3D
        </span>

        <div className="hidden lg:flex items-center gap-3 text-xs text-slate-200">
          <span className="whitespace-nowrap">W/A/S/D: Koş &amp; Sür</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="whitespace-nowrap">F: Araba Bin/İn</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="whitespace-nowrap">Boşluk: Zıpla &amp; El Freni</span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="whitespace-nowrap">Shift/C: Kay &amp; Nitro</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />

          <button
            type="button"
            onClick={() => setShowPlayGuide(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-500"
          >
            <Smartphone className="h-3.5 w-3.5 text-orange-400" />
            <span className="hidden sm:inline">Android APK / Kurulum</span>
            <span className="sm:hidden">APK</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-500"
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4 text-orange-400" />}
            <span className="hidden sm:inline">{muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
          </button>
        </div>
      </header>

      {/* Main Map Selection Panel */}
      <main className="mx-auto my-auto flex w-full max-w-6xl flex-col gap-5 py-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs sm:text-sm font-medium text-orange-400">
              Birinci Şahıs 3D Parkur &amp; Sürüş · {MAP_LIST.length} Harita · {totalStars}/{MAP_LIST.length * 3} Yıldız
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              Haritanı Seç, Çatılarda Koş veya Arabayla Uç
            </h1>
          </div>

          {/* Difficulty Filter Segmented Control */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/90 p-1 self-start md:self-auto">
            {(
              [
                { id: 'all', label: 'Tümü (10)' },
                { id: 'serbest', label: 'Açık Şehir (1)' },
                { id: 'kolay', label: 'Kolay (3)' },
                { id: 'orta', label: 'Orta (3)' },
                { id: 'zor', label: 'Zor (3)' },
              ] as { id: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Maps Grid */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleMaps.map((mapItem) => {
            const rec = records[mapItem.id];
            const isSelected = selectedMapId === mapItem.id;
            const style = DIFFICULTY_ACCENT[mapItem.difficulty];

            return (
              <button
                key={mapItem.id}
                type="button"
                onClick={() => onSelectMap(mapItem.id)}
                aria-pressed={isSelected}
                className={`group relative flex flex-col justify-between rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-orange-500 ${
                  isSelected
                    ? `${style.ring} shadow-lg shadow-black/40 -translate-y-0.5`
                    : 'border-slate-800/90 bg-slate-900/75 hover:border-slate-700 hover:bg-slate-900/90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`font-semibold ${style.tag} whitespace-nowrap`}>
                        {mapItem.difficultyLabel}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400 truncate">{mapItem.environmentTag}</span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0" aria-label={`${rec.stars} yıldız`}>
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= rec.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <h2 className="mt-1.5 font-display text-lg font-bold text-white">
                    {mapItem.name}
                  </h2>

                  <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
                    {mapItem.description}
                  </p>
                </div>

                <div className="mt-3.5 pt-2.5 border-t border-slate-800/90 flex items-center justify-between text-xs text-slate-400">
                  <span>{mapItem.orderLabel} · Hedef {mapItem.parTime}sn</span>
                  <span className="font-mono-tabular text-slate-200">
                    {rec.bestTime !== null ? formatTime(rec.bestTime) : '--:--.--'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Map Action Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-xl border border-slate-800/90 bg-slate-900/90 p-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-300">
            <span className="font-semibold text-white">
              {activeMap.orderLabel}: {activeMap.name}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{activeMap.difficultyLabel} · {activeMap.environmentTag}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-tabular">
              En Yüksek Skor: {records[selectedMapId].bestScore}
            </span>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-orange-600 px-6 py-3 font-display text-base font-bold text-white transition-colors hover:bg-orange-500 active:translate-y-px whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-orange-300"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Haritayı Başlat</span>
          </button>
        </div>
      </main>

      {/* Quiet Controls Footer */}
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
        <span>Fare ile bak · W/A/S/D hareket · Boşluk zıpla · Shift/C kay &amp; nitro · F araba bin/in · T çatıya dön</span>
        <span>Android PWA &amp; Capacitor APK Hazır</span>
      </footer>

      {showPlayGuide && (
        <PlayStoreGuideModal onClose={() => setShowPlayGuide(false)} />
      )}
    </div>
  );
};
