export const APP_ID = "hrmon";
export const SETTINGS_FILE = `${APP_ID}.json`;
export const SAMPLE_INTERVALS = [1, 10, 20, 30, 60] as const;

export interface Settings {
  enabled: boolean;
  minConfidence: number;
  sampleIntervalSec: number;
  debugLog: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  minConfidence: 50,
  sampleIntervalSec: 1,
  debugLog: false,
};

let debugEnabled = false;

export function setDebugLog(enabled: boolean): void {
  debugEnabled = enabled;
}

export function debugLog(msg: string): void {
  if (debugEnabled) {
    console.log(`[${APP_ID}] ${msg}`);
  }
}

export function loadSettings(): Settings {
  const saved = require("Storage").readJSON(SETTINGS_FILE, true) as Partial<Settings> | undefined;
  return Object.assign({}, DEFAULT_SETTINGS, saved || {});
}

export function saveSettings(settings: Settings): void {
  require("Storage").writeJSON(SETTINGS_FILE, settings);
}
