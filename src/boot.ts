import { APP_ID, debugLog, loadSettings, setDebugLog, Settings } from "./config";
import { closeLogger, hasStorageSpace, recordSample } from "./storage";

type BangleEvents = typeof Bangle & {
  removeListener: (event: string, fn: (...args: never[]) => void) => void;
};

let currentSettings: Settings;
let isListening = false;
let lastRecordedSec = -1;

function onHRM(hrm: { bpm?: number; confidence?: number } | undefined): void {
  try {
    if (!hrm || !(hrm.bpm! > 0) || !(hrm.confidence! >= currentSettings.minConfidence)) {
      return;
    }

    const now = new Date();
    const nowSec = Math.floor(now.getTime() / 1000);

    // Enforce sample interval and prevent duplicate/out-of-order timestamps if clock syncs backward.
    if (lastRecordedSec >= 0 && nowSec < lastRecordedSec + currentSettings.sampleIntervalSec) {
      return;
    }

    lastRecordedSec = nowSec;
    debugLog(`sample bpm=${hrm.bpm} conf=${hrm.confidence}`);
    if (!recordSample(hrm.bpm!, hrm.confidence!, now)) {
      debugLog("stopping due to low storage");
      stop();
    }
  } catch (e) {
    // Keep background HRM listener resilient against unexpected payloads/errors.
    debugLog(`onHRM error: ${e}`);
  }
}

function start(): void {
  if (!hasStorageSpace()) {
    debugLog("cannot start: storage below reserve");
    stop();
    return;
  }
  if (!isListening) {
    Bangle.setHRMPower(1, APP_ID);
    Bangle.on("HRM", onHRM as (hrm: { bpm: number; confidence: number; raw: Uint8Array }) => void);
    isListening = true;
    debugLog("started");
  }
}

function stop(): void {
  if (isListening) {
    (Bangle as BangleEvents).removeListener("HRM", onHRM);
    Bangle.setHRMPower(0, APP_ID);
    isListening = false;
    debugLog("stopped");
  }
  closeLogger();
}

function applySettings(): void {
  currentSettings = loadSettings();
  setDebugLog(!!currentSettings.debugLog);
  if (currentSettings.enabled) {
    start();
  } else {
    stop();
  }
}

function teardown(): void {
  stop();
  (Bangle as BangleEvents).removeListener("hrmon:reload", applySettings);
  (E as unknown as { removeListener: (e: string, fn: () => void) => void }).removeListener(
    "kill",
    teardown,
  );
}

function init(): void {
  // If hrmon.boot.js is re-evaluated (e.g. from Web IDE), clean up the previous instance first.
  // Wrap in try/catch because bootupdate.js rewrites .boot0 without resetting RAM, which can
  // invalidate flash-mapped function code from the old .boot0.
  const prev = (global as unknown as { __hrmonTeardown?: () => void }).__hrmonTeardown;
  if (typeof prev === "function") {
    try {
      prev();
    } catch (_e) {
      // Ignore stale flash-mapped teardown from a replaced .boot0
    }
  }
  (global as unknown as { __hrmonTeardown?: () => void }).__hrmonTeardown = teardown;

  applySettings();
  Bangle.on("hrmon:reload" as "HRM", applySettings);
  E.on("kill", teardown);
}

init();
