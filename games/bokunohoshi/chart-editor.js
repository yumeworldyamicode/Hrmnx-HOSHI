(() => {
 "use strict";
 const $=id=>document.getElementById(id),audio=$("audio-player"),canvas=$("waveform"),ctx=canvas.getContext("2d");
 let audioBuffer=null,audioContext=null,duration=60,pxPerSec=100,selected=null,tool="tap",notes=[],dragging=null,nextId=0,bpm=117.45,offset=0,difficulty="medium",subdivision=1;
 const lanes=[...document.querySelectorAll(".lane")],laneWrap=$("lanes"),ruler=$("timeline-ruler"),timeline=$("timeline-scroll");
 const labels={easy:"かんたん",medium:"ふつう",hard:"むずかしい"};
 const fmt=t=>{const m=Math.floor(t/60),s=(t%60).toFixed(3).padStart(6,"0");return String(m).padStart(2,"0")+":"+s;};
 function staff(){return !!window.hoshiAuth?.isEmployee;}
 function sync(){bpm=Number($("bpm").value)||120;offset=Number($("offset").value)||0;difficulty=$("difficulty").value;subdivision=Number($("subdivision").value)||1;render();}
 function width(){return Math.max(500,duration*pxPerSec);}
 function setWidth(){const w=width();laneWrap.style.width=w+"px";ruler.style.width=w+"px";renderRuler();}
 function renderRuler(){ruler.replaceChildren();const step=Math.max(1,Math.round(pxPerSec*60/bpm));for(let x=0;x<width();x+=step){const tick=document.createElement("span");tick.className="ruler-tick";tick.style.left=x+"px";tick.textContent=fmt(x/pxPerSec).slice(0,5);ruler.append(tick);}}
 function drawWave(){
  const w=canvas.clientWidth||600,h=canvas.clientHeight||112,dpr=devicePixelRatio||1;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.strokeStyle="#ead8eb";ctx.beginPath();ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();
  if(!audioBuffer){ctx.fillStyle="#a18aa6";ctx.font="11px sans-serif";ctx.fillText("音源を読み込むと波形が表示されます",14,h/2-8);return;}
  const data=audioBuffer.getChannelData(0),samples=Math.max(1,Math.ceil(data.length/w)),amp=h*.42;ctx.fillStyle="#c48bce";
  for(let x=0;x<w;x++){let min=1,max=-1;for(let j=0;j<samples;j++){const v=data[x*samples+j]||0;min=Math.min(min,v);max=Math.max(max,v);}ctx.fillRect(x,(1+min)*amp,1,Math.max(1,(max-min)*amp));}
 }
 function render(){
  setWidth();lanes.forEach(l=>l.replaceChildren());
  notes.forEach(n=>{const el=document.createElement("div");el.className="chart-note "+n.type+(n.golden?" golden":"")+(selected===n.id?" selected":"");el.dataset.id=n.id;el.style.left=n.time*pxPerSec+"px";if(n.type==="hold")el.style.width=Math.max(18,n.duration*pxPerSec)+"px";el.title=n.type+" · "+(n.lane+1)+" · "+fmt(n.time);lanes[n.lane].append(el);});
  $("note-count").textContent=notes.length+" ノーツ";$("delete-note").disabled=!selected;
  const n=notes.find(x=>x.id===selected),root=$("selected-details");root.replaceChildren();
  if(!n){root.textContent="ノーツを選択してください。";root.className="empty-note";return;}
  root.className="note-fields";const info=document.createElement("span");info.textContent=((n.golden?"ゴールデン ":"")+({tap:"タップ",hold:"ホールド",flick:"フリック",left:"左フリック",right:"右フリック"}[n.type]||"ノーツ"))+" · レーン "+(n.lane+1);root.append(info);
  [["タイミング (秒)","time",n.time],["長さ (秒)","duration",n.duration]].forEach(([label,key,value])=>{if(key==="duration"&&n.type!=="hold")return;const l=document.createElement("label");l.textContent=label;const input=document.createElement("input");input.type="number";input.min="0";input.step=".01";input.value=value;input.addEventListener("change",()=>{n[key]=Math.max(0,Number(input.value)||0);render();});l.append(input);root.append(l);});
 }
 function xToTime(e){const rect=laneWrap.getBoundingClientRect();return Math.max(0,(e.clientX-rect.left)/pxPerSec);}
 function snap(t){const beat=60/bpm/subdivision;return Math.max(0,Math.round(t/beat)*beat);}
 function add(lane,time){const golden=tool==="golden"||tool==="golden-hold";const hold=tool==="hold"||tool==="golden-hold";const n={id:"note-"+(++nextId),lane,time:snap(time),type:hold?"hold":"tap",golden,duration:hold?(Number($("hold-length").value)||2)*60/bpm:0};notes.push(n);selected=n.id;render();}
 lanes.forEach((lane,i)=>{
  lane.addEventListener("pointerdown",e=>{if(!staff())return;const existing=e.target.closest(".chart-note");
   if(existing){const n=notes.find(x=>x.id===existing.dataset.id);if(!n)return;selected=n.id;if(tool==="select"){dragging={id:n.id,startX:e.clientX,original:n.time,lane:i};lane.setPointerCapture(e.pointerId);}render();return;}
   if(tool==="select"){selected=null;render();return;}add(i,xToTime(e));
  });
  lane.addEventListener("pointermove",e=>{if(!dragging)return;const n=notes.find(x=>x.id===dragging.id);if(!n)return;n.time=snap(dragging.original+(e.clientX-dragging.startX)/pxPerSec);const rect=laneWrap.getBoundingClientRect();n.lane=Math.max(0,Math.min(3,Math.floor((e.clientY-rect.top)/72)));render();});
  lane.addEventListener("pointerup",()=>dragging=null);lane.addEventListener("pointercancel",()=>dragging=null);
 });
 document.querySelectorAll("[data-tool]").forEach(b=>b.addEventListener("click",()=>{tool=b.dataset.tool;document.querySelectorAll("[data-tool]").forEach(x=>x.classList.toggle("active",x===b));}));
 ["bpm","offset","difficulty","subdivision"].forEach(id=>$(id).addEventListener("change",async()=>{if(id==="difficulty")await loadChart();sync();}));
 $("hold-length").addEventListener("change",()=>{const n=notes.find(x=>x.id===selected);if(n&&n.type==="hold"){n.duration=(Number($("hold-length").value)||2)*60/bpm;render();}});
 $("delete-note").addEventListener("click",()=>{notes=notes.filter(n=>n.id!==selected);selected=null;render();});
 $("new-chart").addEventListener("click",()=>{if(!staff())return;notes=[];selected=null;sync();});
 function chartData(){return {format:"boku-no-hoshi-chart",version:1,song:{title:"HOSHI",artist:"HOSHI",oco_track_id:"1df9932f-4621-49ed-aaa2-78ec1dd6a55c"},difficulty,bpm,offset,lanes:4,audio:{duration},notes:notes.slice().sort((a,b)=>a.time-b.time).map(({id,...n})=>n)};}
 function validateChart(data){if(!data||data.format!=="boku-no-hoshi-chart"||!Array.isArray(data.notes))throw new Error("譜面 JSON の形式が正しくありません。");if(!["easy","medium","hard"].includes(data.difficulty||difficulty))throw new Error("難易度が正しくありません。");const chartBpm=Number(data.bpm),chartOffset=Number(data.offset||0);if(!Number.isFinite(chartBpm)||chartBpm<1||chartBpm>400)throw new Error("BPM は 1〜400 の範囲で指定してください。");if(!Number.isFinite(chartOffset)||Math.abs(chartOffset)>60000)throw new Error("オフセットは -60000〜60000 ms の範囲で指定してください。");if(data.notes.length===0)throw new Error("譜面には少なくとも１つのノーツを配置してください。");for(const [i,n] of data.notes.entries()){if(!n||!Number.isInteger(Number(n.lane))||Number(n.lane)<0||Number(n.lane)>3||!Number.isFinite(Number(n.time))||Number(n.time)<0||!["tap","hold","flick","left","right"].includes(n.type))throw new Error((i+1)+" 番目のノーツに不正な値があります。");if(n.type==="hold"&&(!Number.isFinite(Number(n.duration))||Number(n.duration)<=0))throw new Error((i+1)+" 番目のホールドの長さが正しくありません。");}return data;}
 async function loadChart(){
  if(!staff())return;difficulty=$("difficulty").value;
  try{const {data,error}=await window.hoshiSupabase.from("hoshi_charts").select("chart").eq("difficulty",difficulty).maybeSingle();if(error)throw error;const c=data?.chart||{};notes=Array.isArray(c.notes)?c.notes.map((n,i)=>({...n,id:"note-"+(++nextId)})):[];$("bpm").value=c.bpm||117.45;$("offset").value=c.offset||0;duration=Number(c.audio?.duration)||duration;selected=null;sync();}
  catch(error){console.error(error);$("staff-notice").textContent="譜面を読み込めませんでした。";}
 }
 $("save-chart").addEventListener("click",async()=>{if(!staff())return alert("Nemawashi の従業員のみ保存できます。");const button=$("save-chart");button.disabled=true;try{const chart=validateChart(chartData());const {error}=await window.hoshiSupabase.from("hoshi_charts").upsert({difficulty,chart,is_published:false,updated_by:window.hoshiAuth.user.id,updated_at:new Date().toISOString()},{onConflict:"difficulty"});if(error)throw error;if($("publish-status"))$("publish-status").textContent="下書きを保存しました。まだ公開されていません。";alert(labels[difficulty]+" の下書きを保存しました。");}catch(error){console.error(error);alert("保存できませんでした: "+error.message);}finally{button.disabled=false;}});
 const publishButton=$("publish-chart");if(publishButton)publishButton.addEventListener("click",async()=>{if(!staff())return alert("Nemawashi の従業員のみ公開できます。");const button=$("publish-chart");button.disabled=true;try{const chart=validateChart(chartData());const saved=await window.hoshiSupabase.from("hoshi_charts").upsert({difficulty,chart,is_published:false,updated_by:window.hoshiAuth.user.id,updated_at:new Date().toISOString()},{onConflict:"difficulty"});if(saved.error)throw saved.error;const {error}=await window.hoshiSupabase.from("hoshi_charts").update({is_published:true,updated_at:new Date().toISOString()}).eq("difficulty",difficulty);if(error)throw error;if($("publish-status"))$("publish-status").textContent="公開済み";alert(labels[difficulty]+" の譜面を公開しました。");window.hoshiLoadCharts?.();}catch(error){console.error(error);alert("公開できませんでした: "+error.message);}finally{button.disabled=false;}});
 $("export-chart").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(chartData(),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="hoshi-"+difficulty+".json";a.click();URL.revokeObjectURL(url);});
 $("chart-file").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=validateChart(JSON.parse(await file.text()));difficulty=data.difficulty||difficulty;$("difficulty").value=difficulty;notes=data.notes.map(n=>({...n,lane:Number(n.lane),time:Number(n.time),duration:Number(n.duration)||0,id:"note-"+(++nextId)}));$("bpm").value=data.bpm;$("offset").value=Number(data.offset)||0;duration=Number(data.audio?.duration)||duration;selected=null;sync();}catch(error){alert(error.message);}e.target.value="";});
 $("audio-file").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(audio.src)URL.revokeObjectURL(audio.src);audio.src=URL.createObjectURL(file);audio.load();$("audio-name").textContent=file.name;$("play-audio").disabled=false;$("stop-audio").disabled=false;try{audioContext=audioContext||new AudioContext();audioBuffer=await audioContext.decodeAudioData(await file.arrayBuffer());duration=audioBuffer.duration;drawWave();render();}catch(error){console.warn(error);drawWave();}});
 $("load-oco-audio").addEventListener("click",async()=>{if(!staff())return;const b=$("load-oco-audio");b.disabled=true;try{const response=await fetch("https://bftgnubawqwvpbqkldpm.supabase.co/functions/v1/oco-stream-url",{method:"POST",headers:{"Content-Type":"application/json","apikey":"sb_publishable_Uoky_Y8iSnzCu0wOa5_y-w_McGOJcJ4"},body:JSON.stringify({track_id:"1df9932f-4621-49ed-aaa2-78ec1dd6a55c"})});if(!response.ok)throw new Error("Clear の公式音源を取得できませんでした。");const payload=await response.json();audio.src=payload.url;audio.load();audioBuffer=await audioContextOrCreate().decodeAudioData(await (await fetch(payload.url)).arrayBuffer());duration=audioBuffer.duration;$("audio-name").textContent="HOSHI · Clear 公式音源";$("play-audio").disabled=false;$("stop-audio").disabled=false;drawWave();render();}catch(error){alert(error.message||"音源を読み込めませんでした。");}finally{b.disabled=false;}});
 function audioContextOrCreate(){audioContext=audioContext||new AudioContext();return audioContext;}
 $("play-audio").addEventListener("click",()=>audio.play().catch(()=>{}));$("stop-audio").addEventListener("click",()=>{audio.pause();audio.currentTime=0;});
 audio.addEventListener("timeupdate",()=>{$("current-time").textContent=fmt(audio.currentTime);$("playhead").style.left=audio.currentTime*pxPerSec+"px";});
 canvas.addEventListener("click",e=>{if(!audio.duration)return;const r=canvas.getBoundingClientRect();audio.currentTime=Math.max(0,Math.min(audio.duration,(e.clientX-r.left)/r.width*audio.duration));});
 $("zoom-in").addEventListener("click",()=>{pxPerSec=Math.min(300,pxPerSec*1.25);$("zoom-label").textContent=Math.round(1000/pxPerSec*10)/100+"秒表示";render();});
 $("zoom-out").addEventListener("click",()=>{pxPerSec=Math.max(30,pxPerSec/1.25);$("zoom-label").textContent=Math.round(1000/pxPerSec*10)/100+"秒表示";render();});
 $("test-chart").addEventListener("click",()=>{if(!staff())return;window.dispatchEvent(new CustomEvent("hoshi-test-chart",{detail:chartData()}));});
 window.addEventListener("hoshi-editor-visible",()=>{drawWave();if(staff())loadChart();});
 window.addEventListener("hoshi-editor-authorized",()=>{if(!staff())return;$("save-chart").disabled=false;const publish=$("publish-chart");if(publish)publish.disabled=false;loadChart();});
 window.hoshiAuthReady.then(()=>{const allowed=staff();$("editor-view").classList.toggle("staff-denied",!allowed);$("staff-notice").hidden=allowed;$("save-chart").disabled=!allowed;document.querySelectorAll(".staff-only").forEach(x=>x.hidden=!allowed);if(allowed)loadChart();const publish=$("publish-chart");if(publish)publish.disabled=!allowed;});
 window.addEventListener("resize",drawWave);drawWave();render();
})();