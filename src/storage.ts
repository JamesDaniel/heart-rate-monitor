import { APP_ID, debugLog } from "./config";

const FLUSH_BATCH_SIZE = 20;
const MIN_FREE_BYTES = 64 * 1024;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function getDailyFilename(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = pad2(date.getMonth() + 1);
  const dd = pad2(date.getDate());
  return `${APP_ID}.${yyyy}${mm}${dd}.csv`;
}

export function formatTime(date: Date): string {
  const hh = pad2(date.getHours());
  const min = pad2(date.getMinutes());
  const ss = pad2(date.getSeconds());
  return `${hh}:${min}:${ss}`;
}

export function hasStorageSpace(): boolean {
  return require("Storage").getFree(false) >= MIN_FREE_BYTES;
}

let activeFilename = "";
let activeFile: StorageFile | undefined;
let buffer: string[] = [];

function getFileForDate(date: Date): StorageFile {
  const filename = getDailyFilename(date);
  if (!activeFile || filename !== activeFilename) {
    activeFilename = filename;
    activeFile = require("Storage").open(filename, "a");
  }
  return activeFile;
}

/**
 * Flush any buffered heart-rate CSV lines to flash storage.
 * Returns false if storage is full or write fails.
 */
export function flushSamples(date?: Date): boolean {
  if (buffer.length === 0) return true;
  if (!hasStorageSpace()) {
    debugLog("storage full, dropping buffer");
    buffer = [];
    return false;
  }

  try {
    const file = date
      ? getFileForDate(date)
      : activeFile || require("Storage").open(activeFilename || getDailyFilename(new Date()), "a");
    const count = buffer.length;
    file.write(`${buffer.join("\n")}\n`);
    buffer = [];
    debugLog(`flushed ${count} samples to ${activeFilename}`);
    return true;
  } catch (e) {
    debugLog(`flush error: ${e}`);
    buffer = [];
    return false;
  }
}

/**
 * Flush pending samples and release file handles/buffers from RAM.
 */
export function closeLogger(): void {
  flushSamples();
  activeFile = undefined;
  activeFilename = "";
  buffer = [];
}

/**
 * Buffer a heart-rate reading and flush to flash in batches.
 * Returns false if storage is full.
 */
export function recordSample(bpm: number, confidence: number, now: Date): boolean {
  const nextFilename = getDailyFilename(now);

  // Flush previous day's buffer and advance activeFilename so subsequent samples buffer for the new day.
  if (!activeFilename) {
    activeFilename = nextFilename;
  } else if (nextFilename !== activeFilename) {
    if (buffer.length > 0) {
      if (!hasStorageSpace()) {
        debugLog("storage full, dropping buffer");
        buffer = [];
        return false;
      }
      try {
        const prevFile = activeFile || require("Storage").open(activeFilename, "a");
        prevFile.write(`${buffer.join("\n")}\n`);
      } catch (e) {
        debugLog(`flush error: ${e}`);
        buffer = [];
        return false;
      }
      buffer = [];
    }
    activeFilename = nextFilename;
    activeFile = undefined;
  }

  buffer.push(`${formatTime(now)},${bpm},${confidence}`);

  if (buffer.length >= FLUSH_BATCH_SIZE) {
    return flushSamples(now);
  }
  return true;
}
