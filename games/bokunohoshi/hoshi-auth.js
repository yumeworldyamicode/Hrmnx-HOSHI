(() => {
  "use strict";
  const URL="https://bftgnubawqwvpbqkldpm.supabase.co";
  const KEY="sb_publishable_Uoky_Y8iSnzCu0wOa5_y-w_McGOJcJ4";
  const client=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  window.hoshiSupabase=client;
  const params=new URLSearchParams(location.search);
  function safeNext(){
    const next=params.get("next")||"index.html";
    try{const u=new URL(next,location.href);return u.origin===location.origin?u.href:new URL("index.html",location.href).href;}catch{return new URL("index.html",location.href).href;}
  }
  window.hoshiSignIn=function(next){
    const callback=new URL("./auth.html",location.href);callback.searchParams.set("next",next||"index.html");
    const kiki=new URL("https://kiki.hrmnx.site/logsignin.html");kiki.searchParams.set("next",callback.href);kiki.searchParams.set("hrmnx_oauth","1");kiki.searchParams.set("prompt","select_account");
    location.assign(kiki.href);
  };
  async function acceptHandoff(){
    const hash=new URLSearchParams(location.hash.startsWith("#")?location.hash.slice(1):location.hash);
    const query=new URLSearchParams(location.search);
    const access=hash.get("hrmnx_access_token")||hash.get("access_token")||query.get("hrmnx_access_token")||query.get("access_token");
    const refresh=hash.get("hrmnx_refresh_token")||hash.get("refresh_token")||query.get("hrmnx_refresh_token")||query.get("refresh_token");
    const code=query.get("code");
    const authError=query.get("error_description")||hash.get("error_description")||query.get("error")||hash.get("error");
    if(authError)throw new Error(authError);
    if(access||refresh){
      if(!access||!refresh)throw new Error("KiKi returned an incomplete sign-in session. Please try signing in again.");
      const {data,error}=await client.auth.setSession({access_token:access,refresh_token:refresh});
      if(error)throw error;
      if(!data.session)throw new Error("The Hrmnx sign-in session could not be established.");
      const clean=new URL(location.href);
      ["hrmnx_access_token","access_token","hrmnx_refresh_token","refresh_token"].forEach(key=>clean.searchParams.delete(key));
      clean.hash="";
      history.replaceState({},document.title,clean.pathname+clean.search);
    }else if(code){
      const {data,error}=await client.auth.exchangeCodeForSession(code);
      if(error)throw error;
      if(!data.session)throw new Error("The sign-in code did not create a session.");
      const clean=new URL(location.href);clean.searchParams.delete("code");clean.hash="";
      history.replaceState({},document.title,clean.pathname+clean.search);
    }
    if(location.pathname.endsWith("/auth.html")){
      const {data,error}=await client.auth.getSession();
      if(error)throw error;
      if(data.session)location.replace(safeNext());
    }
  }
  async function loadAuth(){
    const {data:{session},error}=await client.auth.getSession();if(error)throw error;
    const user=session?.user||null;let profile=null,isEmployee=false;
    if(user){
      const p=await client.from("profiles").select("display_name,username,avatar_url").eq("id",user.id).maybeSingle();profile=p.data||null;
      const e=await client.rpc("oco_is_employee");isEmployee=!e.error&&e.data===true;
    }
    window.hoshiAuth={user,profile,isEmployee};
    document.dispatchEvent(new CustomEvent("hoshi:auth",{detail:window.hoshiAuth}));
    const login=document.getElementById("kiki-login");if(login){login.hidden=!!user;login.onclick=()=>window.hoshiSignIn(params.get("next")||"index.html");}
    const status=document.getElementById("auth-status");if(status)status.textContent=user?"ログイン済みです。ページに戻ります。":"KiKi の共通アカウントでログインしてください。";
    if(location.pathname.endsWith("/auth.html")&&user)location.replace(safeNext());
    return window.hoshiAuth;
  }
  window.hoshiAuthReady=(async()=>{await acceptHandoff();return loadAuth();})().catch(error=>{
    console.error("HOSHI 認証エラー",error);
    const status=document.getElementById("auth-status");
    if(status)status.textContent="ログインを確認できませんでした。KiKi でもう一度ログインしてください。";
    return {user:null,profile:null,isEmployee:false};
  });
  client.auth.onAuthStateChange(()=>{Promise.resolve().then(loadAuth).catch(console.error);});
})();