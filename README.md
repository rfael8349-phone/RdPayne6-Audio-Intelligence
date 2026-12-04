# RdPayne6 Audio Intelligence

An independent music-analysis and learning application in the MUSICtools ecosystem.

## Product vision
Audio Intelligence helps musicians understand, transcribe, study, and practice music from audio recordings. It is independent and exchanges projects and assets with MUSICtools DAW and MUSICtools Video without depending on either.

## Product areas
- **Studio:** import and inspect audio, waveform, tempo, key, chords, notes, instrument analysis, transcription, tablature editing, and export.
- **Learn:** turn reviewed musical material into guided practice for chords, scales, intervals, ear training, reading, and instrument-specific exercises.
- **Projects:** preserve source references, analysis versions, user corrections, practice progress, and export history.

## Hybrid processing
- Local-first for playback, waveform generation, project editing, basic analysis, and learning exercises.
- Optional cloud jobs for compute-heavy source separation and advanced transcription.
- No audio upload without an explicit user action and clear explanation.
- Provider-neutral job interfaces avoid dependence on one cloud vendor.

## First release
1. Responsive shell for mobile portrait, landscape, and desktop.
2. Audio import and local playback.
3. Project metadata and local persistence foundation.
4. Analysis contracts for tempo, key, chords, and pitch.
5. Learn mode with practice sessions and progress model.
6. Export contracts for MIDI, MusicXML, PDF, and tablature as capabilities are implemented.

## Accuracy principle
Analysis is an estimate, not ground truth. Machine-generated events should carry provenance, confidence when available, alternatives, and review status. Uncertain detections must never silently become supposedly exact tablature.

## Status
This repository begins with product documentation and a UI foundation. Audio algorithms, cloud providers, authentication, synchronization, and production exports are not yet implemented.

See [Architecture](docs/ARCHITECTURE.md), [Product brief](docs/PRODUCT-BRIEF.md), [Learn mode](docs/LEARN-MODE.md), and [Roadmap](docs/ROADMAP.md).
