# Architecture

## High-level design
1. **Presentation:** responsive Studio and Learn experiences.
2. **Application core:** project lifecycle, task queue, analysis orchestration, permissions, and user corrections.
3. **Local engines:** playback, waveform, lightweight signal analysis, and deterministic learning exercises.
4. **Cloud adapters:** optional remote source separation and advanced transcription jobs.
5. **Storage and interchange:** local project persistence plus documented formats.

## Hybrid processing policy

### Local by default
- Audio preview and transport.
- Waveform generation.
- Project metadata and user edits.
- Learning exercises and progress.
- Lightweight analysis where performance and quality are acceptable.

### Optional cloud
- Source separation.
- Compute-heavy polyphonic transcription.
- Advanced model inference.

A cloud task requires a deliberate user action. Before upload, show selected files, purpose, provider, estimated cost if known, and retention/privacy information. Never embed provider secrets in browser code.

## Provider-neutral job contract
Suggested states: queued, uploading, processing, completed, failed, cancelled.

Every job has an ID, project ID, task type, creation time, status, progress when available, and a safe error summary. Provider-specific payloads remain inside adapters.

## Analysis result model
Every generated event should support:
- stable event ID
- start and end time in seconds
- event type (note, chord, beat, section, instrument)
- normalized musical value
- confidence from 0 to 1 when available
- source engine and engine version
- review state (unreviewed, accepted, edited, rejected)
- optional alternatives and explanatory metadata

Confidence values from different models are not automatically comparable. The UI labels them as engine estimates.

## Project model
A project stores schema version, project ID and title, source asset references, analysis runs and engine versions, editable musical events, instrument configuration and tuning, user corrections, Learn exercises and progress references, and export history.

Original audio should not be duplicated unnecessarily. Use references to managed local assets and explicit cloud-upload copies only when authorized.

## Storage
### Initial browser prototype
- IndexedDB for project metadata and structured results.
- Browser-managed object storage for local assets, with size limits and graceful quota handling.
- File System Access API only as progressive enhancement where supported.
- No assumption that browser storage is permanent; provide export/backup.

### Future services
- Authenticated API for cloud jobs.
- Object storage with short-lived upload/download URLs.
- Explicit retention and deletion policies.
- Optional account-based synchronization.

## Interchange
Design adapters for WAV/MP3 and browser-decodable inputs, MIDI, MusicXML, PDF scores when implemented, human-readable tablature, and a documented project bundle. Exports must state what is included and what information is lost.

## Performance
- Keep long-running work off the UI thread.
- Use Web Workers and WebAssembly where appropriate.
- Process audio in bounded chunks.
- Allow cancellation and resumption where practical.
- Preserve project edits if an analysis task fails.
- Adapt processing quality to device capabilities.

## Security and privacy
- No cloud upload without user consent.
- No provider API keys in frontend bundles.
- Validate file type, size, duration, and decoded metadata.
- Treat imported filenames and metadata as untrusted input.
- Keep cloud job logs free of source audio and secrets.
