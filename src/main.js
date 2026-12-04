import "./style.css";

const app = document.querySelector("#app");
const state = { view: "studio", file: null, objectUrl: null };

app.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="Audio Intelligence home">
        <span class="brand-mark">AI</span>
        <span><strong>Audio Intelligence</strong><small>RdPayne6 · MUSICtools</small></span>
      </a>
      <span class="status"><i></i> Local workspace</span>
    </header>
    <nav class="tabs" aria-label="Main navigation">
      <button class="tab active" data-view="studio">Studio</button>
      <button class="tab" data-view="learn">Learn</button>
    </nav>
    <main>
      <section id="studio-view" class="view">
        <div class="intro">
          <p class="eyebrow">MUSIC UNDERSTANDING WORKSPACE</p>
          <h1>Turn sound into<br /><span>musical knowledge.</span></h1>
          <p class="subhead">Import a song, inspect its musical structure, and prepare material you can edit and practice.</p>
        </div>
        <section class="panel import-panel">
          <div class="panel-icon">♫</div>
          <div class="panel-copy"><h2>Start with audio</h2><p>Choose an audio file to preview it locally. Analysis tools will be added in staged releases.</p></div>
          <label class="primary-button" for="audio-file">Choose audio</label>
          <input id="audio-file" type="file" accept="audio/*,.wav,.mp3,.m4a,.aac,.ogg,.flac" />
          <p class="fineprint">The prototype previews your selected file in this browser. It does not upload it.</p>
        </section>
        <section id="audio-panel" class="panel audio-panel" hidden>
          <div class="file-row"><span class="file-badge">♫</span><div><strong id="file-name">Audio file</strong><small id="file-size"></small></div></div>
          <audio id="audio-player" controls></audio>
          <button class="text-button" id="remove-audio">Remove audio</button>
        </section>
        <div class="section-heading"><div><p class="eyebrow">WORKSPACE</p><h2>Analysis modules</h2></div><span class="coming">Foundation</span></div>
        <div class="module-grid">
          <article class="module-card"><span>♬</span><h3>Harmony</h3><p>Key, chords, progressions and alternatives.</p><small>Planned</small></article>
          <article class="module-card"><span>⌁</span><h3>Pitch & notes</h3><p>Melodic events, pitch and note review.</p><small>Planned</small></article>
          <article class="module-card"><span>▤</span><h3>Instruments</h3><p>Source separation and instrument-focused analysis.</p><small>Planned</small></article>
          <article class="module-card"><span>♯</span><h3>Transcription</h3><p>Editable guitar and bass tablature.</p><small>Planned</small></article>
        </div>
      </section>
      <section id="learn-view" class="view" hidden>
        <div class="intro">
          <p class="eyebrow">PRACTICE · LISTEN · IMPROVE</p>
          <h1>Learn the music<br /><span>you love.</span></h1>
          <p class="subhead">Build skills with focused exercises and, later, turn reviewed song sections into personalized practice.</p>
        </div>
        <div class="module-grid learn-grid">
          <article class="module-card"><span>⌘</span><h3>Chord practice</h3><p>Learn shapes, voicings and smooth transitions.</p><small>Planned</small></article>
          <article class="module-card"><span>♯</span><h3>Scales & fretboard</h3><p>Connect scale patterns with note locations.</p><small>Planned</small></article>
          <article class="module-card"><span>耳</span><h3>Ear training</h3><p>Recognize intervals, notes and chord qualities.</p><small>Planned</small></article>
          <article class="module-card"><span>▤</span><h3>Tab practice</h3><p>Practice reviewed tablatures with loops and tempo control.</p><small>Planned</small></article>
        </div>
        <div class="note-panel"><strong>Learning principle</strong><p>Short explanations, audible examples, adjustable pace and constructive feedback. Progress is personal; practice should never feel punitive.</p></div>
      </section>
    </main>
    <footer><span>RdPayne6 Audio Intelligence</span><span>Prototype 0.1 · Local preview only</span></footer>
  </div>
`;

const audioInput = document.querySelector("#audio-file");
const audioPanel = document.querySelector("#audio-panel");
const audioPlayer = document.querySelector("#audio-player");

function clearAudio() {
  audioPlayer.pause();
  audioPlayer.removeAttribute("src");
  audioPlayer.load();
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.objectUrl = null;
  state.file = null;
  audioPanel.hidden = true;
  audioInput.value = "";
}

audioInput.addEventListener("change", () => {
  const file = audioInput.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("audio/") && !/\.(wav|mp3|m4a|aac|ogg|flac)$/i.test(file.name)) {
    alert("Please choose a supported audio file.");
    audioInput.value = "";
    return;
  }
  clearAudio();
  state.file = file;
  state.objectUrl = URL.createObjectURL(file);
  audioPlayer.src = state.objectUrl;
  document.querySelector("#file-name").textContent = file.name;
  document.querySelector("#file-size").textContent = (file.size / 1024 / 1024).toFixed(2) + " MB · Local preview";
  audioPanel.hidden = false;
});

document.querySelector("#remove-audio").addEventListener("click", clearAudio);

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.view = tab.dataset.view;
    document.querySelectorAll(".tab").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll(".view").forEach((view) => view.hidden = view.id !== (state.view + "-view"));
  });
});

window.addEventListener("beforeunload", () => {
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
});
