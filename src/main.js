import "./style.css";
import { initSeparationUI } from "./separation.js";
import { initMusicAnalysis } from "./music-analysis.js";
import { initRhythmStructure } from "./rhythm-structure.js";
import { initRhythmVisualizer } from "./rhythm-visualizer.js";

const app = document.querySelector("#app");
app.innerHTML = `
<div class="shell">
  <header class="topbar"><a class="brand"><span class="brand-mark">AI</span><span><strong>Audio Intelligence</strong><small>RdPayne6 · MUSICtools</small></span></a><span class="status"><i></i> Procesamiento local</span></header>
  <nav class="tabs"><button class="tab active" data-view="studio">Studio</button><button class="tab" data-view="learn">Learn</button></nav>
  <main>
    <section id="studio-view">
      <div class="intro"><p class="eyebrow">MUSIC RECONSTRUCTION WORKSPACE</p><h1>Descifra<br><span>tu sonido.</span></h1><p class="subhead">Importa una canción, estudia fragmentos, ajusta la velocidad y prepara una sesión sincronizada. El audio permanece en este dispositivo.</p></div>
      <section class="panel import-panel"><div class="panel-icon">♫</div><div class="panel-copy"><h2>Importar canción</h2><p>Selecciona una grabación o una canción generada con IA para estudiarla localmente.</p></div><label class="primary-button" for="audio-file">Elegir audio</label><input id="audio-file" type="file" accept="audio/*,.wav,.mp3,.m4a,.aac,.ogg,.flac"><p class="fineprint">MP3 · WAV · M4A · AAC · OGG · FLAC (según compatibilidad del navegador)</p></section>
      <section class="panel player-panel" id="workspace" hidden>
        <div class="track-header"><div class="file-row"><span class="file-badge">♫</span><div class="file-info"><strong id="file-name">Audio</strong><small id="file-meta">Preparando…</small></div></div><button class="text-button" id="remove-audio">Quitar</button></div>
        <div class="wave-wrap"><div class="wave-label"><span>FORMA DE ONDA · MEZCLA ORIGINAL</span><span id="wave-state">Preparando…</span></div><canvas id="waveform" aria-label="Forma de onda. Toca para desplazarte."></canvas><div class="time-row"><span id="current-time">00:00</span><span id="duration">00:00</span></div></div>
        <div class="transport">
          <button class="transport-button secondary" id="back-5" aria-label="Retroceder cinco segundos">↶5</button>
          <button class="transport-button" id="play-button" aria-label="Reproducir o pausar">▶</button>
          <button class="transport-button secondary" id="stop-button" aria-label="Detener">■</button>
          <button class="transport-button secondary" id="forward-5" aria-label="Avanzar cinco segundos">5↷</button>
          <div class="transport-progress"><input id="seek" type="range" min="0" max="1000" value="0" aria-label="Posición de reproducción"></div>
        </div>
        <div class="control-grid">
          <label class="control-card"><span>Velocidad / tempo</span><strong id="speed-label">1.00×</strong><input id="speed" type="range" min="0.5" max="1.5" step="0.05" value="1"><small>50 % – 150 % · El tono puede cambiar al variar la velocidad</small></label>
          <div class="control-card"><span>Reproducción inversa</span><button class="outline-button full" id="reverse-button">Activar reversa</button><small id="reverse-state">Desactivada</small></div>
        </div>
        <section class="section-tools">
          <div class="section-heading"><div><p class="eyebrow">ESTUDIO DE FRAGMENTOS</p><h2>Selección A / B</h2></div><span class="coming">Marcadores</span></div>
          <div class="marker-grid"><div class="marker"><span>Punto A · Inicio</span><strong id="marker-a">No definido</strong><button class="outline-button" id="set-a">Fijar A aquí</button></div><div class="marker"><span>Punto B · Final</span><strong id="marker-b">No definido</strong><button class="outline-button" id="set-b">Fijar B aquí</button></div></div>
          <div class="section-actions"><label class="check-line"><input type="checkbox" id="loop-section"> Repetir sección A–B</label><button class="outline-button" id="play-section">Reproducir selección</button><button class="outline-button" id="clear-markers">Limpiar A/B</button></div>
          <p class="hint" id="section-hint">Fija A y B mientras escuchas para delimitar un riff, verso, estribillo o solo.</p>
          <button class="primary-button full" id="export-section">Guardar ficha del fragmento (JSON)</button>
        </section>
        <details class="options-panel"><summary>Opciones de análisis y canales</summary>
          <p class="hint">Estas opciones preparan qué estudiar en la próxima fase. No ejecutan todavía separación ni transcripción.</p>
          <div class="option-grid">
            <label><input type="checkbox" name="target" value="vocals" checked> Voz y coros</label><label><input type="checkbox" name="target" value="drums" checked> Batería</label><label><input type="checkbox" name="target" value="bass" checked> Bajo</label><label><input type="checkbox" name="target" value="guitars" checked> Guitarras</label><label><input type="checkbox" name="target" value="keys" checked> Teclados</label><label><input type="checkbox" name="target" value="synths" checked> Sintetizadores</label><label><input type="checkbox" name="target" value="other" checked> Otros sonidos</label>
          </div>
          <label class="select-line">Alcance del análisis <select id="analysis-scope"><option value="selection">Solo sección A–B</option><option value="full">Canción completa</option></select></label>
          <label class="select-line">Calidad de análisis prevista <select id="analysis-quality"><option value="balanced">Equilibrada</option><option value="high">Alta (más procesamiento)</option><option value="reference">Máxima / verificación reforzada</option></select></label>
          <p class="hint">La selección se guarda en el proyecto. Los motores de análisis todavía están pendientes de implementación.</p>
        </details>
        <div class="project-actions"><div><strong id="project-title">Proyecto sin título</strong><small>Sesión local · Estructura exportable</small></div><button class="outline-button full" id="export-project">Exportar proyecto JSON</button></div>
        <div class="section-heading"><div><p class="eyebrow">SESIÓN MULTIPISTA</p><h2>Canales de origen</h2></div><span class="coming">Preparados</span></div>
        <div class="channel-list" id="channel-list"></div>
        <p class="disclaimer"><strong>Estado real:</strong> la mezcla original está cargada. Los demás canales son destinos preparados; aún no contienen stems separados.</p>
      </section>
      <div class="section-heading"><div><p class="eyebrow">PRÓXIMAS FASES</p><h2>Ingeniería inversa</h2></div><span class="coming">En desarrollo</span></div>
      <div class="module-grid"><article class="module-card"><span>♬</span><h3>Armonía y tempo</h3><p>Tonalidad, acordes, BPM, compás y secciones.</p><small>Motor local inicial</small></article><article class="module-card"><span>⌁</span><h3>Notas y melodías</h3><p>Eventos de notas y revisión de confianza.</p><small>Pendiente</small></article><article class="module-card"><span>▤</span><h3>Separación de stems</h3><p>Voz, batería, bajo, guitarras y otros.</p><small>Pendiente</small></article><article class="module-card"><span>♯</span><h3>MIDI, partitura y TAB</h3><p>Material editable y exportaciones PDF.</p><small>Pendiente</small></article></div>
    </section>
    <section id="learn-view" hidden><div class="intro"><p class="eyebrow">PRACTICAR · ESCUCHAR · MEJORAR</p><h1>Aprende la música<br><span>que te mueve.</span></h1><p class="subhead">Los materiales musicales verificados se convertirán en ejercicios guiados.</p></div><div class="module-grid"><article class="module-card"><span>⌘</span><h3>Acordes</h3><p>Posiciones, inversiones y cambios.</p><small>Próximamente</small></article><article class="module-card"><span>♯</span><h3>Escalas y diapasón</h3><p>Relaciona escalas con notas y trastes.</p><small>Próximamente</small></article><article class="module-card"><span>耳</span><h3>Oído musical</h3><p>Reconoce intervalos y acordes.</p><small>Próximamente</small></article><article class="module-card"><span>▤</span><h3>Práctica de TAB</h3><p>Estudia tablaturas verificadas.</p><small>Próximamente</small></article></div></section>
  </main><footer><span>RdPayne6 Audio Intelligence</span><span>Prototype 0.4 · Real Stem Engine</span></footer>
</div>`;

