# Boku no Hoshi — Nintendo 3DS port

This directory contains the native Nintendo 3DS application. It is developed alongside the existing browser game in `games/bokunohoshi/`.

## Target hardware

The minimum target is the **original Nintendo 3DS / 3DS XL**. The design uses the standard 3DS dual-screen dimensions and does not require New Nintendo 3DS-only features.

## Current milestone

The first native milestone is a small dual-screen input prototype:

- Top screen: Boku no Hoshi title and status.
- Bottom screen: four gameplay lanes.
- Physical controls: A, B, X and Y map to lanes 1–4.
- Touch controls: the bottom touchscreen maps its four horizontal regions to the same lanes.
- The prototype displays held input so the hybrid input path can be tested.

This is a hardware/input foundation, not the finished game. Audio playback, chart loading, note rendering, scoring, transitions, saves and online services are later milestones.

## Build requirements

Install devkitPro with the 3DS development group, including devkitARM and libctru. Then open a devkitPro MSYS2 terminal and run:

```sh
cd ports/3ds
make
```

The build produces `boku-no-hoshi.3dsx` and `boku-no-hoshi.smdh` in the build output directory. A CIA build and installation metadata will be added after the prototype is stable.

## Shared chart data

The browser game remains the source of truth for chart authoring. Its JSON chart format is documented in [CHART_FORMAT.md](CHART_FORMAT.md). The native port will load the same chart files from its RomFS package; it will not require Supabase or an internet connection to play.

## Controls

| Input | Lane |
|---|---:|
| A | 1 |
| B | 2 |
| X | 3 |
| Y | 4 |
| Touch: left quarter | 1 |
| Touch: second quarter | 2 |
| Touch: third quarter | 3 |
| Touch: right quarter | 4 |

For hold notes, a lane is considered held while its corresponding physical button or touchscreen contact remains active. The final judgement rules will be shared conceptually with the browser edition and validated against the same chart timings.
