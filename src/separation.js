import "./separation.css";

const STEM_LABELS = {
  vocals: ["Voz y coros", "Voz principal y capas vocales"],
  drums: ["Batería", "Percusión y kit"],
  bass: ["Bajo", "Línea grave"],
  guitar: ["Guitarras", "Riffs, rítmicas y solos"],
  piano: ["Piano / teclas", "Piano y fuentes de teclado"],
  other: ["Otros", "Fuentes restantes; puede contener varios instrumentos"]
};

export function initSeparationUI({ getFile }) {
  const workspace = document.querySelector("#workspace");
  if (!workspace || document.querySelector("#real-separation")) return;

  const anchor = workspace.querySelector(".disclaimer");
  if (!anchor) return;

  anchor.insertAdjacentHTML("afterend", `
    <section class="separation-panel" id="real-separation">
      <div class="section-heading">
        <div><p class="eyebrow">MOTOR DE IA · PROCESAMIENTO REAL</p><h2>Separar en stems</h2></div>
        <span class="separation-badge" id="separation-engine-status">Sin conectar</span>
      </div>
      <p class="separation-description">Demucs HTDemucs 6-source analiza la mezcla y genera hasta seis archivos de audio independientes. El procesamiento se realiza en un servidor externo; el audio solo se envía cuando tú lo autorizas.</p>
      <details class="engine-settings" open>
        <summary>Conexión segura al motor</summary>
        <label class="engine-field">Dirección del servidor
          <input id="separation-api-url" type="url" inputmode="url" placeholder="https://rdpayne6-audio-intelligence-api.tu-subdominio.workers.dev" autocomplete="url">
        </label>
        <label class="engine-field">Código privado de acceso
          <input id="separation-access-code" type="password" placeholder="Código configurado en el servidor" autocomplete="current-password">
        </label>
        <button class="outline-button full" id="separation-connect">Conectar motor</button>
        <p class="separation-status" id="separation-connection-message" role="status">Primero hay que desplegar y configurar el servidor externo.</p>
      </details>
      <div class="separation-consent">
        <label><input id="separation-consent" type="checkbox"> Autorizo enviar el audio seleccionado al servicio externo Replicate para separar sus fuentes. Entiendo que puede tener coste y que el archivo sale de este dispositivo.</label>
      </div>
      <button class="primary-button full" id="separation-start" disabled>Separar canción</button>
      <div class="separation-progress" id="separation-progress" hidden>
        <div class="separation-progress-top"><strong id="separation-progress-title">Preparando…</strong><span id="separation-progress-state">0%</span></div>
        <div class="separation-progress-track"><i id="separation-progress-bar"></i></div>
        <p id="separation-progress-detail">No cierres esta página mientras se procesa.</p>
        <button class="outline-button full" id="separation-cancel">Cancelar seguimiento</button>
      </div>
      <div class="separation-results" id="separation-results" hidden>
        <div class="separation-result-heading"><strong>Stems generados</strong><span id="separation-result-count"></span></div>
        <p class="separation-note">Son estimaciones de separación: puede haber filtraciones entre pistas. “Otros” agrupa sonidos que el modelo no asigna a una pista concreta.</p>
        <div id="separation-stem-list"></div>
      </div>
      <p class="separation-warning">Motor seleccionado: Demucs HTDemucs 6-source. Fuentes previstas: voz, batería, bajo, guitarra, piano y otros. No garantiza recuperar exactamente las pistas originales de una mezcla final.</p>
    </section>
  `);

  const $ = selector => document.querySelector(selector);
  const apiInput = $("#separation-api-url");
  const codeInput = $("#separation-access-code");
  const connectButton = $("#separation-connect");
  const startButton = $("#separation-start");
  const consent = $("#separation-consent");
  const connectionMessage = $("#separation-connection-message");
  const engineStatus = $("#separation-engine-status");
  const progress = $("#separation-progress");
  const results = $("#separation-results");
  let sessionToken = null;
  let apiBase = "";
  let active = false;
  let cancelRequested = false;

  apiInput.value = localStorage.getItem("rdai-separation-api") || "";
  consent.addEventListener("change", updateStartButton);
  apiInput.addEventListener("input", () => { sessionToken = null; updateStartButton(); });

  function message(text, isError = false) {
    connectionMessage.textContent = text;
    connectionMessage.classList.toggle("is-error", isError);
  }
  function updateStartButton() {
    startButton.disabled = active || !sessionToken || !consent.checked || !getFile();
  }
  function setProgress(title, detail, percent = null) {
    progress.hidden = false;
    $("#separation-progress-title").textContent = title;
    $("#separation-progress-detail").textContent = detail;
    $("#separation-progress-state").textContent = percent === null ? "En curso" : percent + "%";
    $("#separation-progress-bar").style.width = percent === null ? "35%" : percent + "%";
  }
  async function request(path, options = {}) {
    const response = await fetch(apiBase + path, {
      ...options,
      headers: { ...(options.headers || {}), ...(sessionToken ? { Authorization: "Bearer " + sessionToken } : {}) }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Error de conexión (" + response.status + ").");
    return data;
  }

  connectButton.addEventListener("click", async () => {
    const base = apiInput.value.trim().replace(/\/+$/, "");
    const accessCode = codeInput.value;
    if (!/^https:\/\//i.test(base)) return message("Introduce la dirección HTTPS del servidor desplegado.", true);
    if (!accessCode) return message("Introduce el código privado de acceso.", true);
    connectButton.disabled = true;
    message("Comprobando servidor y credenciales…");
    try {
      apiBase = base;
      const healthResponse = await fetch(apiBase + "/health");
      const health = await healthResponse.json();
      if (!healthResponse.ok || !health.configured) throw new Error("El servidor responde, pero todavía no está configurado.");
      const session = await request("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode })
      });
      sessionToken = session.token;
      localStorage.setItem("rdai-separation-api", apiBase);
      codeInput.value = "";
      engineStatus.textContent = "Motor conectado";
      engineStatus.classList.add("is-connected");
      message("Conexión segura activa. La canción no se enviará hasta que pulses «Separar canción» con el permiso marcado.");
      updateStartButton();
    } catch (error) {
      sessionToken = null;
      engineStatus.textContent = "Sin conectar";
      engineStatus.classList.remove("is-connected");
      message(error.message, true);
    } finally {
      connectButton.disabled = false;
    }
  });

  startButton.addEventListener("click", async () => {
    const file = getFile();
    if (!file) return message("Primero importa una canción.", true);
    if (!consent.checked) return message("Debes autorizar expresamente el envío al servicio externo.", true);
    if (file.size > 100 * 1024 * 1024) return message("El límite actual del motor es 100 MB.", true);
    active = true;
    cancelRequested = false;
    results.hidden = true;
    updateStartButton();
    startButton.textContent = "Separación en curso…";
    setProgress("Subiendo audio autorizado", "El archivo se envía al servidor seguro y después al modelo Demucs.", 5);
    try {
      const form = new FormData();
      form.append("audio", file, file.name);
      const job = await request("/api/separations", { method: "POST", body: form });
      let result;
      let attempts = 0;
      while (!cancelRequested && attempts < 360) {
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 2000));
        result = await request("/api/separations/" + encodeURIComponent(job.id));
        if (result.status === "succeeded" || result.status === "successful") break;
        if (["failed", "canceled", "aborted"].includes(result.status)) throw new Error(result.error || "El motor no pudo completar la separación.");
        const percent = Math.min(92, 10 + Math.round(attempts / 360 * 82));
        setProgress("Separando fuentes", "Demucs está procesando la mezcla. El tiempo depende de su duración y carga del servicio.", percent);
      }
      if (cancelRequested) throw new Error("Seguimiento cancelado. La tarea remota puede continuar y generar coste.");
      if (!result || !["succeeded", "successful"].includes(result.status)) throw new Error("El procesamiento está tardando demasiado. Puedes volver a consultar el estado más adelante.");
      renderStems(job.id, result.stems || {});
      setProgress("Separación completada", "Los archivos independientes están disponibles para escuchar y guardar.", 100);
      $("#separation-progress-state").textContent = "100%";
      message("Separación completada. Revisa cada stem: no todos los sonidos pueden clasificarse perfectamente.");
    } catch (error) {
      setProgress("No se pudo completar", error.message, 0);
      $("#separation-progress-bar").classList.add("is-error");
      message(error.message, true);
    } finally {
      active = false;
      startButton.textContent = "Volver a separar";
      updateStartButton();
    }
  });

  $("#separation-cancel").addEventListener("click", () => {
    cancelRequested = true;
    $("#separation-progress-detail").textContent = "Se detendrá la consulta desde este dispositivo; la tarea remota podría continuar.";
  });

  async function downloadStem(jobId, stem, button) {
    button.disabled = true;
    const oldText = button.textContent;
    button.textContent = "Preparando…";
    try {
      const response = await fetch(apiBase + "/api/separations/" + encodeURIComponent(jobId) + "/stems/" + stem, {
        headers: { Authorization: "Bearer " + sessionToken }
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo descargar el archivo.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = stem + ".wav";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      button.textContent = "Guardado";
    } catch (error) {
      button.textContent = "Reintentar";
      message(error.message, true);
    } finally {
      button.disabled = false;
      if (button.textContent === "Preparando…") button.textContent = oldText;
    }
  }

  function renderStems(jobId, stems) {
    const list = $("#separation-stem-list");
    list.replaceChildren();
    const available = Object.entries(stems).filter(([key, value]) => STEM_LABELS[key] && typeof value === "string" && /^https:\/\//i.test(value));
    for (const [key, url] of available) {
      const [label, description] = STEM_LABELS[key];
      const row = document.createElement("article");
      row.className = "separated-stem";
      const heading = document.createElement("div");
      heading.className = "separated-stem-heading";
      const copy = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = label;
      const sub = document.createElement("small");
      sub.textContent = description;
      copy.append(title, sub);
      const download = document.createElement("button");
      download.className = "outline-button";
      download.textContent = "Descargar WAV";
      download.addEventListener("click", () => downloadStem(jobId, key, download));
      heading.append(copy, download);
      const player = document.createElement("audio");
      player.controls = true;
      player.preload = "none";
      player.src = url;
      player.setAttribute("aria-label", "Escuchar stem: " + label);
      row.append(heading, player);
      list.append(row);
    }
    $("#separation-result-count").textContent = available.length + " pistas";
    results.hidden = false;
    if (!available.length) throw new Error("El modelo terminó, pero no devolvió archivos de stems reconocibles.");
  }

  document.querySelector("#audio-file")?.addEventListener("change", () => {
    results.hidden = true;
    progress.hidden = true;
    updateStartButton();
  });
  document.querySelector("#remove-audio")?.addEventListener("click", () => {
    results.hidden = true;
    progress.hidden = true;
    updateStartButton();
  });
}
