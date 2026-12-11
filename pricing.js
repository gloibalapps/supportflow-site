function startCheckout(plan) {
  var msg = document.getElementById('checkout-msg');
  if (plan !== 'lifetime') return;
  msg.textContent = 'Starting checkout…';
  var ref = localStorage.getItem('ndis:deviceRef');
  if (!ref) {
    ref = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, function(c) {
          return (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16);
        });
    try { localStorage.setItem('ndis:deviceRef', ref); } catch(e) {}
  }
  fetch('/.netlify/functions/create-checkout', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({plan: plan, clientReferenceId: ref})
  })
  .then(function(r){ return r.json().then(function(d){ return {ok:r.ok, d:d}; }); })
  .then(function(res){
    if (res.ok && res.d.url) { window.location.href = res.d.url; return; }
    msg.textContent = res.d.error || 'Something went wrong. Please try again.';
  })
  .catch(function(){ msg.textContent = 'Network error. Please try again.'; });
}
(function(){var b=document.getElementById("tb-theme"),r=document.documentElement,m=document.querySelector('meta[name="theme-color"]');function apply(l){if(l)r.setAttribute("data-theme","light");else r.removeAttribute("data-theme");if(b){b.setAttribute("aria-label",l?"Light mode. Switch to dark mode":"Dark mode. Switch to light mode");b.title=l?"Switch to dark mode":"Switch to light mode";}if(m)m.setAttribute("content",l?"#F4F2EC":"#12140E");}apply(r.getAttribute("data-theme")==="light");if(b)b.addEventListener("click",function(){var l=r.getAttribute("data-theme")!=="light";apply(l);try{localStorage.setItem("sf-site-theme",l?"light":"dark")}catch(e){}});if(window.matchMedia){var q=matchMedia("(prefers-color-scheme: light)"),f=function(e){var t=null;try{t=localStorage.getItem("sf-site-theme")}catch(x){}if(!t)apply(e.matches)};if(q.addEventListener)q.addEventListener("change",f);else if(q.addListener)q.addListener(f);}})();
