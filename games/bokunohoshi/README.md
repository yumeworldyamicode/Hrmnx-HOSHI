# boku no hoshi

A browser-based four-lane HOSHI rhythm game and chart authoring tool.

## Run locally

Open `index.html` in a modern browser, or serve this directory with any static HTTP server. No build step or framework is required.

## Chart maker

1. Open **Chart maker** and import an audio file you have permission to use.
2. Set BPM, offset, difficulty and grid subdivision.
3. Choose Tap, Hold, Flick, directional Flick or Select.
4. Click a lane in the timeline to place a note. Select and drag notes to reposition them; use the selected-note fields for precise timing and hold duration.
5. Export the chart JSON. The exported format is loaded directly by the game engine.

Supported difficulties: Easy, Normal, Hard, Expert and Master.

## Chart format

Each note has a zero-based `lane` (0–3), a `time` in seconds from the start of the audio, a `type` (`tap`, `hold`, `flick`, `left` or `right`) and optional `duration` in seconds for holds. Chart-level `bpm` and `offset` are retained in the JSON so the editor can snap notes consistently.

## Music

The HOSHI recording is not bundled because the song is unreleased. Import a local audio file for chart authoring and testing. The official OCO-distributed recording can be connected when it is available.

## Current prototype scope

The editor supports audio import, waveform preview, BPM/offset, beat subdivisions, four-lane placement, note selection/movement/deletion, difficulty selection and JSON import/export. Gameplay is a timing prototype and can be expanded with production scoring, hold/flick judgement, effects and official song delivery.
