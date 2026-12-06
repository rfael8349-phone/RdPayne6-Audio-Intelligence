import "./rhythm-structure.css";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
const norm=a=>{const m=Math.max(...a,1e-9);return a.map(v=>v/m)};
function makeEnvelope(buffer,start,end){
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
  const rate=buffer.sampleRate,hop=Math.max(1,Math.floor(rate*.01)),env=[];
  for(let p=Math.floor(start*rate);p<Math.min(buffer.length,Math.floor(end*rate));p+=hop){
    let e=0,n=0;
    for(let i=p;i<Math.min(p+hop,buffer.length);i++){
      let x=0;for(const ch of channels)x+=ch[i]||0;x/=channels.length;e+=x*x;n++;
    }
    env.push(Math.sqrt(e/Math.max(1,n)));
  }
  const smooth=env.map((_,i)=>mean(env.slice(Math.max(0,i-2),i+1)));
  const flux=smooth.map((v,i)=>Math.max(0,v-(smooth[i-1]||0)));
  const avg=mean(flux),dev=Math.sqrt(mean(flux.map(v=>(v-avg)**2)))||1;
  return {env:smooth,onset:flux.map(v=>Math.max(0,(v-avg)/dev)),hopSeconds:hop/rate};
}
function autocorrelation(onset,hopSeconds){
  const min=Math.max(1,Math.floor(60/(200*hopSeconds))),max=Math.min(onset.length-2,Math.ceil(60/(55*hopSeconds))),rank=[];
  for(let lag=min;lag<=max;lag++){
    let sum=0,a=0,b=0;
    for(let i=lag;i<onset.length;i++){const x=onset[i],y=onset[i-lag];sum+=x*y;a+=x*x;b+=y*y}
    rank.push({lag,bpm:60/(lag*hopSeconds),score:sum/(Math.sqrt(a*b)||1)});
  }
  rank.sort((a,b)=>b.score-a.score);
  if(!rank.length)return null;
  let best=rank[0];
  // Prefer a musically plausible half/double-time interpretation when nearly tied.
  const alt=rank.find(x=>(Math.abs(x.bpm-best.bpm*2)<3||Math.abs(x.bpm-best.bpm/2)<3)&&x.score>=best.score*.92);
  if(alt&&alt.bpm>=65&&alt.bpm<=180)best=alt;
  return {bpm:best.bpm,score:best.score,candidates:rank.slice(0,5).map(x=>({bpm:+x.bpm.toFixed(1),score:+x.score.toFixed(3)}))};
}
function phaseAndBeats(onset,hopSeconds,bpm,start){
  const period=60/bpm,step=Math.max(1,Math.round(period/hopSeconds)),limit=Math.min(step,Math.max(1,onset.length));
  let bestPhase=0,best=-Infinity;
  for(let phase=0;phase<limit;phase++){
    let score=0;
    for(let i=phase;i<onset.length;i+=step)score+=onset[i];
    if(score>best){best=score;bestPhase=phase}
  }
  const beats=[];
  for(let i=bestPhase;i<onset.length;i+=step){
    const from=Math.max(0,i- Math.floor(step*.12)),to=Math.min(onset.length-1,i+Math.floor(step*.12));
    let peak=i;for(let j=from;j<=to;j++)if(onset[j]>onset[peak])peak=j;
    const time=start+peak*hopSeconds;
    if(!beats.length||time-beats[beats.length-1].time>period*.65)beats.push({time:+time.toFixed(3),strength:+onset[peak].toFixed(3)});
  }
  return beats;
}
function estimateMeter(beats){
  if(beats.length<12)return {label:"No concluyente",candidates:[],note:"Se necesitan más pulsos estables."};
  const candidates=[];
  for(const meter of [{n:2,label:"2/4"},{n:3,label:"3/4"},{n:4,label:"4/4"},{n:6,label:"6/8"}]){
    const groups=[];
    for(let i=0;i+meter.n<=beats.length;i+=meter.n){
      const g=beats.slice(i,i+meter.n).map(x=>Math.max(.05,x.strength));
      groups.push(g);
    }
    if(!groups.length)continue;
    const avg=Array.from({length:meter.n},(_,j)=>mean(groups.map(g=>g[j])));
    const first=avg[0],rest=mean(avg.slice(1));
    const regularity=1/(1+Math.sqrt(mean(groups.flatMap(g=>g.map((v,j)=>(v-avg[j])**2)))));
    candidates.push({label:meter.label,score:(first/(rest+.05))*.55+regularity*.45});
  }
  candidates.sort((a,b)=>b.score-a.score);
  return {label:candidates[0]?.label||"No concluyente",candidates:candidates.map(x=>({...x,score:+x.score.toFixed(3)})),note:"Compás inferido por acentos; 6/8 y 3/4 pueden confundirse. Revisar escuchando."};
}
function tempoMap(onset,hopSeconds,start,end,globalBpm){
  const window=8,step=4,out=[];
  for(let t=start;t<end;t+=step){
    const a=Math.max(0,Math.floor((t-start)/hopSeconds)),b=Math.min(onset.length,Math.floor((Math.min(end,t+window)-start)/hopSeconds));
    if(b-a<150)continue;
    const local=autocorrelation(onset.slice(a,b),hopSeconds);
    if(local&&local.score>.04)out.push({startSeconds:+t.toFixed(2),endSeconds:+Math.min(end,t+window).toFixed(2),bpm:+local.bpm.toFixed(1),score:+local.score.toFixed(3)});
  }
  // Merge adjacent estimates within 2 BPM.
  return out.map((x,i)=>({...x,changeFromPrevious:i?+(x.bpm-out[i-1].bpm).toFixed(1):null,globalDifference:+(x.bpm-globalBpm).toFixed(1)}));
}
function features(buffer,start,end){
  const rate=buffer.sampleRate,channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)),out=[];
  const block=2;
  for(let t=start;t<end;t+=block){
    const a=Math.floor(t*rate),b=Math.min(buffer.length,Math.floor((t+block)*rate));
    let energy=0,n=0,low=0,high=0;
    for(let i=a;i<b;i+=8){
      let x=0;for(const ch of channels)x+=ch[i]||0;x/=channels.length;
      energy+=x*x;n++;
      const prev=i>0?channels[0][i-1]:0;
      const diff=x-prev;low+=Math.abs(x);high+=Math.abs(diff);
    }
    out.push({time:t,energy:Math.sqrt(energy/Math.max(1,n)),brightness:high/(low+1e-6)});
  }
  const maxE=Math.max(...out.map(x=>x.energy),1e-6),maxB=Math.max(...out.map(x=>x.brightness),1e-6);
  return out.map(x=>[x.energy/maxE,x.brightness/maxB]);
}
function cosineDistance(a,b){let dot=0,aa=0,bb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return 1-dot/(Math.sqrt(aa*bb)||1)}
function detectSections(buffer,start,end){
  const f=features(buffer,start,end);
  if(f.length<12)return {sections:[],note:"Fragmento demasiado corto para segmentar secciones."};
  const novelty=f.map((v,i)=>i===0?0:cosineDistance(f[i-1],v));
  const threshold=mean(novelty)+Math.sqrt(mean(novelty.map(x=>(x-mean(novelty))**2)))*.65;
  const cuts=[0];
  for(let i=2;i<novelty.length-2;i++){
    const local=novelty.slice(i-2,i+3);
    if(novelty[i]>=threshold&&novelty[i]===Math.max(...local)&&f[i].time-f[cuts[cuts.length-1]].time>=8)cuts.push(i);
  }
  if(f[f.length-1].time-f[cuts[cuts.length-1]].time<6&&cuts.length>1)cuts.pop();
  cuts.push(f.length);
  const raw=[];
  for(let i=0;i<cuts.length-1;i++){
    const a=cuts[i],b=cuts[i+1],segment=f.slice(a,b),avgE=mean(segment.map(x=>x[0]));
    raw.push({startSeconds:+f[a].time.toFixed(2),endSeconds:+(b<f.length?f[b].time:end).toFixed(2),energy:+avgE.toFixed(3),fingerprint:segment.length?segment.map(x=>x.map(v=>+v.toFixed(2))):[]});
  }
  // Repeated energy/brightness fingerprints are clues, not definitive verse/chorus labels.
  const signatures=raw.map(s=>[mean(s.fingerprint.map(x=>x[0])),mean(s.fingerprint.map(x=>x[1]))]);
  return {sections:raw.map((s,i)=>{
    const similarity=signatures.map((x,j)=>j===i?1:1-cosineDistance(signatures[i],x)).filter(x=>x>.985).length;
    const first=i===0,last=i===raw.length-1,high=s.energy>.68;
    const label=first?"Intro / inicio":last?"Outro / final":similarity>1?"Parte repetida":high?"Sección de alta energía":"Sección contrastante";
    return {index:i+1,label,startSeconds:s.startSeconds,endSeconds:s.endSeconds,energy:s.energy,repetitionHint:similarity>1};
  }),note:"Las etiquetas describen contraste, energía y repetición. No se puede afirmar que sean verso, estribillo o puente sin análisis armónico/estructural más profundo y revisión humana."};
}
function run(buffer,range){
  const start=range.start,end=range.end;
  if(end-start<12)throw Error("Selecciona al menos 12 segundos para analizar ritmo y estructura.");
  const {onset,hopSeconds}=makeEnvelope(buffer,start,end);
  const tempo=autocorrelation(onset,hopSeconds);
  if(!tempo)throw Error("No se encontró un pulso suficientemente claro.");
  const beats=phaseAndBeats(onset,hopSeconds,tempo.bpm,start);
  const meter=estimateMeter(beats);
  return {engine:"RdPayne6 Rhythm & Structure 0.1",range:{startSeconds:start,endSeconds:end},tempo:{bpm:+tempo.bpm.toFixed(1),score:+tempo.score.toFixed(3),candidates:tempo.candidates},beats,meter,tempoMap:tempoMap(onset,hopSeconds,start,end,tempo.bpm),structure:detectSections(buffer,start,end),reviewStatus:"needs-review",calibrated:false};
}
export function initRhythmStructure({getBuffer,getRange,getScope,onResults}){
  const anchor=document.querySelector("#music-intelligence");if(!anchor||document.querySelector("#rhythm-structure"))return;
  anchor.insertAdjacentHTML("afterend",`
    <section class="rhythm-panel panel" id="rhythm-structure">
      <div class="section-heading"><div><p class="eyebrow">RHYTHM & STRUCTURE · LOCAL</p><h2>Ritmo y estructura</h2></div><span class="coming">Motor 0.1</span></div>
      <p class="hint">Detecta pulsos, compás probable, variaciones de tempo y cambios de sección. Se procesa localmente en el navegador.</p>
      <button class="primary-button full" id="run-rhythm">Analizar ritmo y estructura</button>
      <p class="rhythm-status" id="rhythm-status" role="status">Esperando audio decodificado.</p>
      <div class="rhythm-metrics" id="rhythm-metrics" hidden>
        <div class="analysis-metric"><small>TEMPO GLOBAL</small><strong id="rhythm-bpm">—</strong><span>BPM estimados</span></div>
        <div class="analysis-metric"><small>COMPÁS PROBABLE</small><strong id="rhythm-meter">—</strong><span id="rhythm-meter-note">Revisión necesaria</span></div>
      </div>
      <div class="rhythm-block" id="rhythm-beats" hidden><strong>Rejilla de pulsos</strong><p id="rhythm-beat-summary"></p><div id="rhythm-beat-list"></div></div>
      <div class="rhythm-block" id="rhythm-tempo-map" hidden><strong>Mapa de tempo por tramos</strong><div id="rhythm-tempo-list"></div></div>
      <div class="rhythm-block" id="rhythm-sections" hidden><strong>Estructura detectada</strong><div id="rhythm-section-list"></div></div>
      <p class="analysis-footnote">La rejilla y el compás son estimaciones. Las secciones se etiquetan por contraste y repetición; «verso», «estribillo» y «puente» quedan pendientes de validación musical. No se muestra una precisión porcentual no calibrada.</p>
      <button class="outline-button full" id="export-rhythm" disabled>Exportar ritmo y estructura JSON</button>
    </section>`);
  const $=s=>document.querySelector(s);let latest=null;
  $("#run-rhythm").onclick=async()=>{
    const buffer=getBuffer();if(!buffer){$("#rhythm-status").textContent="Primero importa una canción.";return}
    const markers=getRange?.()||{},full=getScope?.()==="full";
    const range=!full&&Number.isFinite(markers.start)&&Number.isFinite(markers.end)&&markers.end>markers.start?{start:markers.start,end:markers.end}:{start:0,end:buffer.duration};
    const btn=$("#run-rhythm");btn.disabled=true;btn.textContent="Analizando pulsos…";
    $("#rhythm-status").textContent="Calculando envolvente, pulsos, compás y cambios estructurales. No se sube el audio.";
    try{
      await new Promise(r=>setTimeout(r,25));latest=run(buffer,range);onResults?.(latest);
      $("#rhythm-bpm").textContent=latest.tempo.bpm;$("#rhythm-meter").textContent=latest.meter.label;$("#rhythm-meter-note").textContent=latest.meter.note;
      $("#rhythm-metrics").hidden=false;
      $("#rhythm-beat-summary").textContent=latest.beats.length+" pulsos detectados · primer pulso "+(latest.beats[0]?.time??0).toFixed(2)+" s";
      $("#rhythm-beat-list").textContent=latest.beats.slice(0,48).map((b,i)=>((i+1)+": "+b.time.toFixed(2)+"s")).join("  ·  ");
      $("#rhythm-beats").hidden=false;
      $("#rhythm-tempo-list").replaceChildren();
      latest.tempoMap.forEach(x=>{const p=document.createElement("p");p.textContent=x.startSeconds.toFixed(0)+"–"+x.endSeconds.toFixed(0)+" s: "+x.bpm+" BPM"+(x.changeFromPrevious===null?"":" · cambio "+(x.changeFromPrevious>0?"+":"")+x.changeFromPrevious);$("#rhythm-tempo-list").append(p)});
      $("#rhythm-tempo-map").hidden=false;
      $("#rhythm-section-list").replaceChildren();
      latest.structure.sections.forEach(x=>{const p=document.createElement("p");p.textContent=x.index+". "+x.label+" · "+x.startSeconds.toFixed(1)+"–"+x.endSeconds.toFixed(1)+" s"+(x.repetitionHint?" · patrón parecido repetido":"");$("#rhythm-section-list").append(p)});
      $("#rhythm-sections").hidden=false;$("#export-rhythm").disabled=false;
      $("#rhythm-status").textContent="Análisis terminado. Revisa los pulsos y límites escuchando la canción.";
    }catch(e){$("#rhythm-status").textContent=e.message||"No se pudo analizar el audio."}
    finally{btn.disabled=false;btn.textContent="Volver a analizar ritmo y estructura"}
  };
  $("#export-rhythm").onclick=()=>{if(!latest)return;const blob=new Blob([JSON.stringify({format:"rdpayne6-rhythm-structure",version:1,...latest},null,2)],{type:"application/json"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="rdpayne6-rhythm-structure.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
}
