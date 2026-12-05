(function(){
const $=id=>document.getElementById(id);
const num=id=>Math.max(0,parseFloat($(id).value)||0);
const usd=n=>"$"+Math.round(n).toLocaleString("en-US");

function runway(){
  const cash=num("r_cash")+num("r_sev"), ui=num("r_ui"), uiw=Math.min(52,num("r_uiw"));
  const need=num("r_exp")+num("r_hi")-num("r_oth");
  const uiMonthly=ui*52/12, uiMonths=uiw*12/52;
  // Spend through the months unemployment pays, then cash alone.
  const last=n=>{if(n<=0)return Infinity;const g=Math.max(0,n-uiMonthly);if(g*uiMonths>=cash)return g>0?cash/g:Infinity;return uiMonths+(cash-g*uiMonths)/n};
  const months=last(need);
  const big=$("r_big"),sub=$("r_sub"),grid=$("r_months"),tip=$("r_tip");
  if(months===Infinity){big.innerHTML="Covered <small>at these numbers</small>";sub.textContent="Your other income covers your monthly costs.";grid.innerHTML="";tip.textContent="Still file for unemployment if you're eligible, and keep your health coverage active.";return}
  const m=Math.floor(months*10)/10, d=new Date();d.setDate(d.getDate()+Math.round(months*30.44));
  big.innerHTML=(m>=24?"24+":m.toFixed(1))+" <small>months of runway</small>";
  sub.textContent="Your money runs out around "+d.toLocaleDateString("en-US",{month:"long",year:"numeric"})+". You need "+usd(need)+" a month"+(ui>0?", and unemployment covers "+usd(Math.min(need,uiMonthly))+" of it for about "+uiMonths.toFixed(1)+" months.":".");
  const shown=Math.min(24,Math.ceil(months));let html="";
  for(let i=0;i<24;i++)html+="<i class='"+(i<Math.floor(months)?"":i<shown?"part":"empty")+"'></i>";
  grid.innerHTML=html;
  const cut10=need*0.1;
  tip.innerHTML=months<3?"<b>Under 3 months.</b> File for unemployment this week, call your lender and card companies about hardship programs before you miss a payment, and price marketplace health plans against COBRA. Try to cover the gap before touching your 401(k): see Tool 2 for what that costs.":
    months<6?"<b>3 to 6 months.</b> Most job searches take longer than people expect. Cutting "+usd(cut10)+" a month (10%) would add about "+(last(need-cut10)-months).toFixed(1)+" months.":
    "<b>6+ months.</b> You have room to be selective. Don't let a comfortable runway turn into a slow start: set a weekly application and networking target now.";
}

function cashout(){
  const amt=num("c_amt"), age=num("c_age"), fed=num("c_fed")/100, st=Math.min(15,num("c_state"))/100, r=num("c_ret")/100, retAge=Math.max(age,num("c_ret_age"));
  const r55=$("c_55").checked, pen=(age>=59.5||(r55&&age>=55))?0:0.10;
  const fedTax=amt*fed, stTax=amt*st, penalty=amt*pen, net=Math.max(0,amt-fedTax-stTax-penalty);
  const lost=amt-net;
  $("c_big").innerHTML=usd(net)+" <small>lands in your account</small>";
  $("c_sub").textContent="Of "+usd(amt)+", about "+usd(lost)+" ("+(amt?Math.round(lost/amt*100):0)+"%) goes to taxes"+(pen?" and the 10% early-withdrawal penalty":"")+". Your plan will hold back 20% upfront ("+usd(amt*0.2)+") and you settle the rest at tax time.";
  const parts=[["Federal tax",fedTax,"#f58c2d"],["State tax",stTax,"#c96a1c"],["10% penalty",penalty,"#e0483e"],["You keep",net,"#5fd39b"]].filter(p=>p[1]>0);
  $("c_bar").innerHTML=parts.map(p=>"<i style='width:"+(amt?p[1]/amt*100:0)+"%;background:"+p[2]+"'></i>").join("");
  $("c_legend").innerHTML=parts.map(p=>"<span style='--c:"+p[2]+"'>"+p[0]+" "+usd(p[1])+"</span>").join("");
  const yrs=Math.max(0,retAge-age), fv=amt*Math.pow(1+r,yrs);
  $("c_fv").textContent=usd(fv);
  $("c_fv_sub").textContent="What the same "+usd(amt)+" could grow to by age "+retAge+" at "+(r*100).toFixed(1)+"% a year if you leave it invested. Cashing out trades that for "+usd(net)+" today.";
  $("c_tip").innerHTML="<b>Before you cash out:</b> you usually don't have to decide now. You can leave the money in your old plan (if the balance is over $7,000), roll it into an IRA or your next employer's plan with a <b>direct rollover</b> (no 20% withholding, no tax), or take only part of it. If you have a 401(k) loan, ask your plan when it comes due: an unpaid balance can be taxed like a withdrawal unless you repay it by your tax-filing deadline.";
}

const CL=[
 ["Day 1–3","File for unemployment","File in the state where you worked, even if you got severance. Some states delay benefits while severance is paid, but filing late can cost you weeks."],
 ["Day 1–7","Don't sign the severance agreement yet","Read what you're giving up. If you're 40 or older, federal law gives you at least 21 days to consider it (45 in a group layoff) and 7 days to revoke after signing. Ask for more if the offer is thin: pay, health coverage, equity vesting, a reference."],
 ["Day 1–7","Get your final pay and paperwork","Check your last paycheck, unused vacation payout (state law varies), and get copies of pay stubs, your offer letter, benefits summaries and performance reviews before your access ends."],
 ["Before last day","Use your FSA balance","Health FSA money is usually use-it-or-lose-it when coverage ends. HSA money is yours to keep."],
 ["Within 60 days","Decide on health insurance","Losing job coverage opens a 60-day window to buy a marketplace plan, often cheaper than COBRA, especially with lower income this year. You also have 60 days to elect COBRA, and it's retroactive."],
 ["Within 90 days","Check your stock options","Vested stock options often expire about 90 days after you leave. Check your grant documents now."],
 ["Week 2","Make your money plan","Use Tool 1. List bills you can pause, lower or negotiate. Call lenders before you miss a payment: hardship programs are easier to get in advance."],
 ["Week 2–4","Decide what to do with your 401(k)","Leave it, roll it over directly, or (last resort) cash out part of it. Use Tool 2 before you choose. If you're unsure, there's no deadline for most balances over $7,000."],
 ["Week 2–4","Update your resume and LinkedIn","Lead every bullet with a number. My free resume coach and Interview Firewall can help."]
];
let done={};try{done=JSON.parse(localStorage.getItem("cf_layoff_cl")||"{}")}catch(e){}
function drawCL(){
  $("cl").innerHTML=CL.map((c,i)=>"<li class='"+(done[i]?"done":"")+"'><label><input type='checkbox' id='cl"+i+"' "+(done[i]?"checked":"")+" aria-label='"+c[1].replace(/'/g,"")+"'><span><span class='when'>"+c[0]+"</span><b>"+c[1]+"</b><span class='desc'>"+c[2]+"</span></span></label></li>").join("");
  CL.forEach((c,i)=>$("cl"+i).addEventListener("change",e=>{done[i]=e.target.checked;try{localStorage.setItem("cf_layoff_cl",JSON.stringify(done))}catch(err){}drawCL()}));
}

document.querySelectorAll("#runway input").forEach(el=>el.addEventListener("input",runway));
document.querySelectorAll("#cashout input,#cashout select").forEach(el=>el.addEventListener("input",cashout));
runway();cashout();drawCL();

// Paid-plan waitlist -> existing cf_waitlist table (insert-only).
const f=$("planForm"),msg=f.querySelector(".wl-msg"),btn=f.querySelector("button");
f.addEventListener("submit",e=>{
  e.preventDefault();btn.disabled=true;msg.textContent="Adding you...";
  fetch("https://hixdlykszbcerlccvhkq.supabase.co/rest/v1/cf_waitlist",{method:"POST",headers:{apikey:"sb_publishable_g1BwX7tVmmASdvo28HgCyQ_CZHKMXM6","Content-Type":"application/json",Prefer:"return=minimal"},
    body:JSON.stringify({email:f.email.value.trim(),product:"layoff-money-plan",source:"layoff-money-page"})})
  .then(r=>{if(r.ok||r.status===409){f.reset();msg.textContent="You're on the list. I'll email you first when the plan opens."}else if(r.status===400){msg.textContent="That email looks off. Try again?"}else{msg.textContent="Something went wrong. Email theaicareerfirewall@gmail.com and I'll add you."}})
  .catch(()=>{msg.textContent="Something went wrong. Email theaicareerfirewall@gmail.com and I'll add you."})
  .finally(()=>{btn.disabled=false});
});
})();
