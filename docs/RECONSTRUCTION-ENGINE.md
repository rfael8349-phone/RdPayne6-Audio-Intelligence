# Full-Song Reconstruction Engine

## Product commitment

The primary Studio workflow is full-song reconstruction: take a rendered song (including AI-generated music), estimate its audible sources, align the results to the original timeline, and produce an editable, playable project. The deliverable is not merely a set of separated audio files.

The engine must support acoustic, electric, sampled, virtual, synthetic, hybrid, and currently-unidentified sounds. It must not force every sound into a conventional instrument label.

## Two input modes

### Audio Reconstruction

Input: a stereo or multichannel render such as WAV, FLAC, MP3, or AAC.

The system estimates source stems and musical events from the waveform. All inferred content must be marked as inferred, with uncertainty and provenance. A rendered mix does not contain enough information to guarantee recovery of the original MIDI, exact instrument patch, recording chain, or generator project.

### Source-Aware Reconstruction

Input may additionally include user-provided stems, MIDI, MusicXML, multitrack recordings, or compatible project data.

Use supplied source material as stronger evidence and, where possible, ground truth. Preserve links between source files and reconstructed tracks. Never imply that source-aware verification is available when only a stereo mix was supplied.

## Processing pipeline

1. **Intake and inspection** — validate format, duration, sample rate, channels, clipping, silence, and audio quality. Preserve the untouched original.
2. **Timeline analysis** — estimate tempo, beat grid, meter, downbeats, sections, and local tempo changes.
3. **Source separation** — produce candidate vocal, drums, bass, and accompaniment stems. Permit further subdivision where supported. Preserve an other/unknown stem rather than discarding ambiguous material.
4. **Source characterization** — estimate source family and timbre: acoustic, electric, sampled, virtual, synthetic, hybrid, or unknown. Instrument names are hypotheses, not facts.
5. **Specialist musical analysis** — run dedicated estimators for vocal pitch, polyphonic pitch, note onsets, chords, bass lines, drum events, melodic lines, lyrics where intelligible, and section boundaries.
6. **Alignment** — align every stem, note, event, measure, lyric segment, and notation object to the original timebase.
7. **Consensus and verification** — compare independent estimators, check musical and signal consistency, identify disagreements, and retain alternative hypotheses.
8. **Musical reconstruction** — create editable tracks and notation: MIDI where defensible, MusicXML/score, guitar and bass tablature, drum notation, chord charts, and structured section markers.
9. **Playability checks** — validate instrument range, tuning, string count, fret limits, and possible fingerings. Show alternate fingerings when several are valid.
10. **Review and correction** — let users solo, mute, loop, compare, edit, accept, reject, and re-run analysis on selected regions.
11. **Export and round-trip** — export separated audio and a complete project bundle; support MIDI, MusicXML, PDF, and tablature formats as each exporter becomes available.

## Reconstructed project

A project contains:
- Original audio reference and immutable source metadata.
- One aligned track per separated source or inferred musical role.
- Track type, source-family hypothesis, analysis provenance, and review state.
- Audio stem, where separation produced one.
- Musical events and notation objects, where supported.
- Tempo map, meter map, section markers, and timeline anchors.
- Alternative hypotheses and unresolved regions.
- User edits, accepted corrections, and analysis version history.
- Export manifest and references to any source-aware input files.

Track types include vocals, backing vocals, guitar, bass, drums/percussion, keyboards, orchestral/strings, sound design, synthesizer, other, and unknown. Tracks may be nested or split further when evidence supports it.

## Accuracy and honesty

- Never fabricate notes, lyrics, instrument identities, or source stems to fill gaps.
- Distinguish source-separated audio from a symbolic transcription inferred from that audio.
- Model confidence is not a calibrated probability unless calibration has been demonstrated for that task and dataset.
- Agreement between models is useful evidence but is not proof.
- Use explicit states: **source-verified**, **high-confidence estimate**, **needs review**, and **unresolved**.
- A numerical quality score must identify what was measured and against which reference; never display a universal "100% accurate" claim.
- When the source is ambiguous, preserve alternatives and show the affected time range.

## AI-generated music

Treat AI-generated songs as first-class input. Do not assume the generator's internal stems, MIDI, prompt, patch list, or arrangement metadata can be recovered from a rendered file. Analyze the audible output. If the user supplies original stems or MIDI, use them in Source-Aware Reconstruction.

Synthetic and impossible-to-play sounds remain valid tracks. The engine can describe their audible role and timbre without pretending they are a real guitar, piano, or physical instrument.

## Non-goals and limits

- Guaranteed exact recovery of every source from every arbitrary stereo mix.
- Guaranteed access to hidden generator data.
- Perfect separation where sources overlap heavily or share similar timbres.
- A single universal model for every instrument and genre.
- Automatic tablature with a uniquely correct fingering when multiple fingerings produce the same notes.

## Architecture boundaries

The engine is provider-neutral. Local and optional cloud processors implement common job contracts. Audio remains local unless the user explicitly authorizes cloud processing. Secrets and provider API keys must never be embedded in the client application.
