# Heart Rate Monitor (`hrmon`)

A background heart rate monitoring app for the **Bangle.js 2** smartwatch.

## What It Does

- **Runs in the background:** Starts automatically on boot with no launcher icon or foreground UI.
- **Records heart rate readings:** Logs `HH:MM:SS,bpm,confidence` entries into daily CSV files (`hrmon.YYYYMMDD.csv`) in watch storage.
- **Configurable via Watch Settings:** Adds a menu under **Settings → Apps → Heart Rate Monitor** with:
  - **Enabled:** Turn background recording on or off immediately.
  - **Sample Interval:** Choose between `1s` (default), `10s`, `20s`, `30s`, and `60s`.
  - **Min Confidence:** Filter out readings below a confidence threshold (`0%`–`100%`, default `50%`).
  - **Debug Log:** Print `[hrmon]` diagnostic logs to the console (`Off` by default).
- **Prevents duplicate timestamps:** Avoids duplicate or out-of-order entries, including after backward clock syncs.
- **Storage-full protection:** Automatically stops recording if available flash storage drops below 64 KB.

## Installation (Espruino Web IDE)

1. Build the distributable files:
   ```bash
   npm run check
   ```
2. Upload the contents of `dist/` to your Bangle.js 2 Storage using the Espruino Web IDE:
   - `hrmon.info`
   - `hrmon.boot.js`
   - `hrmon.settings.js`
3. After copying `hrmon.boot.js` (or updating it), run these commands in the Espruino Web IDE left-hand console to rebuild `.boot0` and reload cleanly:
   ```javascript
   load("bootupdate.js")
   load()
   ```

## Reading & Managing Data

Data is stored as a headerless CSV `StorageFile` (`hrmon.YYYYMMDD.csv`, shown with a `\1` suffix in raw `Storage.list()`).

### CSV Columns

| Column | Format / Range | Description |
|---|---|---|
| 1. `time` | `HH:MM:SS` | Local watch time (date is in the filename `YYYYMMDD`) |
| 2. `bpm` | Integer (`> 0`) | Heart rate in beats per minute |
| 3. `confidence` | Integer (`0`–`100`) | Sensor confidence percentage |

In the Espruino Web IDE console:

```javascript
// Check file size and tail the last 10 lines
var f = require("Storage").open("hrmon.YYYYMMDD.csv", "r"), l, lines = [];
f.getLength();
while ((l = f.readLine()) !== undefined) { lines.push(l); if (lines.length > 10) lines.shift(); }
print(lines.join(""));

// Erase a day's log file
require("Storage").open("hrmon.YYYYMMDD.csv", "r").erase();
```

## TODO

- [ ] Implement sensor duty cycling to extend 24/7 battery life.
