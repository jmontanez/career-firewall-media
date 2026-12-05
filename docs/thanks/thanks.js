// Download page after checkout. Stripe sends buyers to the cf-deliver function, which checks the payment
// and redirects here with ?session_id=. We ask it for the order as JSON and build the page with textContent only.
(function(){
  var API='https://hixdlykszbcerlccvhkq.supabase.co/functions/v1/cf-deliver';
  var box=document.getElementById('deliver'), title=document.getElementById('d-title'), msg=document.getElementById('d-msg');
  var id=new URLSearchParams(location.search).get('session_id')||'';
  // Only http(s) links from our own site, Stripe or our Supabase project are ever shown.
  var OK=/^https:\/\/(aicareerfirewall\.com|billing\.stripe\.com|hixdlykszbcerlccvhkq\.supabase\.co)\//;
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function link(l,cls){if(!l||typeof l!=='object'||typeof l.url!=='string'||!OK.test(l.url))return null;var a=el('a',cls,str(l.label)||l.url);a.href=l.url;return a;}
  function str(x){return typeof x==='string'?x:'';}
  function show(r){
    if(!r||typeof r!=='object'||typeof r.title!=='string')r={ok:false,title:"We couldn't load your files",message:"Your payment is safe. Refresh this page in a minute, or email theaicareerfirewall@gmail.com with the email you paid with and we'll send your files."};
    title.textContent=r.title;
    msg.textContent=str(r.message);
    if(Array.isArray(r.files)&&r.files.length){
      var ul=el('ul','files');
      r.files.forEach(function(f){var a=link(f);if(a){a.setAttribute('download','');var li=el('li');li.appendChild(a);ul.appendChild(li);}});
      box.appendChild(ul);
    }
    var row=el('div','row'), any=false;
    var n=link(r.next,'btn'); if(n){n.textContent='Next: '+n.textContent;row.appendChild(n);any=true;}
    (Array.isArray(r.links)?r.links:[]).forEach(function(l){var a=link(l,'btn ghost');if(a){row.appendChild(a);any=true;}});
    if(any)box.appendChild(row);
    if(str(r.note)){
      var p=el('p','fine',r.note);
      (Array.isArray(r.noteLinks)?r.noteLinks:[]).forEach(function(l){var a=link(l);if(a){p.appendChild(document.createTextNode(' '));p.appendChild(a);}});
      box.appendChild(p);
    }
    if(!r.ok){var q=el('p','fine','Questions? Email ');var m=el('a',null,'theaicareerfirewall@gmail.com');m.href='mailto:theaicareerfirewall@gmail.com';q.appendChild(m);q.appendChild(document.createTextNode(' with the email you paid with.'));box.appendChild(q);}
  }
  if(!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)){
    show({ok:false,title:"We couldn't find your order",message:"This page needs your order link. Find the email from downloads@aicareerfirewall.com (subject \"Your … is ready\") and tap the button, or email theaicareerfirewall@gmail.com with the email you paid with and we'll send your files."});
    return;
  }
  // The order number stays in the address so refreshing or bookmarking works; the no-referrer policy keeps it from leaking to other sites.
  fetch(API+'?format=json&session_id='+encodeURIComponent(id),{cache:'no-store',referrerPolicy:'no-referrer'})
    .then(function(r){return r.json();})
    .then(show)
    .catch(function(){show({ok:false,title:"We couldn't load your files",message:"Your payment is safe. Refresh this page in a minute, or email theaicareerfirewall@gmail.com with the email you paid with and we'll send your files."});});
})();
