(() => {
 "use strict";
 const $=id=>document.getElementById(id),labels={easy:"かんたん",normal:"ふつう",hard:"むずかしい"};let current="easy";
 function render(rows){
  const root=$("leaderboard-list");root.replaceChildren();
  if(!rows.length){const p=document.createElement("p");p.className="ranking-empty";p.textContent="まだスコアがありません。最初のプレイヤーになろう！";root.append(p);return;}
  rows.forEach((row,index)=>{
   const item=document.createElement("article");item.className="ranking-row"+(index<3?" rank-top rank-"+(index+1):"");
   const rank=document.createElement("span");rank.className="ranking-rank";rank.textContent=String(index+1).padStart(2,"0");
   const player=document.createElement("div");player.className="ranking-player";
   if(row.avatar_url){const img=document.createElement("img");img.src=row.avatar_url;img.alt="";img.className="ranking-avatar";img.referrerPolicy="no-referrer";img.onerror=()=>img.remove();player.append(img);}
   const copy=document.createElement("div"),name=document.createElement("strong"),sub=document.createElement("small");copy.className="ranking-player-copy";name.textContent=row.display_name||"プレイヤー";sub.textContent="HOSHI プレイヤー";copy.append(name,sub);player.append(copy);
   const accuracy=document.createElement("span");accuracy.className="ranking-accuracy";accuracy.textContent=Number(row.accuracy||0).toFixed(1)+"%";
   const score=document.createElement("strong");score.className="ranking-score";score.textContent=Number(row.score||0).toLocaleString("ja-JP");
   item.append(rank,player,accuracy,score);root.append(item);
  });
 }
 async function load(){
  $("ranking-title").textContent=labels[current];$("ranking-status").textContent="読み込み中…";
  try{const {data,error}=await window.hoshiSupabase.from("hoshi_scores").select("user_id,display_name,avatar_url,score,accuracy,max_combo,updated_at").eq("difficulty",current).order("score",{ascending:false}).order("accuracy",{ascending:false}).order("max_combo",{ascending:false}).limit(50);if(error)throw error;render(data||[]);$("ranking-status").textContent="上位 "+(data||[]).length+" 名";}
  catch(error){console.error(error);$("ranking-status").textContent="読み込みに失敗しました";const p=$("leaderboard-list");p.textContent="ランキングを読み込めませんでした。時間をおいて再度お試しください。";}
 }
 document.querySelectorAll("[data-difficulty]").forEach(b=>b.addEventListener("click",()=>{current=b.dataset.difficulty;document.querySelectorAll(".ranking-tab").forEach(x=>x.classList.toggle("active",x===b));load();}));
 $("leaderboard-login").addEventListener("click",async()=>{if(window.hoshiAuth?.user){await window.hoshiSupabase.auth.signOut();location.reload();}else window.hoshiSignIn("leaderboard.html");});
 window.hoshiAuthReady.then(()=>{const user=window.hoshiAuth?.user,profile=window.hoshiAuth?.profile;$("leaderboard-user").textContent=user?(profile?.display_name||profile?.username||"ようこそ")+" さん":"ようこそ！";$("leaderboard-login").textContent=user?"ログアウト":"ログイン";load();});
})();