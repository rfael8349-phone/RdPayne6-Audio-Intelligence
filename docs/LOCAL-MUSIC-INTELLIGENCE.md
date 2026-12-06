# Local Music Intelligence — Prototype 0.1

## Implemented in the browser

The first Music Intelligence pass runs against the decoded audio buffer already held by the browser. It does not upload the song.

- **Tempo estimate:** builds a short-time RMS envelope, derives positive energy changes, and searches autocorrelation lags over a practical tempo range.
- **Key hypothesis:** computes windowed FFT spectra, maps spectral energy to pitch classes, and compares the aggregate chroma profile with rotated major/minor tonal profiles.
- **Chord candidates:** groups spectral frames into short regions and compares pitch-class energy with major, minor, and diminished triad templates.
- **Project integration:** exports BPM, key, chord labels, timestamps, range, and engine provenance in the project JSON.
- **Analysis report:** exports a separate JSON report.

## Scope behavior

When both A and B markers are set and B is after A, the analyzer processes that region. Otherwise it analyzes the full decoded song.

## Important limitations

This is a deterministic DSP baseline, not a trained polyphonic transcription model. It does not yet identify:
- meter or tempo changes;
- slash chords, inversions, seventh/extended chords, suspensions, or voicings;
- exact note onsets, note lengths, melody, bass line, or instrument-specific parts;
- song sections or arrangement changes.

Dense mixes, distortion, reverberation, tuning deviations, percussion transients, and overlapping harmonics can distort chroma and tempo estimates. Chord labels are candidates, not verified ground truth. The displayed similarity value is an internal comparison score and is not a calibrated probability.

## Next engineering stages

1. Validate tempo/key/chord outputs against known MIDI and stem references.
2. Add multiple chord hypotheses and confidence calibration.
3. Add beat/downbeat and meter estimation.
4. Add note/onset transcription on separated stems, not just the full mix.
5. Add melody and bass transcription, then drum events.
6. Generate MIDI/MusicXML and instrument-aware tablature only from reviewed events.
7. Add user correction controls and retain model output separately from accepted edits.
