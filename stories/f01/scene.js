// Firewall Files #01: "150 applications". All motion is a function of t (seconds).
window.EPISODE = (function(){
  const q=(s,r=document)=>r.querySelector(s), qa=(s,r=document)=>[...r.querySelectorAll(s)];
  const docHTML=(cls="")=>`<div class="doc ${cls}"><div class="nm"></div><div class="sub"></div><div class="hr"></div>
    <div class="ln"></div><div class="ln s"></div><div class="ln"></div><div class="hr"></div>
    <div class="ln"></div><div class="ln s"></div><div class="ln"></div><div class="ln s"></div></div>`;
  const PHONE=`<svg width="44" height="44" viewBox="0 0 24 24" fill="#090d14"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>`;
  const PERSON=`<svg width="60" height="60" viewBox="0 0 24 24" fill="#a3adbf"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.4 4.2-6.8 8.5-6.8s7.7 2.4 8.5 6.8z"/></svg>`;
  const DAYS=["Mon","Tue","Wed","Thu","Fri","Mon","Tue","Wed"];
  const ROWS=DAYS.map(d=>({d}));
  const ROW_T=[6.45,6.85,7.25,7.6,7.95,8.6,8.95,9.3];

  function build(el){
    el.innerHTML=`
      <div class="layer f-hook"><div class="l1"><span class="num">0</span> applications.</div><div class="l2"><span class="z">Zero</span> callbacks.</div></div>
      <div class="layer stack">${[0,1,2,3,4].map(()=>docHTML()).join("")}</div>

      <div class="layer inbox"><div class="hd"><h3>Inbox</h3><span class="badge">0</span></div><div class="rows">
        ${ROWS.map(r=>`<div class="row"><div class="top"><span>Recruiting Team</span><span class="d">${r.d}</span></div>
          <div class="sn"><b>●</b> Update on your application: we've decided to move forward with other candidates.</div></div>`).join("")}
      </div></div>
      <div class="layer same"><div class="card"><div class="k">RESUME EDITS SINCE APPLICATION #1</div><div class="v">0</div></div></div>

      <div class="layer resume"><div class="doc"><div class="nm"></div><div class="sub"></div><div class="hr"></div>
        <div class="ln"></div><div class="ln s"></div><div class="ln"></div><div class="hr"></div>
        <div class="ln"></div><div class="ln s"></div><div class="ln"></div><div class="ln s"></div><div class="ln"></div><div class="ln s"></div><div class="ln"></div><div class="ln s"></div>
        <div class="topthird"><span class="tl">TAILORED TO THE JOB</span></div></div></div>
      <div class="layer call"><div class="box"><div class="ic">${PHONE}</div><div><div class="t1">Recruiter calling…</div><div class="t2">About your application</div></div></div></div>

      <div class="layer chat">
        <div class="who"><div class="av">${PERSON}</div><div><div class="nm">Someone on the team</div><div class="rl">Works at the company you applied to</div></div></div>
        <div class="bub me">Hi! I just applied for the role on your team. Could I ask you one quick question about it?</div><div class="st">Sent ✓</div>
        <div class="bub them">Sure, happy to help. Want to grab 15 minutes this week?</div>
        <div class="best"><span>WORKED BEST</span></div>
      </div>

      <div class="layer pay"><div class="k">DO THIS TODAY</div>
        <div class="step s1"><div class="n">1</div><div class="tx">Tailor the <em>top of your resume</em> to each job.</div></div>
        <div class="step s2"><div class="n">2</div><div class="tx">Message <em>one person</em> who works there.</div></div>
      </div>`;
  }

  function vis(e,o,y=0,s=1,x=0,r=0){e.style.opacity=o;e.style.visibility=o<=0.001?"hidden":"visible";
    e.style.transform=`translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`}

  function render(t,K){
    const E=K.easeOut, P=K.prog, IO=K.inOut;

    // ---- HOOK 0 to 6.3
    const hook=q(".f-hook"), hOut=1-E(P(t,6.0,.3));
    const up=K.easeInOut(P(t,3.7,.5));                          // move up to make room for the stack
    vis(hook,hOut,-40*up,1-.16*up);
    const n=Math.round(150*E(P(t,0,1.5)));
    q(".num",hook).textContent=n;
    const l1=q(".l1",hook); l1.style.opacity=E(P(t,0,.15));
    const l2=q(".l2",hook), p2=P(t,2.2,.35);
    l2.style.opacity=E(p2); l2.style.transform=`scale(${p2>0?.6+.4*K.back(p2):.6})`;
    const stack=q(".stack");
    vis(stack,Math.min(E(P(t,3.85,.3)),hOut),-120*up);
    qa(".doc",stack).forEach((d,i)=>{
      const pi=K.back(P(t,3.9+i*.22,.4)), ang=(i-2)*9, dx=(i-2)*120;
      d.style.opacity=K.clamp(pi*3);
      d.style.transform=`translate(${dx*pi}px,${(1-pi)*260+Math.abs(i-2)*22}px) rotate(${ang*pi}deg)`;
    });

    // ---- TENSION 6.35 to 12.3
    const inbox=q(".inbox"), inA=IO(t,6.3,12.25,.35,.3), dim=E(P(t,10.3,.35));
    vis(inbox,inA*(1-.55*dim),(1-E(P(t,6.3,.4)))*80,1-.04*dim);
    const shown=ROW_T.filter(x=>t>=x).length;
    q(".badge",inbox).textContent=shown;
    qa(".row",inbox).forEach((r,i)=>{
      // newest on top: row i appears at ROW_T[i]; rows below it shift down
      const age=ROW_T.filter((x,j)=>j>i&&t>=x).reduce((a,x)=>a+E(P(t,x,.3)),0);
      const pin=E(P(t,ROW_T[i],.3));
      r.style.opacity=pin; r.style.transform=`translateY(${age*132-(1-pin)*60}px)`;
    });
    vis(q(".same"),IO(t,10.4,12.25,.3,.3),0,.85+.15*K.back(P(t,10.4,.4)));

    // ---- TURN 12.3 to 19.46
    const res=q(".resume"), rIn=E(P(t,12.35,.4)), rOut=E(P(t,16.45,.4));
    vis(res,rIn*(1-rOut),(1-rIn)*100,1-.08*rOut,-500*rOut);
    const tt=q(".topthird",res), tp=K.back(P(t,14.15,.4));
    tt.style.opacity=K.clamp(tp*2); tt.style.transform=`scale(${.9+.1*tp})`;
    const call=q(".call"), cp=K.back(P(t,15.0,.45));
    vis(call,K.clamp(cp*2)*(1-rOut),(1-cp)*120+Math.sin(t*28)*(t>15.2&&t<16.3?3:0));
    const chat=q(".chat"), chIn=E(P(t,16.55,.4)), chOut=1-E(P(t,19.3,.25));
    vis(chat,chIn*chOut,0,1,(1-chIn)*500);
    const [me,st,them]=[q(".bub.me",chat),q(".st",chat),q(".bub.them",chat)];
    const pm=E(P(t,16.8,.35)), pt=E(P(t,17.9,.35)), pb=K.back(P(t,18.4,.4));
    me.style.opacity=pm; me.style.transform=`translateY(${(1-pm)*40}px)`;
    st.style.opacity=E(P(t,17.2,.3));
    them.style.opacity=pt; them.style.transform=`translateY(${(1-pt)*40}px)`;
    const best=q(".best",chat); best.style.opacity=K.clamp(pb*2); best.style.transform=`scale(${.7+.3*pb})`;

    // ---- PAYOFF 19.46 to 24.95
    const pay=q(".pay"), pIn=E(P(t,19.45,.35));
    vis(pay,pIn*(1-E(P(t,24.8,.2))),(1-pIn)*60);
    [[".s1",19.6,21.4],[".s2",22.45,23.9]].forEach(([s,a,done])=>{
      const e=q(s,pay), p=E(P(t,a,.4));
      e.style.opacity=.15+.85*p; e.style.transform=`translateX(${(1-p)*-60}px) scale(${.97+.03*p})`;
      e.classList.toggle("done",t>=done);
      q(".n",e).textContent=t>=done?"✓":s===".s1"?"1":"2";
    });
  }
  return {build,render};
})();
