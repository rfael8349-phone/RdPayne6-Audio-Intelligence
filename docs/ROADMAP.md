# Roadmap

Status legend: **Planned** = not implemented; **Foundation** = structure exists but needs implementation/validation; **Done** = verified.

## Phase 0 — Product foundation
- [x] Create independent public repository.
- [x] Establish product brief, architecture, and decision log.
- [x] Define full-song reconstruction as the primary Studio objective.
- [x] Document Audio Reconstruction and Source-Aware Reconstruction modes.
- [x] Specify accuracy, validation, and editable project format.
- [ ] Establish responsive application shell.
- [ ] Implement versioned project and analysis schemas.
- [ ] Add automated checks.

## Phase 1 — Local-first studio foundation
- [ ] Audio file import with validation and metadata inspection.
- [ ] Playback, seek, loop, waveform, and timeline.
- [ ] Local project save/restore.
- [x] Initial local BPM, key hypotheses, and timestamped triad chord candidates with JSON export.
- [x] Initial beat grid, tempo-map estimates, meter hypotheses, and candidate structural sections (experimental DSP baseline; requires validation).\n- [ ] Downbeat/bar numbering, swing/subdivision detection, advanced chord recognition, and reliable verse/chorus/bridge classification.
- [ ] Manual correction, provenance, and review states.

## Phase 2 — Reconstruction and source separation
- [ ] Provider-neutral processing job contracts.
- [ ] Source separation for vocal, drums, bass, and accompaniment.
- [ ] Preserve other/unknown sources and source-family hypotheses.
- [ ] Align stems to the original audio timeline.
- [ ] Solo, mute, loop, compare, and export separated stems.
- [ ] Evaluate separation quality and source leakage.

## Phase 3 — Musical transcription
- [ ] Vocal pitch and lyric analysis where intelligible.
- [ ] Polyphonic note and onset estimation.
- [ ] Guitar and bass transcription with configurable tunings.
- [ ] Drum-event and keyboard/synth analysis.
- [ ] Chord, harmony, rhythm, and structure analysis.
- [ ] Alternative hypotheses and uncertainty review.
- [ ] MIDI, MusicXML, score, and tablature editing/export.

## Phase 4 — Complete editable reconstruction project
- [ ] Synchronized multip track arrangement and track controls.
- [ ] Linked audio, MIDI, notation, tablature, and section timeline.
- [ ] User correction history and analysis versioning.
- [ ] Native project bundle and round-trip tests.
- [ ] PDF score and supported tablature exports.

## Phase 5 — Learn foundation
- [ ] Chord and transition practice.
- [ ] Scale and fretboard practice.
- [ ] Interval and chord ear training.
- [ ] Tab playback and section loops.
- [ ] Local progress tracking.

## Phase 6 — Hybrid cloud and validation
- [ ] Consent and upload review flow.
- [ ] Provider-neutral job API.
- [ ] Source-separation and advanced transcription adapters.
- [ ] Job progress, cancellation, retry, and cost visibility.
- [ ] Reference corpus with stems/MIDI/score ground truth.
- [ ] Per-task evaluation metrics and regression tests.
- [ ] AI-generated and synthetic-music test coverage.

## Phase 7 — Ecosystem integration
- [ ] Documented MUSICtools project interchange.
- [ ] Export reviewed MIDI/stems to MUSICtools DAW.
- [ ] Share approved audio assets with MUSICtools Video.
- [ ] Add vihuela and guitarrón instrument profiles.

## Release gates
Do not mark a feature Done until it works on a supported iPhone browser and at least one desktop browser, handles invalid input gracefully, preserves user projects and corrections, documents privacy/cloud behavior, and passes its task-specific accuracy and regression tests.