const $ = s => document.querySelector(s);
const input=$("#audio-file"), workspace=$("#workspace"), canvas=$("#waveform");
const audio=new Audio(); audio.preload="metadata"; audio.playsInline=true;
const defs=[["original","Mezcla original","Referencia estéreo"],["vocals","Voz","Voz principal y coros"],["drums","Batería","Percusión y kit"],["bass","Bajo","Línea grave e instrumento"],["guitars","Guitarras","Rítmicas, riffs y solos"],["keys","Teclados","Piano, órgano y teclas"],["synths","Sintetizadores","Pads y diseño sonoro"],["other","Otros","Fuentes no clasificadas"]];
let analysisResult=null,rhythmResult=null,file=null,url=null,buffer=null,peaks=[],duration=0,raf=0,markerA=null,markerB=null,loop=false,reverse=false,reverseContext=null,reverseSource=null,reverseStartedAt=0,reverseOrigin=0,reverseRate=1,reversePlaying=false;
const fmt=s=>{if(!Number.isFinite(s))return"00:00.0";const m=Math.floor(s/60),v=(s%60).toFixed(1).padStart(4,"0");return String(m).padStart(2,"0")+":"+v};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function current(){if(reversePlaying&&reverseContext)return clamp(reverseOrigin-(reverseContext.currentTime-reverseStartedAt)*reverseRate,0,duration);return audio.currentTime||0}
function draw(){if(!peaks.length)return;const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),c=canvas.getContext("2d");canvas.width=Math.max(1,r.width*d);canvas.height=Math.max(1,r.height*d);c.setTransform(d,0,0,d,0,0);const mid=r.height/2,pos=duration?current()/duration:0;c.clearRect(0,0,r.width,r.height);c.strokeStyle="#34313f";c.beginPath();c.moveTo(0,mid);c.lineTo(r.width,mid);c.stroke();const step=r.width/peaks.length;peaks.forEach((v,i)=>{const h=Math.max(1.5,v*r.height*.43);c.fillStyle=i/peaks.length<pos?"#b7a0ff":"#71677f";c.fillRect(i*step,mid-h,Math.max(1,step*.72),h*2)});if(markerA!==null||markerB!==null){c.fillStyle="#75d7a1";for(const t of [markerA,markerB])if(t!==null){const x=t/duration*r.width;c.fillRect(x,0,2,r.height)}}}
function updateTime(){const t=current();$("#current-time").textContent=fmt(t);if(duration)$("#seek").value=Math.round(t/duration*1000);draw();if(loop&&markerA!==null&&markerB!==null&&t>=markerB){seekTo(markerA);if(reversePlaying)startReverse();else audio.play().catch(()=>{})}if(!reversePlaying&&!audio.paused)raf=requestAnimationFrame(updateTime)}
function stopReverse(){if(reverseSource){try{reverseSource.stop()}catch{}reverseSource.disconnect();reverseSource=null}reversePlaying=false}
function pause(){if(reversePlaying){const t=current();stopReverse();audio.currentTime=t}else audio.pause();cancelAnimationFrame(raf);$("#play-button").textContent="▶"}
async function startReverse(){if(!buffer){$("#wave-state").textContent="La reversa requiere que la forma de onda se haya podido decodificar";return}pause();try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error("AudioContext no disponible");if(!reverseContext)reverseContext=new AC();await reverseContext.resume();const rev=reverseContext.createBuffer(buffer.numberOfChannels,buffer.length,buffer.sampleRate);for(let ch=0;ch<buffer.numberOfChannels;ch++){const src=buffer.getChannelData(ch),dst=rev.getChannelData(ch);for(let i=0,j=src.length-1;i<src.length;i++,j--)dst[i]=src[j]}reverseSource=reverseContext.createBufferSource();reverseSource.buffer=rev;reverseSource.playbackRate.value=Number($("#speed").value);reverseSource.connect(reverseContext.destination);reverseOrigin=audio.currentTime;reverseStartedAt=reverseContext.currentTime;reverseRate=Number($("#speed").value);reversePlaying=true;reverseSource.onended=()=>{if(reversePlaying){reversePlaying=false;audio.currentTime=0;$("#play-button").textContent="▶";updateTime()}};reverseSource.start(0,clamp(duration-reverseOrigin,0,duration));$("#play-button").textContent="Ⅱ";updateTime()}catch(e){$("#wave-state").textContent="No se pudo iniciar la reversa: "+e.message}}
function seekTo(t){const v=clamp(t,0,duration||0);if(reversePlaying){stopReverse();audio.currentTime=v;startReverse()}else audio.currentTime=v;updateTime()}
function stopAll(){pause();audio.currentTime=0;updateTime()}
function setMarkers(){ $("#marker-a").textContent=markerA===null?"No definido":fmt(markerA);$("#marker-b").textContent=markerB===null?"No definido":fmt(markerB);$("#section-hint").textContent=markerA!==null&&markerB!==null?(markerB>markerA?"Fragmento seleccionado: "+fmt(markerB-markerA):"El punto B debe estar después del punto A."):"Fija A y B mientras escuchas para delimitar un riff, verso, estribillo o solo.";draw()}
function renderTracks(){$("#channel-list").innerHTML=defs.map((d,i)=>'<div class="channel-row '+(i?"pending-channel":"source-channel")+'" data-id="'+d[0]+'"><div class="channel-icon">'+(i?"＋":"♫")+'</div><div class="channel-copy"><strong>'+d[1]+'</strong><small>'+d[2]+'</small></div><span class="channel-state">'+(i?"PENDIENTE":"CARGADO")+'</span><button class="channel-toggle" '+(i?"disabled":"")+'>'+(i?"—":"ON")+'</button></div>').join("");const b=document.querySelector('[data-id="original"] .channel-toggle');b.onclick=()=>{audio.muted=!audio.muted;b.textContent=audio.muted?"OFF":"ON";b.classList.toggle("is-off",audio.muted)}}
function clear(){analysisResult=null;rhythmResult=null;stopAll();audio.removeAttribute("src");audio.load();if(url)URL.revokeObjectURL(url);file=null;url=null;buffer=null;peaks=[];duration=0;markerA=markerB=null;reverse=false;reverseButton();workspace.hidden=true;input.value="";if(reverseContext){reverseContext.close();reverseContext=null}}
function reverseButton(){$("#reverse-button").textContent=reverse?"Desactivar reversa":"Activar reversa";$("#reverse-state").textContent=reverse?"Modo inverso activo":"Desactivada"}
async function load(f){clear();file=f;url=URL.createObjectURL(f);audio.src=url;audio.load();workspace.hidden=false;$("#file-name").textContent=f.name;$("#file-meta").textContent=(f.size/1048576).toFixed(2)+" MB · Preparando forma de onda";$("#project-title").textContent=f.name.replace(/\.[^.]+$/,"");$("#wave-state").textContent="Analizando localmente…";renderTracks();if(f.size>120*1024*1024){$("#wave-state").textContent="Archivo demasiado grande para decodificarlo con seguridad";$("#file-meta").textContent="La reproducción normal puede estar disponible; forma de onda y reversa omitidas para proteger la memoria.";return}try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error("Web Audio API no disponible");const ac=new AC();try{buffer=await ac.decodeAudioData(await f.arrayBuffer())}finally{await ac.close()}duration=buffer.duration;const data=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),block=Math.max(1,Math.floor(buffer.length/1800));peaks=[];for(let p=0;p<buffer.length;p+=block){let max=0;for(const ch of data)for(let j=p;j<Math.min(p+block,buffer.length);j+=4)max=Math.max(max,Math.abs(ch[j]));peaks.push(max)}$("#file-meta").textContent=fmt(duration)+" · "+buffer.sampleRate+" Hz · "+buffer.numberOfChannels+" canal(es)";$("#duration").textContent=fmt(duration);$("#wave-state").textContent="Forma de onda lista";draw()}catch(e){$("#wave-state").textContent="Forma de onda no disponible";$("#file-meta").textContent="La reproducción podría funcionar · "+e.message}}
function selectedTargets(){return [...document.querySelectorAll('input[name="target"]:checked')].map(x=>x.value)}
function projectData(){return{format:"rdpayne6-audio-intelligence-project",formatVersion:2,createdAt:new Date().toISOString(),source:{fileName:file.name,fileSize:file.size,mimeType:file.type||"unknown",durationSeconds:duration,sampleRate:buffer?.sampleRate??null,channelCount:buffer?.numberOfChannels??null},player:{positionSeconds:current(),playbackRate:Number($("#speed").value),reverse,loopSection:$("#loop-section").checked,section:{startSeconds:markerA,endSeconds:markerB}},analysisSettings:{targets:selectedTargets(),scope:$("#analysis-scope").value,quality:$("#analysis-quality").value},processing:{mode:"audio-reconstruction",status:"source-imported",uploadConsent:false},timeline:{durationSeconds:duration},tracks:defs.map((d,i)=>({id:d[0],name:d[1],description:d[2],status:i?"awaiting-separation":"source-loaded",media:null,events:[],muted:false,solo:false,gain:1})),rhythmStructure:rhythmResult?{tempo:rhythmResult.tempo,meter:rhythmResult.meter,beats:rhythmResult.beats,tempoMap:rhythmResult.tempoMap,sections:rhythmResult.structure.sections,reviewStatus:rhythmResult.reviewStatus,provenance:{engine:rhythmResult.engine,calibrated:false}}:null,analysis:analysisResult?{tempo:analysisResult.tempo?.bpm??null,key:analysisResult.key?.name??null,meter:rhythmResult?.meter?.label??null,chords:analysisResult.chords.map(x=>({timeSeconds:x.time,name:x.name,confidenceIndicator:x.score})),sections:[],notes:[],reviewStatus:"needs-review",provenance:{engine:analysisResult.engine,method:"local-spectral-estimation",calibrated:false},range:{startSeconds:analysisResult.start,endSeconds:analysisResult.end}}:{tempo:null,key:null,meter:null,chords:[],sections:[],notes:[],reviewStatus:"not-analyzed"},exports:{midi:"not-generated",musicXml:"not-generated",tablature:"not-generated",pdf:"not-generated"}}}
function download(name,data,type){const blob=new Blob([data],{type}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
input.addEventListener("change",()=>{const f=input.files?.[0];if(!f)return;if(!f.type.startsWith("audio/")&&!/\.(wav|mp3|m4a|aac|ogg|flac|aiff?)$/i.test(f.name)){alert("Selecciona un archivo de audio compatible.");input.value="";return}load(f)});
$("#remove-audio").onclick=clear;
$("#play-button").onclick=()=>{if(!file)return;if(reversePlaying){pause();return}if(reverse){startReverse();return}if(audio.paused)audio.play().then(()=>{$("#play-button").textContent="Ⅱ";cancelAnimationFrame(raf);updateTime()}).catch(()=>{$("#wave-state").textContent="Safari no pudo iniciar la reproducción"});else pause()};
$("#stop-button").onclick=stopAll;
$("#back-5").onclick=()=>seekTo(current()-5);$("#forward-5").onclick=()=>seekTo(current()+5);
$("#seek").oninput=e=>{if(duration)seekTo(Number(e.target.value)/1000*duration)};
$("#speed").oninput=e=>{const v=Number(e.target.value);$("#speed-label").textContent=v.toFixed(2)+"×";audio.playbackRate=v;if(reversePlaying){const t=current();stopReverse();audio.currentTime=t;startReverse()}};
$("#reverse-button").onclick=()=>{reverse=!reverse;reverseButton();if(reverse&& !audio.paused)startReverse();else if(!reverse&&reversePlaying){const t=current();stopReverse();audio.currentTime=t;audio.play().catch(()=>{})}};
$("#set-a").onclick=()=>{markerA=current();if(markerB!==null&&markerB<=markerA)markerB=null;setMarkers()};
$("#set-b").onclick=()=>{const t=current();if(markerA===null){markerA=0;markerB=t}else markerB=t;setMarkers()};
$("#clear-markers").onclick=()=>{markerA=markerB=null;$("#loop-section").checked=false;loop=false;setMarkers()};
$("#loop-section").onchange=e=>loop=e.target.checked;
$("#play-section").onclick=()=>{if(markerA===null||markerB===null||markerB<=markerA){$("#section-hint").textContent="Define A y B, con B después de A, para reproducir la selección.";return}seekTo(markerA);if(reverse)startReverse();else audio.play().then(()=>{$("#play-button").textContent="Ⅱ";updateTime()}).catch(()=>{})};
$("#export-section").onclick=()=>{if(!file)return;const data={projectFormat:"rdpayne6-audio-intelligence-section",sourceFile:file.name,durationSeconds:duration,section:{startSeconds:markerA,endSeconds:markerB,valid:markerA!==null&&markerB!==null&&markerB>markerA},analysisSettings:{targets:selectedTargets(),scope:$("#analysis-scope").value,quality:$("#analysis-quality").value},note:"Ficha de selección. No contiene transcripción ni análisis musical todavía."};download(file.name.replace(/\.[^.]+$/,"")+".section.json",JSON.stringify(data,null,2),"application/json")};
$("#export-project").onclick=()=>{if(!file)return;download(file.name.replace(/\.[^.]+$/,"")+".rdai-project.json",JSON.stringify(projectData(),null,2),"application/json")};
canvas.addEventListener("click",e=>{if(!duration)return;const r=canvas.getBoundingClientRect();seekTo(clamp((e.clientX-r.left)/r.width,0,1)*duration)});
audio.addEventListener("timeupdate",()=>{if(!reversePlaying){updateTime();if(loop&&markerA!==null&&markerB!==null&&audio.currentTime>=markerB)seekTo(markerA)}});
audio.addEventListener("ended",()=>{$("#play-button").textContent="▶";cancelAnimationFrame(raf)});
audio.addEventListener("error",()=>{$("#wave-state").textContent="Formato no compatible con este navegador"});
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===t));$("#studio-view").hidden=t.dataset.view!=="studio";$("#learn-view").hidden=t.dataset.view!=="learn"});
window.addEventListener("resize",draw);window.addEventListener("beforeunload",()=>{pause();if(url)URL.revokeObjectURL(url)});


initSeparationUI({ getFile: () => file });
initMusicAnalysis({
  getBuffer: () => buffer,
  getRange: () => ({ start: markerA, end: markerB }),
  getScope: () => $("#analysis-scope").value,
  onResults: result => { analysisResult = result; }
});

initRhythmStructure({
  getBuffer: () => buffer,
  getRange: () => ({ start: markerA, end: markerB }),
  getScope: () => $("#analysis-scope").value,
  onResults: result => { rhythmResult = result; }
});

initRhythmVisualizer({ getAudio: () => audio, getResults: () => rhythmResult });
