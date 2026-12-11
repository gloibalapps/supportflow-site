(function(){var b=document.getElementById("tb-theme"),r=document.documentElement,m=document.querySelector('meta[name="theme-color"]');function apply(l){if(l)r.setAttribute("data-theme","light");else r.removeAttribute("data-theme");if(b){b.setAttribute("aria-label",l?"Light mode. Switch to dark mode":"Dark mode. Switch to light mode");b.title=l?"Switch to dark mode":"Switch to light mode";}if(m)m.setAttribute("content",l?"#F4F2EC":"#12140E");}apply(r.getAttribute("data-theme")==="light");if(b)b.addEventListener("click",function(){var l=r.getAttribute("data-theme")!=="light";apply(l);try{localStorage.setItem("sf-site-theme",l?"light":"dark")}catch(e){}});if(window.matchMedia){var q=matchMedia("(prefers-color-scheme: light)"),f=function(e){var t=null;try{t=localStorage.getItem("sf-site-theme")}catch(x){}if(!t)apply(e.matches)};if(q.addEventListener)q.addEventListener("change",f);else if(q.addListener)q.addListener(f);}})();
(function(){var b=document.getElementById("tb-menubtn"),m=document.getElementById("tb-menu");if(!b||!m)return;function set(o){m.hidden=!o;b.setAttribute("aria-expanded",o?"true":"false");}b.addEventListener("click",function(e){e.stopPropagation();set(m.hidden);});document.addEventListener("click",function(e){if(!m.hidden&&!m.contains(e.target))set(false);});document.addEventListener("keydown",function(e){if(e.key==="Escape")set(false);});})();
(function(){var d=new Date(),y=d.getMonth()>=6?d.getFullYear():d.getFullYear()-1,e=document.getElementById("wm-fy");if(e)e.textContent=y+"\u2013"+String(y+1).slice(2);})();
/* ---------- install + offline ---------- */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* optional */ });
    });
  }

  var bar = document.getElementById('install');
  var prompt = null;

  // Fixed to the bottom, so if it just appears on a flat timer it can land
  // on top of whatever the person has scrolled down to read, mid-sentence.
  // Wait for a scroll past the hero first, with a longer flat timeout as a
  // fallback for someone who never scrolls (e.g. a short viewport where
  // everything already fits).
  function showWhenReady() {
    var shown = false;
    function reveal() { if (!shown) { shown = true; bar.classList.add('show'); } }
    function onScroll() { if (window.scrollY > 500) { reveal(); window.removeEventListener('scroll', onScroll); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    setTimeout(reveal, 8000);
  }

  // Chrome/Edge/Android fire this only when the app genuinely qualifies.
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    prompt = e;
    if (localStorage.getItem('sf:install-dismissed') !== '1') {
      showWhenReady();
    }
  });

  document.getElementById('doInstall').addEventListener('click', function () {
    if (!prompt) return;
    prompt.prompt();
    prompt.userChoice.finally(function () { prompt = null; bar.classList.remove('show'); });
  });
  document.getElementById('noInstall').addEventListener('click', function () {
    localStorage.setItem('sf:install-dismissed', '1');
    bar.classList.remove('show');
  });

  // iOS has no install prompt — it needs the Share sheet, so say so plainly.
  var iOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (iOS && !standalone && localStorage.getItem('sf:install-dismissed') !== '1') {
    bar.querySelector('p').innerHTML = '<b>Add to Home Screen</b>: tap Share, then \u201cAdd to Home Screen\u201d, and it works offline.';
    document.getElementById('doInstall').style.display = 'none';
    showWhenReady();
  }
})();

/* ---------- title parallax: the heading keeps its depth after landing ---------- */
(function () {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var t = document.getElementById('title');
  if (!t) return;
  var tx = 0, ty = 0, cx = 0, cy = 0, running = false;
  function aim(px, py) {
    tx = (px / window.innerWidth - 0.5) * 2;
    ty = (py / window.innerHeight - 0.5) * 2;
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function loop() {
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    t.style.transform = 'rotateY(' + (cx * 7).toFixed(2) + 'deg) rotateX(' + (-cy * 5).toFixed(2) + 'deg)';
    if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) requestAnimationFrame(loop);
    else running = false;
  }
  window.addEventListener('mousemove', function (e) { aim(e.clientX, e.clientY); });
  window.addEventListener('touchmove', function (e) {
    if (e.touches[0]) aim(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
})();
/* Back to the Jump to chips. Hidden until those chips have scrolled under the header. */
(function () {
  var btn = document.getElementById('to-top');
  var row = document.getElementById('jump-to');
  var nav = document.querySelector('.jumps');
  if (!btn || !row) return;
  if (nav && !nav.hasAttribute('tabindex')) nav.tabIndex = -1;
  var reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  function mastH() {
    var m = document.querySelector('.mast');
    return m ? m.getBoundingClientRect().height : 72;
  }
  function passed() {
    return row.getBoundingClientRect().bottom < mastH() + 4;
  }
  function hitsKey() {
    var b = btn.getBoundingClientRect();
    if (b.width < 1) return false;
    var nodes = document.querySelectorAll('#plans .btn, #get-started .btn, .install.show, .footer-links a');
    for (var i = 0; i < nodes.length; i++) {
      var r = nodes[i].getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (!(r.right < b.left - 8 || r.left > b.right + 8 || r.bottom < b.top - 8 || r.top > b.bottom + 8)) return true;
    }
    return false;
  }
  var ticking = false;
  function update() {
    ticking = false;
    var on = passed();
    if (on) btn.removeAttribute('hidden');
    else btn.setAttribute('hidden', '');
    if (!on) { btn.classList.remove('lift'); return; }
    btn.classList.toggle('lift', hitsKey());
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  btn.addEventListener('click', function () {
    row.scrollIntoView({ behavior: reduceQ.matches ? 'auto' : 'smooth', block: 'start' });
    if (nav) nav.focus({ preventScroll: true });
  });
  update();
})();
