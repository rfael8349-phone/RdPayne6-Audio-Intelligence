# Accuracy and Validation

## Principle

"Maximum possible accuracy" is an engineering target measured per task, not a promise of perfect results for every song. A single confidence number cannot represent source separation, pitch detection, chord recognition, timing, lyrics, and tablature equally.

## Evidence classes

- **Source-verified** — compared with supplied original stems, MIDI, score, or another trustworthy reference.
- **High-confidence estimate** — independent estimators and consistency checks agree, but no original ground truth was supplied.
- **Needs review** — estimators disagree, signal quality is poor, or multiple explanations remain plausible.
- **Unresolved** — no defensible result; retain the audio region and do not invent a transcription.

Confidence values must identify the model, version, task, and calibration status. Do not compare raw confidence values from different models as though they shared a scale.

## Independent validation

Use more than one specialized estimator where practical. Compare:
- Stem reconstruction against the original mixture and detect leakage.
- Pitch and onset estimates across independent models.
- Chord labels against simultaneous note evidence and harmonic context.
- Beat grid and tempo against transient timing.
- Bass and melody lines against their separated stems and the full mix.
- Tablature against the target instrument's tuning, range, string count, fret range, and playable transitions.
- Section boundaries against repeated musical patterns and arrangement changes.

Model agreement alone is not ground truth. Use reference datasets and source-aware inputs to calibrate performance.

## Evaluation dataset

Build a legally usable corpus containing:
- Licensed, public-domain, or user-owned multitrack recordings with stems and MIDI/score references.
- Synthetic and AI-generated tracks where ground-truth stems or MIDI are available.
- Diverse genres, tempos, meters, tunings, production styles, and recording qualities.
- Difficult mixtures: doubled instruments, distortion, reverberation, dense arrangements, overlapping pitches, and unusual sound design.

Track metrics independently:
- Source separation: SDR/SI-SDR and source leakage.
- Pitch/note transcription: precision, recall, F1, octave error, and onset timing error.
- Chords: segment-level and frame-level accuracy.
- Rhythm: BPM error, beat/downbeat accuracy, and meter accuracy.
- Structure: boundary tolerance and section-label accuracy.
- Lyrics: word error rate where a reference transcript exists.
- Tablature: note correctness, fingering validity, and playability.
- Project alignment: timing drift between audio stems, events, and notation.

Report results by task, genre, source type, and input quality. Do not hide difficult subsets inside one average.

## Human review loop

Every inferred event can be accepted, edited, rejected, or left unresolved. Corrections are stored with provenance and must not silently overwrite the original model output. Users can loop a region, solo a stem, compare the reconstructed mix, and rerun selected analysis.

## Quality gates

A feature is not described as production-ready until it has:
1. A documented evaluation set and reference method.
2. Repeatable metrics and regression tests.
3. Known failure cases and user-facing uncertainty states.
4. Alignment and export tests.
5. A clear distinction between source-verified and inferred output.
