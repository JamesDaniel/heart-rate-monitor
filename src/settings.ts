import { loadSettings, SAMPLE_INTERVALS, saveSettings, Settings } from "./config";

function updateAndNotify(settings: Settings): void {
  saveSettings(settings);
  (Bangle as unknown as { emit: (event: string) => void }).emit("hrmon:reload");
}

export default function (back: () => void): void {
  const settings = loadSettings();
  const currentIdx = SAMPLE_INTERVALS.indexOf(
    settings.sampleIntervalSec as (typeof SAMPLE_INTERVALS)[number],
  );

  E.showMenu({
    "": { title: "HR Monitor" },
    "< Back": () => back(),
    Enabled: {
      value: !!settings.enabled,
      onchange: (v: boolean) => {
        settings.enabled = v;
        updateAndNotify(settings);
      },
    },
    "Sample Interval": {
      value: currentIdx >= 0 ? currentIdx : 0,
      min: 0,
      max: SAMPLE_INTERVALS.length - 1,
      format: (i: number) => `${SAMPLE_INTERVALS[i]}s`,
      onchange: (i: number) => {
        settings.sampleIntervalSec = SAMPLE_INTERVALS[i];
        updateAndNotify(settings);
      },
    },
    "Min Confidence": {
      value: settings.minConfidence,
      min: 0,
      max: 100,
      step: 10,
      format: (v: number) => `${v}%`,
      onchange: (v: number) => {
        settings.minConfidence = v;
        updateAndNotify(settings);
      },
    },
    "Debug Log": {
      value: !!settings.debugLog,
      onchange: (v: boolean) => {
        settings.debugLog = v;
        updateAndNotify(settings);
      },
    },
  });
}
