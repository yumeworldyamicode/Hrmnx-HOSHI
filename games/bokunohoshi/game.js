(() => {
  const $ = (id) => document.getElementById(id);
  const views = ["home", "game", "editor"];
  function showView(name) {
    views.forEach(v => $(v + "-view")?.classList.toggle("active", v === name));
    document.querySelectorAll("[data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === name));
    if (name === "editor") window.dispatchEvent(new Event("hoshi-editor-visible"));
  }
  document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
  const chartState = { bpm:120, offset:0, difficulty:"Normal", notes:[] };
  window.hoshiChart = chartState;
  let running = false, raf = 0, startAt = 0, elapsed = 0, score = 0, combo = 0, judged = 0, hits = 0;
  let audio = null, audioUrl = null;
  const field = $("playfield");
  function loadChart(chart) {
    chartState.bpm = Number(chart.bpm) || 120;
    chartState.offset = Number(chart.offset) || 0;
    chartState.difficulty = chart.difficulty || "Normal";
    chartState.notes = Array.isArray(chart.notes) ? chart.notes.map((n,i)=>({...n,id:n.id ?? "n"+i, type:n.type||"tap", lane:Math.max(0,Math.min(3,Number(n.lane)||0)), time:Math.max(0,Number(n.time)||0), duration:Math.max(0,Number(n.duration)||0)})) : [];
  }
  function stopGame() { running=false; cancelAnimationFrame(raf); field.querySelectorAll(".note").forEach(n=>n.remove()); }
  function beginGame(chart) {
    if (chart) loadChart(chart);
    stopGame(); score=0;combo=0;judged=0;hits=0;elapsed=0;
    $("score").textContent="0000000";$("combo").textContent="0";$("accuracy").textContent="—";
    $("game-difficulty").textContent=chartState.difficulty.toUpperCase();
    $("judgement").textContent="READY";
    showView("game");
    if (audio && audio.readyState >= 2) { audio.currentTime=0; audio.play().catch(()=>{}); }
    startAt=performance.now(); running=true; frame();
  }
  function judge(lane, kind="tap") {
    if(!running)return;
    const t=(performance.now()-startAt)/1000;
    const candidates=chartState.notes.filter(n=>!n.done&&n.lane===lane&&Math.abs(n.time-t)<.22);
    if(!candidates.length){$("judgement").textContent="";return;}
    const n=candidates.sort((a,b)=>Math.abs(a.time-t)-Math.abs(b.time-t))[0];
    n.done=true;const delta=Math.abs(n.time-t);
    const label=delta<.055?"PERFECT":delta<.11?"GREAT":"GOOD";
    score+=label==="PERFECT"?1000:label==="GREAT"?700:400;combo++;hits++;judged++;
    $("judgement").textContent=label;$("combo").textContent=combo;$("score").textContent=String(score).padStart(7,"0");
    $("accuracy").textContent=(hits/judged*100).toFixed(1)+"%";
    const el=field.querySelector('[data-note="'+n.id+'"]');if(el)el.remove();
    if(n.type==="hold" && kind==="miss") combo=0;
  }
  function frame() {
    if(!running)return;
    const t=(performance.now()-startAt)/1000;
    chartState.notes.forEach(n=>{
      if(n.done)return;
      const y=field.clientHeight-62-(n.time-t)*310;
      if(y < -30)return;
      if(y > field.clientHeight+30){n.done=true;combo=0;judged++;$("combo").textContent="0";$("judgement").textContent="MISS";const e=field.querySelector('[data-note="'+n.id+'"]');e?.remove();return;}
      let el=field.querySelector('[data-note="'+n.id+'"]');
      if(!el){el=document.createElement("div");el.className="note "+n.type;el.dataset.note=n.id;field.appendChild(el);}
      el.style.left=((n.lane+.5)*25)+"%";el.style.top=y+"px";
      if(n.type==="hold")el.style.height=Math.max(24,n.duration*310)+"px";
    });
    if(!chartState.notes.some(n=>!n.done)) { $("judgement").textContent="COMPLETE"; running=false; if(audio)audio.pause(); }
    else raf=requestAnimationFrame(frame);
  }
  const keyLane={d:0,f:1,j:2,k:3};
  document.addEventListener("keydown",e=>{const lane=keyLane[e.key.toLowerCase()];if(lane!==undefined){e.preventDefault();judge(lane);}});
  field?.addEventListener("pointerdown",e=>{const r=field.getBoundingClientRect();const lane=Math.max(0,Math.min(3,Math.floor((e.clientX-r.left)/r.width*4)));judge(lane);});
  $("open-song").addEventListener("click",()=>beginGame());
  $("song-card").addEventListener("click",()=>beginGame());
  $("start-game").addEventListener("click",()=>beginGame());
  $("exit-game").addEventListener("click",()=>{stopGame();if(audio)audio.pause();showView("home");});
  window.addEventListener("hoshi-test-chart",e=>beginGame(e.detail));
  window.hoshiSetAudio = (el) => { audio=el; };
  window.hoshiShowView=showView;
  window.hoshiStopGame=stopGame;
  window.hoshiSetAudioUrl=(url)=>{audioUrl=url;};
  loadChart({bpm:120,offset:0,difficulty:"Normal",notes:[]});
})();