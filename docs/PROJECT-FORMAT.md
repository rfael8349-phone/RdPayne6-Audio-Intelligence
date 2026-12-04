# Editable Reconstruction Project

## Goal

Represent a reconstructed song as a synchronized, editable multip track project that can be reopened without losing the relationship between the original recording, separated audio, musical notation, and user corrections.

## Core entities

- **Project** — identity, title, source references, duration, sample rate, timeline, analysis runs, and export history.
- **SourceAsset** — original audio, supplied stems, MIDI, MusicXML, or other user-provided references. Store hashes and metadata.
- **Track** — stable ID, display name, role, source-family hypothesis, channel layout, mute/solo/volume/pan state, and review status.
- **StemAsset** — separated audio linked to its parent source and analysis run.
- **MusicalEvent** — timestamp or beat position, duration, pitch or drum event, velocity/intensity where available, and provenance.
- **Notation** — score, tablature, chord symbols, lyrics, and measure mapping.
- **TempoMap / MeterMap** — time-varying tempo and meter markers.
- **SectionMarker** — intro, verse, chorus, bridge, outro, instrumental, or unknown region.
- **AnalysisRun** — engine/provider, model and version, parameters, date, outputs, errors, and validation status.
- **Hypothesis** — candidate note, chord, source identity, or event with alternatives and uncertainty.
- **UserCorrection** — accepted, edited, or rejected result linked to the original hypothesis.

## Synchronization rules

- Use one canonical project timeline and retain sample-accurate source offsets where possible.
- All stems begin at their original offsets; do not trim leading silence without recording the offset.
- MIDI, score, tablature, lyrics, and section markers must map to the same timeline.
- Tempo changes must not invalidate absolute audio alignment.
- Edits to one representation should not silently rewrite another; use explicit linked-edit operations and preserve history.

## Export targets

Planned targets, implemented incrementally:
- WAV/FLAC/MP3 stems as supported by licensing and encoder availability.
- MIDI for defensible symbolic events.
- MusicXML for notation interchange.
- PDF for printable scores.
- Guitar/bass tablature in supported interchange formats and readable PDF.
- A native project bundle containing metadata, references, editable events, and analysis provenance.

Export availability must reflect actual implemented capabilities. Never advertise an export format as supported before round-trip tests pass.
