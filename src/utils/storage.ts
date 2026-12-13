import { MAP_IDS } from '../data/levels';
import { BestRecord, MapId, RecordsMap } from '../types/game';

const STORAGE_KEY = 'cati_parkuru_maps_v2';

const DEFAULT_RECORD: BestRecord = {
  bestTime: null,
  bestScore: 0,
  stars: 0,
  completions: 0,
};

function createEmptyRecords(): RecordsMap {
  const out = {} as RecordsMap;
  for (const id of MAP_IDS) {
    out[id] = { ...DEFAULT_RECORD };
  }
  return out;
}

export function loadRecords(): RecordsMap {
  const base = createEmptyRecords();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<RecordsMap>;
    for (const id of MAP_IDS) {
      if (parsed[id]) {
        base[id] = { ...DEFAULT_RECORD, ...parsed[id] };
      }
    }
    return base;
  } catch {
    return base;
  }
}

export function saveRunRecord(
  mapId: MapId,
  time: number,
  score: number,
  stars: number
): { records: RecordsMap; isNewBestTime: boolean; isNewBestScore: boolean } {
  const records = loadRecords();
  const prev = records[mapId];

  const isNewBestTime = prev.bestTime === null || time < prev.bestTime;
  const isNewBestScore = score > prev.bestScore;

  records[mapId] = {
    bestTime: isNewBestTime ? time : prev.bestTime,
    bestScore: isNewBestScore ? score : prev.bestScore,
    stars: Math.max(prev.stars, stars),
    completions: prev.completions + 1,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore storage errors
  }

  return { records, isNewBestTime, isNewBestScore };
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}
