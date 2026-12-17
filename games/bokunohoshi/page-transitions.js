(() => {
  "use strict";
  const FADE_MS=1000;
  function overlay(className){
    const layer=document.createElement("div");
    layer.className="hoshi-transition-overlay "+className;
    layer.setAttribute("aria-hidden","true");
    document.body.append(layer);
    return layer;
  }
  function pageFadeIn(){
    try{
      if(sessionStorage.getItem("hoshi-page-enter")!=="1")return;
      sessionStorage.removeItem("hoshi-page-enter");
    }catch(_){return;}
    const layer=overlay("hoshi-fade-in");
    window.setTimeout(()=>layer.remove(),FADE_MS+100);
  }
  pageFadeIn();

  window.hoshiPageTransition=(mode)=>{
    if(mode==="none")return;
    const layer=overlay("hoshi-fade-through");
    window.setTimeout(()=>layer.remove(),1250);
  };

  window.hoshiBeginLoadingTransition=(clientX,clientY)=>{
    const x=Number.isFinite(clientX)&&clientX>0?clientX:window.innerWidth/2;
    const y=Number.isFinite(clientY)&&clientY>0?clientY:window.innerHeight/2;
    const layer=overlay("hoshi-circle-loading");
    layer.style.setProperty("--hoshi-origin-x",x+"px");
    layer.style.setProperty("--hoshi-origin-y",y+"px");
    const dots=document.createElement("div");
    dots.className="hoshi-loading-dots";
    dots.setAttribute("aria-label","Loading");
    dots.innerHTML="<i></i><i></i><i></i>";
    layer.append(dots);
    let finished=false;
    return {
      finish(){
        if(finished)return;
        finished=true;
        layer.classList.add("is-exiting");
        window.setTimeout(()=>layer.remove(),760);
      }
    };
  };

  window.hoshiNavigate=(url)=>{
    try{sessionStorage.setItem("hoshi-page-enter","1");}catch(_){}
    overlay("hoshi-fade-to-black");
    window.setTimeout(()=>window.location.assign(url),FADE_MS);
  };

  window.hoshiSpawnShimmer=(x,y)=>{
    let root=document.getElementById("hoshi-effects-layer");
    if(!root){
      root=document.createElement("div");
      root.id="hoshi-effects-layer";
      root.setAttribute("aria-hidden","true");
      document.body.append(root);
    }
    const px=Number.isFinite(x)?x:window.innerWidth/2;
    const py=Number.isFinite(y)?y:window.innerHeight/2;
    for(let i=0;i<10;i++){
      const particle=document.createElement("i");
      const angle=(Math.PI*2*i)/10;
      const distance=18+(i%3)*7;
      particle.className="hoshi-shimmer-particle";
      particle.style.left=px+"px";
      particle.style.top=py+"px";
      particle.style.setProperty("--hoshi-dx",Math.cos(angle)*distance+"px");
      particle.style.setProperty("--hoshi-dy",Math.sin(angle)*distance+"px");
      root.append(particle);
      particle.addEventListener("animationend",()=>particle.remove(),{once:true});
    }
  };

  document.addEventListener("click",event=>{
    const target=event.target.closest("button,a,[role=button],input,select,label");
    if(!target||target.disabled||target.getAttribute("aria-disabled")==="true"||target.hasAttribute("data-no-particles"))return;
    const rect=target.getBoundingClientRect();
    const x=event.clientX||rect.left+rect.width/2;
    const y=event.clientY||rect.top+rect.height/2;
    window.hoshiSpawnShimmer(x,y);
  },true);

  document.addEventListener("click",event=>{
    const link=event.target.closest("a[href]");
    if(!link||link.target==="_blank"||link.hasAttribute("download")||event.defaultPrevented||
      event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    let destination;
    try{destination=new URL(link.href,window.location.href);}catch(_){return;}
    if(destination.origin!==window.location.origin||!destination.pathname.includes("/games/bokunohoshi/"))return;
    if(destination.pathname===window.location.pathname&&destination.search===window.location.search&&destination.hash===window.location.hash)return;
    event.preventDefault();
    window.hoshiNavigate(destination.href);
  });
})();