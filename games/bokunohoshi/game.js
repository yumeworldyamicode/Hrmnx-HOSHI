(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const OCO_TRACK_ID="1df9932f-4621-49ed-aaa2-78ec1dd6a55c";
  const OCO_STREAM_URL="https://bftgnubawqwvpbqkldpm.supabase.co/functions/v1/oco-stream-url";
  const OCO_RECORD_URL="https://bftgnubawqwvpbqkldpm.supabase.co/functions/v1/oco-record-stream";
  const API_KEY="sb_publishable_Uoky_Y8iSnzCu0wOa5_y-w_McGOJcJ4";
  const labels={easy:"かんたん",medium:"ふつう",hard:"むずかしい"};
  const views=["home-view","difficulty-view","game-view","result-view","editor-view"];
  let charts={},difficulty="medium",chart=null,notes=[],audio=null,stream=null,streamRecorded=false;
  let running=false,raf=0,startAt=0,score=0,combo=0,maxCombo=0,hits=0,judged=0,holdActive=null,lastRecordTry=0;
  let lastResult=null,gameStartTime=0,countdownRun=0,lastFrameAt=0;
  const TARGET_FPS=30,FRAME_INTERVAL=1000/TARGET_FPS;
  const NOTE_SPEED=430,NOTE_LEAD_IN=1.65;
  const field=$("playfield");
  let uiAudioContext=null;
  function initializeIntro(){
    const splash=$("hoshi-intro-screen");
    if(!splash)return;
    const logo=splash.querySelector(".hoshi-intro-logo");
    const fallback=splash.querySelector(".hoshi-intro-wordmark");
    if(logo){
      logo.addEventListener("error",()=>{logo.hidden=true;if(fallback)fallback.hidden=false;},{once:true});
      if(logo.complete&&logo.naturalWidth===0){logo.hidden=true;if(fallback)fallback.hidden=false;}
    }
    splash.classList.add("intro-running");
    window.setTimeout(()=>splash.classList.add("intro-loading"),1500);
    window.setTimeout(()=>{if(splash.isConnected)splash.remove();},6200);
  }
  initializeIntro();
  function playUiSound(kind="pop"){
    try{
      const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
      uiAudioContext ||= new AudioContext();if(uiAudioContext.state==="suspended")uiAudioContext.resume();
      const ctx=uiAudioContext,now=ctx.currentTime;
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=(kind==="spark"||kind==="golden")?"sine":"triangle";
      osc.frequency.setValueAtTime(kind==="golden"?2050:kind==="spark"?1250:720,now);
      osc.frequency.exponentialRampToValueAtTime(kind==="golden"?3200:kind==="spark"?2100:420,now+.11);
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(kind==="golden"?.075:kind==="spark"?.055:.045,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+.16);
      osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.17);
      if(kind==="spark"||kind==="golden"){const overtone=ctx.createOscillator(),og=ctx.createGain();overtone.type="sine";overtone.frequency.setValueAtTime(kind==="golden"?2800:1900,now+.025);og.gain.setValueAtTime(.0001,now);og.gain.exponentialRampToValueAtTime(.022,now+.03);og.gain.exponentialRampToValueAtTime(.0001,now+.22);overtone.connect(og);og.connect(ctx.destination);overtone.start(now);overtone.stop(now+.23);}
    }catch(error){console.debug("UI sound unavailable",error);}
  }
  document.addEventListener("click",event=>{const target=event.target.closest("button,a,[role=button]");if(target&&!target.disabled&&!target.hasAttribute("data-no-sound")){playUiSound("pop");window.setTimeout(()=>playUiSound("spark"),55);}},true);
  function playTouchShimmer(){
    try{
      const AudioContext=window.AudioContext||window.webkitAudioContext;
      if(!AudioContext)return;
      uiAudioContext ||= new AudioContext();
      if(uiAudioContext.state==="suspended")uiAudioContext.resume();
      const ctx=uiAudioContext,now=ctx.currentTime;
      const tones=[{frequency:1480,delay:0,duration:.22,level:.22},{frequency:1976,delay:.025,duration:.25,level:.19},{frequency:2489,delay:.055,duration:.27,level:.16},{frequency:2960,delay:.09,duration:.3,level:.13}];
      tones.forEach(({frequency,delay,duration,level})=>{
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type="sine";
        osc.frequency.setValueAtTime(frequency,now+delay);
        osc.frequency.exponentialRampToValueAtTime(frequency*1.16,now+delay+duration);
        gain.gain.setValueAtTime(.0001,now+delay);
        gain.gain.exponentialRampToValueAtTime(level,now+delay+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
        osc.connect(gain);gain.connect(ctx.destination);
        osc.start(now+delay);osc.stop(now+delay+duration+.01);
      });
    }catch(error){console.debug("Touch shimmer unavailable",error);}
  }
  function spawnHitParticles(clientX,clientY,golden=false){
    const rect=field?.getBoundingClientRect();
    const x=clientX===undefined?(rect?rect.left+rect.width/2:window.innerWidth/2):clientX;
    const y=clientY===undefined?(rect?rect.bottom-60:window.innerHeight/2):clientY;
    if(golden){for(let i=0;i<18;i++){const p=document.createElement("i");p.className="hoshi-golden-particle";p.style.left=x+"px";p.style.top=y+"px";p.style.setProperty("--gold-angle",(Math.PI*2*i/18)+"rad");document.body.append(p);setTimeout(()=>p.remove(),650);}}else window.hoshiSpawnShimmer?.(x,y);
  }
  function showView(id,transition){const current=views.find(v=>$(v)?.classList.contains("active"));if(current===id)return;const mode=transition||"black";views.forEach(v=>$(v)?.classList.toggle("active",v===id));if(mode!=="none")window.hoshiPageTransition?.(mode);window.scrollTo(0,0);if(id==="editor-view")window.dispatchEvent(new Event("hoshi-editor-visible"));}
  function fmtScore(n){return String(Math.max(0,Math.floor(n))).padStart(7,"0");}
  async function loadCharts(){
    const state=$("difficulty-state");
    try{
      const {data,error}=await window.hoshiSupabase.from("hoshi_charts").select("difficulty,chart,is_published").eq("is_published",true);
      if(error)throw error;
      charts=Object.fromEntries((data||[]).map(row=>[row.difficulty,row.chart]));
      state.textContent="３つの難易度から選べます。";
    }catch(error){console.error("譜面の読み込みに失敗しました",error);state.textContent="譜面を読み込めませんでした。時間をおいて再度お試しください。";}
  }
  async function refreshWelcome(){
    await window.hoshiAuthReady;
    const user=window.hoshiAuth?.user,profile=window.hoshiAuth?.profile;
    const name=profile?.display_name||profile?.username||user?.user_metadata?.display_name||"星の旅人";
    $("player-name").textContent=name;
    const headerName=$("welcome-name");if(headerName)headerName.textContent=user?name+" さん":"ようこそ！";
    const accountLabel=user?"ログアウト":"KiKi でログイン";
    const headerAccount=$("header-account-button");if(headerAccount)headerAccount.textContent=accountLabel;
    $("account-button").textContent=accountLabel;
    $("account-button").setAttribute("aria-label",accountLabel);
    
    await refreshHomeScore();
  }
  async function refreshHomeScore(){
    const display=$("home-score");if(!display)return;
    display.textContent=fmtScore(0);
    const user=window.hoshiAuth?.user;if(!user)return;
    try{
      const {data,error}=await window.hoshiSupabase.from("hoshi_scores").select("score").eq("user_id",user.id);
      if(error)throw error;
      const best=(data||[]).reduce((max,row)=>Math.max(max,Number(row.score)||0),0);
      display.textContent=fmtScore(best);
    }catch(error){console.debug("ベストスコアを読み込めませんでした",error);}
  }
  async function selectDifficulty(key,event){
    difficulty=key;chart=charts[key]||null;$("game-difficulty").textContent=labels[key];
    const loading=window.hoshiBeginLoadingTransition?.(event?.clientX,event?.clientY);
    showView("game-view","none");
    $("game-state-label").textContent="譜面を読み込んでいます";$("judgement").textContent="";
    try{
      await window.hoshiAuthReady;
      if(!charts[key])await loadCharts();
      chart=charts[key]||null;
      if(Array.isArray(chart?.notes)&&chart.notes.length){
        await startGame(undefined,()=>loading?.finish());
      }else{
        $("game-state-label").textContent="このコースの譜面はまだ公開されていません";
        $("judgement").textContent="もうすぐ あそべるよ";
        loading?.finish();
      }
    }catch(error){
      console.error("コースの準備に失敗しました",error);
      $("game-state-label").textContent="コースを準備できませんでした";
      $("judgement").textContent="もう一度ためしてね";
      loading?.finish();
    }
  }
  async function loadOcoAudio(){
    const response=await fetch(OCO_STREAM_URL,{method:"POST",headers:{"Content-Type":"application/json","apikey":API_KEY},body:JSON.stringify({track_id:OCO_TRACK_ID})});
    if(!response.ok)throw new Error("Clear の音源を読み込めませんでした。");
    const payload=await response.json();if(!payload.url)throw new Error("音源 URL がありません。");
    stream={id:payload.stream_session_id,token:payload.stream_token,startedAt:Date.now(),listenedSeconds:0,lastMediaTime:null,lastWallTime:null};streamRecorded=false;
    audio=$("game-audio");if(!audio){audio=document.createElement("audio");audio.id="game-audio";audio.preload="auto";document.body.append(audio);}
    audio.src=payload.url;audio.volume=.62;audio.currentTime=0;audio.load();if(!audio.dataset.hoshiStreamTracking){audio.addEventListener("playing",markStreamProgressBaseline);["pause","waiting","seeking","seeked","ratechange"].forEach(type=>audio.addEventListener(type,resetStreamProgressBaseline));audio.addEventListener("timeupdate",updateStreamProgress);audio.dataset.hoshiStreamTracking="1";}if(!audio.dataset.hoshiEnded){audio.addEventListener("ended",()=>{if(!running)return;notes.forEach(n=>{if(!n.done){n.done=true;judged++;combo=0;}});updateStats();finishGame();});audio.dataset.hoshiEnded="1";}return audio;
  }
  async function logGamePlay(){
    try{const user=window.hoshiAuth?.user;await window.hoshiSupabase.from("hoshi_game_plays").insert({user_id:user?.id||null,oco_track_id:OCO_TRACK_ID,difficulty});}catch(error){console.debug("ゲームプレイ記録を保存できませんでした",error);}
  }
  function markStreamProgressBaseline(){
    if(!stream||!audio)return;
    stream.lastMediaTime=audio.currentTime;stream.lastWallTime=performance.now();
  }
  function resetStreamProgressBaseline(){
    if(!stream)return;
    stream.lastMediaTime=null;stream.lastWallTime=null;
  }
  function updateStreamProgress(){
    if(!stream||!audio||audio.paused||audio.seeking){resetStreamProgressBaseline();return;}
    const now=performance.now(),mediaTime=audio.currentTime,rate=Math.max(.25,Number(audio.playbackRate)||1);
    if(stream.lastMediaTime!==null&&stream.lastWallTime!==null){
      const elapsed=Math.max(0,(now-stream.lastWallTime)/1000),mediaDelta=mediaTime-stream.lastMediaTime;
      if(elapsed>0&&mediaDelta>0&&mediaDelta<=elapsed*rate+.35)stream.listenedSeconds+=Math.min(elapsed,mediaDelta/rate);
    }
    stream.lastMediaTime=mediaTime;stream.lastWallTime=now;
  }
  async function recordOfficialStream(){
    if(!stream||streamRecorded||!audio||audio.paused||stream.listenedSeconds<30||Date.now()-stream.startedAt<30000)return;
    const now=Date.now();if(now-lastRecordTry<5000)return;lastRecordTry=now;
    try{const response=await fetch(OCO_RECORD_URL,{method:"POST",headers:{"Content-Type":"application/json","apikey":API_KEY},body:JSON.stringify({stream_session_id:stream.id,stream_token:stream.token})});if(!response.ok)return;const data=await response.json();if(data.counted||data.reason==="already_counted")streamRecorded=true;}catch(error){console.debug("Clear stream count will retry",error);}
  }
  function resetRun(){
    cancelAnimationFrame(raf);running=false;score=0;combo=0;maxCombo=0;hits=0;judged=0;holdActive=null;
    notes=(chart?.notes||[]).map((n,i)=>({...n,id:n.id||"n"+i,done:false,hit:false}));
    $("score").textContent=fmtScore(0);$("combo").textContent="0";$("accuracy").textContent="—";$("judgement").textContent="準備完了";
    field.querySelectorAll(".note").forEach(el=>el.remove());
  }
  function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}
  async function runCountdown(){
    const token=++countdownRun,display=$("countdown");
    for(const word of ["3","2","1","GO!"]){
      if(token!==countdownRun)return false;
      display.textContent=word;playUiSound(word==="GO!"?"spark":"pop");
      await wait(word==="GO!"?360:620);
    }
    display.textContent="";return token===countdownRun;
  }
  async function startGame(customChart,onPrepared){
    if(customChart?.difficulty){difficulty=customChart.difficulty;$("game-difficulty").textContent=labels[difficulty]||"ふつう";}
    chart=customChart||charts[difficulty];
    if(!chart||!Array.isArray(chart.notes)||chart.notes.length===0){$("judgement").textContent="譜面準備中";$("game-state-label").textContent="このコースの譜面はまだ公開されていません";return;}
    resetRun();$("game-state-label").textContent="音源をじゅんび中";$("judgement").textContent="";
    try{
      await window.hoshiAuthReady;
      const player=await loadOcoAudio();
      onPrepared?.();
      $("game-state-label").textContent="まもなく はじまるよ";
      if(!await runCountdown())return;
      await player.play();
      await logGamePlay();
      startAt=performance.now();gameStartTime=Date.now();lastFrameAt=0;running=true;$("game-state-label").textContent="プレイ中";raf=requestAnimationFrame(frame);
    }catch(error){onPrepared?.();console.error(error);$("game-state-label").textContent=error.message||"再生できませんでした";}
  }
  function noteTime(n){return Number(n.time||0)+Number(chart?.offset||0)/1000+NOTE_LEAD_IN;}
  function updateStats(){
    $("score").textContent=fmtScore(score);$("combo").textContent=String(combo);$("accuracy").textContent=(judged?hits/judged*100:0).toFixed(1)+"%";
  }
  function judge(lane,kind="tap"){
    if(!running)return;
    const t=audio&&!audio.paused?audio.currentTime:(performance.now()-startAt)/1000;
    const candidates=notes.filter(n=>!n.done&&!n.hit&&n.lane===lane&&Math.abs(noteTime(n)-t)<.18&&(!["left","right","flick"].includes(n.type)||kind!=="miss"));
    if(!candidates.length)return;
    const n=candidates.sort((a,b)=>Math.abs(noteTime(a)-t)-Math.abs(noteTime(b)-t))[0];
    const delta=Math.abs(noteTime(n)-t);
    if(n.type==="hold"&&kind==="down"){
      n.hit=true;
      holdActive={note:n,lane,started:t,endsAt:noteTime(n)+Math.max(.15,Number(n.duration)||0)};
      $("judgement").textContent="ホールド！";
      playUiSound("spark");
      return;
    }
    n.done=true;n.hit=true;const grade=delta<.055?"パーフェクト":delta<.11?"グレート":"グッド";
    score+=(grade==="パーフェクト"?1000:grade==="グレート"?700:400)*(n.golden?2:1);combo++;maxCombo=Math.max(maxCombo,combo);hits++;judged++;
    $("judgement").textContent=n.golden?"ゴールデン "+grade:grade;playUiSound(n.golden?"golden":"spark");spawnHitParticles(undefined,undefined,n.golden);updateStats();field.querySelector('[data-note="'+n.id+'"]')?.remove();
  }
  function completeHold(note){
    if(!holdActive||holdActive.note!==note)return;
    note.done=true;score+=1500*(note.golden?2:1);combo++;maxCombo=Math.max(maxCombo,combo);hits++;judged++;
    $("judgement").textContent=note.golden?"ゴールデンホールド成功！":"ホールド成功！";playUiSound(note.golden?"golden":"spark");spawnHitParticles(undefined,undefined,note.golden);
    field.querySelector('[data-note="'+note.id+'"]')?.remove();
    holdActive=null;updateStats();
  }
  function releaseHold(lane){
    if(!holdActive||holdActive.lane!==lane)return;
    const t=audio&&!audio.paused?audio.currentTime:(performance.now()-startAt)/1000;
    const note=holdActive.note;
    if(t>=holdActive.endsAt-.025){completeHold(note);return;}
    note.done=true;combo=0;judged++;
    $("judgement").textContent="ホールド ミス";
    field.querySelector('[data-note="'+note.id+'"]')?.remove();
    holdActive=null;updateStats();
  }
  function frame(timestamp){
    if(!running)return;
    if(timestamp-lastFrameAt<FRAME_INTERVAL){raf=requestAnimationFrame(frame);return;}
    lastFrameAt=timestamp;
    const t=audio&&!audio.paused?audio.currentTime:(performance.now()-startAt)/1000;
    notes.forEach(n=>{
      if(n.done)return;
      const el=field.querySelector('[data-note="'+n.id+'"]');
      if(n.type==="hold"&&n.hit){
        if(holdActive?.note!==n)return;
        const remaining=holdActive.endsAt-t;
        if(remaining<=0){completeHold(n);return;}
        if(el){const height=Math.max(8,remaining*NOTE_SPEED);el.style.height=height+"px";el.style.top=(field.clientHeight-60-height/2)+"px";}
        return;
      }
      const y=field.clientHeight-60-(noteTime(n)-t)*NOTE_SPEED;
      if(y<-32)return;
      if(y>field.clientHeight+30){n.done=true;combo=0;judged++;$("judgement").textContent="ミス";el?.remove();updateStats();return;}
      const noteEl=el||document.createElement("div");
      if(!el){noteEl.className="note "+n.type+(n.golden?" golden":"");noteEl.dataset.note=n.id;field.append(noteEl);}
      noteEl.style.left=((n.lane+.5)*25)+"%";
      if(n.type==="hold"){
        const height=Math.max(28,(Number(n.duration)||.5)*NOTE_SPEED);
        noteEl.style.height=height+"px";
        noteEl.style.top=(y-height/2)+"px";
      }else noteEl.style.top=y+"px";
    });
    recordOfficialStream();
    if(notes.every(n=>n.done)){finishGame();return;}
    raf=requestAnimationFrame(frame);
  }
  async function saveScore(result){
    const user=window.hoshiAuth?.user;if(!user){$("result-save").textContent="ランキングに記録するにはログインしてください。";return;}
    const profile=window.hoshiAuth?.profile||{};
    const payload={user_id:user.id,difficulty,score:result.score,accuracy:Number(result.accuracy),max_combo:result.maxCombo,display_name:profile.display_name||profile.username||user.user_metadata?.display_name||"プレイヤー",avatar_url:profile.avatar_url||null};
    try{
      const {data:old,error:readError}=await window.hoshiSupabase.from("hoshi_scores").select("score").eq("user_id",user.id).eq("difficulty",difficulty).maybeSingle();if(readError)throw readError;
      if(!old||result.score>old.score){const {error}=await window.hoshiSupabase.from("hoshi_scores").upsert(payload,{onConflict:"user_id,difficulty"});if(error)throw error;$("result-save").textContent="ベストスコアをランキングに保存しました。";}
      else $("result-save").textContent="今回のスコアは保存済みのベストスコアを更新しませんでした。";
      await refreshHomeScore();
    }catch(error){console.error("スコア保存エラー",error);$("result-save").textContent="スコアを保存できませんでした。";}
  }
  function finishGame(){
    running=false;cancelAnimationFrame(raf);if(audio)audio.pause();
    const accuracy=judged?hits/judged*100:0,rank=accuracy>=99?"S":accuracy>=95?"A":accuracy>=85?"B":accuracy>=70?"C":"D";
    lastResult={score,accuracy,maxCombo,rank};
    $("result-score").textContent=fmtScore(score);$("result-accuracy").textContent=accuracy.toFixed(1)+"%";$("result-combo").textContent=String(maxCombo);$("result-rank").textContent=rank;
    showView("result-view");saveScore(lastResult);
  }
  function quitGame(){countdownRun++;running=false;cancelAnimationFrame(raf);if(audio)audio.pause();$("countdown").textContent="";if(window.hoshiNavigate)window.hoshiNavigate("./leaderboard.html","black");else location.href="./leaderboard.html";}
  const keys={d:0,f:1,j:2,k:3};
  let pointerHoldLane=null;
  document.addEventListener("keydown",e=>{const lane=keys[e.key.toLowerCase()];if(lane!==undefined&&!e.repeat){e.preventDefault();playTouchShimmer();spawnHitParticles((lane+.5)*field.clientWidth/4+field.getBoundingClientRect().left,field.getBoundingClientRect().bottom-60);judge(lane,"down");}});
  document.addEventListener("keyup",e=>{const lane=keys[e.key.toLowerCase()];if(lane!==undefined)releaseHold(lane);});
  field?.addEventListener("pointerdown",e=>{const r=field.getBoundingClientRect(),lane=Math.max(0,Math.min(3,Math.floor((e.clientX-r.left)/r.width*4)));pointerHoldLane=lane;playTouchShimmer();judge(lane,"down");field.setPointerCapture?.(e.pointerId);});
  field?.addEventListener("pointerup",()=>{if(pointerHoldLane!==null)releaseHold(pointerHoldLane);pointerHoldLane=null;});
  field?.addEventListener("pointercancel",()=>{if(pointerHoldLane!==null)releaseHold(pointerHoldLane);pointerHoldLane=null;});
  $("open-play").addEventListener("click",()=>{showView("difficulty-view");});
  $("song-card")?.addEventListener("click",()=>showView("difficulty-view"));
  document.querySelectorAll("[data-difficulty]").forEach(b=>b.addEventListener("click",e=>{selectDifficulty(b.dataset.difficulty,e);}));
  
  $("game-back").addEventListener("click",quitGame);$("quit-game").addEventListener("click",quitGame);
  $("retry-game").addEventListener("click",()=>{showView("game-view");startGame();});
  $("result-home").addEventListener("click",()=>{showView("home-view");});
  const handleAccountClick=async()=>{if(window.hoshiAuth?.user){await window.hoshiSupabase.auth.signOut();location.reload();}else window.hoshiSignIn("index.html");};
  $("account-button").textContent=window.hoshiAuth?.user?"ログアウト":"KiKi でログイン";
  $("account-button").addEventListener("click",handleAccountClick);
  
  document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
  window.addEventListener("hoshi-test-chart",e=>{chart=e.detail;if(chart?.difficulty){difficulty=chart.difficulty;$("game-difficulty").textContent=labels[difficulty]||"ふつう";}showView("game-view");startGame(chart);});
  window.hoshiShowView=showView;window.hoshiStartGame=startGame;window.hoshiLoadCharts=loadCharts;
  window.hoshiAuthReady.then(()=>{refreshWelcome();loadCharts();const account=$("account-button");if(account)account.textContent=window.hoshiAuth?.user?"ログアウト":"KiKi でログイン";});
})();