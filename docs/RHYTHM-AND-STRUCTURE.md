# Rhythm & Structure Engine — Prototype 0.1

## Implemented local DSP baseline

The browser analyzes the decoded audio buffer locally; this module does not upload the recording.

- **Pulse grid:** a 10 ms RMS envelope, positive energy-change/onset emphasis, autocorrelation tempo candidates, phase search and local peak refinement.
- **Global tempo:** estimated BPM plus the leading autocorrelation candidates.
- **Meter hypothesis:** compares beat-accent patterns for 2/4, 3/4, 4/4 and 6/8. This is intentionally a hypothesis; compound and simple meters can be confused.
- **Tempo map:** overlapping 8-second windows stepped every 4 seconds, with BPM estimates and differences from the global tempo.
- **Structure segmentation:** two-second energy/brightness descriptors and novelty peaks produce candidate boundaries. Labels report intro/outro, repeated pattern, high-energy or contrast section; they do not assert verse/chorus/bridge.
- **Project export:** the project JSON can include tempo, meter hypothesis, beat timestamps, local tempo estimates and candidate section boundaries. A separate JSON report is also available.

## Important limitations

This is an experimental DSP baseline, not a trained beat tracker or music-structure model. Beat phase can drift on syncopated music, rubato, half-time/double-time grooves, swing, free time and dense percussion. Meter inference from accent strength is weak evidence, especially for 3/4 versus 6/8. Tempo-map windows can be unstable when the passage is short or the rhythm changes abruptly.

The current section detector uses coarse energy and spectral-brightness descriptors. It does not yet compare harmonic fingerprints, lyrics, motifs, instrumentation or repeated full-length patterns. Therefore it cannot reliably name verse, chorus, bridge, pre-chorus or solo. Its boundaries and labels must be reviewed.

No calibrated probability or guaranteed accuracy is claimed.

## Next stages

1. Validate against reference songs with known beat grids, meter and tempo maps.
2. Add swing/subdivision estimation, downbeat tracking and bar numbering.
3. Improve structural segmentation with chroma/self-similarity matrices and repeated-section matching.
4. Add editable boundary/beat corrections and confidence calibration.
5. Link reviewed beat/bar/section positions to separated stems.
6. Transcribe instrument-specific onsets and pitches, then generate MIDI, MusicXML, score and TAB from reviewed events.
