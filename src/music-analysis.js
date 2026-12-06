import "./music-analysis.css";

const NOTE_NAMES = ["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"];
const MAJOR_PROFILE = [6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88];
const MINOR_PROFILE = [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
const MAJOR = [0,4,7], MINOR = [0,3,7], DIM = [0,3,6];

function fft(real, imag) {
  const n = real.length;
  for (let i=1,j=0;i<n;i++) {
    let bit=n>>1;
    for (;j&bit;bit>>=1) j^=bit;
    j^=bit;
    if(i<j){[real[i],real[j]]=[real[j],real[i]];[imag[i],imag[j]]=[imag[j],imag[i]];}
  }
  for(let len=2;len<=n;len<<=1){
    const angle=-2*Math.PI/len, wr0=Math.cos(angle), wi0=Math.sin(angle);
    for(let i=0;i<n;i+=len){
      let wr=1,wi=0;
      for(let j=0;j<len/2;j++){
        const u=i+j,v=i+j+len/2;
        const vr=real[v]*wr-imag[v]*wi, vi=real[v]*wi+imag[v]*wr;
        real[v]=real[u]-vr;imag[v]=imag[u]-vi;real[u]+=vr;imag[u]+=vi;
        const next=wr*wr0-wi*wi0;wi=wr*wi0+wi*wr0;wr=next;
      }
    }
  }
}

function monoSample(channels, index) {
  let sum=0;
  for(let c=0;c<channels.length;c++) sum+=channels[c][index]||0;
  return sum/channels.length;
}

function chromaAt(buffer, channels, start, size) {
  const real=new Float64Array(size), imag=new Float64Array(size);
  const end=Math.min(buffer.length,start+size), count=end-start;
  if(count<size*0.75) return new Array(12).fill(0);
  for(let i=0;i<size;i++){
    const sample=i<count?monoSample(channels,start+i):0;
    const window=0.5-0.5*Math.cos(2*Math.PI*i/(size-1));
    real[i]=sample*window;
  }
  fft(real,imag);
  const chroma=new Array(12).fill(0);
  for(let bin=2;bin<size/2;bin++){
    const hz=bin*buffer.sampleRate/size;
    if(hz<55||hz>5000) continue;
    const midi=69+12*Math.log2(hz/440);
    const nearest=Math.round(midi);
    if(nearest<28||nearest>100) continue;
    const weight=Math.hypot(real[bin],imag[bin]);
    chroma[((nearest%12)+12)%12]+=weight;
  }
  const max=Math.max(...chroma,1e-12);
  return chroma.map(v=>v/max);
}

function cosine(a,b){
  let dot=0,aa=0,bb=0;
  for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}
  return dot/(Math.sqrt(aa*bb)||1);
}

function estimateKey(chroma){
  const ranked=[];
  for(let root=0;root<12;root++){
    for(const mode of ["major","minor"]){
      const profile=mode==="major"?MAJOR_PROFILE:MINOR_PROFILE;
      const rotated=profile.map((_,i)=>profile[(i-root+12)%12]);
      ranked.push({root,mode,score:cosine(chroma,rotated)});
    }
  }
  ranked.sort((a,b)=>b.score-a.score);
  const best=ranked[0],margin=best.score-ranked[1].score;
  return {name:NOTE_NAMES[best.root]+" "+(best.mode==="major"?"mayor":"menor"),score:best.score,margin};
}

function estimateTempo(buffer,channels,startSeconds,endSeconds){
  const rate=buffer.sampleRate,chunk=Math.max(1,Math.floor(rate*0.01));
  const start=Math.max(0,Math.floor(startSeconds*rate)),end=Math.min(buffer.length,Math.floor(endSeconds*rate));
  const envelope=[];
  for(let p=start;p<end;p+=chunk){
    let energy=0,n=0;
    for(let i=p;i<Math.min(p+chunk,end);i++){const v=monoSample(channels,i);energy+=v*v;n++;}
    envelope.push(Math.sqrt(energy/(n||1)));
  }
  const onset=envelope.map((v,i)=>Math.max(0,v-(envelope[i-1]||0)));
  const minLag=Math.max(1,Math.floor(60/(200*0.01))),maxLag=Math.min(onset.length-2,Math.ceil(60/(55*0.01)));
  let bestLag=0,best=-Infinity;
  for(let lag=minLag;lag<=maxLag;lag++){
    let sum=0,aa=0,bb=0;
    for(let i=lag;i<onset.length;i++){const a=onset[i],b=onset[i-lag];sum+=a*b;aa+=a*a;bb+=b*b;}
    const score=sum/(Math.sqrt(aa*bb)||1);
    if(score>best){best=score;bestLag=lag;}
  }
  if(!bestLag) return null;
  let bpm=60/(bestLag*0.01);
  if(bpm<70)bpm*=2;
  if(bpm>180)bpm/=2;
  return {bpm:Math.round(bpm*10)/10,score:best};
}

function chordFor(chroma){
  const templates=[];
  for(let root=0;root<12;root++){
    for(const [suffix,intervals] of [["",MAJOR],["m",MINOR],["dim",DIM]]){
      const template=new Array(12).fill(0);
      intervals.forEach(i=>template[(root+i)%12]=1);
      templates.push({name:NOTE_NAMES[root]+suffix,score:cosine(chroma,template)});
    }
  }
  templates.sort((a,b)=>b.score-a.score);
  return {name:templates[0].name,score:templates[0].score,margin:templates[0].score-templates[1].score};
}

