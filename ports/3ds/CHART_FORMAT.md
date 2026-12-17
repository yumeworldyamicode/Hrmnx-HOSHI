# Shared chart format

The browser edition currently stores charts as JSON using `format: "boku-no-hoshi-chart"` and `version: 1`. The 3DS port will consume this format rather than maintaining a separate chart authoring format.

## Root fields

| Field | Type | Meaning |
|---|---|---|
| `format` | string | Must be `boku-no-hoshi-chart` |
| `version` | integer | Current version is 1 |
| `song` | object | Song title, artist and optional OCO track identifier |
| `difficulty` | string | `easy`, `medium` or `hard` |
| `bpm` | number | Chart BPM |
| `offset` | number | Audio/chart offset in milliseconds |
| `lanes` | integer | Currently 4 |
| `audio.duration` | number | Track duration in seconds |
| `notes` | array | Notes ordered by their start time |

## Note fields

Every note has:

- `lane`: integer from 0 to 3.
- `time`: start time in seconds.
- `type`: `tap`, `hold`, `flick`, `left` or `right`.

A `hold` note additionally has:

- `duration`: positive length in seconds.

Example:

```json
{
  "format": "boku-no-hoshi-chart",
  "version": 1,
  "song": { "title": "HOSHI", "artist": "HOSHI" },
  "difficulty": "easy",
  "bpm": 120,
  "offset": 115,
  "lanes": 4,
  "audio": { "duration": 236 },
  "notes": [
    { "lane": 0, "time": 1.0, "type": "tap" },
    { "lane": 2, "time": 2.0, "type": "hold", "duration": 1.5 }
  ]
}
```

## Timing rules

- Note times and hold durations are expressed in seconds.
- The chart offset is expressed in milliseconds.
- Runtime judgement must use the audio playback clock (or a monotonic clock synchronized to it), never accumulated frame counts.
- Rendering frame rate must not alter note judgement.
- Hold notes remain active from `time` through `time + duration`.
- A hold is judged from its initial press, continued input and release near its endpoint.

## Compatibility

Version 1 charts remain valid for both browser and native versions. Future incompatible changes must increment `version` and include an explicit migration or compatibility path. The native parser must reject unsupported versions and malformed lane, time, type or duration values instead of silently interpreting them.
