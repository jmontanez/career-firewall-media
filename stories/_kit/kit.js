// Firewall Files reel kit. Frame-accurate: everything is a pure function of time t (seconds).
// The renderer sets window.SPEC, window.TIMING and loads the episode's scene.js, which sets window.EPISODE.
(function(){
  const K = window.KIT = {};
  K.clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  K.prog=(t,start,dur)=>K.clamp((t-start)/dur);                // 0..1 over [start,start+dur]
  K.easeOut=x=>1-Math.pow(1-x,3);
  K.easeInOut=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
  K.back=x=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
  // fade/slide in at `start`, out at `end` (if given)
  K.inOut=(t,start,end,fin=.35,fout=.3)=>{
    const a=K.easeOut(K.prog(t,start,fin));
    const b=end==null?1:1-K.easeOut(K.prog(t,end-fout,fout));
    return Math.min(a,b);
  };
  K.el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
  K.esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

  function build(){
    const S=window.SPEC,T=window.TIMING,st=document.getElementById("stage");
    st.innerHTML=`<div id="bg"></div><div id="glow"></div><div id="vignette"></div>
      <div id="scene"></div>
      <div id="progress"><i></i></div>
      <div id="tag"><span class="dot"></span><span>${K.esc(S.production.title_tag)}</span></div>
      <div id="cap"></div>
      <div id="end">
        <div class="mark"><span class="dot"></span>FIREWALL FILES</div>
        <h2>${K.esc(T.end_card.headline)}</h2>
        <div class="btn">${K.esc(T.end_card.button).split(" · ").join("<br>")}</div>
        ${T.end_card.fine?`<div class="fineprint">${K.esc(T.end_card.fine)}</div>`:""}
        <div class="follow">Follow for the <b>next file.</b></div>
      </div>`;
    window.EPISODE.build(document.getElementById("scene"),S,T);
  }

  const $=id=>document.getElementById(id);
  function render(t){
    const T=window.TIMING,dur=T.total;
    // background drift
    $("bg").style.transform=`translate(${-(t*9)%90}px,${-(t*14)%90}px)`;
    $("glow").style.transform=`translate(${Math.sin(t*.35)*120}px,${Math.cos(t*.28)*90+t*6}px)`;
    $("progress").firstElementChild.style.width=(100*K.clamp(t/dur))+"%";
    // captions
    const c=T.captions.find(c=>t>=c.start&&t<c.end);
    const cap=$("cap");
    const html=c?`<span>${c.html}</span>`:"";
    if(cap.dataset.h!==html){cap.innerHTML=html;cap.dataset.h=html}
    if(c){const p=K.easeOut(K.prog(t,c.start,.12));cap.style.opacity=p;cap.style.transform=`translateY(${(1-p)*18}px) scale(${.96+.04*p})`}
    // end card
    const e=$("end"),es=T.end_card.start,ep=K.easeOut(K.prog(t,es,.4));
    e.style.opacity=ep;e.style.display=ep>0?"flex":"none";
    const kids=e.children;
    for(let i=0;i<kids.length;i++){const p=K.easeOut(K.prog(t,es+.1+i*.18,.45));kids[i].style.opacity=p;kids[i].style.transform=`translateY(${(1-p)*40}px)`}
    const pulse=t>es+1.2?1+.03*Math.sin((t-es)*5):1;
    e.querySelector(".btn").style.transform+=` scale(${pulse})`;
    // hide top chrome under the end card
    $("tag").style.opacity=$("progress").style.opacity=1-ep;
    window.EPISODE.render(t,K);
  }
  window.renderFrame=t=>{if(!window.__built){build();window.__built=true}render(t)};
})();
