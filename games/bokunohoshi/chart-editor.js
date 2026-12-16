(() => {
  const $=id=>document.getElementById(id);
  const audio=$("audio-player"),canvas=$("waveform"),ctx=canvas.getContext("2d");
  let audioBuffer=null, audioContext=null, duration=60, pxPerSec=100, scrollX=0, selected=null, tool="tap", notes=[], dragging=null, chartId=0;
  let bpm=120,offset=0,difficulty="Normal",subdivision=1;
  const lanes=[...document.querySelectorAll(".lane")],laneWrap=$("lanes"),ruler=$("timeline-ruler"),timeline=$("timeline-scroll");
  function timeFmt(t){const m=Math.floor(t/60),s=(t%60).toFixed(3).padStart(6,"0");return String(m).padStart(2,"0")+":"+s;}
  function syncChart(){bpm=Number($("bpm").value)||120;offset=Number($("offset").value)||0;difficulty=$("difficulty").value;subdivision=Number($("subdivision").value)||1;render();}
  function contentWidth(){return Math.max(500,duration*pxPerSec);}
  function setWidth(){const w=contentWidth();laneWrap.style.width=w+"px";ruler.style.width=w+"px";renderRuler();}
  function renderRuler(){
    ruler.innerHTML="";const step=Math.max(1,Math.round(pxPerSec*60/bpm));
    const total=contentWidth();for(let x=0;x<total;x+=step){const t=document.createElement("span");t.className="ruler-tick";t.style.left=x+"px";t.textContent=timeFmt(x/pxPerSec).slice(0,5);ruler.appendChild(t);}
  }
  function drawWave(){
    const w=canvas.clientWidth||600,h=canvas.clientHeight||112,dpr=window.devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    ctx.strokeStyle="#303a5d";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();
    if(!audioBuffer){ctx.fillStyle="#7782a6";ctx.font="11px sans-serif";ctx.fillText("Import an audio file to display its waveform",14,h/2-9);return;}
    const data=audioBuffer.getChannelData(0),samples=Math.ceil(data.length/w),amp=h*.42;
    ctx.fillStyle="#9698ed";for(let x=0;x<w;x++){let min=1,max=-1;for(let j=0;j<samples;j++){const v=data[x*samples+j]||0;if(v<min)min=v;if(v>max)max=v;}ctx.fillRect(x,(1+min)*amp,1,Math.max(1,(max-min)*amp));}
  }
  function render(){
    setWidth();lanes.forEach(l=>l.innerHTML="");
    notes.forEach(n=>{
      const el=document.createElement("div");el.className="chart-note "+n.type+(selected===n.id?" selected":"");el.dataset.id=n.id;
      el.style.left=(n.time*pxPerSec)+"px";el.style.top=(n.lane*66+33)+"px";
      if(n.type==="hold")el.style.setProperty("--hold-height",Math.max(24,n.duration*pxPerSec)+"px");
      el.title=n.type+" · lane "+(n.lane+1)+" · "+timeFmt(n.time);
      lanes[n.lane].appendChild(el);
    });
    $("note-count").textContent=notes.length+" notes";
    $("delete-note").disabled=!selected;
    const n=notes.find(x=>x.id===selected);
    $("selected-details").innerHTML="";
    if(!n){$("selected-details").textContent="No note selected. Choose a tool and click the timeline to add notes.";return;}
    const wrap=document.createElement("div");wrap.className="note-fields";
    const info=document.createElement("span");info.textContent=n.type.toUpperCase()+" · LANE "+(n.lane+1);wrap.appendChild(info);
    [["Time (seconds)","time",n.time],["Duration (seconds)","duration",n.duration]].forEach(([label,key,value])=>{if(key==="duration"&&n.type!=="hold")return;const l=document.createElement("label");l.textContent=label;const input=document.createElement("input");input.type="number";input.min="0";input.step=".01";input.value=value;input.addEventListener("change",()=>{n[key]=Math.max(0,Number(input.value)||0);render();});l.appendChild(input);wrap.appendChild(l);});
    $("selected-details").appendChild(wrap);
  }
  function xToTime(e){const rect=laneWrap.getBoundingClientRect();return Math.max(0,(e.clientX-rect.left)/pxPerSec);}
  function snapTime(t){const beat=60/bpm/subdivision;return Math.max(0,Math.round((t-offset/1000)/beat)*beat+offset/1000);}
  function addNote(lane,time){const n={id:"note-"+(++chartId),lane,time:snapTime(time),type:tool,duration:tool==="hold"?(Number($("hold-length").value)||2)*60/bpm:0};notes.push(n);selected=n.id;render();}
  lanes.forEach((lane,i)=>{
    lane.addEventListener("pointerdown",e=>{
      const existing=e.target.closest(".chart-note");
      if(existing){const n=notes.find(x=>x.id===existing.dataset.id);if(!n)return;selected=n.id;
        if(tool==="select"){dragging={id:n.id,startX:e.clientX,original:n.time,lane:i};lane.setPointerCapture(e.pointerId);}render();return;}
      if(tool==="select"){selected=null;render();return;}
      addNote(i,xToTime(e));
    });
    lane.addEventListener("pointermove",e=>{if(!dragging)return;const n=notes.find(x=>x.id===dragging.id);if(!n)return;n.time=snapTime(dragging.original+(e.clientX-dragging.startX)/pxPerSec);n.lane=i;render();});
    lane.addEventListener("pointerup",()=>dragging=null);
    lane.addEventListener("pointercancel",()=>dragging=null);
  });
  document.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>{tool=b.dataset.tool;document.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x===b));}));
  ["bpm","offset","difficulty","subdivision"].forEach(id=>$(id).addEventListener("change",syncChart));
  $("hold-length").addEventListener("change",()=>{const n=notes.find(x=>x.id===selected);if(n&&n.type==="hold"){n.duration=(Number($("hold-length").value)||2)*60/bpm;render();}});
  $("delete-note").addEventListener("click",()=>{notes=notes.filter(n=>n.id!==selected);selected=null;render();});
  $("new-chart").addEventListener("click",()=>{if(!confirm("Start a new chart? Unsaved notes will be cleared."))return;notes=[];selected=null;syncChart();});
  $("export-chart").addEventListener("click",()=>{
    const chart={format:"boku-no-hoshi-chart",version:1,song:{title:"HOSHI",artist:"HOSHI",distribution:"OCO"},difficulty,bpm,offset,lanes:4,audio:{duration},notes:notes.slice().sort((a,b)=>a.time-b.time).map(({id,...n})=>n)};
    const blob=new Blob([JSON.stringify(chart,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="hoshi-"+difficulty.toLowerCase()+".json";a.click();URL.revokeObjectURL(url);
  });
  $("chart-file").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.format!=="boku-no-hoshi-chart"||!Array.isArray(data.notes))throw Error("Not a boku no hoshi chart");notes=data.notes.map((n,i)=>({...n,id:"note-"+(++chartId)}));$("bpm").value=data.bpm||120;$("offset").value=data.offset||0;$("difficulty").value=data.difficulty||"Normal";duration=Number(data.audio?.duration)||duration;selected=null;syncChart();}catch(err){alert("Could not import chart: "+err.message);}e.target.value="";});
  $("audio-file").addEventListener("change",async e=>{
    const file=e.target.files[0];if(!file)return;
    if(audio.src)URL.revokeObjectURL(audio.src);audio.src=URL.createObjectURL(file);audio.load();window.hoshiSetAudio(audio);$("audio-name").textContent=file.name;$("play-audio").disabled=false;$("stop-audio").disabled=false;
    try{audioContext=audioContext||new AudioContext();const buffer=await file.arrayBuffer();audioBuffer=await audioContext.decodeAudioData(buffer);duration=audioBuffer.duration;drawWave();setWidth();}catch(err){console.warn("Waveform decode failed",err);drawWave();}
  });
  $("play-audio").addEventListener("click",()=>audio.play().catch(()=>{}));$("stop-audio").addEventListener("click",()=>{audio.pause();audio.currentTime=0;});
  audio.addEventListener("timeupdate",()=>{$("current-time").textContent=timeFmt(audio.currentTime);$("playhead").style.left=(audio.currentTime*pxPerSec)+"px";});
  canvas.addEventListener("click",e=>{if(!audio.duration)return;const r=canvas.getBoundingClientRect();audio.currentTime=Math.max(0,Math.min(audio.duration,(e.clientX-r.left)/r.width*audio.duration));});
  $("zoom-in").addEventListener("click",()=>{pxPerSec=Math.min(300,pxPerSec*1.25);$("zoom-label").textContent=Math.round(1000/pxPerSec*10)/100+"s view";render();});
  $("zoom-out").addEventListener("click",()=>{pxPerSec=Math.max(30,pxPerSec/1.25);$("zoom-label").textContent=Math.round(1000/pxPerSec*10)/100+"s view";render();});
  timeline.addEventListener("scroll",()=>{scrollX=timeline.scrollLeft;});
  $("test-chart").addEventListener("click",()=>{const chart={bpm,offset,difficulty,notes:notes.map(n=>({...n,time:n.time}))};window.dispatchEvent(new CustomEvent("hoshi-test-chart",{detail:chart}));});
  window.addEventListener("hoshi-editor-visible",()=>{drawWave();});
  window.addEventListener("resize",drawWave);
  drawWave();render();
})();