import "./rhythm-visualizer.css";

export function initRhythmVisualizer({getAudio,getResults}){
  const anchor=document.querySelector("#rhythm-structure");
  if(!anchor||document.querySelector("#rhythm-visualizer"))return;
  anchor.insertAdjacentHTML("afterend",`
    <section class="rhythm-visualizer panel" id="rhythm-visualizer">
      <div class="section-heading"><div><p class="eyebrow">LIVE STUDY GUIDE</p><h2>Guía instrumental visual</h2></div><span class="coming">Sincronizada</span></div>
      <p class="hint">La animación sigue los pulsos detectados mientras se reproduce el audio. Es una guía de tiempo, no una transcripción de golpes de batería.</p>
      <div class="rv-stage">
        <canvas id="rv-canvas" aria-label="Animación de un pad de percusión que marca los pulsos detectados"></canvas>
        <div class="rv-overlay"><span id="rv-beat">—</span><small id="rv-count">ESPERANDO ANÁLISIS</small></div>
      </div>
      <div class="rv-readout"><div><small>TEMPO DEL ANÁLISIS</small><strong id="rv-bpm">— BPM</strong></div><div><small>POSICIÓN</small><strong id="rv-position">00:00.0</strong></div></div>
      <p class="rv-status" id="rv-status">Analiza primero el ritmo y después pulsa reproducir.</p>
    </section>`);
  const $=s=>document.querySelector(s),canvas=$("#rv-canvas"),ctx=canvas.getContext("2d");
  const audio=getAudio();let raf=0,lastBeat=-1,resizeObserver=null;
  const fmt=t=>{const m=Math.floor(t/60),s=(t%60).toFixed(1).padStart(4,"0");return String(m).padStart(2,"0")+":"+s};
  function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(d,0,0,d,0,0)}
  function draw(){
    const r=canvas.getBoundingClientRect(),w=r.width,h=r.height,dpr=Math.min(window.devicePixelRatio||1,2);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const result=getResults?.(),beats=result?.beats||[],t=audio?.currentTime||0;
    let index=-1;for(let i=0;i<beats.length&&beats[i].time<=t+.015;i++)index=i;
    const beat=index>=0?beats[index]:null,delta=beat?t-beat.time:99,period=60/(result?.tempo?.bpm||100),active=delta>=0&&delta<Math.min(.34,period*.7),strength=beat?.strength||0,accent=beat&&index%4===0;
    const cx=w/2,cy=h*.56,radius=Math.min(w*.22,h*.31),pulse=active?1+Math.exp(-delta*13)*.14:1;
    ctx.fillStyle="#211d2b";ctx.beginPath();ctx.ellipse(cx,cy+radius*.42,radius*1.35,radius*.35,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=accent&&active?"#d5c3ff":"#a99ac5";ctx.strokeStyle="#e0d4ff";ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(cx,cy,radius*pulse,radius*.32*pulse,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle=active?"#f4eaff":"#9d91b2";ctx.lineWidth=7;ctx.lineCap="round";
    const swing=active?Math.sin(Math.min(1,delta/.16)*Math.PI)*.48:0;
    const sx=cx+radius*.95,sy=cy-radius*.8,ex=cx+radius*.2,ey=cy-radius*.2+swing*radius;
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.stroke();
    ctx.fillStyle=active?"#fff":"#b9afc9";ctx.beginPath();ctx.arc(ex,ey,7,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#c8bdd8";ctx.font="11px system-ui";ctx.textAlign="center";ctx.fillText("PAD DE PERCUSIÓN · PULSO ESTIMADO",cx,h-12);
    $("#rv-position").textContent=fmt(t);
    if(result){$("#rv-bpm").textContent=result.tempo.bpm+" BPM";$("#rv-beat").textContent=beat?"PULSO "+(index+1):"—";$("#rv-count").textContent=beat?(accent?"ACENTO DE REFERENCIA":"PULSO DETECTADO"):"ESPERANDO EL PRIMER PULSO";$("#rv-status").textContent=audio.paused?"Pulsa reproducir para ver la guía sincronizada.":active?"Pulso detectado en reproducción.":"Reproducción en curso · esperando el siguiente pulso."}
    else{$("#rv-beat").textContent="—";$("#rv-count").textContent="ESPERANDO ANÁLISIS";$("#rv-status").textContent="Ejecuta «Analizar ritmo y estructura» para generar la rejilla de pulsos."}
    lastBeat=index;
    if(audio&&!audio.paused)raf=requestAnimationFrame(draw);
  }
  function start(){cancelAnimationFrame(raf);draw()}
  function stop(){cancelAnimationFrame(raf);draw()}
  if(audio){audio.addEventListener("play",start);audio.addEventListener("pause",stop);audio.addEventListener("seeked",start);audio.addEventListener("timeupdate",()=>{if(audio.paused)draw()});audio.addEventListener("ended",stop)}
  if("ResizeObserver"in window){resizeObserver=new ResizeObserver(()=>{resize();draw()});resizeObserver.observe(canvas)}else window.addEventListener("resize",()=>{resize();draw()});
  resize();draw();
}