function analyze(buffer,range){
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
  const start=Math.max(0,range?.start??0),end=Math.min(buffer.duration,range?.end??buffer.duration);
  if(end-start<2) throw new Error("Selecciona al menos dos segundos de audio.");
  const size=4096,hop=Math.max(1024,Math.floor(buffer.sampleRate*0.5));
  const global=new Array(12).fill(0),frames=[];
  for(let p=Math.floor(start*buffer.sampleRate);p+size<=end*buffer.sampleRate;p+=hop){
    const chroma=chromaAt(buffer,channels,p,size);
    chroma.forEach((v,i)=>global[i]+=v);
    frames.push({time:p/buffer.sampleRate,chroma});
  }
  if(!frames.length) throw new Error("El fragmento es demasiado corto para el análisis espectral.");
  const key=estimateKey(global);
  const chords=[];
  const group=Math.max(1,Math.round(2*buffer.sampleRate/hop));
  for(let i=0;i<frames.length;i+=group){
    const subset=frames.slice(i,i+group),avg=new Array(12).fill(0);
    subset.forEach(f=>f.chroma.forEach((v,j)=>avg[j]+=v));
    const chord=chordFor(avg);
    chords.push({time:subset[0].time,name:chord.name,score:chord.score,margin:chord.margin});
  }
  const tempo=estimateTempo(buffer,channels,start,end);
  return {start,end,key,tempo,chords,frames:frames.length,engine:"RdPayne6 Local Spectral Analyzer 0.1"};
}

export function initMusicAnalysis({getBuffer,getRange,getScope,onResults}){
  const workspace=document.querySelector("#workspace");
  if(!workspace||document.querySelector("#music-intelligence"))return;
  const anchor=document.querySelector("#real-separation")||workspace.querySelector(".disclaimer");
  if(!anchor)return;
  anchor.insertAdjacentHTML("afterend",`
    <section class="music-analysis panel" id="music-intelligence">
      <div class="section-heading"><div><p class="eyebrow">MUSIC INTELLIGENCE · LOCAL</p><h2>Análisis musical</h2></div><span class="coming">Sin subir audio</span></div>
      <p class="hint">Estima tempo, tonalidad y acordes directamente desde el audio cargado. Los resultados son hipótesis y requieren revisión auditiva.</p>
      <button class="primary-button full" id="run-music-analysis">Analizar canción / selección A–B</button>
      <p class="analysis-status" id="music-analysis-status" role="status">Listo para analizar cuando haya audio decodificado.</p>
      <div class="analysis-summary" id="music-analysis-summary" hidden>
        <div class="analysis-metric"><small>TEMPO ESTIMADO</small><strong id="analysis-bpm">—</strong><span>BPM · aproximación</span></div>
        <div class="analysis-metric"><small>TONALIDAD PROBABLE</small><strong id="analysis-key">—</strong><span id="analysis-key-confidence">Pendiente</span></div>
      </div>
      <div class="analysis-chords" id="analysis-chords" hidden><strong>Mapa de acordes estimados</strong><div id="analysis-chord-list"></div></div>
      <p class="analysis-footnote">Método inicial: análisis espectral y correlación de perfiles armónicos. No es un modelo entrenado ni una transcripción definitiva; las inversiones, acordes extendidos, distorsión y mezclas densas pueden confundirlo.</p>
      <button class="outline-button full" id="export-music-analysis" disabled>Exportar informe JSON</button>
    </section>
  `);
  const $=s=>document.querySelector(s);
  let latest=null;
  $("#run-music-analysis").addEventListener("click",async()=>{
    const buffer=getBuffer();
    if(!buffer){$("#music-analysis-status").textContent="Primero importa una canción compatible.";return;}
    const range=getRange?.()||{};
    const fullSong=getScope?.()==="full";
    const useRange=!fullSong&&Number.isFinite(range.start)&&Number.isFinite(range.end)&&range.end>range.start;
    const scope=useRange?{start:range.start,end:range.end}:{start:0,end:buffer.duration};
    const button=$("#run-music-analysis");
    button.disabled=true;button.textContent="Analizando localmente…";
    $("#music-analysis-status").textContent="Calculando espectro, pulso y armonía. El audio no sale del dispositivo.";
    try{
      await new Promise(resolve=>setTimeout(resolve,30));
      latest=analyze(buffer,scope);
      onResults?.(latest);
      $("#analysis-bpm").textContent=latest.tempo?latest.tempo.bpm:"No estimado";
      $("#analysis-key").textContent=latest.key.name;
      $("#analysis-key-confidence").textContent="Indicador interno "+latest.key.score.toFixed(2)+" · no calibrado";
      $("#analysis-chord-list").replaceChildren();
      latest.chords.forEach(item=>{
        const chip=document.createElement("div");chip.className="chord-chip";
        const name=document.createElement("strong");name.textContent=item.name;
        const time=document.createElement("small");const s=Math.floor(item.time),m=Math.floor(s/60);time.textContent=String(m).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
        chip.append(name,time);$("#analysis-chord-list").append(chip);
      });
      $("#music-analysis-summary").hidden=false;$("#analysis-chords").hidden=false;$("#export-music-analysis").disabled=false;
      $("#music-analysis-status").textContent="Análisis terminado. Comprueba los resultados escuchando los fragmentos correspondientes.";
    }catch(error){$("#music-analysis-status").textContent=error.message||"No se pudo analizar este audio.";}
    finally{button.disabled=false;button.textContent="Volver a analizar";}
  });
  $("#export-music-analysis").addEventListener("click",()=>{
    if(!latest)return;
    const blob=new Blob([JSON.stringify({format:"rdpayne6-music-analysis",version:1,...latest},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="rdpayne6-music-analysis.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
