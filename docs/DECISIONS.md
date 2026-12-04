# Architecture decision log

## ADR-001 — Independent product
**Decision:** Audio Intelligence is an independent application and repository within the RdPayne6/MUSICtools ecosystem.
**Reason:** It has a distinct purpose and release cycle. It must not require DAW or Video to be installed.

## ADR-002 — Hybrid, local-first processing
**Decision:** Core interaction and lightweight tasks run locally; compute-heavy analysis may use optional cloud adapters.
**Reason:** Balance privacy, device capability, cost, and analysis quality.

## ADR-003 — Explicit cloud consent
**Decision:** No source audio is uploaded automatically. Each remote task requires an explicit user action and clear explanation.
**Reason:** User control, privacy, and cost transparency.

## ADR-004 — Reviewable analysis
**Decision:** Machine-generated musical events include provenance and review status, with confidence where available.
**Reason:** Full-mix transcription is uncertain and must remain editable.

## ADR-005 — Learn is a first-class area
**Decision:** Studio and Learn are peer experiences in the product navigation.
**Reason:** Analysis should lead naturally into practice and musical understanding.

## ADR-006 — Interchange, not tight coupling
**Decision:** Products exchange documented assets and project formats rather than embedding each other's complete environments.
**Reason:** Independent development and long-term compatibility.
