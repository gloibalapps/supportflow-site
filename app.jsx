/* global React, ReactDOM */
const { useState, useEffect, useMemo, useRef } = React;
// Base64 for any size of data. Spreading a large array into
// String.fromCharCode overflows the call stack once a backup gets big
// (signatures and long notes), which made backups fail.
function bytesToB64(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

const storage = {
  async get(key) { const v = localStorage.getItem(key); return v === null ? null : { value: v }; },
  async set(key, value) { localStorage.setItem(key, value); return { key, value }; },
};

/* ==================================================================
   SupportFlow™, business admin for support work
   Summary · Work · People   (settings in the header)
   Each tab groups by purpose: what you owe, getting paid, who you work with.
   Dual theme, brass accent, flowing bands.
================================================================== */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500;9..144,600&family=Instrument+Sans:wght@400;500;600&display=swap');

*{box-sizing:border-box}

/* Prevents the Android Chrome rubber-band overscroll from briefly showing
   page content past the fixed bottom nav during a bounce, which reads as
   the nav "not being solid" even though it genuinely is at rest. */
html,body{overscroll-behavior-y:none;background:#14150F;height:100%;overflow-x:hidden;max-width:100vw}

.sl{
  --good:#4E8C6A;
  --warn:#C2703B;
  --req:#C0392B;--req-soft:rgba(192,57,43,.07);
  --sent:#5B7C9D;
  font-family:'Instrument Sans',ui-sans-serif,sans-serif;
  font-size:15px;min-height:100vh;background:var(--bg);color:var(--tx);
  -webkit-font-smoothing:antialiased;transition:background .35s ease,color .35s ease;
}
.sl[data-theme="light"]{
  --brass:#C8913A;--brass-lift:#E0A83F;--brass-ink:#14150F;
  --nav-bg:#EEECE5;
  --bg:#F4F2EC;--bg-2:#FAF9F6;--bg-3:#F0EEE7;
  --tx:#1A1B18;--tx-2:#4A4D45;--tx-3:#6B6E64;
  --line:#DDDAD1;--line-2:#E5E2D9;--glow:rgba(200,145,58,.10);
}
.sl[data-theme="dark"]{
  --brass:#C8913A;--brass-lift:#E0A83F;--brass-ink:#14150F;
  --nav-bg:#26281F;
  --bg:#14150F;--bg-2:#1C1E17;--bg-3:#24261E;
  --tx:#F5F3EC;--tx-2:#C9C9C2;--tx-3:#A8A89F;
  --line:#30312B;--line-2:#23261D;--glow:rgba(224,168,63,.14);
}

/* Stronger reading contrast on long-form legal/about pages in light mode only. */
.sl[data-theme="light"] .legalcopy{--tx-2:#383B35;--tx-3:#555950}
.sl[data-theme="light"] .legalcopy .eyebrow{font-weight:700}

.disp{font-family:'Fraunces',Georgia,serif;font-weight:400;letter-spacing:-.02em}
.num{font-variant-numeric:tabular-nums;font-feature-settings:'tnum' 1}
.eyebrow{font-size:10px;letter-spacing:.18em;text-transform:uppercase;font-weight:600;color:var(--tx-3)}
.mono{font-family:ui-monospace,'SF Mono',Menlo,monospace;font-size:11.5px;letter-spacing:-.02em;overflow-wrap:anywhere}

.wrap{max-width:820px;margin:0 auto;padding:76px 22px 130px;width:100%}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin:14px auto 0;max-width:280px}
.dowlab{text-align:center;font-size:9px;color:var(--tx-3);letter-spacing:.06em;padding-bottom:4px}
.day{position:relative;aspect-ratio:1;border:0;border-radius:8px;background:none;cursor:pointer;
  font-family:inherit;font-size:11.5px;color:var(--tx-2);display:flex;align-items:center;
  justify-content:center;transition:background .15s,color .15s}
.day:hover{background:var(--bg-3)}
.day[data-today="1"]{color:var(--brass);font-weight:700}
.day[data-on="1"]{background:var(--brass);color:var(--brass-ink);font-weight:600}
.day em{position:absolute;bottom:5px;left:50%;transform:translateX(-50%);
  width:5px;height:5px;border-radius:50%}
.day[data-on="1"] em{background:var(--brass-ink) !important}
.stepcard{position:relative;border:1.5px solid var(--req);border-radius:14px;background:var(--req-soft);padding:22px 20px 20px;margin-bottom:18px}
.stepcard.done{border-color:var(--good);background:transparent}
.stepnum{position:absolute;top:-13px;left:18px;width:26px;height:26px;border-radius:50%;background:var(--req);color:#fff;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:700;font-family:'Instrument Sans',sans-serif}
.stepcard.done .stepnum{background:var(--good)}
.steplead{font-size:12.5px;color:var(--req);font-weight:600;letter-spacing:.02em;margin-bottom:5px}
.stepcard.done .steplead{color:var(--good)}
.stepcard-chev{position:absolute;top:22px;right:18px;font-size:18px;color:var(--tx-3);
  transition:transform .18s ease;cursor:pointer;line-height:1}
.stepcard-chev[data-open="1"]{transform:rotate(90deg)}
.stepcard-head{cursor:pointer}
.stephint{font-size:13px;color:var(--tx-2);line-height:1.6;margin-bottom:16px}
.dots{display:flex;gap:6px;margin-bottom:20px}
.dots i{height:3px;flex:1;border-radius:2px;background:var(--line);transition:background .3s}
.dots i[data-on="1"]{background:var(--brass)}
.setup-progress{display:flex;align-items:center;gap:0;margin:0 -22px 20px;padding:12px 22px 10px;position:sticky;top:60px;z-index:20;background:var(--bg);border-bottom:1px solid var(--line)}
.sl[data-demo] .setup-progress{top:100px}
.setup-step{display:flex;flex-direction:column;align-items:center;flex:1;position:relative;z-index:1}
.setup-step .circle{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;font-family:'Instrument Sans',sans-serif;border:2.5px solid var(--line);background:var(--bg-2);color:var(--tx-3);transition:all .3s}
.setup-step[data-state="done"] .circle{background:var(--good);border-color:var(--good);color:#fff}
.setup-step[data-state="active"] .circle{background:var(--brass);border-color:var(--brass);color:#fff;box-shadow:0 0 0 4px color-mix(in srgb,var(--brass) 22%,transparent)}
.setup-step .slabel{font-size:10px;font-weight:600;color:var(--tx-3);margin-top:6px;text-align:center;line-height:1.2;max-width:68px;letter-spacing:.01em}
.setup-step[data-state="active"] .slabel{color:var(--brass);font-weight:700}
.setup-step[data-state="done"] .slabel{color:var(--good)}
.setup-bar{flex:1;height:3px;background:var(--line);margin:0 -4px;position:relative;top:-10px;z-index:0;transition:background .3s}
.setup-bar[data-done="1"]{background:var(--good)}
@media(max-width:430px){.setup-step .circle{width:30px;height:30px;font-size:12px}.setup-step .slabel{font-size:9px;max-width:56px}}
.top{position:fixed;top:0;left:0;right:0;z-index:50;background:var(--bg);border-bottom:1px solid var(--line);padding:0 22px;transition:background .35s ease}
/* Sits directly under .top (same sticky pattern, offset by its 60px
   height) so the Work/Money/People switcher stays reachable no matter how
   far down a long screen -- like Travel's log-a-trip form -- you've
   scrolled, instead of scrolling away with the rest of the page. */
.segbar{position:sticky;top:60px;z-index:29;background:var(--bg);border-bottom:1px solid var(--line);padding:0 22px}
.segbarin{max-width:820px;margin:0 auto}
.topin{max-width:820px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;height:60px;min-width:0}
.mark{display:flex;align-items:center;gap:10px;min-width:0}
.mark .disp{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.seal{width:30px;height:30px;border-radius:8px;background:#1A1D15;display:flex;align-items:center;justify-content:center;font-family:'Fraunces',serif;font-size:15px;font-weight:500;color:var(--brass);box-shadow:0 0 0 1px rgba(200,145,58,.2)}
.avatar{width:36px;height:36px;border-radius:50%;border:1px solid var(--line);
  background:linear-gradient(145deg,var(--brass-lift),var(--brass));color:var(--brass-ink);
  font-family:'Instrument Sans',sans-serif;font-size:14.5px;font-weight:700;cursor:pointer;
  display:flex;align-items:center;justify-content:center;transition:all .18s ease;padding:0}
.avatar.menubtn{width:36px;height:36px;border-radius:8px;border:none;background:transparent;color:var(--tx-1,var(--tx-2))}
.avatar.menubtn:hover{transform:none;background:var(--bg-2)}
.avatar:hover{transform:scale(1.05)}
.avatar[data-on="1"]{box-shadow:0 0 0 3px var(--glow)}
.avatar.menubtn[data-on="1"]{box-shadow:none;background:var(--bg-2)}
.helpbtn{width:32px;height:32px;border-radius:50%;border:1px solid var(--line);
  background:var(--bg-2);color:var(--tx-2);
  font-family:'Fraunces',serif;font-size:15px;font-weight:600;cursor:pointer;
  display:flex;align-items:center;justify-content:center;transition:all .18s ease;padding:0}
.helpbtn:hover{border-color:var(--brass);color:var(--brass-lift)}
.topactions{display:flex;align-items:center;gap:8px;flex:0 0 auto}
/* Header light/dark pill. Fixed colours so the control itself reads as the
   mode it switches, beside the app theme tokens. Knob sits on the right
   for light and on the left for dark. */
.themetoggle{width:32px;height:32px;border-radius:50%;border:1px solid var(--line);background:var(--bg-2);color:var(--tx-2);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;flex:0 0 auto;transition:all .18s ease;font-family:inherit}
.themetoggle svg{display:block}
.themetoggle:hover{filter:brightness(1.04)}
.themetoggle:focus-visible{outline:2px solid var(--brass);outline-offset:2px}
@media(max-width:420px){
  .topactions{gap:6px}
}
.menuveil{position:fixed;inset:0;z-index:44}
.menu{position:absolute;top:46px;right:0;z-index:45;min-width:210px;
  background:var(--bg-2);border:1px solid var(--line);border-radius:13px;
  box-shadow:0 14px 40px rgba(0,0,0,.28);overflow:hidden;padding:5px}
.menuhead{padding:13px 14px 12px;border-bottom:1px solid var(--line-2);margin-bottom:5px}
.menu button{display:block;width:100%;text-align:left;padding:11px 14px;border:0;
  border-radius:9px;background:none;cursor:pointer;font-family:inherit;font-size:13.5px;
  font-weight:500;color:var(--tx-2);transition:background .15s,color .15s}
.menu button:hover{background:var(--bg-3);color:var(--tx)}
/* Invoice credit balance pill (header) + Lifetime/Buy-Lifetime menu item + out-of-credits notice. */
.creditpill{height:26px;padding:0 10px;border-radius:99px;border:1px solid rgba(200,145,58,.45);background:rgba(200,145,58,.10);color:var(--brass-lift);font-family:inherit;font-size:11.5px;font-weight:600;letter-spacing:.01em;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;transition:border-color .15s,background .15s}
.creditpill:hover{border-color:var(--brass);background:rgba(200,145,58,.16)}
.creditpill .coin{width:8px;height:8px;border-radius:50%;background:var(--brass)}
.creditpill.empty{border-color:rgba(194,112,59,.45);background:rgba(194,112,59,.08);color:var(--warn)}
.creditpill.empty .coin{background:var(--warn)}
.creditpill.warning{border-color:rgba(194,112,59,.6);background:rgba(194,112,59,.12)}
.creditpill.warning .coin{background:var(--warn)}
.creditpill .exp{font-size:9.5px;color:var(--tx-3);letter-spacing:0;text-transform:none}
.menu button.buycredits{display:flex;align-items:center;gap:9px;color:var(--brass-lift);font-weight:600}
.menu button.buycredits svg{flex:0 0 auto;color:var(--brass)}
.creditnotice{margin-top:10px;padding:11px 13px;border-radius:11px;border:1px solid rgba(200,145,58,.45);background:rgba(200,145,58,.09);font-size:12.5px;line-height:1.55;color:var(--tx-2)}
.creditnotice a{color:var(--brass-lift);font-weight:700;text-decoration:none;white-space:nowrap}
.creditnotice a:hover{text-decoration:underline}
@media(max-width:420px){.creditpill .lbl{display:none}}
/* Checkout return toast */
.checkout-toast{position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:300;max-width:360px;width:calc(100% - 32px);padding:13px 16px;border-radius:14px;display:flex;align-items:flex-start;gap:11px;font-size:13.5px;box-shadow:0 4px 28px rgba(0,0,0,.45);animation:toastIn .22s ease}
.checkout-toast[data-type=success]{background:#192517;border:1px solid rgba(78,160,106,.45);color:#8BD5A6}
.checkout-toast[data-type=cancelled]{background:#261E14;border:1px solid rgba(194,112,59,.35);color:#F2EFE4}
.checkout-toast .ti{font-size:17px;flex-shrink:0;line-height:1.5}
.checkout-toast .tm{flex:1;line-height:1.5;font-weight:500}
.checkout-toast .tc{background:none;border:none;color:currentColor;opacity:.55;cursor:pointer;padding:0;font-size:20px;line-height:1;flex-shrink:0;margin-top:-1px}
.checkout-toast .tc:hover{opacity:1}
.demo-banner{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:500;width:min(100%,820px);padding:10px 16px;background:var(--brass);color:var(--brass-ink);display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600}
.demo-banner button{background:var(--brass-ink);color:var(--brass);border:none;border-radius:8px;padding:6px 14px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;margin-left:auto}
.demo-banner button:hover{opacity:.85}
.demo-banner{height:40px;box-sizing:border-box;white-space:nowrap;overflow:hidden}
.demo-banner span{overflow:hidden;text-overflow:ellipsis;min-width:0}
.sl[data-demo] .top{top:40px}
.sl[data-demo] .pinhead{top:100px}
.sl[data-demo] .segbar{top:100px}
.sl[data-demo] .hubpage{top:100px}
.sl[data-demo] .wrap{padding-top:116px}
.sl[data-demo] .mob{bottom:0}
@keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
.lockwrap{min-height:100vh;display:flex;flex-direction:column;align-items:center;
  justify-content:center;padding:40px 26px;text-align:center;background:var(--bg)}
.lockmark{margin-bottom:16px;opacity:.95}
.pindots{display:flex;gap:13px;margin-bottom:22px}
.pindots i{width:13px;height:13px;border-radius:50%;border:1.5px solid var(--line);
  transition:background .15s,border-color .15s}
.pindots i[data-on="1"]{background:var(--brass);border-color:var(--brass)}
.pinpad{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;width:min(280px,80vw)}
.pinpad button{aspect-ratio:1;border-radius:50%;border:1px solid var(--line);
  background:var(--bg-2);color:var(--tx);font-family:inherit;font-size:21px;font-weight:500;
  cursor:pointer;transition:background .12s,transform .08s}
.pinpad button:active{background:var(--bg-3);transform:scale(.95)}
.pinpad button.ghost{background:none;border-color:transparent;font-size:18px;color:var(--tx-3)}
.pinpad button:disabled{opacity:.3;cursor:default}
.iconbtn{width:34px;height:34px;border-radius:8px;border:1px solid var(--line);background:var(--bg-2);color:var(--tx-2);cursor:pointer;font-size:14px;display:inline-flex;align-items:center;justify-content:center;transition:all .18s ease;font-family:inherit}
.iconbtn:hover{color:var(--tx);border-color:var(--brass)}
.iconbtn[data-on="1"]{color:var(--brass);border-color:var(--brass)}

.seg{display:flex;gap:2px;background:var(--bg-3);padding:3px;border-radius:11px;margin:10px 0}
.seg button{flex:1;padding:9px 8px;border:0;border-radius:9px;background:none;cursor:pointer;font-family:inherit;font-size:13.5px;font-weight:600;color:var(--tx-3);transition:all .2s ease;letter-spacing:-.01em}
.seg button[data-on="1"]{background:var(--bg-2);color:var(--tx);box-shadow:0 1px 3px rgba(0,0,0,.10)}
.seg.sub{margin:0 0 22px;background:none;padding:0;gap:6px;max-width:100%;min-width:0}
.seg.sub::-webkit-scrollbar{display:none}
.seg.sub button{position:relative;flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  padding:8px 7px;border-radius:99px;border:1px solid transparent;background:var(--bg-2);
  color:var(--tx-3);font-size:12.5px;font-weight:600;letter-spacing:-.015em;
  transition:background .18s ease,color .18s ease,box-shadow .18s ease}
.seg.sub button:hover{background:var(--bg-3);color:var(--tx-2)}
.seg.sub button[data-on="1"]{background:var(--brass);border-color:var(--brass);color:var(--brass-ink);
  box-shadow:0 2px 10px rgba(200,145,58,.22)}
.seg.sub button[data-on="1"]:hover{background:var(--brass-lift);color:var(--brass-ink)}

/* 3: a pill only carries colour when something behind it needs the user */
.seg.sub button i{position:absolute;top:6px;right:8px;width:6px;height:6px;border-radius:50%;
  background:var(--brass);box-shadow:0 0 0 2px var(--bg-2)}
.seg.sub button[data-on="1"] i{background:var(--brass-ink);box-shadow:0 0 0 2px var(--brass)}
.seg.sub button i[data-tone="warn"]{background:var(--warn)}
.seg.sub button[data-on="1"] i[data-tone="warn"]{background:var(--brass-ink)}

/* Lighter tab treatment for Money/Work/People's own sections, distinct
   from .seg.sub so unrelated pill-style tabs elsewhere (Notes filter,
   Help's internal tabs) are left completely alone. */
.tabnav{display:flex;gap:20px;overflow-x:auto;-webkit-overflow-scrolling:touch;
  scrollbar-width:none;border-bottom:1px solid var(--line)}
/* The title and its tab row move as one pinned unit, rather than each
   guessing the other's height to stack correctly. Work's title carries an
   extra subtitle line that Money and People don't, so any fixed pixel
   offset between two separately-pinned pieces would only be right on one
   of the three screens. Wrapping them together sidesteps that entirely,
   the block is exactly as tall as its own content, whatever that is. */
.pinhead{position:sticky;top:60px;z-index:20;background:var(--bg);margin:0 -22px;padding:16px 22px 14px;transition:background .35s ease}
.pinhead .tabnav{margin:2px 0 0}
.featurepin{display:flex;align-items:center;gap:14px;min-height:68px;padding-top:12px;padding-bottom:12px}
.sectionback{display:inline-flex;align-items:center;gap:7px;flex:0 0 auto;padding:8px 10px 8px 8px;border:1px solid var(--line);border-radius:10px;background:var(--bg-2);color:var(--tx-2);font-family:inherit;font-size:12.5px;font-weight:600;cursor:pointer;transition:border-color .16s,color .16s,background .16s}
.sectionback:hover{border-color:var(--brass);color:var(--tx);background:var(--bg-3)}
.sectionback .arr{font-size:17px;line-height:1;color:var(--brass);margin-top:-1px}
.featuretitle{font-size:27px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(max-width:430px){.featurepin{gap:8px}.sectionback{padding:7px 8px 7px 7px;font-size:12px}.featuretitle{font-size:clamp(19px,6vw,24px);line-height:1.05;overflow:visible;text-overflow:clip;white-space:normal;flex:1}}
.tabnav::-webkit-scrollbar{display:none}
.tabnav button{position:relative;flex:0 0 auto;padding:0 2px 11px;border:0;background:none;cursor:pointer;
  font-family:inherit;font-size:14px;font-weight:600;letter-spacing:-.01em;color:var(--tx-3);
  white-space:nowrap;min-height:44px;display:flex;align-items:center;transition:color .18s ease}
.tabnav button:hover{color:var(--tx-2)}
.tabnav button[data-on="1"]{color:var(--tx)}
.tabnav button[data-on="1"]::after{content:"";position:absolute;left:2px;right:2px;bottom:-1px;height:2px;
  background:var(--brass);border-radius:2px 2px 0 0}
.tabnav button i{width:6px;height:6px;border-radius:50%;background:var(--brass);margin-left:6px;flex:0 0 auto}
.tabnav button i[data-tone="warn"]{background:var(--warn)}

.band{padding:24px 0;border-bottom:1px solid var(--line-2)}
.band:last-child{border-bottom:0}
.bandhead{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:15px;gap:10px;flex-wrap:wrap;min-width:0}

.hero{position:relative;border-radius:16px;padding:28px 26px 24px;overflow:hidden;background:var(--bg-2);border:1px solid var(--line);box-shadow:0 1px 2px rgba(0,0,0,.04)}
.hero::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 130% at 100% 0%,var(--glow),transparent 62%)}
.bignum{font-size:clamp(42px,11vw,58px);line-height:.95;margin:10px 0 0}
.midnum{font-size:27px;line-height:1}

.split{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--line-2);border-radius:12px;overflow:hidden;border:1px solid var(--line)}
.split > div{background:var(--bg-2);padding:17px 18px}

.panel{background:var(--bg-2);border:1px solid var(--line);border-radius:14px;padding:20px 21px}
.panel + .panel{margin-top:12px}

.bar{height:5px;background:var(--bg-3);border-radius:99px;overflow:hidden}
.bar > i{display:block;height:100%;background:var(--brass);border-radius:99px;transition:width .6s cubic-bezier(.3,1,.4,1)}

.row{display:flex;align-items:center;gap:11px;padding:13px 0;border-bottom:1px solid var(--line-2);min-width:0}
.row>div{min-width:0}
.row:last-child{border-bottom:0}
.row.tap{cursor:pointer;transition:opacity .15s}
.row.tap:hover{opacity:.62}
.dot{width:7px;height:7px;border-radius:99px;flex:0 0 7px}

.qa{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}
.qa button{padding:15px 10px;border-radius:12px;border:1px solid var(--line);background:var(--bg-2);cursor:pointer;font-family:inherit;color:var(--tx);font-size:12.5px;font-weight:600;transition:all .18s ease;text-align:center}
.qa button:hover{border-color:var(--brass);transform:translateY(-1px)}
.qa em{display:block;font-style:normal;font-size:18px;margin-bottom:6px}

.pill{display:inline-block;padding:3px 9px;border-radius:99px;font-size:9.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase}
.pill.paid{background:rgba(78,140,106,.16);color:var(--good)}
.pill.sent{background:rgba(91,124,157,.16);color:var(--sent)}
.pill.overdue{background:rgba(192,57,43,.16);color:var(--req)}
.pill.draft{background:var(--bg-3);color:var(--tx-3)}
.pill.part{background:rgba(200,145,58,.16);color:var(--brass-lift)}
.pill.nudge{background:rgba(200,145,58,.16);color:var(--brass-lift)}
.pill.firm{background:rgba(214,120,40,.2);color:var(--warn)}
.pill.lower{text-transform:none;letter-spacing:.02em;font-size:11px}
.navdot{position:absolute;top:8px;right:calc(50% - 18px);width:9px;height:9px;border-radius:50%;background:var(--req)}
.mobnav{position:relative}

label.f{display:block;margin-bottom:13px}
label.f > span{display:block;font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:600;color:var(--tx-3);margin-bottom:6px}
label.f.req > span::after{content:" +";color:var(--brass);font-size:9px;vertical-align:super;font-weight:800;letter-spacing:0}
input,select,textarea{
  width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:9px;
  background:var(--bg);font-family:inherit;font-size:14px;color:var(--tx);transition:all .15s;
}
input:focus,select:focus,textarea:focus{outline:0;border-color:var(--brass);box-shadow:0 0 0 3px var(--glow)}
textarea{resize:vertical;min-height:96px;line-height:1.6}
select{appearance:none;background-image:linear-gradient(45deg,transparent 50%,var(--tx-3) 50%),linear-gradient(135deg,var(--tx-3) 50%,transparent 50%);background-position:calc(100% - 17px) 19px,calc(100% - 12px) 19px;background-size:5px 5px;background-repeat:no-repeat;padding-right:34px}
/* A plain number input never tells you what the figure means once you're
   typing, the placeholder that hinted "0.00" is long gone by then. This
   pins a real, permanent $ or unit label to the field itself. */
.affix{position:relative}
.affix input{padding-left:24px}
.affix i{position:absolute;left:12px;top:50%;transform:translateY(-50%);font-style:normal;color:var(--tx-3);font-size:14px;pointer-events:none}
.affix.suffix input{padding-left:12px;padding-right:38px}
.affix.suffix i{left:auto;right:12px;font-size:12.5px}
.check{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;cursor:pointer;line-height:1.5;color:var(--tx-2)}
.check input{width:17px;height:17px;flex:0 0 17px;margin-top:1px;accent-color:var(--brass)}

.btn{white-space:nowrap;max-width:100%;padding:10px 18px;border-radius:10px;border:1px solid var(--brass);background:var(--brass);color:var(--brass-ink);font-family:inherit;font-size:13.5px;font-weight:600;cursor:pointer;transition:all .18s ease}
.btn:hover:not(:disabled){background:var(--brass-lift);border-color:var(--brass-lift)}
.btn:disabled{opacity:.35;cursor:not-allowed}
.btn.ghost{background:none;color:var(--tx-2);border-color:var(--line)}
.btn.ghost:hover:not(:disabled){color:var(--tx);border-color:var(--brass);background:none}
.btn.tiny{padding:6px 12px;font-size:12px;border-radius:8px}
.sigpad{width:100%;height:148px;touch-action:none;background:#fff;border-radius:10px;border:1px dashed var(--line);display:block;cursor:crosshair}
.sigactions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.sigfile{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.btn.x{background:none;border:0;color:var(--warn);padding:6px 7px;font-size:15px;
  display:inline-flex;align-items:center;justify-content:center}
.btn.x:hover{color:var(--warn);background:none;border:0}

.callout{background:var(--bg-3);border-left:2px solid var(--brass);border-radius:0 10px 10px 0;padding:13px 16px;font-size:12.5px;color:var(--tx-2);line-height:1.55}
.tutorial{background:var(--bg-2);border:1px solid var(--line);border-radius:12px;padding:14px 14px 12px;margin:0 0 14px;scroll-margin-top:78px}
.tutorial ul{margin:8px 0 0;padding-left:18px}
.tutorial li{margin:5px 0;font-size:13px;line-height:1.5;color:var(--tx-2)}
.tutoriallink{background:none;border:0;padding:0;color:var(--tx);font:inherit;font-weight:600;cursor:pointer;text-align:left;text-decoration:underline;text-decoration-color:var(--brass);text-underline-offset:3px}
.tutoriallink:hover{color:var(--brass)}
a.btn{display:inline-flex;align-items:center;text-decoration:none}
.manualq{scroll-margin-top:78px}
.startcard{position:relative;border:1.5px solid var(--brass);border-radius:14px;background:var(--bg-2);padding:22px 20px 20px;margin-bottom:18px;box-shadow:0 6px 20px rgba(0,0,0,.14)}
.startlead{font-size:12.5px;color:var(--brass);font-weight:600;letter-spacing:.02em;margin-bottom:5px;text-transform:uppercase}
.empty{padding:44px 20px;text-align:center;color:var(--tx-3);font-size:13.5px;line-height:1.65}
.lineitem{border-top:1px solid var(--line-2);padding-top:16px;margin-top:16px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
.fab{position:fixed;right:18px;bottom:86px;z-index:41}

.mob{display:flex;position:fixed;left:50%;transform:translateX(-50%);width:min(100%,820px);bottom:0;z-index:48;background:var(--nav-bg);border-top:1px solid var(--line);padding:7px 8px calc(9px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(0,0,0,.28)}
.mobnav{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:9px 4px 8px;border:1px solid transparent;border-radius:14px;background:none;cursor:pointer;font-family:inherit;font-size:11.5px;font-weight:600;color:var(--tx-3);transition:all .2s;min-height:58px}
.mobnav-icon{display:flex;align-items:center;justify-content:center;min-height:22px;color:inherit}
.mobnav-icon svg{width:22px;height:22px}
.mobnav-dollar{font-size:25px;font-weight:700;line-height:.9;font-family:'Instrument Sans',sans-serif}
.mobnav[data-on="1"]{background:rgba(200,145,58,.08);border-color:rgba(200,145,58,.26);color:var(--brass-lift)}
.mobnav[data-on="1"] .mobnav-icon{color:var(--brass-lift)}
@media(max-width:700px){
  .seg:not(.sub){display:none}
  .two,.three{grid-template-columns:1fr}
  .wrap{padding:76px 14px 140px}
  .top{padding:0 14px}
  .pinhead{margin:0 -14px;padding:16px 14px 14px}
  .hero{padding:22px 18px 20px}
  .panel,.stepcard{padding:18px 16px}
  .seg.sub{gap:5px}
  .seg.sub button{padding:7px 4px;font-size:11px}
  .bignum{font-size:40px}
  .mob{width:100%}
  .mobnav{min-width:0}
}
/* Home + section shortcut hubs. These are navigation only; existing feature screens stay unchanged.
   The app header, hub heading/intro and bottom nav stay fixed; only shortcut cards scroll. */
.hubpage{position:fixed;z-index:16;top:60px;bottom:calc(76px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(100%,820px);padding:0 22px;background:var(--bg);display:flex;flex-direction:column;overflow:hidden;transition:background .35s ease}
.hubfixed{flex:0 0 auto;background:var(--bg);position:relative;z-index:2}
.hubscroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 0 20px;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.hubscroll::-webkit-scrollbar{width:5px}.hubscroll::-webkit-scrollbar-track{background:transparent}.hubscroll::-webkit-scrollbar-thumb{background:var(--line);border-radius:99px}
.homehub{padding-top:0}
.homehello{padding:24px 0 18px}
.homehello .greet{font-family:'Fraunces',Georgia,serif;font-size:31px;line-height:1.08;letter-spacing:-.025em}
.homehello .sub{font-size:13.5px;color:var(--tx-3);margin-top:6px}
.hubhead{padding:24px 0 19px}
.hubhead .disp{font-size:31px;line-height:1.05}
.hubhead p{margin:8px 0 0;color:var(--tx-3);font-size:13.5px;line-height:1.55;max-width:560px}
/* Home "Quick start" heading: flat, like the Work/Money/Participants hub headings (no panel). */
.shortcutmeta{padding:0 0 14px}
.shortcuttitle{font-size:13px;font-weight:700;margin-bottom:4px}
.shortcuthelp{font-size:12px;color:var(--tx-3);line-height:1.5}
.hdhero{display:block;width:100%;text-align:left;cursor:pointer;font:inherit;color:inherit;border:1px solid rgba(200,145,58,.45);border-radius:16px;padding:13px 16px;margin-bottom:9px;background:linear-gradient(145deg,var(--bg-3),var(--bg-2))}
.hdtile.neutral{background:var(--bg-1,var(--bg-2));border-color:var(--line)}
.hdtile.neutral .hdval{color:var(--tx-2)}
.hdeye{position:absolute;top:12px;right:12px;z-index:2;width:32px;height:32px;border-radius:50%;border:none;background:transparent;color:var(--tx-3);display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.hdeye:hover{color:var(--brass-lift)}
.hdgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.hdtile .eyebrow{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:10.5px;letter-spacing:.12em}
.hdtile{min-height:0;display:flex;flex-direction:column;text-align:left;cursor:pointer;font:inherit;color:inherit;border:1px solid var(--line);border-radius:14px;padding:10px 13px;background:var(--bg-2)}
.hdtile:hover,.hdhero:hover{border-color:rgba(200,145,58,.6)}
.hdtile.static,.hdhero.static{cursor:default}
.hdtile.static:hover,.hdhero.static:hover{border-color:var(--line)}
.hdhero.static:hover{border-color:rgba(200,145,58,.45)}
.hdval{font-size:20px;margin-top:2px;line-height:1.1}
.hdsub{font-size:12px;color:var(--tx-3);margin-top:3px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.shortgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
.shortcard{position:relative;min-height:128px;text-align:left;border:1px solid var(--line);border-radius:16px;background:linear-gradient(145deg,var(--bg-3),var(--bg-2));padding:15px;color:var(--tx);font-family:inherit;cursor:pointer;transition:transform .16s,border-color .16s,background .16s;display:flex;flex-direction:column;align-items:flex-start}
.shortcard:hover{transform:translateY(-1px);border-color:rgba(200,145,58,.5)}
.shortcard.wide{grid-column:1/-1;min-height:102px}
.shorticon{width:40px;height:40px;border-radius:11px;display:flex;align-items:center;justify-content:center;background:var(--bg);border:1px solid var(--line);flex:0 0 auto}
.shorticon svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.shorticon.pink{color:#E16C9A}.shorticon.violet{color:#8B79E5}.shorticon.teal{color:#54BCA4}.shorticon.blue{color:#69A6DF}.shorticon.orange{color:#DC8548}.shorticon.green{color:#67AD79}.shorticon.yellow{color:#DDB34B}
.shortcard b{display:flex;align-items:flex-start;font-size:15.5px;line-height:1.14;margin-top:9px;margin-right:28px;min-height:38px}
.shortcard small{display:block;color:var(--tx-3);font-size:11.8px;line-height:1.4;margin-top:4px;margin-right:28px;max-width:none;min-height:50px}
.shortcard.wide b,.shortcard.wide small{min-height:auto}
.shortchev{position:absolute;right:14px;top:50%;transform:translateY(-50%);font-size:22px;color:var(--tx-3)}
@media(max-width:700px){
  .hubpage{width:100%;padding:0 14px;bottom:calc(84px + env(safe-area-inset-bottom))}
  .homehello .greet,.hubhead .disp{font-size:29px}
  .shortcard{min-height:124px;padding:14px}
}

`;

/* ---------------- AI configuration ---------------- */
// Two optional features use a language model: the deduction checker and the
// shift-note tidier. Point these at whichever provider you use. Leave endpoint
// empty and both features hide themselves — everything else works unchanged.
const AI = {
  // Served by netlify/functions/assist.js, which holds the API key server-side.
  // Empty this string to switch both AI features off cleanly.
  endpoint: "/.netlify/functions/assist",
  model: "",             // chosen by the function, not the browser
  enabled: function () { return !!this.endpoint; },
};

// Daily caps. Two purposes: stop a runaway loop costing real money, and stop a
// stranger who finds the URL spending the API budget. Client-side is the polite
// layer; the function enforces its own limit as well.
const AI_CAPS = { check: 15, tidy: 30, assistant: 20 };

// Simple, honest config switch -- no feature-flag infrastructure exists in
// this app, so this is that infrastructure: one constant, one place to
// flip if the SupportFlow Assistant ever needs to be pulled without
// touching anything else.
const FEATURES = { supportFlowAssistant: true };

// Best-effort only, checked before a message ever leaves the device.
// Never claimed as complete -- the warning it drives says "may contain",
// not "contains", on purpose.
function looksLikeSensitiveInfo(text) {
  const patterns = [
    /\b\d{9}\b/,                                    // NDIS number, 9 digits
    /\b\d{11}\b/,                                    // ABN, 11 digits
    /[\w.+-]+@[\w-]+\.[a-z.-]+/i,                     // email address
    /\b(?:\+?61[ -]?|0)[2-478](?:[ -]?\d){8}\b/,      // AU phone number
  ];
  return patterns.some((re) => re.test(text));
}

// Reuses MANUAL and FAQ as the single source of truth -- the same content
// the in-app search and the manual itself already show. Only the handful
// of entries that actually match go to the model, never the whole thing.
function pickManualContext(question) {
  const words = [...new Set(question.toLowerCase().match(/[a-z]{4,}/g) || [])];
  if (!words.length) return "";
  const hits = [];
  [...MANUAL, ...FAQ].forEach((sec) => {
    (sec.q || []).forEach(([q, a]) => {
      const hay = (q + " " + a).toLowerCase();
      const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
      if (score > 0) hits.push({ q, a, score });
    });
  });
  TUTORIALS.forEach((v) => {
    const a = `Watch the video (${v.minutes} min) at https://www.youtube.com/watch?v=${v.id}. Or read: ` + v.topics.map((t) => t.label).join("; ") + ".";
    const hay = (v.title + " " + a).toLowerCase();
    const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
    if (score > 0) hits.push({ q: "Video " + v.n + ". " + v.title, a, score });
  });
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, 4).map((h) => `Q: ${h.q}\nA: ${h.a}`).join("\n\n");
}

// The assistant can only ever navigate, never act -- this is the entire
// set of places it's allowed to send someone, each mapped to the real
// tab/sub-tab this app actually uses internally.
function openAssistantTarget(key, go) {
  const map = {
    invoices: () => go("summary", "invoices"),
    shifts: () => go("invoices", "shifts"),
    travel: () => go("invoices", "travel"),
    notes: () => go("invoices", "notes"),
    people: () => go("people", "participants"),
    settings: () => go("settings"),
    expenses: () => go("summary", "expenses"),
    tax: () => go("summary", "position"),
    backup: () => go("settings"),
    tracker: () => go("summary", "tracker"),
  };
  (map[key] || (() => {}))();
}

function aiUsed(kind) {
  try {
    const raw = JSON.parse(localStorage.getItem("ndis:aiuse") || "{}");
    return raw.d === today() ? (raw[kind] || 0) : 0;
  } catch (e) { return 0; }
}
function aiBump(kind) {
  try {
    const raw = JSON.parse(localStorage.getItem("ndis:aiuse") || "{}");
    const next = raw.d === today() ? raw : { d: today() };
    next[kind] = (next[kind] || 0) + 1;
    localStorage.setItem("ndis:aiuse", JSON.stringify(next));
  } catch (e) { }
}
const aiLeft = (kind) => Math.max(0, AI_CAPS[kind] - aiUsed(kind));

// Set by App on every render. Demo data is sample-only: it never spends a real
// invoice credit or an AI call, and says so plainly instead of surfacing a
// licence error.
let SF_DEMO_ACTIVE = false;

async function askModel(prompt, opts) {
  if (!AI.enabled()) throw new Error("not-configured");
  if (SF_DEMO_ACTIVE) throw new Error("AI features are switched off in demo mode. Start setup for real to use them.");
  const kind = (opts && opts.kind) || "check";
  if (aiLeft(kind) <= 0) throw new Error("daily-cap");
  if (aiLeft() === 0) throw new Error("daily-cap");
  aiBump();
  // The endpoint takes a prompt and a search flag. It chooses the model, holds
  // the key, and restricts any search to the ATO — none of that belongs here.
  const body = { prompt: prompt, search: !!(opts && opts.search) };
  const res = await fetch(AI.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...licenceHeaders() },
    body: JSON.stringify(body),
  });
  if (res.status === 503) throw new Error("not-configured");
  if (res.status === 402) throw new Error("This device needs an active SupportFlow licence. Open Settings and check in.");
  if (res.status === 429) throw new Error("busy");
  if (!res.ok) {
    let why = "";
    try { const e = await res.json(); why = e.error === "upstream" ? `, the model returned ${e.status}` : ""; } catch (x) { }
    throw new Error(`Lookup failed (${res.status})${why}`);
  }
  aiBump(kind);
  const d = await res.json();
  const blocks = d.content || d.messages || [];
  const text = (Array.isArray(blocks) ? blocks : [])
    .filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
  // sources come from the server, which takes them from the search layer
  return { text, sources: Array.isArray(d.sources) ? d.sources : [] };
}

/* ---------------- reference data ---------------- */
// Indicative national (non-remote) price limits — verify against the current
// NDIS Pricing Arrangements. Every rate is editable per line.
// Verified against the NDIS Pricing Schedule 2026-27 (v1.2, 22 July 2026),
// Schedule 1 — Disability Support Workers. National column; updated for the 1 December 2026 schedule (four household items).
// https://www.ndis.gov.au/providers/pricing-arrangements
const APP_VERSION = "28";
// Shown once to existing users the first time they open a new version.
// Newest first. Add an entry and bump APP_VERSION for each release worth telling people about.
const APP_UPDATES = [
  { v: "28", date: "13 Dec 2026", items: [
    "Service agreements: a day can now have more than one time, such as 10:30am to 2:30pm and 4:30pm to 8:30pm. Tap + Add another time under the day. Hours per week adds them all up.",
  ] },
  { v: "27", date: "12 Dec 2026", items: [
    "Service agreements now open closed. Tap a participant to open their agreement and fill it in, and tap Close when you're done.",
  ] },
  { v: "26", date: "12 Dec 2026", items: [
    "Backups to Google Drive work again, including large backups with signatures. If one fails, the message says why.",
    "Self-managed participants: add who pays the invoices, such as a family member. No ABN needed, and invoices go to them.",
    "Shifts: the calendar is at the top. Tap a day to see only that day's shifts and fill in the activities.",
    "Service agreements: hours per week adds up from the days and times, a green Saved tick shows your changes are kept, and Invoice every (weeks) is gone.",
  ] },
  { v: "25", date: "12 Dec 2026", items: [
    "Shifts: the calendar is back at the top. Tap a day to see only that day's shifts and fill in the activities for each.",
    "Each shift now has an Activities box, shown next to the client's name.",
    "When adding shifts from a service agreement, you can type activities for each date.",
    "Service agreement details: the NDIS plan dates now come before the agreement dates, hours per week is worked out from the times, and the location box is gone.",
    "Participant records now hold just the participant's details. Everything about the service agreement is on the Service agreements screen.",
  ] },
  { v: "23", date: "12 Dec 2026", items: [
    "NDIS numbers no longer need to start with 43. Any 9-digit number is accepted.",
    "Service agreements: tick the days you work and set a start and finish time for each day.",
    "Shifts: a new Shifts from service agreements card adds the agreed days as scheduled shifts. Untick any you don't want.",
    "Service agreements now read in full on screen, with more specific clauses and fill-in details.",
    "Saturday, Sunday, after 8pm and public holiday rates: tick Standard or enter a lower rate.",
    "Cancel and Save buttons are now at the bottom of long forms too.",
    "The NDIS price limits from 1 December 2026 are included.",
  ] },
];
const SEEN_VERSION_KEY = "sf:seenVersion";
function WhatsNew({ fromVersion, theme, onClose }) {
  const list = APP_UPDATES.filter((u) => Number(u.v) > Number(fromVersion || 0));
  const shown = list.length ? list : APP_UPDATES.slice(0, 1);
  return <div role="dialog" aria-modal="true" aria-label="SupportFlow has been updated" style={{ position: "fixed", inset: 0, zIndex: 88, background: "rgba(10,11,8,.72)", display: "grid", placeItems: "center", padding: 16 }}>
    <div className="sl" data-theme={theme || "dark"} style={{ maxWidth: 440, width: "100%", maxHeight: "90vh", overflow: "auto", background: "transparent", borderRadius: 14, minHeight: 0, alignSelf: "center" }}>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 4 }}>Version {APP_VERSION}</div>
        <div className="disp" style={{ fontSize: 21, marginBottom: 8 }}>SupportFlow has been updated</div>
        <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 10 }}>Your records are unchanged. Here's what's new:</div>
        {shown.map((u) => (
          <div key={u.v} style={{ marginBottom: 10 }}>
            {shown.length > 1 && <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Version {u.v} · {u.date}</div>}
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--tx-2)", lineHeight: 1.6 }}>
              {u.items.map((t, i) => <li key={i} style={{ marginBottom: 4 }}>{t}</li>)}
            </ul>
          </div>
        ))}
        <button className="btn" style={{ width: "100%", marginTop: 6 }} onClick={onClose}>Got it</button>
      </div>
    </div>
  </div>;
}

/* ---------------- device licensing ----------------
   One-off licences owned by a Google account. Basic is A$79 for one device.
   A second device is a separate A$29 add-on. Everything is decided by the
   server (netlify/functions/licence.mjs); this side only stores a device id,
   the sign-in session and a signed 7-day offline lease in IndexedDB.
   Nothing here does anything until the owner switch is on -- while it's off
   the config call says enabled:false and the app runs exactly as before.
   See LICENSING.md. */
const LICENCE_API = "/.netlify/functions/licence";
const LICENCE_HEARTBEAT_MS = 30 * 60 * 1000;
const LICENCE_ENFORCED_FLAG = "sf_licence_enforced_v1";   // last known: was licensing on?
const LICENCE_PREVIEW_FLAG = "sf_licence_preview_v1";     // owner testing before the switch
const LICENCE_PENDING_FLAG = "sf_licence_pending_v1";     // product sent to Stripe, awaiting webhook
const LicenceContext = React.createContext(null);
// Read by chargeInvoiceCredit / the AI calls so the server can see the licence.
const LICENCE_CTX = { session: "", deviceId: "", active: false };
function licenceHeaders() {
  return LICENCE_CTX.active && LICENCE_CTX.session
    ? { "X-SF-Licence": LICENCE_CTX.session, "X-SF-Device": LICENCE_CTX.deviceId } : {};
}

let licenceDbPromise = null;
function licenceDb() {
  if (licenceDbPromise) return licenceDbPromise;
  licenceDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open("supportflow-licence", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("kv");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
  return licenceDbPromise;
}
async function licGet(key) {
  const db = await licenceDb();
  if (!db) { try { return JSON.parse(localStorage.getItem("sf_lic_" + key) || "null"); } catch (e) { return null; } }
  return new Promise((resolve) => {
    try { const r = db.transaction("kv").objectStore("kv").get(key); r.onsuccess = () => resolve(r.result ?? null); r.onerror = () => resolve(null); }
    catch (e) { resolve(null); }
  });
}
async function licSet(key, value) {
  const db = await licenceDb();
  if (!db) { try { localStorage.setItem("sf_lic_" + key, JSON.stringify(value)); } catch (e) { } return; }
  return new Promise((resolve) => {
    try { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(value, key); tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); }
    catch (e) { resolve(); }
  });
}
async function licDel(key) {
  const db = await licenceDb();
  if (!db) { try { localStorage.removeItem("sf_lic_" + key); } catch (e) { } return; }
  return new Promise((resolve) => {
    try { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").delete(key); tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); }
    catch (e) { resolve(); }
  });
}
// A random id made on first launch. Not a fingerprint: clearing site data
// makes a new one, and signing in again simply registers this as a device.
async function licenceDeviceId() {
  let id = await licGet("deviceId");
  if (!id) {
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
    await licSet("deviceId", id);
  }
  return id;
}
function licenceDeviceLabel() {
  const ua = navigator.userAgent || "";
  const os = /iPhone/.test(ua) ? "iPhone"
    : (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) ? "iPad"
    : /Android/.test(ua) ? (/Mobile/.test(ua) ? "Android phone" : "Android tablet")
    : /CrOS/.test(ua) ? "Chromebook" : /Windows/.test(ua) ? "Windows PC"
    : /Macintosh|Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux computer" : "device";
  const br = /SamsungBrowser/.test(ua) ? "Samsung Internet" : /EdgA?\/|EdgiOS/.test(ua) ? "Edge"
    : /Firefox|FxiOS/.test(ua) ? "Firefox" : /CriOS|Chrome/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Browser";
  return `${br} on ${os}${licenceStandalone() ? " (app)" : ""}`;
}
function licenceStandalone() {
  try { return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; }
}
// iPhone keeps the Safari tab and the Home Screen app in separate storage, so
// they show up as two installs. Flag the likely duplicate instead of guessing.
const licenceBaseLabel = (l) => String(l || "").replace(/\s*\(app\)$/, "");
function licenceAgo(iso) {
  const t = new Date(iso).getTime();
  if (!t) return "";
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 2) return "just now";
  if (m < 60) return `${m} minutes ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}
function licenceB64(s) {
  const b = String(s).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b + "=".repeat((4 - (b.length % 4)) % 4)), (c) => c.charCodeAt(0));
}
function licenceSessionInfo(token) {
  try { const p = JSON.parse(new TextDecoder().decode(licenceB64(String(token).split(".")[0]))); return { token, sub: p.sub, email: p.email, name: p.name }; }
  catch (e) { return null; }
}
// Offline check of the server-signed lease (ECDSA P-256). A copied or edited
// lease fails the signature; an expired one (7 days) fails the date.
async function licenceVerifyLease(lease, jwk, deviceId, sub) {
  try {
    if (!lease || !jwk || !window.crypto?.subtle) return null;
    const [p, s] = String(lease).split(".");
    const key = await crypto.subtle.importKey("jwk", { ...jwk, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, licenceB64(s), new TextEncoder().encode(p));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(licenceB64(p)));
    if (payload.did !== deviceId || (sub && payload.sub !== sub)) return null;
    if (!(payload.exp > Date.now()) || payload.iat > Date.now() + 10 * 60000) return null;
    return payload;
  } catch (e) { return null; }
}
async function licenceFetch(body, timeoutMs = 9000) {
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
  try {
    const r = await fetch(LICENCE_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl?.signal });
    const d = await r.json().catch(() => ({}));
    return { status: r.status, data: d };
  } finally { if (timer) clearTimeout(timer); }
}

/* phase: "off"      not enforced -> app exactly as before
          "checking" enforced last time, first check still running
          "ok"       licensed (online, or offline on a valid lease)
          "locked"   show LicenceGate (state says why) */
function useLicence() {
  const [lic, setLic] = useState(() => {
    let enforced = false;
    try { enforced = localStorage.getItem(LICENCE_ENFORCED_FLAG) === "1"; } catch (e) { }
    return { phase: enforced ? "checking" : "off", info: null, account: null };
  });
  const [notice, setNotice] = useState(null); // { type: "success"|"cancelled"|"waiting", text }
  const ref = useRef({ cfg: null, session: null, deviceId: "", busy: false });

  const setEnforced = (on) => { try { on ? localStorage.setItem(LICENCE_ENFORCED_FLAG, "1") : localStorage.removeItem(LICENCE_ENFORCED_FLAG); } catch (e) { } };
  const legacyRef = () => { try { return localStorage.getItem("ndis:deviceRef") || null; } catch (e) { return null; } };

  const offlineDecision = async () => {
    const { cfg, session, deviceId } = ref.current;
    const lease = await licGet("lease");
    const ok = await licenceVerifyLease(lease, cfg?.publicKey, deviceId, session?.sub);
    LICENCE_CTX.active = !!ok;
    if (ok) setLic((cur) => ({ ...cur, phase: "ok", offline: true, leaseExp: ok.exp, info: cur.info || { state: "active", plan: ok.plan, planName: ok.plan === 2 ? "Phone and computer" : "One device", cap: ok.plan, devices: [] }, account: session }));
    else setLic((cur) => ({ ...cur, phase: "locked", offline: true, info: { state: session ? "offline" : "signed_out" }, account: session }));
  };

  // Apply a server answer (heartbeat / signin / activate / remove).
  const apply = async ({ status, data }) => {
    if (data?.session) {
      const s = licenceSessionInfo(data.session);
      if (s) { ref.current.session = s; LICENCE_CTX.session = s.token; await licSet("session", s); }
    }
    const st = data?.state;
    if (st === "disabled") {
      LICENCE_CTX.active = false; setEnforced(false);
      setLic({ phase: "off", info: data.full ? { state: "disabled", plan: 2, full: true, planName: "Full" } : null, account: ref.current.session });
      return data;
    }
    if (status === 401 || st === "signed_out") {
      // Member device whose session could not be renewed silently: fall back
      // to the stored offline lease; never show Google here.
      if (isMemberDevice() && !wantsLicenceFlow()) { await offlineDecision(); return data; }
      ref.current.session = null; LICENCE_CTX.session = ""; LICENCE_CTX.active = false;
      await licDel("session"); await licDel("lease");
      setLic((cur) => ({ ...cur, phase: "locked", offline: false, info: { state: "signed_out" }, account: null }));
      return data;
    }
    if (!st) { await offlineDecision(); return data; } // 5xx / unexpected: fall back to the lease
    if (st === "active") {
      if (data.lease) await licSet("lease", data.lease);
      try { localStorage.setItem(MEMBER_FLAG, "1"); } catch (e) { }
      LICENCE_CTX.active = true;
      setLic((cur) => ({ ...cur, phase: "ok", offline: false, info: data, account: ref.current.session, error: data.error || "" }));
    } else {
      await licDel("lease"); LICENCE_CTX.active = false;
      setLic((cur) => ({ ...cur, phase: "locked", offline: false, info: data, account: ref.current.session, error: data.error || "" }));
    }
    return data;
  };

  const call = async (action, extra = {}) => {
    const { session, deviceId } = ref.current;
    try {
      const res = await licenceFetch({ action, session: session?.token, deviceId, label: licenceDeviceLabel(), legacyRef: legacyRef(), ...extra });
      if (res.status >= 500 && action === "heartbeat") { await offlineDecision(); return res.data; }
      if (res.status >= 400 && res.status !== 401 && !res.data?.state) return { error: res.data?.error || "Something went wrong. Try again." };
      return await apply(res);
    } catch (e) {
      if (action === "heartbeat") { await offlineDecision(); return null; }
      return { error: "You're offline. Connect to the internet and try again." };
    }
  };

  const check = async () => {
    if (ref.current.busy) return;
    ref.current.busy = true;
    try {
      const st = ref.current;
      st.deviceId = await licenceDeviceId(); LICENCE_CTX.deviceId = st.deviceId;
      st.session = await licGet("session"); LICENCE_CTX.session = st.session?.token || "";
      let online = true;
      try {
        const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctl ? setTimeout(() => ctl.abort(), 8000) : null;
        const r = await fetch(`${LICENCE_API}?action=config`, { cache: "no-store", signal: ctl?.signal }).finally(() => timer && clearTimeout(timer));
        if (!r.ok) throw new Error("config " + r.status);
        st.cfg = await r.json(); await licSet("config", st.cfg);
      } catch (e) { online = false; st.cfg = (await licGet("config")) || st.cfg; }
      let preview = false;
      try { preview = localStorage.getItem(LICENCE_PREVIEW_FLAG) === "1"; } catch (e) { }
      const cfg = st.cfg;
      if (!cfg || !cfg.ready || (!cfg.enabled && !preview)) {
        LICENCE_CTX.active = false; setEnforced(false);
        setLic({ phase: "off", info: null, account: st.session });
        return;
      }
      if (cfg.enabled) setEnforced(true);
      if (!online) { await offlineDecision(); return; }
      if (!st.session) { setLic((cur) => ({ ...cur, phase: "locked", offline: false, info: { state: "signed_out" }, account: null })); return; }
      await call("heartbeat");
    } finally { ref.current.busy = false; }
  };

  const signIn = async (idToken) => {
    if (!ref.current.deviceId) { ref.current.deviceId = await licenceDeviceId(); LICENCE_CTX.deviceId = ref.current.deviceId; }
    try {
      const res = await licenceFetch({ action: "signin", idToken, deviceId: ref.current.deviceId, label: licenceDeviceLabel(), legacyRef: legacyRef() }, 15000);
      if (res.status >= 400 && !res.data?.state) return { error: res.data?.error || "Google sign-in didn't work. Try again." };
      const out = await apply(res);
      // New device just linked: ask for a PIN/fingerprint, then never Google again here.
      if (out?.state === "active") { try { if (!readLock()) localStorage.setItem(ASK_PIN_FLAG, "1"); } catch (e) { } }
      return out;
    } catch (e) { return { error: "You're offline. Connect to the internet and try again." }; }
  };
  const signOut = async () => {
    try { localStorage.removeItem(MEMBER_FLAG); } catch (e) { }
    await call("signout");
    ref.current.session = null; LICENCE_CTX.session = ""; LICENCE_CTX.active = false;
    await licDel("session"); await licDel("lease");
    try { window.google?.accounts?.id?.disableAutoSelect?.(); } catch (e) { }
    setLic((cur) => ({ ...cur, phase: ref.current.cfg?.enabled || localStorage.getItem(LICENCE_PREVIEW_FLAG) === "1" ? "locked" : "off", info: { state: "signed_out" }, account: null }));
  };
  const checkout = async (product) => {
    const r = await call("checkout", { product });
    if (r?.url) {
      try { localStorage.setItem(LICENCE_PENDING_FLAG, product); } catch (e) { }
      window.location.href = r.url;
      return {};
    }
    return r || { error: "Couldn't start checkout." };
  };

  // Back from Stripe (?licence=success|cancelled). The webhook -- never this
  // URL -- marks the account paid, so poll the server until it has.
  const handleReturn = async () => {
    let r = null;
    try {
      const sp = new URLSearchParams(location.search);
      r = sp.get("licence");
      if (r !== "success" && r !== "cancelled") return;
      sp.delete("licence");
      history.replaceState(null, "", location.pathname + (sp.toString() ? "?" + sp : "") + location.hash);
    } catch (e) { return; }
    let product = null;
    try { product = localStorage.getItem(LICENCE_PENDING_FLAG); localStorage.removeItem(LICENCE_PENDING_FLAG); } catch (e) { }
    if (r === "cancelled") { setNotice({ type: "cancelled", text: "Purchase cancelled \u2014 you haven't been charged." }); return; }
    const wantTwo = product === "two" || product === "upgrade";
    setNotice({ type: "waiting", text: wantTwo && product === "upgrade" ? "Payment received. Upgrading to Phone and computer..." : "Payment received. Activating this device..." });
    for (let n = 0; n < 20; n++) {
      await new Promise((res) => setTimeout(res, n === 0 ? 1500 : 3000));
      const d = await call("heartbeat");
      const done = wantTwo ? d?.plan === 2 && (d?.state === "active" || d?.state === "slots_full" || d?.state === "device_removed")
        : d?.state === "active" || d?.state === "slots_full" || d?.state === "device_removed";
      if (done) {
        setNotice({ type: "success", text: d.state === "active"
          ? (product === "upgrade" ? "You're on Phone and computer \u2014 two devices can be signed in together." : "Licence active on this device. Thanks for buying SupportFlow.")
          : "Payment confirmed. Choose which device to use the licence on." });
        return;
      }
      if (d?.state === "disabled") { setNotice(null); return; }
    }
    setNotice({ type: "cancelled", text: "Your payment is still being confirmed. This can take a minute \u2014 tap Try again shortly." });
  };

  useEffect(() => {
    // Owner preview switch: /app?licence-preview=1 (or =0 to leave preview).
    try {
      const sp = new URLSearchParams(location.search);
      const pv = sp.get("licence-preview");
      if (pv === "1") localStorage.setItem(LICENCE_PREVIEW_FLAG, "1");
      if (pv === "0") localStorage.removeItem(LICENCE_PREVIEW_FLAG);
    } catch (e) { }
    // iPhone Home Screen app signs in with Google's redirect flow; the ID
    // token comes back in the URL fragment. Use it once, then clear it.
    const m = (location.hash || "").match(/sf_idt=([^&]+)/);
    (async () => {
      if (m) {
        history.replaceState(null, "", location.pathname + location.search);
        await check();
        await signIn(decodeURIComponent(m[1]));
      } else {
        await check();
      }
      await handleReturn();
    })();
    const iv = setInterval(check, LICENCE_HEARTBEAT_MS);
    const onOnline = () => check();
    window.addEventListener("online", onOnline);
    return () => { clearInterval(iv); window.removeEventListener("online", onOnline); };
  }, []);

  return { ...lic, clientId: ref.current.cfg?.clientId || "", notice, dismissNotice: () => setNotice(null), check, call, signIn, signOut, checkout };
}

function LicenceGoogleButton({ clientId, onCredential }) {
  const el = useRef(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let gone = false;
    (async () => {
      for (let i = 0; i < 60 && !window.google?.accounts?.id; i++) await new Promise((r) => setTimeout(r, 100));
      if (gone) return;
      if (!window.google?.accounts?.id || !clientId) { setErr("Google sign-in couldn't load. Check your connection and try again."); return; }
      const ios = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
      const android = /Android/.test(navigator.userAgent);
      const redirect = (ios || android) && licenceStandalone();
      google.accounts.id.initialize({
        client_id: clientId,
        callback: (resp) => resp?.credential && onCredential(resp.credential),
        auto_select: false,
        itp_support: true,
        ux_mode: redirect ? "redirect" : "popup",
        ...(redirect ? { login_uri: `${location.origin}${LICENCE_API}?action=google-redirect` } : {}),
      });
      if (el.current) google.accounts.id.renderButton(el.current, { theme: "outline", size: "large", text: "signin_with", shape: "pill", width: 260 });
    })();
    return () => { gone = true; };
  }, [clientId]);
  return <div>
    <div ref={el} style={{ display: "flex", justifyContent: "center", minHeight: 44 }} />
    {err && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 8 }}>{err}</div>}
  </div>;
}

const PREMIUM_AUD = 99;
const FreemiumContext = React.createContext({ full: true, ask: () => {}, unlock: () => {} });
function premiumQuoteFrom(cfg) {
  const server = cfg && cfg.premium;
  if (server && server.priceAud) return server;
  const full = ((cfg && cfg.offer) || []).find((o) => o.id === "tracker_full");
  if (full && full.priceAud) return { priceAud: full.priceAud };
  return { priceAud: PREMIUM_AUD };
}
function UpgradeOffer({ onUnlock, busy, err }) {
  return <div>
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      <span style={{ fontWeight: 700 }}>Part of Full</span>
    </div>
    <div className="eyebrow" style={{ color: "var(--brass)" }}>Full</div>
    <div className="disp" style={{ fontSize: 26, margin: "6px 0 8px" }}>A${FULL_PRICE_AUD} <span style={{ fontSize: 13, color: "var(--tx-3)", fontFamily: "inherit" }}>once</span></div>
    <div style={{ fontSize: 13.5, lineHeight: 1.55, marginBottom: 8 }}>Full is A${FULL_PRICE_AUD}, paid once.</div>
    <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.55, marginBottom: 8 }}>Pay once. You get:</div>
    {FULL_INCLUDES.map((t) => <div key={t} style={{ display: "flex", gap: 8, fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.5, marginTop: 5 }}>
      <span style={{ color: "var(--good)", fontWeight: 700, flexShrink: 0 }}>{"\u2713"}</span><span>{t}</span></div>)}
    <button className="btn" style={{ marginTop: 14, width: "100%", minHeight: 48 }} disabled={!!busy} onClick={onUnlock}>
      {busy ? "Opening checkout..." : "Unlock everything for A$99"}
    </button>
    {err ? <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 8 }}>{err}</div> : null}
  </div>;
}
function UpgradePrompt({ reason, onClose, onUnlock, busy, err }) {
  const lead = {
    trialEnded: "Your 7 day free trial has ended. Your records are still here to view and export. Unlock Full to add participants, plan managers and invoices again.",
    participants: "The free version includes 1 participant.",
    managers: "The free version includes 1 plan manager.",
    invoices: "The free version includes 4 invoices each calendar month. Next month starts again at 4.",
    overdueReminders: "Overdue payment reminders are part of Full.",
    encryptedBackups: "Encrypted backups are part of Full.",
    taxReports: "Tax and expense reports are part of Full.",
    tidyUp: "NDIS compliance notes are part of Full.",
  }[reason] || "Full unlocks the rest of SupportFlow.";
  return <div role="dialog" aria-modal="true" aria-label="Unlock everything" style={{ position: "fixed", inset: 0, zIndex: 85, background: "rgba(0,0,0,.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
    <div className="panel" style={{ maxWidth: 440, width: "100%", margin: 16, borderColor: "var(--brass)" }} onClick={(e) => e.stopPropagation()}>
      <div style={{ fontSize: 15, lineHeight: 1.55, marginBottom: 12 }}>{lead}</div>
      <UpgradeOffer onUnlock={onUnlock} busy={busy} err={err} />
      <button className="btn ghost" style={{ width: "100%", marginTop: 8, minHeight: 44 }} onClick={onClose}>Not now</button>
    </div>
  </div>;
}
function FirstMonthNotice({ info, paid, onUnlock }) {
  const [hidden, setHidden] = useState(false);
  if (paid || !info) return null;
  if (info.active) {
    const days = info.daysLeft === 1 ? "1 day" : `${info.daysLeft} days`;
    return (
      <div className="panel" role="status" style={{ borderColor: "var(--brass)", marginBottom: 14 }}>
        <div className="eyebrow" style={{ color: "var(--brass)" }}>{info.newModel ? "Free trial" : "First month"}</div>
        <div style={{ fontSize: 16, fontWeight: 700, margin: "4px 0 8px" }}>Full access for {days} more.</div>
        <div style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--tx-2)", marginBottom: 12 }}>
          {info.newModel
            ? "Every feature is included during your 7 day free trial. When it ends, SupportFlow becomes read-only: you can still open and export your records, but you cannot add participants, plan managers or invoices until you unlock Full. NDIS compliance notes organise notes into NDIS compliance sections. They do not guarantee compliance."
            : "Every feature is included right now. When this month ends, the free version keeps 1 participant, 1 plan manager, and 4 invoices a month. Overdue payment reminders, encrypted backups, tax and expense reports, and NDIS compliance notes lock. Your records stay. NDIS compliance notes organise notes into NDIS compliance sections. They do not guarantee compliance."}
        </div>
        <button className="btn" type="button" style={{ width: "100%", minHeight: 48 }} onClick={onUnlock}>Unlock everything for A$99</button>
      </div>
    );
  }
  if (info.expired && !hidden) {
    return (
      <div className="panel" role="status" style={{ borderColor: "var(--brass)", marginBottom: 14 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{info.newModel ? "Your 7 day free trial has ended." : "Your free month has ended."}</div>
        <div style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--tx-2)", marginBottom: 12 }}>
          {info.newModel
            ? "SupportFlow is now read-only. Your records stay, and you can still open and export them. Unlock Full to add participants, plan managers and invoices again."
            : "SupportFlow is now on the free version: 1 participant, 1 plan manager, and 4 invoices a month. Your records stay. Overdue payment reminders, encrypted backups, tax and expense reports, and NDIS compliance notes are locked until you unlock Full."}
        </div>
        <button className="btn" type="button" style={{ width: "100%", minHeight: 48 }} onClick={onUnlock}>Unlock everything for A$99</button>
        {!info.newModel && <button className="btn ghost" type="button" style={{ width: "100%", marginTop: 8, minHeight: 44 }} onClick={() => setHidden(true)}>Not now</button>}
      </div>
    );
  }
  return null;
}
function LicencePlans({ onPremium, busy }) {
  return <div style={{ width: "100%", maxWidth: 420 }}>
    <div className="panel" style={{ textAlign: "left", borderColor: "var(--brass)" }}>
      <UpgradeOffer onUnlock={onPremium} busy={busy === "premium"} />
    </div>
    <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 12, textAlign: "center" }}>
      Prices in AUD and include GST. Your licence belongs to your Google account.
    </div>
  </div>;
}

// Shown when a new install finds every slot in use, or this install was moved away.
function LicenceDeviceChooser({ info, busy, onActivate, onUpgrade }) {
  const devices = (info.devices || []).filter((d) => !d.current);
  const me = licenceBaseLabel(licenceDeviceLabel());
  const room = devices.length < (info.cap || 1);
  const sameHint = (d) => licenceBaseLabel(d.label) === me
    ? <div style={{ fontSize: 11.5, color: "var(--brass-lift)", marginTop: 3 }}>Same type of device as this one. If it's this phone's browser or an old install, replace it.</div> : null;
  if (room) return <>
    <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 16 }}>
      {info.reason === "replaced" ? "Your licence was moved to another device, so this one was signed out." : "This device was removed from your licence."} There's a free slot, so you can use it here again.
    </div>
    <button className="btn" disabled={busy} onClick={() => onActivate(null)}>{busy ? "One moment..." : "Use the licence on this device"}</button>
  </>;
  if ((info.cap || 1) === 1) {
    const d = devices[0] || {};
    return <>
      <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 14 }}>
        {info.state === "device_removed" ? "Your licence was moved to another device. " : ""}Your One device licence is in use on:
      </div>
      <div className="panel" style={{ textAlign: "left", width: "100%", maxWidth: 380, marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{d.label || "Another device"}</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", marginTop: 3 }}>Last used {licenceAgo(d.lastSeen)}</div>
        {sameHint(d)}
      </div>
      <div className="disp" style={{ fontSize: 19, marginBottom: 12 }}>Move the licence here?</div>
      <button className="btn" disabled={busy} onClick={() => onActivate(d.id)}>{busy ? "Moving..." : "Move the licence here"}</button>
      <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 12, maxWidth: 360 }}>
        {d.label || "The other device"} will lock the next time it connects. We'll email your Google address to let you know.
      </div>
    </>;
  }
  return <>
    <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 14 }}>
      Both devices on your Phone and computer licence are in use. Choose one to replace with this device.
    </div>
    <div style={{ width: "100%", maxWidth: 380 }}>
      {devices.map((d) => (
        <div key={d.id} className="panel" style={{ textAlign: "left", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{d.label}</div>
            <div style={{ fontSize: 12, color: "var(--tx-3)", marginTop: 3 }}>Last used {licenceAgo(d.lastSeen)}</div>
            {sameHint(d)}
          </div>
          <button className="btn tiny" disabled={busy} onClick={() => onActivate(d.id)}>Replace</button>
        </div>
      ))}
    </div>
    <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 12, maxWidth: 360 }}>The device you replace locks the next time it connects.</div>
  </>;
}

// The single locked screen: sign in, buy, or move the licence here.
function LicenceGate({ licence, theme }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const info = licence.info || {};
  const state = info.state;

  const run = async (fn) => {
    setBusy(true); setErr("");
    try { const r = await fn(); if (r?.error) setErr(r.error); }
    finally { setBusy(false); }
  };
  const activate = (replaceDeviceId) => run(async () => {
    const r = await licence.call("activate", { replaceDeviceId });
    if (r?.state === "active") licence.dismissNotice();
    return r;
  });
  const buy = (product) => run(async () => { setBusy(product); return licence.checkout(product); });
  const buyPremium = () => run(async () => {
    setBusy("premium");
    const session = await licGet("session");
    const deviceId = await licenceDeviceId();
    const r = await fetch(TRACKER_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checkout", product: "tracker_full", session: session?.token, deviceId }) });
    const d = await r.json().catch(() => ({}));
    if (d.url) { location.href = d.url; return {}; }
    return { error: d.error || "Couldn't start checkout." };
  });
  const signIn = (cred) => run(() => licence.signIn(cred));
  const [premium, setPremium] = useState(() => premiumQuoteFrom(null));
  useEffect(() => {
    let gone = false;
    fetch(TRACKER_API + "?action=config", { cache: "no-store" }).then((r) => r.json()).then((d) => { if (!gone) setPremium(premiumQuoteFrom(d)); }).catch(() => {});
    return () => { gone = true; };
  }, []);

  let body;
  if (state === "signed_out") {
    body = <>
      <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 20, maxWidth: 360 }}>
        Sign in with Google to link your purchase, or to find your licence and add this device. You don't need Google to use the free trial.
      </div>
      <LicenceGoogleButton clientId={licence.clientId} onCredential={signIn} />
      <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 16, maxWidth: 340 }}>Signing in links your purchase to your Google account. Already a member on a new device? Sign in to find your licence and add this device. You will then set a PIN and won’t need Google again here.</div>
    </>;
  } else if (state === "offline") {
    body = <>
      <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 18, maxWidth: 360 }}>
        This device needs to check in to confirm your licence. Connect to the internet, then try again. After each check-in SupportFlow keeps working offline for 7 days.
      </div>
      <button className="btn" disabled={busy} onClick={() => run(licence.check)}>Try again</button>
    </>;
  } else if (state === "unpaid") {
    body = <>
      <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 18, maxWidth: 380 }}>
        {info.revoked ? "The purchase on this Google account was refunded, so it no longer has a licence. " : ""}
        Choose how you'll use SupportFlow. Pay once &mdash; no subscription.
      </div>
      <LicencePlans busy={busy} onBuy={buy} onPremium={buyPremium} premium={premium} />
    </>;
  } else if (state === "slots_full" || state === "device_removed") {
    body = <LicenceDeviceChooser info={info} busy={!!busy} onActivate={activate} onUpgrade={() => buy("upgrade")} />;
  } else {
    body = <button className="btn" disabled={busy} onClick={() => run(licence.check)}>Try again</button>;
  }

  return (
    <div className="sl" data-theme={theme}>
      <div className="lockwrap" style={{ justifyContent: "flex-start", paddingTop: 56 }}>
        <div className="lockmark">
          <svg viewBox="0 0 512 512" width="44" height="44" aria-hidden="true">
            <path d="M344 118C344 118 300 90 232 90C152 90 100 132 100 190C100 244 142 272 214 284L298 298C350 306 380 328 380 366C380 412 336 442 264 442C190 442 148 414 148 414"
              fill="none" stroke="#C8913A" strokeWidth="72" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="disp" style={{ fontSize: 21, marginBottom: 14 }}>SupportFlow</div>
        {licence.notice && <div className="callout" style={{ marginBottom: 18, textAlign: "left", maxWidth: 380, borderLeftColor: licence.notice.type === "cancelled" ? "var(--warn)" : "var(--good)" }}>{licence.notice.text}</div>}
        {body}
        {(err || licence.error) && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 14, maxWidth: 360 }}>{err || licence.error}</div>}
        {licence.account && state !== "signed_out" && (
          <div style={{ fontSize: 12, color: "var(--tx-3)", marginTop: 26 }}>
            Signed in as {licence.account.email || "your Google account"}
            <div><button className="btn ghost tiny" style={{ marginTop: 8 }} disabled={!!busy} onClick={() => run(licence.signOut)}>Use a different Google account</button></div>
          </div>
        )}
      </div>
    </div>
  );
}

// Settings -> Licence & devices.
function LicencePanel({ licence, open, onToggle }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const info = licence.info || {};
  const devices = info.devices || [];
  const run = async (fn) => { setBusy(true); setErr(""); try { const r = await fn(); if (r?.error) setErr(r.error); } finally { setBusy(false); } };
  const remove = (d) => {
    const msg = d.current
      ? "Remove this device? SupportFlow will lock here until you sign in and use the licence again."
      : `Remove ${d.label}? It will lock the next time it connects, and its slot is freed straight away.`;
    if (confirm(msg)) run(() => licence.call("remove", { targetDeviceId: d.id }));
  };
  return (
    <div className="stepcard done" style={{ marginTop: 22 }}>
      <span className="stepnum">✓</span>
      <span className="stepcard-chev" data-open={open ? 1 : 0} onClick={onToggle} aria-hidden="true">›</span>
      <div className="steplead stepcard-head" onClick={onToggle}>{info.planName || "Licensed"}</div>
      <div className="eyebrow stepcard-head" style={{ marginBottom: open ? 10 : 0 }} onClick={onToggle}>Licence &amp; devices</div>
      {open && <>
        <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 12 }}>
          <b>{info.planName}</b> &middot; {info.cap === 2 ? "two devices signed in at the same time" : "one device at a time"}.
          {licence.offline && <> Offline &mdash; last confirmed licence is valid until {new Date(licence.leaseExp).toLocaleDateString("en-AU")}.</>}
        </div>
        {devices.length > 0 && <div className="eyebrow" style={{ marginBottom: 4 }}>In use ({devices.length} of {info.cap})</div>}
        {devices.map((d) => (
          <div key={d.id} className="row">
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{d.label}{d.current ? " \u00b7 this device" : ""}</div>
              <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 3 }}>Last seen {licenceAgo(d.lastSeen)} &middot; first signed in {new Date(d.firstSeen).toLocaleDateString("en-AU")}</div>
            </div>
            <button className="btn ghost tiny" disabled={busy || licence.offline} onClick={() => remove(d)}>Remove</button>
          </div>
        ))}
        <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, margin: "10px 0 14px" }}>
          A device that hasn't been opened online for 21 days stops counting automatically. On iPhone, Safari and the Home Screen app count separately &mdash; remove whichever you don't use.
        </div>
        <div style={{ fontSize: 12, color: "var(--tx-3)" }}>
          Signed in as {licence.account?.email || "your Google account"}
          <button className="btn ghost tiny" style={{ marginLeft: 10 }} disabled={busy} onClick={() => { if (confirm("Sign out of SupportFlow on this device? Your records stay here; sign in again to unlock.")) run(licence.signOut); }}>Sign out</button>
        </div>
        {err && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 10 }}>{err}</div>}
      </>}
    </div>
  );
}


// While the first check runs on a device that was licensed last time.
function LicenceChecking({ theme }) {
  return <div className="sl" data-theme={theme} style={{ padding: 60 }}><div className="eyebrow">Checking your licence{"\u2026"}</div></div>;
}

const PRICE_SOURCE = {
  doc: "NDIS Pricing Schedule 2026-27",
  version: "v1.1, effective 1 December 2026",
  effective: "1 December 2026",
  column: "National",
  verified: "2026-12-10",        // when these figures were last checked against the source
  url: "https://www.ndis.gov.au/providers/pricing-and-payments/pricing/pricing-updates",
};
// The app can't update itself, but it can refuse to look current when it isn't.
// From 1 Jan 2027 providers NOT registered with the NDIS Commission have lower
// price limits for some supports (NDIA announcement, 4 Dec 2026): assistance
// with daily living 6% lower, individual social/economic/civic participation 20%
// lower. Not affected: SIL, nursing, therapy, home and yard maintenance, group
// supports. Indicative only until the January schedule is published.
const UNREG_JAN_2027_CUT = (x) => {
  if (!x) return 0;
  if (x.group === "Self-care, standard" || x.group === "Self-care, high intensity") return 0.06;
  if (x.group === "Household tasks" && x.code !== "01_019_0120_1_1") return 0.06;
  if (x.group === "Community participation") return 0.20;
  return 0;
};
// Unregistered providers: from 1 Jan 2027 a shift is billed no higher than the
// lower limit. Never raises a rate; a rate already below the limit stays.
const janCap = (rate, item, profile, date) => {
  const r = Number(rate) || 0;
  if (!profile || profile.registeredProvider || !item || !date || String(date) < "2027-01-01") return r;
  const cut = UNREG_JAN_2027_CUT(item);
  return cut > 0 ? Math.min(r, Math.round(item.rate * (1 - cut) * 100) / 100) : r;
};
const ratesAge = () => Math.floor((new Date(today()) - new Date(PRICE_SOURCE.verified)) / 86400000);
const ratesStale = () => ratesAge() > 330;

// Everything a person would be upset to lose. Shifts belong here — they are the
// most frequently created record in the app.
const countRecords = (d) => d.participants.length + d.managers.length + d.shifts.length
  + d.trips.length + d.invoices.length + d.expenses.length + d.notes.length;

// Backup reminders remain enabled after required backup setup. Nothing here fires on its own schedule — it shows on first open
// after the chosen time, because a browser cannot wake itself up.
const BACKUP_EVERY = [
  ["none", "Don't remind me", 0],
  ["daily", "Every day", 1],
  ["weekly", "Every week", 7],
  ["fortnightly", "Every fortnight", 14],
];
const backupDays = (v) => (BACKUP_EVERY.find((x) => x[0] === v) || BACKUP_EVERY[0])[2];

function backupDue(d) {
  const p = d.profile || {};
  if (!p.backupEvery || p.backupEvery === "none") return false;
  const every = backupDays(p.backupEvery);
  if (!every) return false;
  if (p.remindedOn === today()) return false;                 // once a day, at most
  const since = p.backedUp
    ? Math.floor((new Date(today()) - new Date(p.backedUp)) / 86400000)
    : Infinity;
  if (since < every) return false;
  const at = p.backupAt || "18:00";                            // first open after this
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() >= mins(at);
}

// Places a support worker genuinely needs, kept in one list so they are easy to
// keep correct. Maintainer tooling (status pages, change watchers) stays out.
const SOURCES = [
  { t: "NDIS pricing updates", d: "Current prices and every change, with the date each takes effect.",
    u: "https://www.ndis.gov.au/providers/pricing-and-payments/pricing/pricing-updates" },
  { t: "NDIA newsletters", d: "The monthly Provider newsletter tells you about changes as they happen.",
    u: "https://www.ndis.gov.au/about-us/newsletters" },
  { t: "NDIS Quality and Safeguards Commission", d: "Worker screening, practice alerts, and the complaints line: 1800 035 544.",
    u: "https://www.ndiscommission.gov.au/" },
  { t: "ATO occupation guides", d: "What community support and care workers can claim at tax time.",
    u: "https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/occupation-and-industry-specific-guides" },
  { t: "Australian Business Register", d: "Apply for or check an ABN. It is free, never pay a site that offers to do it.",
    u: "https://www.abr.gov.au/" },
];

const SUPPORT_ITEMS = [
  // Assistance with Self-Care Activities — Standard (Table 1)
  { group: "Self-care, standard", code: "01_011_0107_1_1", name: "Self-Care, Weekday Daytime", rate: 73.58, unit: "hr" },
  { group: "Self-care, standard", code: "01_015_0107_1_1", name: "Self-Care, Weekday Evening", rate: 81.07, unit: "hr" },
  { group: "Self-care, standard", code: "01_002_0107_1_1", name: "Self-Care, Weekday Night", rate: 82.57, unit: "hr" },
  { group: "Self-care, standard", code: "01_013_0107_1_1", name: "Self-Care, Saturday", rate: 103.54, unit: "hr" },
  { group: "Self-care, standard", code: "01_014_0107_1_1", name: "Self-Care, Sunday", rate: 133.50, unit: "hr" },
  { group: "Self-care, standard", code: "01_012_0107_1_1", name: "Self-Care, Public Holiday", rate: 163.46, unit: "hr" },
  { group: "Self-care, standard", code: "01_010_0107_1_1", name: "Self-Care, Night-Time Sleepover (per night)", rate: 311.79, unit: "each" },

  // Assistance with Self-Care Activities — High Intensity (Table 2)
  { group: "Self-care, high intensity", code: "01_400_0104_1_1", name: "Self-Care High Intensity, Weekday Daytime", rate: 79.60, unit: "hr" },
  { group: "Self-care, high intensity", code: "01_401_0104_1_1", name: "Self-Care High Intensity, Weekday Evening", rate: 87.70, unit: "hr" },
  { group: "Self-care, high intensity", code: "01_405_0104_1_1", name: "Self-Care High Intensity, Weekday Night", rate: 89.32, unit: "hr" },
  { group: "Self-care, high intensity", code: "01_402_0104_1_1", name: "Self-Care High Intensity, Saturday", rate: 112.01, unit: "hr" },
  { group: "Self-care, high intensity", code: "01_403_0104_1_1", name: "Self-Care High Intensity, Sunday", rate: 144.42, unit: "hr" },
  { group: "Self-care, high intensity", code: "01_404_0104_1_1", name: "Self-Care High Intensity, Public Holiday", rate: 176.84, unit: "hr" },

  // Access Community, Social and Rec Activities (Table 1)
  { group: "Community participation", code: "04_104_0125_6_1", name: "Community Access, Weekday Daytime", rate: 73.58, unit: "hr" },
  { group: "Community participation", code: "04_103_0125_6_1", name: "Community Access, Weekday Evening", rate: 81.07, unit: "hr" },
  { group: "Community participation", code: "04_105_0125_6_1", name: "Community Access, Saturday", rate: 103.54, unit: "hr" },
  { group: "Community participation", code: "04_106_0125_6_1", name: "Community Access, Sunday", rate: 133.50, unit: "hr" },
  { group: "Community participation", code: "04_102_0125_6_1", name: "Community Access, Public Holiday", rate: 163.46, unit: "hr" },

  // Group Activities (Table 1)
  { group: "Group activities", code: "04_102_0136_6_1", name: "Group Activities, Weekday Daytime", rate: 73.58, unit: "hr" },
  { group: "Group activities", code: "04_103_0136_6_1", name: "Group Activities, Weekday Evening", rate: 81.07, unit: "hr" },
  { group: "Group activities", code: "04_104_0136_6_1", name: "Group Activities, Saturday", rate: 103.54, unit: "hr" },
  { group: "Group activities", code: "04_105_0136_6_1", name: "Group Activities, Sunday", rate: 133.50, unit: "hr" },
  { group: "Group activities", code: "04_106_0136_6_1", name: "Group Activities, Public Holiday", rate: 163.46, unit: "hr" },

  // Supported Independent Living — assistance in (Table 1)
  { group: "Supported independent living", code: "01_801_0115_1_1", name: "SIL Assistance, Weekday Daytime", rate: 73.58, unit: "hr" },
  { group: "Supported independent living", code: "01_802_0115_1_1", name: "SIL Assistance, Weekday Evening", rate: 81.07, unit: "hr" },
  { group: "Supported independent living", code: "01_803_0115_1_1", name: "SIL Assistance, Weekday Night", rate: 82.57, unit: "hr" },
  { group: "Supported independent living", code: "01_804_0115_1_1", name: "SIL Assistance, Saturday", rate: 103.54, unit: "hr" },
  { group: "Supported independent living", code: "01_805_0115_1_1", name: "SIL Assistance, Sunday", rate: 133.50, unit: "hr" },
  { group: "Supported independent living", code: "01_806_0115_1_1", name: "SIL Assistance, Public Holiday", rate: 163.46, unit: "hr" },
  { group: "Supported independent living", code: "01_832_0115_1_1", name: "SIL, Night-Time Sleepover (per night)", rate: 311.79, unit: "each" },

  // Short Term Accommodation / respite (Table 1)
  { group: "Short term accommodation", code: "01_200_0115_1_1", name: "STA, Weekday Daytime", rate: 73.58, unit: "hr" },
  { group: "Short term accommodation", code: "01_201_0115_1_1", name: "STA, Weekday Evening", rate: 81.07, unit: "hr" },
  { group: "Short term accommodation", code: "01_205_0115_1_1", name: "STA, Weekday Night", rate: 82.57, unit: "hr" },
  { group: "Short term accommodation", code: "01_202_0115_1_1", name: "STA, Saturday", rate: 103.54, unit: "hr" },
  { group: "Short term accommodation", code: "01_203_0115_1_1", name: "STA, Sunday", rate: 133.50, unit: "hr" },
  { group: "Short term accommodation", code: "01_204_0115_1_1", name: "STA, Public Holiday", rate: 163.46, unit: "hr" },

  // Household and domestic (Table 13)
  { group: "Household tasks", code: "01_004_0107_1_1", name: "Assistance with Personal Domestic Activities", rate: 65.73, unit: "hr" },
  { group: "Household tasks", code: "01_020_0120_1_1", name: "House Cleaning and Household Activities", rate: 64.59, unit: "hr" },
  { group: "Household tasks", code: "01_019_0120_1_1", name: "House or Yard Maintenance", rate: 63.42, unit: "hr" },
  { group: "Household tasks", code: "01_016_0104_1_1", name: "Specialised Home Based Assistance for a Child", rate: 65.73, unit: "hr" },

  // Capacity building delivered by support workers (Table 1)
  { group: "Skill development", code: "15_037_0117_1_3", name: "Skill Development & Training incl. Public Transport Training", rate: 73.58, unit: "hr" },
  { group: "Skill development", code: "15_035_0106_1_3", name: "Assistance with Decision Making, Daily Planning & Budgeting", rate: 73.58, unit: "hr" },
  { group: "Skill development", code: "09_009_0117_6_3", name: "Skills Development and Training (Level 3)", rate: 83.87, unit: "hr" },
  { group: "Skill development", code: "09_006_0106_6_3", name: "Life Transition Planning incl. Mentoring & Peer Support", rate: 83.87, unit: "hr" },
  { group: "Skill development", code: "08_005_0106_2_3", name: "Assistance with Accommodation & Tenancy Obligations", rate: 83.87, unit: "hr" },
  { group: "Skill development", code: "11_024_0117_7_3", name: "Individual Social Skills Development", rate: 83.87, unit: "hr" },

  // Employment (Table 1)
  { group: "Employment supports", code: "04_801_0133_5_1", name: "Supports in Employment, Weekday Daytime", rate: 73.58, unit: "hr" },
  { group: "Employment supports", code: "04_802_0133_5_1", name: "Supports in Employment, Weekday Evening", rate: 81.07, unit: "hr" },
  { group: "Employment supports", code: "04_803_0133_5_1", name: "Supports in Employment, Saturday", rate: 103.54, unit: "hr" },
  { group: "Employment supports", code: "04_804_0133_5_1", name: "Supports in Employment, Sunday", rate: 133.50, unit: "hr" },
  { group: "Employment supports", code: "04_805_0133_5_1", name: "Supports in Employment, Public Holiday", rate: 163.46, unit: "hr" },

  // Coordination and recovery coaching (Tables 4 and 53)
  { group: "Coordination & coaching", code: "07_001_0106_8_3", name: "Support Coordination Level 1, Support Connection", rate: 80.06, unit: "hr" },
  { group: "Coordination & coaching", code: "07_002_0106_8_3", name: "Support Coordination Level 2, Coordination of Supports", rate: 100.14, unit: "hr" },
  { group: "Coordination & coaching", code: "07_101_0106_6_3", name: "Psychosocial Recovery Coaching, Weekday Daytime", rate: 110.44, unit: "hr" },
  { group: "Coordination & coaching", code: "07_104_0106_6_3", name: "Psychosocial Recovery Coaching, Saturday", rate: 155.41, unit: "hr" },
  { group: "Coordination & coaching", code: "07_105_0106_6_3", name: "Psychosocial Recovery Coaching, Sunday", rate: 200.39, unit: "hr" },
];

const ITEM_GROUPS = [...new Set(SUPPORT_ITEMS.map((i) => i.group))];

// Provider travel — non-labour costs. The Pricing Schedule lists this as a
// notional $1.00 unit item, meaning you claim the actual amount. The per-km
// figure comes from the PAPL rules (a vehicle not modified for accessibility),
// so it is editable in Settings rather than hardcoded.
const TRAVEL_ITEM = { code: "01_799_0107_1_1", name: "Provider travel, non-labour costs", rate: 0.99, unit: "km" };
// A real, existing field on every catalogue item, used purely for display
// (the invoice PDF's "Core Support"-style category heading). A manually
// typed line's code won't match anything here, that's fine, the PDF falls
// back to the line's own description with no category heading rather than
// guessing one.
const itemGroup = (code) => (code === TRAVEL_ITEM.code ? "Travel" : (SUPPORT_ITEMS.find((x) => x.code === code) || {}).group || "");

// ATO cents-per-kilometre method, 2026-27 income year: 91c/km, capped at
// 5,000 business km per car ($4,550). The rate already includes depreciation,
// registration, fuel, servicing and insurance — those can't be claimed again.
// https://www.ato.gov.au/.../cents-per-kilometre-method
// GST turnover is total sales, and GST-free sales COUNT toward it — only
// input-taxed sales are excluded. NDIS supports being GST-free does not keep a
// support worker under the threshold. Rolling 12 months, not financial year.
const GST_THRESHOLD = 75000;
// Which of onboarding's three steps still has a genuine gap, so "Finish
// setup" can open directly on that step rather than always restarting from
// step 1. Deliberately mirrors the same rules Onboarding itself uses for
// each step's own completion state, not Summary's fuller todo list, since
// that includes agreements and reviews that don't map to any of these
// three steps at all.
const firstIncompleteStep = (data) => {
  const profileOK = !!(data.profile.name || "").trim() && isValidAbn(data.profile.abn);
  if (!profileOK) return 1;
  if (data.managers.length === 0 && data.participants.some((x) => x.planType === "plan")) return 2;
  if (data.participants.length === 0) return 3;
  if (data.participants.some((x) => x.planType === "plan" && !x.managerId)) return 2;
  return 3;
};

const gstTurnover = (data) => {
  const end = new Date(today() + "T00:00:00");
  const start = new Date(end); start.setMonth(start.getMonth() - 11); start.setDate(1);
  const from = localIso(start);
  return data.invoices.filter((i) => i.date && i.date >= from).reduce((n, i) => n + invTotal(i), 0);
};

// A GST credit only exists if the user is registered, the receipt actually
// shows GST, and the purchase was for the business, only the business-use
// share counts. Not registered, or nothing entered, or the receipt shows no
// GST all mean the same thing here: nothing to claim, not "unknown" and not
// "assume the full amount". One function so every screen that mentions a
// credit is asking the same question the same way.
const gstCreditFor = (expense, gstRegistered) => {
  if (!gstRegistered) return 0;
  const gst = Number(expense.gstAmount || 0);
  if (gst <= 0) return 0;
  const pct = expense.businessUsePct === "" || expense.businessUsePct == null ? 100 : Number(expense.businessUsePct);
  return gst * (Math.max(0, Math.min(100, pct)) / 100);
};

const CAR = { rate: 0.91, cap: 5000, year: "2026-27" };

// Live rates: /rates.json is fetched on app load and, if valid, updates CAR
// and TRAVEL_ITEM in place so every reader picks up the new values. The
// hardcoded values above remain the offline / error fallback.
function applyLiveRates(j) {
  if (!j || typeof j !== "object") return false;
  const num = (v) => typeof v === "number" && isFinite(v) && v > 0;
  const str = (v) => typeof v === "string" && v.trim() !== "";
  let changed = false;
  const c = j.car, t = j.travel_item;
  if (c && typeof c === "object") {
    if (num(c.rate)) { CAR.rate = c.rate; changed = true; }
    if (num(c.cap)) { CAR.cap = c.cap; changed = true; }
    if (str(c.year)) { CAR.year = c.year; changed = true; }
  }
  if (t && typeof t === "object") {
    if (str(t.code)) { TRAVEL_ITEM.code = t.code; changed = true; }
    if (str(t.name)) { TRAVEL_ITEM.name = t.name; changed = true; }
    if (num(t.rate)) { TRAVEL_ITEM.rate = t.rate; changed = true; }
    if (str(t.unit)) { TRAVEL_ITEM.unit = t.unit; changed = true; }
  }
  return changed;
}
const carDeduction = (km, rate = CAR.rate) => Math.min(km, CAR.cap) * rate;

// Each category carries which group it belongs to (vehicle vs general work
// expense) so vehicle-linked calculations, like the logbook comparison
// below, can filter by group membership rather than matching specific
// category name strings one at a time. Existing saved expenses using the
// old flat names ("Vehicle running costs", "Fuel") are mapped forward by
// EXPENSE_CAT_ALIASES so nobody's real data goes unmatched after this
// change, that mapping is the actual compatibility guarantee, not the
// display list itself.
const EXPENSE_CAT_GROUPS = {
  vehicle: [
    "Fuel", "EV charging", "Servicing", "Repairs", "Tyres", "Vehicle registration",
    "Vehicle insurance", "Car wash / cleaning", "Tolls", "Parking",
    "Vehicle lease / rental", "Vehicle finance interest", "Vehicle accessories",
    "Other vehicle expense",
  ],
  work: [
    "Training / Courses", "PPE", "First aid supplies", "Cleaning / sanitation supplies",
    "Work equipment", "Phone", "Internet", "Software / subscriptions",
    "Accounting / bookkeeping", "Professional fees", "Training / professional development",
    "Business insurance", "Police checks / screening", "Printing / stationery",
    "Office supplies", "Other business expense",
  ],
};
const EXPENSE_CATS = [...EXPENSE_CAT_GROUPS.vehicle, ...EXPENSE_CAT_GROUPS.work];
const expenseCatGroup = (cat) => (EXPENSE_CAT_GROUPS.vehicle.includes(cat) ? "vehicle" : "work");
// Old flat category names, saved in real expense records before this
// change, mapped to their nearest new equivalent so inFY/group filtering
// keeps matching them. Never rewrites the stored data, this is read-time
// only, existing records stay exactly as the user entered them.
const EXPENSE_CAT_ALIASES = {
  "Vehicle running costs": "Other vehicle expense",
  "Phone & internet": "Phone",
  "Equipment & PPE": "PPE",
  "Registration & checks": "Police checks / screening",
};
const normaliseExpenseCat = (cat) => EXPENSE_CAT_ALIASES[cat] || cat;

/* ---------------- tax ---------------- */
function incomeTax(t) {
  if (t <= 18200) return 0;
  if (t <= 45000) return (t - 18200) * 0.16;
  if (t <= 135000) return 4288 + (t - 45000) * 0.30;
  if (t <= 190000) return 31288 + (t - 135000) * 0.37;
  return 51638 + (t - 190000) * 0.45;
}
function medicare(t) {
  if (t <= 27222) return 0;
  if (t <= 34027) return (t - 27222) * 0.10;
  return t * 0.02;
}

const money = (n) => "$" + (Number(n) || 0).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("en-AU");
// Local calendar date — an Australian-only app, so the user's local date
// is always what matters, not UTC (which is still "yesterday" before
// ~10:30am AEST/ACDT).
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------------- ABN validation ---------------- */
// The real ABR checksum (modulus 89, the same one abr.business.gov.au uses)
// catches a mistyped digit immediately, without needing a live lookup.
// A genuine registry lookup needs an ABR API GUID registered to this
// business, which the app doesn't hold, so this stops at "structurally
// valid", not "currently registered and active".
const ABN_WEIGHTS = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
function abnDigits(v) { return (v || "").replace(/\D/g, ""); }
function isValidAbn(v) {
  const d = abnDigits(v);
  if (d.length !== 11) return false;
  const digits = d.split("").map(Number);
  digits[0] -= 1;
  const sum = digits.reduce((s, n, i) => s + n * ABN_WEIGHTS[i], 0);
  return sum % 89 === 0;
}
function formatAbn(v) {
  const d = abnDigits(v);
  if (d.length !== 11) return v || "";
  return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 11)}`;
}

function AbnValidateButton({ value, onValid }) {
  const [res, setRes] = useState(null);
  useEffect(() => { setRes(null); }, [value]);
  const check = (e) => {
    e.preventDefault();
    if (!abnDigits(value)) { setRes("empty"); return; }
    const ok = isValidAbn(value);
    setRes(ok ? "ok" : "bad");
    if (ok && onValid) onValid();
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 7, flexWrap: "wrap" }}>
      <button type="button" className="btn ghost tiny" onClick={check}>Validate ABN</button>
      {res === "ok" && <span style={{ fontSize: 12, color: "var(--good)" }}>{"\u2713"} Valid ABN (format and checksum)</span>}
      {res === "bad" && <span style={{ fontSize: 12, color: "var(--warn)" }}>Not a valid ABN. Check the digits.</span>}
      {res === "empty" && <span style={{ fontSize: 12, color: "var(--warn)" }}>Enter an ABN first.</span>}
    </div>
  );
}

/* ---------------- text case normalisation ---------------- */
// One shared function, applied on blur/save, never mid-keystroke. Business
// and person names are left exactly as typed, since forcing sentence case
// onto "McDonald" or "iCare" or "BJK Pty Ltd" would actively corrupt real
// names and trading names, the opposite of what this is for.
const CASE_ACRONYMS = ["NDIS", "ABN", "GST", "TFN", "PAYG", "BAS", "ABR", "ACN", "ATO"];
function toSentenceCase(text) {
  if (!text) return text;
  return text
    .split(/([.!?]\s+)/)
    .map((chunk) => {
      const m = chunk.match(/^(\s*)([a-zA-Z])(.*)$/s);
      if (!m) return chunk;
      const [, lead, first, rest] = m;
      let out = lead + first.toUpperCase() + rest.toLowerCase();
      CASE_ACRONYMS.forEach((ac) => {
        out = out.replace(new RegExp(`\\b${ac}\\b`, "gi"), ac);
      });
      return out;
    })
    .join("");
}
function normaliseEmail(v) { return (v || "").trim().toLowerCase(); }

// Formats a recognisable Australian mobile as "04XX XXX XXX"; anything else
// (landlines, international, partial input) is left as typed rather than
// forced into a shape that would mangle it, just whitespace-tidied.
function normalisePhone(v) {
  const t = (v || "").trim();
  const digits = t.replace(/[^\d]/g, "");
  const local = digits.startsWith("61") && digits.length === 11 ? "0" + digits.slice(2) : digits;
  if (/^04\d{8}$/.test(local)) {
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return t.replace(/\s+/g, " ");
}

// Save-time validation. Format only: these cannot prove a mailbox or number
// exists, just reject obviously wrong entries like "not-an-email" or "123".
function isValidEmail(v) { return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test((v || "").trim()); }
function isValidPhone(v) {
  const t = (v || "").trim();
  if (!/^\+?[\d\s()\-.]+$/.test(t)) return false;
  const d = t.replace(/\D/g, "");
  if (t.startsWith("+")) return d.length >= 8 && d.length <= 15;
  const local = d.startsWith("61") && d.length === 11 ? "0" + d.slice(2) : d;
  return /^0[2-478]\d{8}$/.test(local) || /^(13|18)\d{4}$/.test(local) || /^1[38]00\d{6}$/.test(local);
}

/* ---------------- name and address casing ---------------- */
// A real proper-name caser, not a blind first-letter capitaliser: handles
// hyphenated and apostrophised names, and the Mc/Mac prefixes that a plain
// title-case pass gets wrong ("Mcdonald" instead of "McDonald").
function capitaliseNamePart(part) {
  if (!part) return part;
  const lower = part.toLowerCase();
  const mc = lower.match(/^(mc)([a-z])(.*)$/);
  if (mc) return "Mc" + mc[2].toUpperCase() + mc[3];
  const mac = lower.match(/^(mac)([a-z])(.*)$/);
  if (mac && lower.length > 4) return "Mac" + mac[2].toUpperCase() + mac[3];
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
function toProperName(v) {
  if (!v) return v;
  return v
    .split(" ")
    .map((word) => word.split("-").map(capitaliseNamePart).join("-"))
    .map((word) => word.split("'").map((p, i) => i === 0 ? p : capitaliseNamePart(p)).join("'"))
    .join(" ");
}

// Title-cases free-text address lines while leaving Australian state
// abbreviations upper-cased and postcodes exactly as typed, digits and
// leading zeros intact, since those are two things a blind title-case pass
// would otherwise quietly corrupt.
const AU_STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"];
function toAddressCase(v) {
  if (!v) return v;
  return v
    .split(/(\s+)/)
    .map((tok) => {
      if (/^\s+$/.test(tok) || tok === "") return tok;
      if (/^\d{4}$/.test(tok)) return tok;                         // postcode, untouched
      const bare = tok.replace(/[.,]/g, "");
      if (AU_STATES.includes(bare.toUpperCase())) {
        return tok.toUpperCase();                                    // state, upper-cased
      }
      return capitaliseNamePart(tok.toLowerCase());
    })
    .join("");
}

/* ---------------- NDIS participant number ---------------- */
// Canonical form is digits only, always 9 digits. NDIS numbers can start
// with prefixes other than 43, so only the length is checked.
// Never text-cased (it's a number), never silently truncated: an invalid
// number is flagged and left exactly as typed so nothing is lost.
function ndisDigits(v) { return (v || "").replace(/\D/g, ""); }
function isValidNdisNumber(v) {
  const d = ndisDigits(v);
  return d.length === 9;
}
const NDIS_NUMBER_ERROR = "Enter a valid 9-digit NDIS number.";

const fyLabel = (y) => `${y}\u2013${String(y + 1).slice(2)}`;
const fyOf = (d) => { const x = new Date(d + "T00:00:00"); return x.getMonth() >= 6 ? x.getFullYear() : x.getFullYear() - 1; };
const inFY = (d, y) => d && fyOf(d) === y;

// A date field that always shows and types in Australian DD/MM/YYYY, no
// matter what the device's own locale does with a bare <input type="date">.
// Android in particular defaults that field's collapsed text to US
// MM/DD/YYYY even when the calendar popup itself is correctly localised, so
// the mismatch has to be fixed here rather than trusted to the browser.
// The native picker (the actual calendar UI) is kept exactly as is, since
// that part already renders correctly; only the visible text overlay
// changes, backed by the same underlying yyyy-mm-dd value everywhere else
// in the app already expects.
function AuDateInput({ value, onChange, style, placeholder, ...rest }) {
  const toAu = (iso) => {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    if (!y || !m || !d) return "";
    return `${d}/${m}/${y}`;
  };
  const fromAu = (au) => {
    const m = String(au || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return null;
    const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    const check = new Date(y, mo - 1, d);
    if (check.getFullYear() !== y || check.getMonth() !== mo - 1 || check.getDate() !== d) return null;
    return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  };

  const [text, setText] = useState(toAu(value));
  useEffect(() => { setText(toAu(value)); }, [value]);
  const pickerRef = useRef(null);

  const typeDate = (next) => {
    setText(next);
    const iso = fromAu(next);
    if (iso) onChange(iso);
    if (!next.trim()) onChange("");
  };

  const openPicker = () => {
    const el = pickerRef.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === "function") el.showPicker();
      else el.click();
    } catch (_) {
      try { el.click(); } catch (_) {}
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <input
        type="text"
        inputMode="numeric"
        placeholder={placeholder || "DD/MM/YYYY"}
        value={text}
        onChange={(e) => typeDate(e.target.value)}
        onBlur={() => {
          if (!text.trim()) return;
          const iso = fromAu(text);
          if (iso) {
            onChange(iso);
            setText(toAu(iso));
          } else {
            setText(toAu(value));
          }
        }}
        style={{ ...style, paddingRight: 44 }}
        {...rest}
      />
      <button
        type="button"
        aria-label="Open calendar"
        onClick={openPicker}
        style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 42,
          background: "none", border: 0, cursor: "pointer", display: "flex",
          alignItems: "center", justifyContent: "center", color: "var(--tx-3)" }}>
        <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <rect x="3" y="4" width="14" height="13" rx="2"/><line x1="3" y1="8" x2="17" y2="8"/>
          <line x1="7" y1="2" x2="7" y2="6"/><line x1="13" y1="2" x2="13" y2="6"/>
        </svg>
      </button>
      <input
        ref={pickerRef}
        type="date"
        value={value || ""}
        onChange={(e) => {
          onChange(e.target.value);
          setText(toAu(e.target.value));
        }}
        aria-hidden="true"
        tabIndex={-1}
        style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none", right: 0, top: 0 }}
      />
    </div>
  );
}
// Three plain <select> dropdowns rather than a native time picker. The
// native one renders as OS chrome, a bright system dial that has nothing
// to do with the app's theme and can't be restyled from CSS. Selects
// already carry the app's real dark styling everywhere else, so this
// blends in completely instead of fighting the browser for control of it.
function AuTimeInput({ value, onChange }) {
  const has = !!value;
  const [hh, mm] = has ? value.split(":").map(Number) : [null, null];
  const h12 = hh == null ? "" : (hh % 12 === 0 ? 12 : hh % 12);
  const ampm = hh == null ? "" : (hh < 12 ? "AM" : "PM");

  const setPart = (part, raw) => {
    const nH12 = part === "h" ? Number(raw) : (h12 === "" ? 6 : h12);
    const nMM = part === "m" ? Number(raw) : (mm == null ? 0 : mm);
    const nAmpm = part === "a" ? raw : (ampm === "" ? "AM" : ampm);
    let h24 = nH12 % 12;
    if (nAmpm === "PM") h24 += 12;
    onChange(`${String(h24).padStart(2, "0")}:${String(nMM).padStart(2, "0")}`);
  };

  return (
    <div style={{ display: "flex", gap: 6 }}>
      <select style={{ flex: 1.1 }} value={h12} onChange={(e) => setPart("h", e.target.value)}>
        {!has && <option value="" disabled>--</option>}
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>{h}</option>)}
      </select>
      <select style={{ flex: 1.1 }} value={mm == null ? "" : mm} onChange={(e) => setPart("m", e.target.value)}>
        {!has && <option value="" disabled>--</option>}
        {Array.from({ length: 60 }, (_, i) => i).map((m) => <option key={m} value={m}>{String(m).padStart(2, "0")}</option>)}
      </select>
      <select style={{ flex: 1 }} value={ampm} onChange={(e) => setPart("a", e.target.value)}>
        {!has && <option value="" disabled>--</option>}
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
}

// Standard confirm-before-delete used everywhere a record is permanently
// removed (expenses, trips, notes, shifts, directory entries, prior totals).
// One place so the wording and behaviour are identical across the app.
function confirmAndRun(what, fn) {
  if (window.confirm(`Delete ${what}? This can't be undone.`)) fn();
}

// The classic, instantly-recognisable outline trash bin -- used wherever a
// tap deletes a single record from a list. Deliberately tiny (14px) and
// inherits color from the button around it, kept as one shared icon so
// every delete affordance in the app looks and sizes identically.
function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

const fmtDate = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "short" }) : "—";
const invTotal = (i) => (i.lines || []).reduce((s, l) => s + Number(l.qty || 0) * Number(l.rate || 0), 0);

/* ---------------- directory resolution ---------------- */
// One place that turns an invoice's participantId into every detail the
// invoice, the email and the PDF need.
function resolve(inv, data) {
  const pt = data.participants.find((x) => x.id === inv.participantId) || null;
  const mgr = pt ? data.managers.find((x) => x.id === pt.managerId) || null : null;
  const selfManaged = pt?.planType !== "plan";
  const terms = Number((selfManaged ? pt?.terms : mgr?.terms) || 0);
  return {
    pt, mgr, selfManaged, terms,
    termsFrom: selfManaged ? (pt?.name || "") : (mgr?.name || ""),
    client: pt?.name || "",
    participantNo: pt?.ndisNumber || "",
    billToName: selfManaged ? ((pt?.payerName || "").trim() ? `${pt.payerName.trim()}, for ${pt?.name || ""}` : pt?.name || "") : mgr?.name || pt?.name || "",
    billToEmail: (selfManaged ? ((pt?.payerEmail || "").trim() || pt?.email) : mgr?.email || pt?.email) || "",
    billToAddress: (selfManaged ? pt?.address : mgr?.address) || "",
  };
}
// Trips are linked to invoices by id, so nothing is ever typed twice and
// a trip can never end up on two invoices at once.
const billedTripIds = (invoices, exceptId) => {
  const set = new Set();
  invoices.forEach((i) => { if (i.id !== exceptId) (i.tripIds || []).forEach((t) => set.add(t)); });
  return set;
};
const tripInvoice = (trip, invoices) => invoices.find((i) => (i.tripIds || []).includes(trip.id));

// Minutes since midnight — used by both the shift log and the rules engine.
const mins = (t) => { const [h, m] = String(t || "").split(":").map(Number); return (h || 0) * 60 + (m || 0); };

// Shifts work the same way: logged once, attached to exactly one invoice.
const billedShiftIds = (invoices, exceptId) => {
  const set = new Set();
  invoices.forEach((i) => { if (i.id !== exceptId) (i.shiftIds || []).forEach((x) => set.add(x)); });
  return set;
};
const shiftInvoice = (sh, invoices) => invoices.find((i) => (i.shiftIds || []).includes(sh.id));
// A shift is either coming up, done, or cancelled. Only completed shifts can be
// billed — otherwise adding next Tuesday would prompt you to invoice for work
// you haven't done.
const SHIFT_STATUS = [
  ["scheduled", "Scheduled", "var(--tx-3)"],
  ["done", "Completed", "var(--brass)"],
  ["cancelled", "Cancelled", "var(--warn)"],
];
// Scheduled vs Completed is purely a function of the date, never a stored
// choice, so it can't drift out of sync if someone edits the date after
// the shift was first saved. Cancelled is the one genuine manual decision,
// since nothing about a date can tell you a shift didn't happen.
const statusOf = (sh) => sh.status === "cancelled" ? "cancelled" : (sh.date > today() ? "scheduled" : "done");
const statusColour = (v) => (SHIFT_STATUS.find((x) => x[0] === v) || SHIFT_STATUS[1])[2];
// Past-dated but still marked scheduled — worth confirming it went ahead.
const needsConfirm = (sh) => statusOf(sh) === "scheduled" && sh.date < today();

// A shift dated today already reads as "done" everywhere else, that's
// deliberate, the date arriving is enough to call it Completed rather than
// leave it stuck on Scheduled. But billing for support that hasn't actually
// finished yet would be wrong, so invoicing specifically checks the real
// clock against the shift's own end time, not just its date. Same
// midnight-crossing handling as the classifier: an end time that's earlier
// than the start means the shift actually finishes the following day.
const shiftFinished = (sh) => {
  if (!sh.date) return false;
  if (sh.date < today()) return true;
  if (sh.date > today()) return false;
  if (!sh.start || !sh.end) return true;
  const [sh1, sm1] = sh.start.split(":").map(Number);
  const [eh1, em1] = sh.end.split(":").map(Number);
  let endMin = eh1 * 60 + em1;
  if (endMin <= sh1 * 60 + sm1) endMin += 1440;
  const end = new Date(sh.date + "T00:00:00").getTime() + endMin * 60000;
  return Date.now() >= end;
};

// A completed shift is billable once finished. A cancelled one is billable
// too, but only if the notice was short enough to be claimable, same rule
// the shift's own status already explains to the person logging it.
const isBillable = (x) => {
  const st = statusOf(x);
  if (st === "done") return shiftFinished(x);
  if (st === "cancelled" && x.cancelledOn) return !!cancellationCheck(x.date, x.cancelledOn)?.claimable;
  return false;
};

const shiftHours = (sh) => {
  if (!sh.start || !sh.end) return 0;
  const a = mins(sh.start); let b = mins(sh.end);
  if (b <= a) b += 1440;
  return Math.round(((b - a) / 60) * 100) / 100;
};

// The due date is never guessed — it comes from the payment terms recorded
// against whoever actually pays: the plan manager, or the participant themselves.
const payerTermsDays = (pt, data) => {
  if (!pt) return "";
  const self = pt.planType !== "plan";
  return self ? (pt.terms || "") : (((data.managers || []).find((m) => m.id === pt.managerId) || {}).terms || "");
};
const dueFrom = (date, pt, data) => ovDueFromTerms(date, payerTermsDays(pt, data));

// Local calendar arithmetic. toISOString() converts to UTC, which shifts a
// local midnight back a day in Australia (UTC+9:30 to +11).
const localIso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
const addDays = (iso, n) => { const x = new Date(iso + "T00:00:00"); x.setDate(x.getDate() + Number(n || 0)); return localIso(x); };


// Every participant carries the item you usually bill them for, so a new
// invoice opens on the right code and rate instead of a generic default.
// Field-binding helper shared by every form that edits an object in local
// state. Lives at module level because BusinessDetailsFields and
// PaymentDetailsFields are their own top-level components, they can't see
// anything scoped inside Onboarding, which is exactly what broke here.
const F = (obj, setObj) => (k) => ({ value: obj[k] || "", onChange: (e) => setObj({ ...obj, [k]: e.target.value }) });

const defaultLine = (pt) => {
  const it = SUPPORT_ITEMS.find((x) => x.code === pt?.defaultCode) || SUPPORT_ITEMS[0];
  return { id: uid(), code: it.code, desc: it.name, qty: "", rate: pt?.defaultRate || it.rate, unit: it.unit || "hr" };
};
const pristine = (lines) => lines.length === 1 && !String(lines[0].qty || "").trim() && lines[0].id !== "auto-travel";

const termsHint = (n) => {
  const d = Number(n || 0);
  if (!d) return "";
  const eg = addDays(today(), d);
  return `Invoices will be due ${d} days after the invoice date, bill today and it's due ${fmtDate(eg)}.`;
};

const PLAN_TYPES = [["plan", "Plan managed"], ["self", "Self managed"], ["agency", "NDIA / agency managed"]];
const planLabel = (v) => (PLAN_TYPES.find((p) => p[0] === v) || PLAN_TYPES[0])[1];

/* ---------------- Freemium limits ----------------
   Copied from freemium-rules.js by build-app.mjs. Edit that file. */
/* @@FREEMIUM_RULES_START */
// New accounts: a 7 day free trial with every feature, then read-only until
// Full is bought (A$99, once). Accounts created before this model keep what
// they had (30 day first month, then the free limits below).
// Full is the old Premium feature set: everything in Basic, two devices,
// and the overdue invoice payment tracker.
// Existing paid Basic (plan 1) and Premium (plan 2) stay on Full.
const FREE_PARTICIPANT_CAP = 1;
const FREE_MANAGER_CAP = 1;
// Before this model, new accounts received 5 invoice credits for 30 days.
// The free version now keeps 4 invoices each calendar month.
const FREE_INVOICES_PER_MONTH = 4;
const FULL_PRICE_AUD = 99;
const PREVIOUS_PREMIUM_AUD = 129;
const TRIAL_DAYS = 7;
const LEGACY_TRIAL_DAYS = 30;

function grantTrial(now = new Date()) {
  const started = now instanceof Date ? now : new Date(now);
  return { startedAt: started.toISOString(), ineligible: false, days: TRIAL_DAYS, readOnlyAfter: true };
}

// A saved real account with no trial start is an existing account.
// Do not start a first month for it.
function existingTrialRecord(trial) {
  if (trial && typeof trial.startedAt === "string" && trial.startedAt) {
    const kept = { startedAt: trial.startedAt, ineligible: false };
    if (trial.days) kept.days = trial.days;
    if (trial.readOnlyAfter) kept.readOnlyAfter = true;
    return kept;
  }
  return { startedAt: null, ineligible: true };
}

function trialStatus(trial, now = new Date()) {
  const nowMs = (now instanceof Date ? now : new Date(now)).getTime();
  const started = trial && trial.startedAt ? new Date(trial.startedAt) : null;
  if (!started || Number.isNaN(started.getTime())) {
    return { active: false, expired: false, ineligible: !!(trial && trial.ineligible), readOnly: false, newModel: false, daysLeft: 0, endsAt: null };
  }
  const days = Number(trial.days) > 0 ? Number(trial.days) : LEGACY_TRIAL_DAYS;
  const endsMs = started.getTime() + days * 86400000;
  const leftMs = endsMs - nowMs;
  if (leftMs <= 0) {
    return { active: false, expired: true, ineligible: true, readOnly: !!trial.readOnlyAfter, newModel: !!trial.readOnlyAfter, daysLeft: 0, endsAt: new Date(endsMs).toISOString() };
  }
  return {
    active: true,
    expired: false,
    ineligible: false,
    readOnly: false,
    newModel: !!trial.readOnlyAfter,
    daysLeft: Math.max(1, Math.ceil(leftMs / 86400000)),
    endsAt: new Date(endsMs).toISOString(),
  };
}

const GATED_FEATURES = Object.freeze([
  "overdueReminders",
  "encryptedBackups",
  "taxReports",
  "tidyUp",
]);

const FULL_INCLUDES = Object.freeze([
  "Unlimited participants and invoices",
  "Two devices",
  "Overdue payment reminders",
  "Encrypted backups to Google Drive or OneDrive",
  "Tax and expense reports",
  "NDIS compliance notes",
]);

function isFullAccess(account) {
  if (!account) return false;
  if (account.full === true || account.lifetime === true || account.demo === true) return true;
  const balance = Number(account.creditBalance ?? account.credit_balance) || 0;
  if (balance >= 99999) return true;
  const exp = account.expiresAt || account.credits_expire_at;
  if (balance >= 90000 && exp && new Date(exp).getUTCFullYear() >= 2090) return true;
  const plan = Number(account.plan) || 0;
  const status = account.status == null ? "active" : account.status;
  if (plan >= 1 && status === "active") return true;
  return !!(account.trial && trialStatus(account.trial, account.now || new Date()).active);
}

// Full uses the old Premium device count. A paid Basic row (plan 1) is treated as Full.
function deviceCapForPlan(plan) {
  return (Number(plan) || 0) >= 1 ? 2 : 0;
}

function calendarMonthKey(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function invoiceMonth(inv) {
  return String((inv && (inv.date || inv.createdAt)) || "").slice(0, 7);
}

// New-model accounts whose 7 day trial ended and who have not bought Full are
// read-only: they can still open, export and back up their records, but cannot
// add participants, plan managers or invoices.
function isReadOnly(account) {
  if (!account || isFullAccess(account)) return false;
  return !!(account.trial && trialStatus(account.trial, account.now || new Date()).readOnly);
}

function participantGate(participants, account) {
  const full = isFullAccess(account);
  if (isReadOnly(account)) return { allowed: false, full: false, count: Array.isArray(participants) ? participants.length : 0, cap: 0, reason: "trialEnded" };
  const count = Array.isArray(participants) ? participants.length : 0;
  if (full) return { allowed: true, full: true, count, cap: null, reason: null };
  const allowed = count < FREE_PARTICIPANT_CAP;
  return { allowed, full: false, count, cap: FREE_PARTICIPANT_CAP, reason: allowed ? null : "participants" };
}

function managerGate(managers, account) {
  const full = isFullAccess(account);
  if (isReadOnly(account)) return { allowed: false, full: false, count: Array.isArray(managers) ? managers.length : 0, cap: 0, reason: "trialEnded" };
  const count = Array.isArray(managers) ? managers.length : 0;
  if (full) return { allowed: true, full: true, count, cap: null, reason: null };
  const allowed = count < FREE_MANAGER_CAP;
  return { allowed, full: false, count, cap: FREE_MANAGER_CAP, reason: allowed ? null : "managers" };
}

function invoiceGate(invoices, now, account) {
  const full = isFullAccess(account);
  const month = calendarMonthKey(now);
  if (isReadOnly(account)) return { allowed: false, full: false, used: 0, cap: 0, month, reason: "trialEnded" };
  const used = (Array.isArray(invoices) ? invoices : []).filter((inv) => invoiceMonth(inv) === month).length;
  if (full) return { allowed: true, full: true, used, cap: null, month, reason: null };
  const allowed = used < FREE_INVOICES_PER_MONTH;
  return { allowed, full: false, used, cap: FREE_INVOICES_PER_MONTH, month, reason: allowed ? null : "invoices" };
}

function featureAllowed(feature, account) {
  if (!GATED_FEATURES.includes(feature)) return true;
  return isFullAccess(account);
}
/* @@FREEMIUM_RULES_END */

/* ---------------- Payment tracker: shared rules ----------------
   Business days, chase stages and templates. The block between the markers
   is copied from payment-tracker-rules.js by build-app.mjs; edit that file. */
/* @@TRACKER_RULES_START */
// SupportFlow Payment tracker: shared rules (business days, chase stages,
// message templates). ONE source of truth: imported by the Netlify functions
// (netlify/lib/tracker.mjs) and inlined into app.jsx by build-app.mjs between
// the @@TRACKER_RULES markers. Keep it dependency-free plain JS.
//
// Dates are "YYYY-MM-DD" strings in the worker's local calendar.

const TRACKER_DEFAULT_THRESHOLDS = Object.freeze({ plan: [7, 12, 20], self: [7, 12, 20], agency: [3, 10, 15] });
const TRACKER_STATES = ["SA", "NSW", "VIC", "QLD", "WA", "TAS", "ACT", "NT"];

const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
const parse = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const addCal = (s, n) => { const d = parse(s); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const dow = (s) => parse(s).getUTCDay();
// nth weekday (0=Sun..6=Sat) of month; n<0 = last.
function nthDow(y, m, wd, n) {
  if (n > 0) { const d = new Date(Date.UTC(y, m - 1, 1)); const off = (wd - d.getUTCDay() + 7) % 7; d.setUTCDate(1 + off + 7 * (n - 1)); return ymd(d); }
  const d = new Date(Date.UTC(y, m, 0)); const off = (d.getUTCDay() - wd + 7) % 7; d.setUTCDate(d.getUTCDate() - off); return ymd(d);
}
function easterSunday(y) { // Anonymous Gregorian algorithm
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31),
    da = ((h + l - 7 * m + 114) % 31) + 1;
  return `${y}-${pad2(mo)}-${pad2(da)}`;
}
// Weekend holiday -> next Monday (Christmas/Boxing Day pair handled together).
const observed = (s) => (dow(s) === 6 ? addCal(s, 2) : dow(s) === 0 ? addCal(s, 1) : s);

// Public holidays that close a business day: national days plus the main
// state-wide ones. Part-day and regional holidays (Adelaide Christmas Eve /
// NYE evenings, Brisbane Ekka, AFL Grand Final Friday) are ignored. Verify
// against data.gov.au "Australian Public Holidays Dates" each year.
const _hol = {};
function auHolidays(year, state = "SA") {
  const key = year + state;
  if (_hol[key]) return _hol[key];
  const y = year, S = String(state || "SA").toUpperCase(), set = new Set();
  const add = (s) => set.add(s);
  add(observed(`${y}-01-01`)); add(observed(`${y}-01-26`));
  const easter = easterSunday(y); add(addCal(easter, -2)); add(addCal(easter, 1));
  add(`${y}-04-25`); // Anzac Day (WA/ACT substitute a weekday; others don't)
  if (S === "WA" || S === "ACT") add(observed(`${y}-04-25`));
  const xmas = `${y}-12-25`, box = `${y}-12-26`;
  if (dow(xmas) === 6) { add(addCal(xmas, 2)); add(addCal(xmas, 3)); }
  else if (dow(xmas) === 0) { add(addCal(xmas, 1)); add(addCal(xmas, 2)); }
  else { add(xmas); add(dow(box) === 6 ? addCal(box, 2) : box); }
  const kingsJune = nthDow(y, 6, 1, 2);
  if (S === "SA") { add(nthDow(y, 3, 1, 2)); add(kingsJune); add(nthDow(y, 10, 1, 1)); }
  if (S === "NSW") { add(kingsJune); add(nthDow(y, 10, 1, 1)); }
  if (S === "VIC") { add(nthDow(y, 3, 1, 2)); add(kingsJune); add(addCal(nthDow(y, 11, 1, 1), 1)); }
  if (S === "QLD") { add(nthDow(y, 5, 1, 1)); add(nthDow(y, 10, 1, 1)); }
  if (S === "WA") { add(nthDow(y, 3, 1, 1)); add(nthDow(y, 6, 1, 1)); add(nthDow(y, 9, 1, -1)); }
  if (S === "TAS") { add(nthDow(y, 3, 1, 2)); add(kingsJune); }
  if (S === "ACT") { add(nthDow(y, 3, 1, 2)); const r = `${y}-05-27`; add(addCal(r, (8 - dow(r)) % 7)); /* Reconciliation Day: Monday on or after 27 May */ add(kingsJune); add(nthDow(y, 10, 1, 1)); }
  if (S === "NT") { add(nthDow(y, 5, 1, 1)); add(kingsJune); add(nthDow(y, 8, 1, 1)); }
  _hol[key] = set;
  return set;
}
function isBusinessDay(s, state) {
  const w = dow(s);
  return w !== 0 && w !== 6 && !auHolidays(Number(String(s).slice(0, 4)), state).has(String(s).slice(0, 10));
}
// Business days after `from` up to and including `to` (the send day is BD 0).
function businessDaysBetween(from, to, state) {
  if (!from || !to || to <= from) return 0;
  let n = 0, d = String(from).slice(0, 10);
  for (let i = 0; i < 4000 && d < to; i++) { d = addCal(d, 1); if (isBusinessDay(d, state)) n++; }
  return n;
}
function addBusinessDays(from, n, state) {
  let d = String(from).slice(0, 10), k = 0;
  while (k < n) { d = addCal(d, 1); if (isBusinessDay(d, state)) k++; }
  return d;
}
const nextBusinessDayAfter = (s, state) => addBusinessDays(s, 1, state);

// payerType from the participant's planType ("plan" | "self" | "agency").
const trackerPayerType = (planType) => (planType === "self" ? "self" : planType === "agency" ? "agency" : "plan");

// The date each chase stage becomes due. Stage 1 never fires before the
// first business day after the invoice's own due date (brief s5 rule).
function trackerStageDates({ sentAt, due, payerType = "plan", thresholds, state }) {
  const t = (thresholds && thresholds[payerType]) || TRACKER_DEFAULT_THRESHOLDS[payerType] || TRACKER_DEFAULT_THRESHOLDS.plan;
  const d = t.map((n) => addBusinessDays(sentAt, n, state));
  if (due && payerType !== "agency") {
    const afterDue = nextBusinessDayAfter(due, state);
    if (afterDue > d[0]) d[0] = afterDue;
    if (d[1] < d[0]) d[1] = d[0];
    if (d[2] < d[1]) d[2] = d[1];
  }
  return d;
}
// stage 0 = OK (waiting), 1 = nudge due, 2 = firm reminder due, 3 = complaint / NDIA draft ready.
// A missed stage shows only the latest one; it never queues several.
function trackerStage({ sentAt, due, payerType = "plan", thresholds, state, asOf }) {
  if (!sentAt) return { stage: -1, bd: 0, dates: [] };
  const dates = trackerStageDates({ sentAt, due, payerType, thresholds, state });
  const bd = businessDaysBetween(sentAt, asOf, state);
  let stage = 0;
  dates.forEach((dt, i) => { if (asOf >= dt) stage = i + 1; });
  return { stage, bd, dates, next: stage < 3 ? dates[stage] : null };
}
const TRACKER_STAGE_LABEL = {
  plan: ["Waiting", "Nudge due", "Firm reminder due", "Complaint ready"],
  self: ["Waiting", "Reminder due", "Firmer reminder due", "NDIA contact draft ready"],
  agency: ["Waiting", "Check the portal", "Check for a hold", "NDIA enquiry ready"],
};

/* ---------------- message templates ----------------
   Rendered on the device with everything the worker can see and edit. The
   only tokens left for the server to fill at send time are {bdays},
   {reply_by} and {today}, which depend on the day it actually goes out. */
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? String(v[k]) : m));
function trackerFillDynamic(text, { sentAt, state, asOf }) {
  return String(text)
    .replace(/\{bdays\}/g, String(businessDaysBetween(sentAt, asOf, state)))
    .replace(/\{reply_by\}/g, fmtAu(addBusinessDays(asOf, 5, state)))
    .replace(/\{today\}/g, fmtAu(asOf));
}
const fmtAu = (s) => { if (!s) return ""; const [y, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}/${y}`; };

const T = {
  plan: [
    { subject: "Invoice {invoice_no} for {participant}: payment check",
      body: "Hi {to_name},\n\nI hope you're well. I'm following up on invoice {invoice_no} for ${amount}, sent on {sent_date} for supports provided to {participant}{ndis_bit}{service_bit}.\n\nCould you please confirm you've received it and let me know when payment is expected? If anything is missing or needs correcting, just tell me and I'll fix it straight away.\n\nThank you,\n{worker_name}\n{business_line}" },
    { subject: "Second request: invoice {invoice_no} (${amount}) now {bdays} business days outstanding",
      body: "Hi {to_name},\n\nI followed up earlier about invoice {invoice_no} for ${amount}, sent on {sent_date} for {participant}{ndis_bit}. It is now {bdays} business days since the invoice was sent and I have not received payment.\n\nThe NDIS Guide to Plan Management says a plan manager \"must validate\" invoices \"within no more than five business days\", and the NDIA says plan managers should pay providers \"within 2 business days\" of receiving payment from the NDIS.\n\nPlease reply by {reply_by} with either:\n- the date payment will be made, or\n- the specific reason the invoice is on hold and what you need from me.\n\nPlease also send me a copy of your complaints process, in case this cannot be resolved.\n\nRegards,\n{worker_name}\n{business_line}" },
  ],
  self: [
    { subject: "Invoice {invoice_no}: friendly reminder",
      body: "Hi {to_name},\n\nJust a friendly reminder about invoice {invoice_no} for ${amount}{service_bit}, sent on {sent_date}. If you've already paid, thank you, and please let me know the date so I can match it up. If anything on the invoice needs changing, just tell me.\n\nThanks,\n{worker_name}" },
    { subject: "Invoice {invoice_no}: payment now overdue",
      body: "Hi {to_name},\n\nInvoice {invoice_no} for ${amount}, sent on {sent_date}, is now {bdays} business days old and I haven't received payment yet. When you self-manage, the NDIA usually pays your claim into your account within 2 business days, and then the provider is paid. Could you let me know by {reply_by} when you expect to pay? If something is holding up your claim, I'm happy to help with the details it needs.\n\nThanks,\n{worker_name}\n{business_line}" },
  ],
};
function trackerTemplate(payerType, stage, vars) {
  const set = T[payerType];
  if (!set || stage < 1 || stage > 2) return null;
  const t = set[stage - 1];
  return { subject: fill(t.subject, vars), body: fill(t.body, vars) };
}
// Day-20 (plan/self) or day-15 (agency) draft for the worker to file with the
// NDIA. Never filed automatically.
function trackerNdiaDraft(payerType, vars) {
  const role = payerType === "plan" ? "Provider (sole-trader support worker) to a plan-managed participant"
    : payerType === "self" ? "Provider (sole-trader support worker) to a self-managed participant"
    : "Provider to an NDIA-managed participant";
  const ask = payerType === "plan" ? "Please contact the plan manager and help resolve payment of the outstanding invoice(s)."
    : payerType === "self" ? "The participant has not responded to my payment requests. Please advise how this can be resolved."
    : "Please advise the status of this payment request and what is needed for it to be paid.";
  const fields = [
    ["Feedback type", payerType === "agency" ? "Enquiry" : "Complaint"],
    ["Have you contacted the Agency about this before?", "(answer yes/no and add any reference number)"],
    ["Your details", vars.business_line ? `${vars.worker_name}, ${vars.business_line}` : vars.worker_name],
    ["Your role", role],
    ["Participant", `${vars.participant}${vars.ndis_number ? ` (NDIS ${vars.ndis_number})` : ""}`],
    ...(payerType === "plan" ? [["Plan manager", vars.payer_name || ""]] : []),
    ["Invoice", `${vars.invoice_no}, $${vars.amount}, sent ${vars.sent_date}${vars.service_period ? `, supports ${vars.service_period}` : ""}`],
    ["Business days outstanding", "{bdays}"],
    ["Follow-up so far", vars.chase_history || "(none recorded)"],
    ["Benchmark", "NDIS Guide to Plan Management s4.2.1: validate invoices within 5 business days; NDIA: plan managers pay providers within 2 business days of receiving NDIS funds."],
    ["Requested action", ask],
    ["Attach", "The invoice PDF, the reminder emails, and the SupportFlow payment history report."],
  ];
  return {
    subject: `Ready to file: NDIA ${payerType === "agency" ? "enquiry" : "complaint"} draft for invoice ${vars.invoice_no}`,
    fields,
    body: fields.map(([k, v]) => `${k}:\n${v}`).join("\n\n") +
      "\n\nHow to file: NDIA Feedback and complaints form https://www.ndis.gov.au/contact/feedback-and-complaints or phone 1800 800 110." +
      "\nThe NDIS Quality and Safeguards Commission does not handle unpaid invoices; contact it only about conduct concerns or if supports to the participant may stop.",
  };
}
/* @@TRACKER_RULES_END */

// Alias — today() is now local too, but kept for tracker code clarity.
const localToday = today;
/* @@INVOICE_RULES_START */
// Invoice overdue, part-payment, due-date and share rules.
// ONE source of truth: imported by tests and inlined into app.jsx by
// build-app.mjs between the @@INVOICE_RULES markers. Dates are YYYY-MM-DD
// in the worker's local calendar (Australia/Adelaide for SupportFlow).
// Keep it dependency-free plain JS.

function ovInvoiceTotal(inv) {
  return (inv?.lines || []).reduce((s, l) => s + Number(l.qty || 0) * Number(l.rate || 0), 0);
}

function ovHasAmountPaid(inv) {
  return !!inv && inv.amountPaid != null && inv.amountPaid !== "" && !isNaN(Number(inv.amountPaid));
}

// Cash received. A paid invoice with no amount recorded counts as paid in full.
// A sent invoice only counts money when an amount was actually entered.
function ovAmountReceived(inv) {
  if (!inv || inv.status === "draft") return 0;
  if (ovHasAmountPaid(inv)) return Number(inv.amountPaid);
  if (inv.status === "paid") return ovInvoiceTotal(inv);
  return 0;
}

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function ovBalanceDue(inv) {
  if (!inv || inv.status === "draft") return 0;
  const bal = ovInvoiceTotal(inv) - ovAmountReceived(inv);
  return bal > 0.005 ? round2(bal) : 0;
}

function ovIsFullyPaid(inv) {
  return !!inv && inv.status === "paid" && ovBalanceDue(inv) <= 0.005;
}

// Still owed: sent and not settled, or marked paid while a balance remains.
function ovIsAwaiting(inv) {
  if (!inv || inv.status === "draft") return false;
  if (inv.status === "sent") return ovBalanceDue(inv) > 0.005 || !ovHasAmountPaid(inv);
  if (inv.status === "paid") return ovBalanceDue(inv) > 0.005;
  return false;
}

function ovIsPartPaid(inv) {
  if (!ovIsAwaiting(inv) || !ovHasAmountPaid(inv)) return false;
  return Number(inv.amountPaid) > 0.005 && ovBalanceDue(inv) > 0.005;
}

function ovIsOverdue(inv, asOf) {
  return ovIsAwaiting(inv) && !!inv.due && String(inv.due).slice(0, 10) < String(asOf || "").slice(0, 10);
}

function ovStatusKey(inv, asOf) {
  if (!inv || inv.status === "draft") return "draft";
  if (ovIsFullyPaid(inv)) return "paid";
  if (ovIsOverdue(inv, asOf)) return "overdue";
  if (ovIsPartPaid(inv)) return "part";
  if (ovIsAwaiting(inv)) return "sent";
  return inv.status === "paid" ? "paid" : "draft";
}

// "sent" is the Waiting filter: unpaid and not yet overdue.
// "owing" is waiting and overdue together (the Home Outstanding set).
function ovInFilter(inv, key, asOf) {
  if (key === "all") return true;
  if (key === "owing") return ovIsAwaiting(inv);
  if (key === "paid") return ovIsFullyPaid(inv);
  if (key === "sent") return ovIsAwaiting(inv) && !ovIsOverdue(inv, asOf);
  if (key === "overdue") return ovIsOverdue(inv, asOf);
  if (key === "draft") return !inv || inv.status === "draft";
  return ovStatusKey(inv, asOf) === key;
}

function ovOutstanding(invoices) {
  return round2((invoices || []).filter(ovIsAwaiting).reduce((n, i) => n + ovBalanceDue(i), 0));
}

// What a payment reminder should quote: the balance still owed while the
// invoice is open, and the invoice total once it is fully paid.
function ovReminderAmount(inv) {
  if (ovIsAwaiting(inv)) return ovBalanceDue(inv);
  return round2(ovInvoiceTotal(inv));
}

function ovPad2(n) { return String(n).padStart(2, "0"); }

// Local calendar arithmetic. Do not use toISOString(): UTC shifts an
// Australian midnight back a day.
function ovAddDays(iso, n) {
  const x = new Date(String(iso).slice(0, 10) + "T00:00:00");
  if (isNaN(x.getTime())) return "";
  x.setDate(x.getDate() + Number(n || 0));
  return `${x.getFullYear()}-${ovPad2(x.getMonth() + 1)}-${ovPad2(x.getDate())}`;
}

function ovDueFromTerms(issued, termsDays) {
  if (!issued) return "";
  if (termsDays == null || String(termsDays).trim() === "" || isNaN(Number(termsDays))) return "";
  return ovAddDays(issued, Number(termsDays));
}

function ovDueIsManual(inv, termsDays) {
  if (!inv) return false;
  if (inv.dueManual === true) return true;
  if (inv.dueManual === false) return false;
  if (!inv.due) return false;
  const calculated = ovDueFromTerms(inv.date, termsDays);
  if (!calculated) return true;
  return String(inv.due).slice(0, 10) !== calculated;
}

function ovIssuedChange(inv, nextIssued, termsDays) {
  if (ovDueIsManual(inv, termsDays)) return { date: nextIssued };
  return { date: nextIssued, due: ovDueFromTerms(nextIssued, termsDays), dueManual: false };
}

function ovCanShare(inv) {
  return !!(inv && inv.participantId && ovInvoiceTotal(inv) > 0 && inv.due);
}

function ovMarkSent(inv, today) {
  return {
    ...inv,
    status: "sent",
    sentAt: inv.sentAt && !inv.sentAtEstimated ? inv.sentAt : today,
    sentAtEstimated: false,
  };
}

// Uploaded for automatic reminders: sent, still unpaid, and has a sent date.
function ovSyncInvoice(inv) {
  return !!(inv && inv.sentAt && ovIsAwaiting(inv));
}

// "off"     TRACKER_AUTOSEND_ENABLED is not true. The sender returns before it logs.
// "dry-run" enabled, but TRACKER_AUTOSEND_DRY_RUN is not the string false. Nothing is emailed.
// ""        real sends are allowed by the server flags.
function ovSyncNotice(flags) {
  if (!flags || !flags.autosendServer) return "off";
  if (flags.autosendDryRun) return "dry-run";
  return "";
}
/* @@INVOICE_RULES_END */
// Thin wrappers so the rest of the app keeps calling one name. The bodies
// live in invoice-overdue-rules.js (inlined above by build-app.mjs).
const hasAmountPaid = (i) => ovHasAmountPaid(i);
const invAmountPaid = (i) => ovAmountReceived(i);
const isPartPaid = (i) => ovIsPartPaid(i);
const isFullyPaid = (i) => ovIsFullyPaid(i);
const isAwaitingPayment = (i) => ovIsAwaiting(i);
const isOverdue = (i) => ovIsOverdue(i, localToday());
const invStatusKey = (i) => ovStatusKey(i, localToday());
const INV_STATUS_LABEL = { draft: "Not sent yet", sent: "Waiting", overdue: "Overdue", paid: "Paid", part: "Part paid" };
const TRACKER_PREVIEW_FLAG = "sf_tracker_preview_v1"; // owner testing: ?trackerpreview=1 / =0
const TRACKER_API = "/.netlify/functions/tracker";

const trackerSettingsOf = (data) => ({
  state: "SA", thresholds: TRACKER_DEFAULT_THRESHOLDS, autoSend: false, replyTo: data.profile.email || "",
  includeNdis: false, notifyPush: true, notifyEmail: true, ...(data.trackerSettings || {}),
});
// Chase state of one invoice: business days since sent, stage 0-3, label.
function invoiceChase(i, data, asOf) {
  if (!isAwaitingPayment(i) || !i.sentAt) return null;
  const pt = data.participants.find((x) => x.id === i.participantId);
  const payerType = trackerPayerType(pt?.planType);
  const s = trackerSettingsOf(data);
  const st = trackerStage({ sentAt: i.sentAt, due: i.due, payerType, thresholds: s.thresholds, state: s.state, asOf: asOf || localToday() });
  return { ...st, payerType, label: TRACKER_STAGE_LABEL[payerType][Math.max(0, st.stage)], paused: !!(i.chase && i.chase.paused) };
}
const STAGE_TONE = ["sent", "nudge", "firm", "overdue"];

function trackerVars(i, data) {
  const r = resolve(i, data);
  const s = trackerSettingsOf(data);
  const p = data.profile;
  const words = (r.client || "").trim().split(/\s+/).filter(Boolean);
  const participant = words.length ? words[0] + (words.length > 1 ? " " + words[words.length - 1][0] + "." : "") : "the participant";
  const shifts = data.shifts.filter((x) => (i.shiftIds || []).includes(x.id)).map((x) => x.date).sort();
  const period = shifts.length ? (shifts[0] === shifts[shifts.length - 1] ? fmtAu(shifts[0]) : `${fmtAu(shifts[0])} to ${fmtAu(shifts[shifts.length - 1])}`) : "";
  const payerType = trackerPayerType(r.pt?.planType);
  const history = (data.chaseEvents || []).filter((e) => e.invoiceId === i.id).sort((a, b) => (a.at < b.at ? -1 : 1))
    .map((e) => `${fmtAu(e.at)}: ${CHASE_TYPES[e.type] || e.type}${e.summary ? `, ${e.summary}` : ""}`).join("\n");
  return {
    invoice_no: i.number, amount: ovReminderAmount(i).toFixed(2), sent_date: fmtAu(i.sentAt), participant,
    ndis_bit: s.includeNdis && r.participantNo ? ` (NDIS ${r.participantNo})` : "",
    ndis_number: s.includeNdis ? r.participantNo : "",
    service_bit: period ? `, ${period}` : "", service_period: period,
    to_name: payerType === "plan" ? (r.mgr?.contact || `${r.mgr?.name || "plan manager"} accounts team`) : (words[0] || "there"),
    payer_name: r.mgr?.name || "",
    worker_name: p.name || "",
    business_line: [p.tradingName, p.abn ? `ABN ${p.abn}` : "", p.phone, p.email].filter(Boolean).join(" · "),
    chase_history: history,
  };
}
const CHASE_TYPES = { nudge1: "Reminder 1 sent", nudge2: "Reminder 2 sent", auto: "Sent automatically", call: "Phone call", reply: "Reply received", complaint_pm: "Complaint to plan manager", complaint_ndia: "NDIA complaint filed", note: "Note", paid: "Marked paid" };

// The three messages for an invoice, with the worker's edits applied.
// Stage 1-2 go to the payer (agency: reminders to the worker); stage 3 is
// always the NDIA draft, for the worker only.
function trackerMessages(i, data) {
  const v = trackerVars(i, data);
  const payerType = trackerPayerType(resolve(i, data).pt?.planType);
  const custom = (i.chase && i.chase.custom) || {};
  const agency = {
    1: { subject: `Check the myplace portal: invoice ${v.invoice_no}`, body: `Your payment request for invoice ${v.invoice_no} ($${v.amount}) was submitted on ${v.sent_date}. Valid claims are usually paid within 2 to 3 business days. Check the myplace provider portal for its status.` },
    2: { subject: `Still unpaid: invoice ${v.invoice_no}`, body: `Invoice ${v.invoice_no} is still unpaid after {bdays} business days. Look in the myplace provider portal for a hold (you have at least 14 days to provide information) or a rejection (the NDIA writes with reasons).` },
  };
  const base = (n) => (payerType === "agency" ? agency[n] : trackerTemplate(payerType, n, v));
  const draft = trackerNdiaDraft(payerType, v);
  const receivedNote = (msg) => {
    if (!msg || !isPartPaid(i)) return msg;
    const received = money(invAmountPaid(i));
    const left = money(ovBalanceDue(i));
    let body = String(msg.body || "")
      .replace("I have not received payment.", `${received} has already been received. ${left} is still outstanding.`)
      .replace("I haven't received payment yet.", `${received} has already been received. ${left} is still outstanding.`);
    if (!body.includes("already been received")) body += `\n\n${received} has already been received. ${left} is still outstanding.`;
    return { ...msg, body };
  };
  return {
    payerType,
    1: custom[1] || receivedNote(base(1)), 2: custom[2] || receivedNote(base(2)),
    3: custom[3] ? { ...draft, ...custom[3] } : receivedNote(draft),
    to: payerType === "agency" ? "" : resolve(i, data).billToEmail,
  };
}

function trackerSyncUserMessage(d) {
  const kind = ovSyncNotice({ autosendServer: !!d?.autosendServer, autosendDryRun: !!d?.autosendDryRun });
  if (kind === "off") return "Automatic sending is switched off on the server for now. Nothing will be sent until SupportFlow turns it on.";
  if (kind === "dry-run") return "Automatic reminders are on, but SupportFlow is still in test mode and is not emailing anyone yet.";
  return "";
}
function trackerSyncRecords(data, prefs) {
  const s = { ...trackerSettingsOf(data), ...(prefs || {}) };
  return data.invoices.filter(ovSyncInvoice).map((i) => {
    const r = resolve(i, data);
    const msgs = trackerMessages(i, data);
    return {
      id: i.id, sentAt: i.sentAt, due: i.due || null, payerType: msgs.payerType, paused: !!(i.chase && i.chase.paused),
      thresholds: s.thresholds?.[msgs.payerType] || null, invoiceNo: String(i.number), amount: ovReminderAmount(i).toFixed(2),
      recipientEmail: msgs.to || "", recipientName: msgs.payerType === "plan" ? (r.mgr?.name || "") : "",
      messages: { 1: msgs[1], 2: msgs[2], 3: { subject: msgs[3].subject, body: msgs[3].body } },
    };
  });
}
async function syncTrackerNow(data, access, prefsOverride, setServer) {
  const prefs = { ...trackerSettingsOf(data), ...(prefsOverride || {}) };
  const { status, data: d } = await access.post({
    action: "sync",
    prefs: { enabled: !!prefs.autoSend, replyTo: prefs.replyTo, workerName: data.profile.name, state: prefs.state, notifyPush: prefs.notifyPush, notifyEmail: prefs.notifyEmail !== false },
    records: trackerSyncRecords(data, prefs),
  });
  if (setServer) {
    if (status >= 400) setServer((c) => ({ ...c, msg: d.error || "Couldn't sync." }));
    else setServer((c) => ({ ...c, status: d.status || {}, msg: trackerSyncUserMessage(d) }));
  }
  return status < 400;
}

// Pattern rules P1-P4, P6 (brief s6), computed on the device.
function trackerPatterns(data) {
  const s = trackerSettingsOf(data);
  const asOf = localToday();
  const yearAgo = addDays(asOf, -365);
  const groups = {};
  data.invoices.filter((i) => i.sentAt && i.status !== "draft").forEach((i) => {
    const r = resolve(i, data);
    const payerType = trackerPayerType(r.pt?.planType);
    const key = payerType === "plan" ? "m:" + (r.mgr?.id || "?") : payerType === "agency" ? "ndia" : "p:" + (r.pt?.id || "?");
    const name = payerType === "plan" ? (r.mgr?.name || "Plan manager") : payerType === "agency" ? "NDIA (agency-managed)" : (r.client || "Participant");
    const g = groups[key] || (groups[key] = { key, name, payerType, inv: [] });
    const end = isFullyPaid(i) ? (i.paidAt || null) : asOf;
    const bd = end ? businessDaysBetween(i.sentAt, end, s.state) : null;
    g.inv.push({ i, bd, late: bd != null && bd > 12, open: isAwaitingPayment(i) });
  });
  return Object.values(groups).map((g) => {
    const late12m = g.inv.filter((x) => x.late && x.i.sentAt >= yearAgo);
    const paidBds = g.inv.filter((x) => isFullyPaid(x.i) && x.bd != null).map((x) => x.bd).sort((a, b) => a - b);
    const median = paidBds.length ? paidBds[Math.floor(paidBds.length / 2)] : null;
    const avg = g.inv.filter((x) => x.bd != null).reduce((n, x, _, a) => n + x.bd / a.length, 0);
    const openInv = g.inv.filter((x) => x.open);
    const owed = openInv.reduce((n, x) => n + ovBalanceDue(x.i), 0);
    const silent = openInv.filter((x) => {
      const ev = (data.chaseEvents || []).filter((e) => e.invoiceId === x.i.id);
      return ev.filter((e) => /^nudge|auto/.test(e.type)).length >= 2 && !ev.some((e) => e.type === "reply");
    });
    const partials = g.inv.filter((x) => isPartPaid(x.i)).length;
    const rules = [];
    if (late12m.length >= 3) rules.push(`Late on ${late12m.length} of ${g.inv.length} invoices in the last 12 months.`);
    if (median != null && paidBds.length >= 4 && median > 15) rules.push(`Usually takes ${median} business days to pay (median of ${paidBds.length}).`);
    if (openInv.length >= 2 || owed > 1000) rules.push(`${openInv.length} invoice${openInv.length === 1 ? "" : "s"} unpaid at once, ${money(owed)} owed.`);
    if (silent.length) rules.push(`No reply logged after 2 reminders on ${silent.length} invoice${silent.length === 1 ? "" : "s"}.`);
    if (partials >= 2) rules.push(`${partials} part payments. Check your rates against the NDIS Price Limits.`);
    return { ...g, late: g.inv.filter((x) => x.late).length, avg: Math.round(avg), owed, rules };
  }).sort((a, b) => b.rules.length - a.rules.length || b.owed - a.owed);
}

function trackerCsv(data, { from, to, payer, mode }) {
  const s = trackerSettingsOf(data);
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["Invoice", "Participant", "Payer", "Management", "Amount", "Sent", "Due", "Paid on", "Amount received", "Business days", "Status", ...(mode === "complaint" ? ["Chase log"] : [])]];
  data.invoices.filter((i) => i.status !== "draft" && (i.sentAt || i.date) >= from && (i.sentAt || i.date) <= to)
    .filter((i) => !payer || resolve(i, data).mgr?.id === payer)
    .forEach((i) => {
      const r = resolve(i, data);
      const words = (r.client || "").split(/\s+/).filter(Boolean);
      const bd = i.sentAt ? businessDaysBetween(i.sentAt, i.status === "paid" ? (i.paidAt || localToday()) : localToday(), s.state) : "";
      rows.push([i.number, mode === "complaint" ? r.client : words.map((w) => w[0]).join(""), r.billToName, planLabel(r.pt?.planType), invTotal(i).toFixed(2),
        i.sentAt || "", i.due || "", i.paidAt || "", i.status === "paid" ? invAmountPaid(i).toFixed(2) : "", bd, INV_STATUS_LABEL[invStatusKey(i)],
        ...(mode === "complaint" ? [(data.chaseEvents || []).filter((e) => e.invoiceId === i.id).map((e) => `${e.at} ${CHASE_TYPES[e.type] || e.type} ${e.summary || ""}`).join(" | ")] : [])]);
    });
  return rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

/* ---------------- email ---------------- */
/* ---------------- PDF ---------------- */
let _pdfLoad = null;
function loadJsPDF() {
  if (window.jspdf?.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  if (_pdfLoad) return _pdfLoad;
  _pdfLoad = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
    s.onload = () => resolve(window.jspdf.jsPDF);
    s.onerror = () => reject(new Error("Could not load the PDF library"));
    document.head.appendChild(s);
  });
  return _pdfLoad;
}

/* @@ACCOUNTANT_PACK_START */
// Accountant pack for one Australian financial year (1 July–30 June).
//
// ONE source of truth for what the PDF may contain. build-app.mjs inlines
// this file into app.jsx between the @@ACCOUNTANT_PACK markers. The PDF
// drawer prints accountantPackText() plus ACCOUNTANT_PACK_FOOTER and a
// page number. It must not read invoices, expenses, trips, or the profile
// itself.
//
// Privacy: never read participant, client, plan manager, note, incident,
// shift, address, contact, NDIS number, support description, or item code
// fields. Free-text expense descriptions and raw category strings are
// dropped. Only the worker's business name, trading name, and ABN are
// copied off the profile, plus the tax flags and rates named below.
//
// Figures follow Money → Tax and Money → BAS in app.jsx:
//   incomeTax, medicare, gstCreditFor, carDeduction, gstTurnover, BAS().

const ACCOUNTANT_PACK_FOOTER = "SupportFlow accountant pack. No participant or client personal information.";

// Wrapped so the helpers do not collide with names already used in app.jsx
// (incomeTax, inFY, MONTHS, gstCreditFor, and the rest) when this file is inlined.
const acctPack = (() => {
const VEHICLE_CATS = [
  "Fuel", "EV charging", "Servicing", "Repairs", "Tyres", "Vehicle registration",
  "Vehicle insurance", "Car wash / cleaning", "Tolls", "Parking",
  "Vehicle lease / rental", "Vehicle finance interest", "Vehicle accessories",
  "Other vehicle expense",
];
const WORK_CATS = [
  "Training / Courses", "PPE", "First aid supplies", "Cleaning / sanitation supplies",
  "Work equipment", "Phone", "Internet", "Software / subscriptions",
  "Accounting / bookkeeping", "Professional fees", "Training / professional development",
  "Business insurance", "Police checks / screening", "Printing / stationery",
  "Office supplies", "Other business expense",
];
const SAFE_CATS = new Set([...VEHICLE_CATS, ...WORK_CATS]);
const CAT_ALIASES = {
  "Vehicle running costs": "Other vehicle expense",
  "Phone & internet": "Phone",
  "Equipment & PPE": "PPE",
  "Registration & checks": "Police checks / screening",
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const clampPct = (v) => Math.max(0, Math.min(100, num(v)));

function invoiceTotal(inv) {
  return (inv.lines || []).reduce((s, l) => s + num(l.qty) * num(l.rate), 0);
}
function hasAmountPaid(inv) {
  return inv.amountPaid != null && inv.amountPaid !== "" && Number.isFinite(Number(inv.amountPaid));
}
function amountPaid(inv) {
  if (inv.status !== "paid") return 0;
  return hasAmountPaid(inv) ? num(inv.amountPaid) : invoiceTotal(inv);
}
function isPartPaid(inv) {
  return inv.status === "paid" && hasAmountPaid(inv) && num(inv.amountPaid) + 0.005 < invoiceTotal(inv);
}

// Copied from app.jsx so the pack matches Money → Tax.
function incomeTax(t) {
  if (t <= 18200) return 0;
  if (t <= 45000) return (t - 18200) * 0.16;
  if (t <= 135000) return 4288 + (t - 45000) * 0.30;
  if (t <= 190000) return 31288 + (t - 135000) * 0.37;
  return 51638 + (t - 190000) * 0.45;
}
function medicare(t) {
  if (t <= 27222) return 0;
  if (t <= 34027) return (t - 27222) * 0.10;
  return t * 0.02;
}
function gstCreditFor(expense, gstRegistered) {
  if (!gstRegistered) return 0;
  const gst = num(expense.gstAmount);
  if (gst <= 0) return 0;
  const pct = expense.businessUsePct === "" || expense.businessUsePct == null ? 100 : clampPct(expense.businessUsePct);
  return gst * (pct / 100);
}
function carDeduction(km, rate, cap) {
  return Math.min(num(km), num(cap)) * num(rate);
}

function fyOfDate(d) {
  if (!d || !/^\d{4}-\d{2}-\d{2}/.test(String(d))) return null;
  const [y, m] = String(d).slice(0, 10).split("-").map(Number);
  if (!y || !m) return null;
  return m >= 7 ? y : y - 1;
}
const inFY = (d, y) => fyOfDate(d) === Number(y);

function financialYearLabel(y) {
  return `${y}\u2013${String(Number(y) + 1).slice(2)}`;
}
function financialYearPeriod(y) {
  return `1 July ${y} \u2013 30 June ${Number(y) + 1}`;
}
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function auDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d || m < 1 || m > 12) return "";
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
function aud(n) {
  const v = num(n);
  const sign = v < 0 ? "-" : "";
  return sign + "$" + Math.abs(v).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function kmText(n) {
  return num(n).toLocaleString("en-AU", { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + " km";
}
function centsText(rate) {
  const c = Math.round(num(rate) * 100 * 100) / 100;
  const body = Number.isInteger(c) ? String(c) : String(c);
  return `${body}c per kilometre`;
}
function safeInvoiceNo(n) {
  const s = String(n ?? "").trim();
  return /^\d{1,12}$/.test(s) ? s : "";
}
function safeAbn(v) {
  const d = String(v || "").replace(/\D/g, "");
  if (d.length !== 11) return d ? d : "";
  return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 11)}`;
}
function oneLine(v, max) {
  return String(v || "").replace(/\s+/g, " ").trim().slice(0, max);
}
function safeCategory(cat) {
  const mapped = CAT_ALIASES[cat] || cat;
  return SAFE_CATS.has(mapped) ? mapped : "Other business expense";
}
function categoryGroup(cat) {
  return VEHICLE_CATS.includes(safeCategory(cat)) ? "Vehicle" : "Work";
}
function normalMethod(v) {
  if (v === "off" || v === "logbook" || v === "cents") return v;
  return "cents";
}
function safeRateYear(v) {
  const s = String(v || "").trim();
  return /^\d{4}[-\u2013]\d{2}$/.test(s) ? s : "";
}
function businessUseShown(expense) {
  if (expense.businessUsePct === "" || expense.businessUsePct == null) return 100;
  return clampPct(expense.businessUsePct);
}

function basQuarters(fy) {
  const y = Number(fy);
  return [
    { label: "Q1", rangeLabel: `Jul\u2013Sep ${y}`, start: `${y}-07-01`, end: `${y}-09-30`, due: `${y}-10-28` },
    { label: "Q2", rangeLabel: `Oct\u2013Dec ${y}`, start: `${y}-10-01`, end: `${y}-12-31`, due: `${y + 1}-02-28` },
    { label: "Q3", rangeLabel: `Jan\u2013Mar ${y + 1}`, start: `${y + 1}-01-01`, end: `${y + 1}-03-31`, due: `${y + 1}-04-28` },
    { label: "Q4", rangeLabel: `Apr\u2013Jun ${y + 1}`, start: `${y + 1}-04-01`, end: `${y + 1}-06-30`, due: `${y + 1}-07-28` },
  ];
}

// Same window as gstTurnover() in app.jsx, including its local-Date toISOString step.
function rollingTurnover(invoices, asOf) {
  const end = new Date(asOf + "T00:00:00");
  const start = new Date(end);
  start.setMonth(start.getMonth() - 11);
  start.setDate(1);
  const from = start.toISOString().slice(0, 10);
  const total = (invoices || []).filter((i) => i.date && i.date >= from).reduce((n, i) => n + invoiceTotal(i), 0);
  return { from, total };
}

function accountantPackYears(data, currentFy) {
  const current = Number(currentFy);
  const years = new Set([current, current - 1]);
  const src = data || {};
  const add = (d) => {
    const y = fyOfDate(d);
    if (y != null) years.add(y);
  };
  (src.invoices || []).forEach((i) => add(i.date));
  (src.expenses || []).forEach((e) => add(e.date));
  (src.trips || []).forEach((t) => add(t.date));
  if (src.priorTotals && src.priorTotals.fy != null && Number.isFinite(Number(src.priorTotals.fy))) {
    years.add(Number(src.priorTotals.fy));
  }
  return [...years].filter((y) => y >= current - 7 && y <= current + 1).sort((a, b) => b - a);
}

function accountantPackFilename(fy) {
  return `supportflow-accountant-pack-${financialYearLabel(fy).replace("\u2013", "-")}.pdf`;
}

function buildAccountantPack(data, fy, opts) {
  const options = opts || {};
  const year = Number(fy);
  const asOf = /^\d{4}-\d{2}-\d{2}/.test(String(options.asOf || "")) ? String(options.asOf).slice(0, 10) : "";
  const cap = num(options.carCap != null ? options.carCap : 5000);
  const defaultRate = num(options.carRateDefault != null ? options.carRateDefault : 0.91);
  const threshold = num(options.gstThreshold != null ? options.gstThreshold : 75000);
  const profile = data && data.profile && typeof data.profile === "object" ? data.profile : {};
  const invoices = data && Array.isArray(data.invoices) ? data.invoices : [];
  const expenses = data && Array.isArray(data.expenses) ? data.expenses : [];
  const trips = data && Array.isArray(data.trips) ? data.trips : [];

  const method = normalMethod(profile.carMethod);
  const methodOn = method !== "off";
  const rate = profile.carRate != null && profile.carRate !== "" && Number.isFinite(Number(profile.carRate))
    ? num(profile.carRate)
    : defaultRate;
  const logbookPct = num(profile.logbookPct);
  const gstRegistered = !!profile.gstRegistered;
  const prior = data && data.priorTotals && Number(data.priorTotals.fy) === year ? data.priorTotals : null;
  const priorIncome = prior ? num(prior.income) : 0;
  const priorExpenses = prior ? num(prior.expenses) : 0;
  const priorKm = prior ? num(prior.km) : 0;

  const inYear = (row) => inFY(row && row.date, year);
  const paid = invoices.filter((i) => inYear(i) && i.status === "paid");
  const incomeLines = paid
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.number ?? "").localeCompare(String(b.number ?? "")))
    .map((i) => ({
      date: auDate(i.date),
      invoiceNo: safeInvoiceNo(i.number),
      paidDate: auDate(i.paidAt),
      amount: amountPaid(i),
      invoiceTotal: invoiceTotal(i),
      partPaid: isPartPaid(i),
    }));
  const totalReceived = incomeLines.reduce((s, l) => s + l.amount, 0);
  const excludedCount = invoices.filter((i) => inYear(i) && i.status !== "paid").length;

  const expenseRows = expenses.filter(inYear);
  const expenseLines = expenseRows
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)) || safeCategory(a.cat).localeCompare(safeCategory(b.cat)))
    .map((e) => ({
      date: auDate(e.date),
      category: safeCategory(e.cat),
      categoryGroup: categoryGroup(e.cat),
      amount: num(e.amount),
      gstOnReceipt: num(e.gstAmount),
      businessUsePct: businessUseShown(e),
    }));
  const expenseTotal = expenseLines.reduce((s, l) => s + l.amount, 0);
  const byCategoryMap = {};
  expenseLines.forEach((l) => {
    const key = l.category + "\t" + l.categoryGroup;
    byCategoryMap[key] = (byCategoryMap[key] || 0) + l.amount;
  });
  const byCategory = Object.entries(byCategoryMap)
    .map(([key, amount]) => {
      const [category, categoryGroupName] = key.split("\t");
      return { category, categoryGroup: categoryGroupName, amount };
    })
    .sort((a, b) => b.amount - a.amount || (a.category < b.category ? -1 : 1));

  const tripRows = trips.filter(inYear);
  const tripLines = tripRows
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map((t) => ({
      date: auDate(t.date),
      km: num(t.km),
      counted: t.taxDeductible !== false,
    }));
  const loggedKm = tripLines.reduce((s, t) => s + t.km, 0);
  const deductibleKm = tripLines.filter((t) => t.counted).reduce((s, t) => s + t.km, 0);
  const kmBeforeCap = deductibleKm + priorKm;
  const deduction = methodOn ? carDeduction(kmBeforeCap, rate, cap) : 0;

  const vehicleExpenseRows = expenseRows.filter((e) => categoryGroup(e.cat) === "Vehicle");
  const vehicleExpenses = vehicleExpenseRows.reduce((s, e) => s + num(e.amount), 0);
  const vehicleGstFY = vehicleExpenseRows.reduce((s, e) => s + gstCreditFor(e, gstRegistered), 0);
  const centsEstimate = carDeduction(kmBeforeCap, rate, cap);
  const logbook = methodOn && logbookPct > 0 ? {
    pct: clampPct(logbookPct),
    vehicleExpenses,
    logbookEstimate: (clampPct(logbookPct) / 100) * vehicleExpenses,
    centsEstimate,
    difference: (clampPct(logbookPct) / 100) * vehicleExpenses - centsEstimate,
    vehicleGstCredit: gstRegistered ? (clampPct(logbookPct) / 100) * vehicleGstFY : null,
  } : null;

  const incomeCounted = totalReceived + priorIncome;
  const expensesCounted = expenseTotal + priorExpenses;
  const totalDeductions = expensesCounted + deduction;
  const taxable = Math.max(0, incomeCounted - totalDeductions);
  const taxAmount = incomeTax(taxable);
  const medicareAmount = medicare(taxable);
  const setAside = taxAmount + medicareAmount;

  const gstDetected = expenseRows.reduce((s, e) => s + num(e.gstAmount), 0);
  const nonVehicleCredit = expenseRows
    .filter((e) => categoryGroup(e.cat) !== "Vehicle")
    .reduce((s, e) => s + gstCreditFor(e, gstRegistered), 0);
  const vehicleGstCredit = logbook && logbook.vehicleGstCredit != null ? logbook.vehicleGstCredit : 0;
  const potentialCredits = nonVehicleCredit + vehicleGstCredit;
  const hypotheticalNonVehicle = expenseRows
    .filter((e) => categoryGroup(e.cat) !== "Vehicle")
    .reduce((s, e) => s + gstCreditFor(e, true), 0);
  const hypotheticalVehicle = logbookPct > 0 ? (clampPct(logbookPct) / 100) * vehicleGstFY : 0;
  const hypotheticalCredits = hypotheticalNonVehicle + hypotheticalVehicle;

  const roll = asOf ? rollingTurnover(invoices, asOf) : { from: "", total: 0 };
  let turnoverBand = "under";
  if (roll.total >= threshold) turnoverBand = "over";
  else if (threshold > 0 && roll.total >= threshold * 0.8) turnoverBand = "near";

  let bas = null;
  if (gstRegistered) {
    bas = basQuarters(year).map((q) => {
      const inQ = (d) => d && d >= q.start && d <= q.end;
      const paidQ = invoices.filter((i) => i.status === "paid" && inQ(i.date));
      const expQ = expenses.filter((e) => inQ(e.date));
      const g1 = paidQ.reduce((s, i) => s + invoiceTotal(i), 0);
      const g11 = expQ.reduce((s, e) => s + num(e.amount), 0);
      const oneB = expQ.reduce((s, e) => s + gstCreditFor(e, true), 0);
      return {
        label: q.label,
        rangeLabel: q.rangeLabel,
        due: q.due,
        g1,
        g3: g1,
        oneA: 0,
        g11,
        oneB,
        net: oneB - 0,
      };
    });
  }

  return {
    businessName: oneLine(profile.name, 120),
    tradingName: oneLine(profile.tradingName, 120),
    abn: safeAbn(profile.abn),
    fy: year,
    fyLabel: financialYearLabel(year),
    periodLabel: financialYearPeriod(year),
    periodStart: `${year}-07-01`,
    periodEnd: `${year + 1}-06-30`,
    preparedOn: asOf,
    income: {
      lines: incomeLines,
      count: incomeLines.length,
      totalReceived,
      startingPoint: priorIncome,
      countedForTax: incomeCounted,
      excludedCount,
      startingPointSaved: !!prior,
    },
    expenses: {
      lines: expenseLines,
      byCategory,
      count: expenseLines.length,
      total: expenseTotal,
      startingPoint: priorExpenses,
      countedForTax: expensesCounted,
      startingPointSaved: !!prior,
    },
    vehicle: {
      method,
      rateCents: Math.round(rate * 100 * 100) / 100,
      rateYear: safeRateYear(options.carYear),
      capKm: cap,
      loggedKm,
      deductibleKm,
      notCountedKm: loggedKm - deductibleKm,
      startingPointKm: priorKm,
      kmBeforeCap,
      deduction,
      overCap: kmBeforeCap > cap,
      trips: tripLines,
      logbook,
    },
    tax: {
      incomeCounted,
      expensesCounted,
      vehicleDeduction: deduction,
      totalDeductions,
      taxable,
      incomeTax: taxAmount,
      medicare: medicareAmount,
      setAside,
      setAsideRounded: Math.round(setAside),
      effectivePct: taxable > 0 ? (setAside / taxable) * 100 : 0,
    },
    gst: {
      registered: gstRegistered,
      paidIncome: totalReceived,
      gstDetected,
      potentialCredits,
      hypotheticalCredits,
      turnoverFrom: roll.from,
      turnoverTo: asOf,
      turnover: roll.total,
      threshold,
      turnoverBand,
    },
    bas,
  };
}

function moneyLine(label, amount) {
  return `${label}: ${aud(amount)}`;
}

function accountantPackText(pack) {
  const lines = [];
  const push = (s) => lines.push(s);
  push("# Accountant pack");
  push(pack.preparedOn ? `Prepared ${auDate(pack.preparedOn)}` : "Prepared from SupportFlow records on this device");
  push("This PDF is a record of figures kept in SupportFlow for your accountant. It is not a tax return, not a BAS lodgement, and not tax advice.");
  push("Privacy: this pack excludes participant and client personal information. It does not include names, NDIS numbers, notes, incident details, addresses, contact details, plan manager or payer names, or anything about a person's disability or supports.");
  push("");
  push("## Business");
  push(`Business name: ${pack.businessName || "Not recorded"}`);
  if (pack.tradingName) push(`Trading name: ${pack.tradingName}`);
  push(`ABN: ${pack.abn || "Not recorded"}`);
  push("");
  push("## Period");
  push(`Financial year: ${pack.fyLabel}`);
  push(`From: ${auDate(pack.periodStart)}`);
  push(`To: ${auDate(pack.periodEnd)}`);
  push("Australian financial year, 1 July to 30 June.");
  push("");
  push("## Income");
  push("Paid invoices only. The date is the invoice date. Received is the amount recorded when the invoice was marked paid. Invoice total is the sum of quantity times rate. Unpaid invoices are not listed. No payer, participant, description, or item code is shown.");
  if (pack.income.startingPointSaved) push(moneyLine("Starting point income (Settings, this financial year only, not an invoice)", pack.income.startingPoint));
  push(`Paid invoices: ${pack.income.count}`);
  push(moneyLine("Total received", pack.income.totalReceived));
  push(moneyLine("Income counted for tax", pack.income.countedForTax));
  push(`Invoices in this year not marked paid, excluded from income: ${pack.income.excludedCount}`);
  push("### Paid invoices");
  if (!pack.income.lines.length) push("None.");
  pack.income.lines.forEach((l) => {
    const bits = [l.date || "Date not recorded"];
    if (l.invoiceNo) bits.push(`Invoice ${l.invoiceNo}`);
    bits.push(l.paidDate ? `Paid ${l.paidDate}` : "Paid date not recorded");
    bits.push(`Received ${aud(l.amount)}`);
    bits.push(`Invoice total ${aud(l.invoiceTotal)}`);
    bits.push(l.partPaid ? "Part paid: Yes" : "Part paid: No");
    push(bits.join(" · "));
  });
  push("");
  push("## Expenses");
  push("The words typed into an expense are not shown. Only a category from the app's fixed list is shown, with the date and amount entered.");
  if (pack.expenses.startingPointSaved) push(moneyLine("Starting point expenses (Settings, this financial year only)", pack.expenses.startingPoint));
  push(`Logged expenses: ${pack.expenses.count}`);
  push(moneyLine("Total logged", pack.expenses.total));
  push(moneyLine("Expenses counted for tax", pack.expenses.countedForTax));
  push("### By category");
  if (!pack.expenses.byCategory.length) push("None.");
  pack.expenses.byCategory.forEach((c) => {
    push(`${c.category} · ${c.categoryGroup} · ${aud(c.amount)}`);
  });
  push("### Expense lines");
  if (!pack.expenses.lines.length) push("None.");
  pack.expenses.lines.forEach((l) => {
    push(`${l.date || "Date not recorded"} · ${l.category} · ${l.categoryGroup} · Amount ${aud(l.amount)} · GST on receipt ${aud(l.gstOnReceipt)} · Business use ${l.businessUsePct}%`);
  });
  push("");
  push("## Vehicle");
  const methodLabel = pack.vehicle.method === "off" ? "Not calculated" : pack.vehicle.method === "logbook" ? "Logbook" : "Cents per kilometre";
  push(`Method in Settings: ${methodLabel}`);
  push(`Cents per kilometre rate: ${centsText(pack.vehicle.rateCents / 100)}`);
  if (pack.vehicle.rateYear) push(`Rate year: ${pack.vehicle.rateYear}`);
  push(`Cap: ${kmText(pack.vehicle.capKm)}`);
  push(`Kilometres logged: ${kmText(pack.vehicle.loggedKm)}`);
  push(`Kilometres counted for the deduction: ${kmText(pack.vehicle.deductibleKm)}`);
  push(`Kilometres not counted: ${kmText(pack.vehicle.notCountedKm)}`);
  if (pack.income.startingPointSaved || pack.vehicle.startingPointKm) push(`Starting point kilometres: ${kmText(pack.vehicle.startingPointKm)}`);
  push(`Kilometres used before the cap: ${kmText(pack.vehicle.kmBeforeCap)}`);
  push(moneyLine("Deduction included in the set-aside", pack.vehicle.deduction));
  push(`Over the cap: ${pack.vehicle.overCap ? "Yes" : "No"}`);
  if (pack.vehicle.method === "off") {
    push("Vehicle calculation is off in Settings, so the set-aside includes no cents-per-kilometre deduction. Kilometres are still listed.");
  } else {
    push("The cents-per-kilometre rate already includes fuel, servicing, registration, insurance, and depreciation. Those costs should not also be claimed as separate expenses.");
    push("If vehicle costs are also listed under Expenses, the set-aside has subtracted them as well as this deduction. Money → Tax does the same. Do not claim both.");
    if (pack.vehicle.overCap) push("Counted kilometres are over the cap, so this method stops at the cap. A logbook method is not capped. That is a question for a registered tax agent.");
  }
  if (pack.vehicle.method === "logbook") {
    push("Money → Tax still subtracts the cents-per-kilometre deduction while vehicle calculation is on. A logbook amount below is the comparison estimate on that screen. It is not swapped into the set-aside.");
  }
  if (pack.vehicle.logbook) {
    const g = pack.vehicle.logbook;
    push("### Logbook comparison");
    push(`Business-use percentage: ${g.pct}%`);
    push(moneyLine("Vehicle expenses logged", g.vehicleExpenses));
    push(moneyLine("Logbook estimate", g.logbookEstimate));
    push(moneyLine("Cents per kilometre estimate", g.centsEstimate));
    push(`Difference (logbook estimate minus cents per kilometre): ${aud(g.difference)}`);
    if (g.vehicleGstCredit != null) {
      push(moneyLine("Potential GST credit on vehicle expenses, logbook percentage", g.vehicleGstCredit));
      push("The app shows this credit only for the logbook comparison. The cents-per-kilometre rate is not a GST purchase.");
    } else {
      push("Potential GST credit on vehicle expenses: not applied.");
    }
  } else if (pack.vehicle.method === "logbook") {
    push("No business-use percentage is saved, so there is no logbook estimate.");
  }
  push("### Trips");
  push("Each trip is the date, the kilometres, and whether it was counted. Who it was for, odometer readings, and travel time are not shown.");
  if (!pack.vehicle.trips.length) push("None.");
  pack.vehicle.trips.forEach((t) => {
    push(`${t.date || "Date not recorded"} · ${kmText(t.km)} · Counted: ${t.counted ? "Yes" : "No"}`);
  });
  push("");
  push("## Tax set-aside");
  push(moneyLine("Income counted", pack.tax.incomeCounted));
  push(moneyLine("Expenses counted", pack.tax.expensesCounted));
  push(moneyLine("Vehicle deduction", pack.tax.vehicleDeduction));
  push(moneyLine("Total deductions", pack.tax.totalDeductions));
  push(moneyLine("Taxable income", pack.tax.taxable));
  push(moneyLine("Income tax", pack.tax.incomeTax));
  push(moneyLine("Medicare levy", pack.tax.medicare));
  push(moneyLine("Set aside", pack.tax.setAside));
  push(`Set aside rounded to the nearest dollar, as on Money → Tax: ${aud(pack.tax.setAsideRounded)}`);
  push(`Effective rate on taxable income: ${pack.tax.effectivePct.toFixed(1)}%`);
  push("Worked out as paid amounts received, plus starting-point income for this year, minus logged expenses, starting-point expenses, and the vehicle deduction above.");
  push("Estimates use 2025–26 resident rates and ignore other income, HELP debt and PAYG instalments. Confirm with a registered tax agent.");
  push("");
  push("## GST");
  push(`GST registered: ${pack.gst.registered ? "Yes" : "No"}`);
  push(moneyLine(pack.gst.registered ? "GST-free income (paid invoices, amount received)" : "Income (paid invoices, amount received)", pack.gst.paidIncome));
  push(moneyLine("GST detected on expenses (as entered on receipts)", pack.gst.gstDetected));
  if (pack.gst.registered) {
    push(moneyLine("Potential GST credits (same rule as Money → Tax)", pack.gst.potentialCredits));
    push("Potential GST credits count non-vehicle expenses at the business-use percentage. Vehicle GST is included only as the logbook percentage of vehicle GST, and only when that percentage is saved. This matches Money → Tax.");
  } else {
    push(moneyLine("Estimated GST credits if registered (same rule as Money → Tax)", pack.gst.hypotheticalCredits));
    push("GST registration is off, so Money → Tax does not treat these as credits you can claim. Qualifying NDIS supports stay GST-free either way. This is an estimate from records in the app.");
  }
  if (pack.gst.turnoverTo) {
    push(moneyLine("Rolling 12-month turnover", pack.gst.turnover));
    push(`Turnover window: ${auDate(pack.gst.turnoverFrom) || pack.gst.turnoverFrom} to ${auDate(pack.gst.turnoverTo)}`);
    push(moneyLine("GST registration threshold", pack.gst.threshold));
    const band = pack.gst.turnoverBand === "over"
      ? "At or over the threshold"
      : pack.gst.turnoverBand === "near"
        ? "At or above 80% of the threshold"
        : "Under the threshold";
    push(`Threshold position: ${band}`);
    push("This turnover is every invoice dated in that window, paid or not, at the invoice total. It is the app's GST threshold check. It is not limited to this financial year, and it is not the paid-income total above.");
  }
  push("");
  push("## BAS");
  if (!pack.bas) {
    push("BAS quarters are not included because GST registration is off in Settings. Money → BAS is hidden in that case.");
  } else {
    push("Same figures as Money → BAS, cash basis. A paid invoice counts on its invoice date at the invoice total, including a part payment. Expenses count on the expense date. Starting-point amounts are not included here. They are included in the tax set-aside.");
    const sum = (key) => pack.bas.reduce((s, q) => s + num(q[key]), 0);
    push(moneyLine("Full year total sales (G1)", sum("g1")));
    push(moneyLine("Full year GST-free sales (G3)", sum("g3")));
    push(moneyLine("Full year GST on sales (1A)", sum("oneA")));
    push(moneyLine("Full year non-capital purchases (G11)", sum("g11")));
    push(moneyLine("Full year GST credits (1B)", sum("oneB")));
    push("BAS 1B credits the GST recorded on each expense, including vehicle expenses, at that expense's business-use percentage. That can differ from Potential GST credits above, which is how Money → BAS differs from Money → Tax.");
    pack.bas.forEach((q) => {
      push(`### ${q.label} ${q.rangeLabel}`);
      push(`Due: ${auDate(q.due) || q.due}`);
      push(moneyLine("Total sales (G1)", q.g1));
      push(moneyLine("GST-free sales (G3)", q.g3));
      push(moneyLine("GST on sales (1A)", q.oneA));
      push(moneyLine("Non-capital purchases (G11)", q.g11));
      push(moneyLine("GST credits (1B)", q.oneB));
      if (q.net > 0) push(moneyLine("GST refund (1B minus 1A)", q.net));
      else if (q.net < 0) push(moneyLine("GST payable (1A minus 1B)", Math.abs(q.net)));
      else push("Net GST: $0.00");
    });
    push("These are a reference from SupportFlow records. They are not lodged figures.");
  }
  push("");
  push("## Left out on purpose");
  push("Participant and client names.");
  push("NDIS numbers.");
  push("Notes, invoice notes, and expense descriptions.");
  push("Incident records.");
  push("Addresses and contact details.");
  push("Plan manager and payer names.");
  push("Support descriptions, item codes, and disability information.");
  push("Who a trip was for, odometer readings, and travel time.");
  push("Bank account details.");
  push("The worker's phone number and email are not on this pack. Business name, trading name, and ABN are.");
  return lines;
}

return { buildAccountantPack, accountantPackText, accountantPackFilename, accountantPackYears, financialYearPeriod };
})();

const buildAccountantPack = acctPack.buildAccountantPack;
const accountantPackText = acctPack.accountantPackText;
const accountantPackFilename = acctPack.accountantPackFilename;
const accountantPackYears = acctPack.accountantPackYears;
const financialYearPeriod = acctPack.financialYearPeriod;
/* @@ACCOUNTANT_PACK_END */

// Prints accountantPackText lines only, plus the fixed footer and a page number.
// Do not pass records into this function.
function drawAccountantPack(doc, lines) {
  const L = 16, R = 194, W = R - L;
  const INK = [20, 21, 15], BRASS = [140, 96, 32], BODY = [40, 42, 36];
  let y = 18;
  const nextPage = () => { doc.addPage(); y = 18; };
  lines.forEach((raw) => {
    const line = String(raw);
    if (line === "") { y += 2.2; return; }
    let size = 9.5, font = "normal", color = BODY, gap = 4.3, before = 0, text = line;
    if (line.startsWith("# ")) { size = 16; font = "bold"; color = INK; text = line.slice(2); gap = 7; }
    else if (line.startsWith("## ")) { size = 12; font = "bold"; color = BRASS; text = line.slice(3); gap = 5.5; before = 2.4; }
    else if (line.startsWith("### ")) { size = 10.5; font = "bold"; color = INK; text = line.slice(4); gap = 5; before = 1.2; }
    doc.setFont("helvetica", font).setFontSize(size);
    const wrapped = doc.splitTextToSize(text, W);
    const h = wrapped.length * gap;
    if (y + before + h > 280) nextPage();
    else y += before;
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(wrapped, L, y);
    y += h;
  });
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120, 116, 108);
    doc.text(ACCOUNTANT_PACK_FOOTER, L, 288);
    doc.text(`${i} / ${pages}`, R, 288, { align: "right" });
  }
}

async function makeAccountantPackPDF(data, fy, mode, printWindow) {
  const pack = buildAccountantPack(data, fy, {
    asOf: today(),
    carRateDefault: CAR.rate,
    carCap: CAR.cap,
    carYear: CAR.year,
    gstThreshold: GST_THRESHOLD,
  });
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title: `Accountant pack ${pack.fyLabel}`, subject: "SupportFlow accountant pack" });
  drawAccountantPack(doc, accountantPackText(pack));
  const filename = accountantPackFilename(fy);
  if (mode === "print" && printWindow && !printWindow.closed) {
    const url = URL.createObjectURL(doc.output("blob"));
    printWindow.location = url;
    setTimeout(() => {
      try { if (!printWindow.closed) { printWindow.focus(); printWindow.print(); } } catch (e) { /* the pack tab is open if the dialog did not */ }
    }, 700);
    return "print";
  }
  doc.save(filename);
  return mode === "print" ? "popup" : "save";
}

async function makeInvoicePDF(inv, profile, r, asFile = false) {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  const L = 20, R = 190, W = R - L;
  const long = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) : "—";
  // The app's own brass/ink palette, matched exactly to the on-screen theme
  // tokens rather than approximated, so the printed document and the app
  // itself never look like two different products.
  const BRASS = [200, 145, 58], INK = [20, 21, 15], TX2 = [90, 92, 86], TX3 = [140, 140, 132], LINE = [225, 222, 214], SOFT = [250, 247, 240];
  let y = 26;

  // ---- masthead ----
  doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(...INK);
  doc.text(profile.name || "Independent support worker", L, y);
  doc.setFont("helvetica", "bold").setFontSize(21).setTextColor(...BRASS);
  doc.text(profile.gstRegistered ? "TAX INVOICE" : "INVOICE", R, y, { align: "right" });

  if (profile.tradingName && profile.tradingName.trim()) {
    y += 4.6;
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...TX2);
    doc.text(`Trading as ${profile.tradingName.trim()}`, L, y);
  }

  y += 6.5;
  doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...BRASS);
  doc.text(`ABN ${profile.abn || "—"}`, L, y);
  if (profile.registeredProvider && profile.registrationNumber) {
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...INK);
    doc.text(`NDIS provider registration no. ${profile.registrationNumber}`, L, y + 4.6);
    doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...BRASS);
  }

  doc.setFillColor(...SOFT).setDrawColor(...BRASS).setLineWidth(0.35);
  doc.roundedRect(R - 46, y - 5.7, 46, 8.5, 1.4, 1.4, "FD");
  doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK);
  doc.text(`INV-${inv.number}`, R - 23, y, { align: "center" });

  y += 7;
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...TX2);
  [profile.phone, profile.email].filter(Boolean).forEach((t) => { doc.text(t, L, y); y += 4.6; });

  y = Math.max(y, 44) + 4;
  doc.setDrawColor(...BRASS).setLineWidth(0.6).line(L, y, R, y);
  y += 11;

  // ---- bill to (left) / invoice details (right) ----
  const infoX = L + 96;
  const topY = y;
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...BRASS);
  doc.text("BILL TO", L, y);
  y += 5.5;
  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...INK);
  doc.text(r.client || r.billToName || "—", L, y);
  y += 5.5;
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...TX2);
  // Who the invoice is naming (the participant) and who actually pays it
  // are genuinely two different facts, real for plan-managed participants,
  // so both are shown rather than only whichever name happened to end up
  // as the payer.
  const billLines = [
    r.selfManaged ? "Self-managed" : (r.mgr ? `Plan managed by ${r.mgr.name}` : ""),
    r.billToAddress, r.billToEmail,
  ].filter(Boolean);
  billLines.forEach((t) => { doc.text(t, L, y); y += 4.6; });

  // The date(s) a support was actually delivered, a genuine NDIS invoice
  // requirement distinct from the invoice's own issue date. Collected once
  // here for the Service Period summary, and again per line below since a
  // single invoice can genuinely span more than one visit.
  const allDates = [...new Set(inv.lines.flatMap((l) => l.dates || []))].sort();
  const period = allDates.length
    ? (allDates.length === 1 ? long(allDates[0]) : `${long(allDates[0])} – ${long(allDates[allDates.length - 1])}`)
    : long(inv.date);

  let iy = topY;
  const infoRow = (label, value) => {
    doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...BRASS);
    doc.text(label, infoX, iy);
    iy += 4.6;
    doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK);
    doc.text(value || "—", infoX, iy);
    iy += 7.4;
  };
  infoRow("DATE ISSUED", long(inv.date));
  infoRow("SERVICE PERIOD", period);
  infoRow("NDIS PARTICIPANT", r.client);
  infoRow("NDIS NUMBER", r.participantNo);

  y = Math.max(y, iy) + 8;

  // ---- table ----
  const cD = L, cDesc = L + 32, cItem = L + 88, cQty = L + 132, cRate = L + 154, cAmt = R;
  doc.setFillColor(...SOFT).rect(L, y - 5.5, W, 9, "F");
  doc.setFont("helvetica", "bold").setFontSize(7.5).setTextColor(...BRASS);
  doc.text("DATE", cD + 1, y);
  doc.text("DESCRIPTION", cDesc, y);
  doc.text("NDIS ITEM", cItem, y);
  doc.text("HOURS / QTY", cQty, y, { align: "right" });
  doc.text("RATE", cRate, y, { align: "right" });
  doc.text("AMOUNT", cAmt, y, { align: "right" });
  y += 8;

  const lineDates = (l) => {
    if (l.dates && l.dates.length) {
      if (l.dates.length === 1) return [long(l.dates[0])];
      return [`${long(l.dates[0])} –`, long(l.dates[l.dates.length - 1])];
    }
    return [long(inv.date)];
  };

  inv.lines.forEach((l, i) => {
    if (y > 240) { doc.addPage(); y = 26; }
    // Rows with a group (an NDIS item like "Self-Care") print two lines --
    // the group name, then the fuller description underneath. A row
    // without one only ever prints one line. Using the same fixed height
    // for both meant every two-line row's second line ran straight into
    // the next row's shading and text.
    const group = itemGroup(l.code);
    const rowTop = y - 5.5, rowH = group ? 18.5 : 14.5;
    if (i % 2 === 0) doc.setFillColor(250, 249, 246).rect(L, rowTop, W, rowH, "F");

    const amt = Number(l.qty || 0) * Number(l.rate || 0);

    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...TX2);
    doc.text(lineDates(l), cD + 1, y);

    if (group) {
      doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK);
      doc.text(group, cDesc, y);
      doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(...TX2);
      doc.text(doc.splitTextToSize(l.desc || "", 52)[0] || "", cDesc, y + 4.4);
    } else {
      doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK);
      doc.text(doc.splitTextToSize(l.desc || "", 52)[0] || "", cDesc, y);
    }

    doc.setFont("courier", "normal").setFontSize(7.5).setTextColor(...TX2);
    doc.text(doc.splitTextToSize(l.code || "", 32), cItem, y);

    doc.setFont("helvetica", "normal").setFontSize(9.5).setTextColor(...INK);
    doc.text(`${l.qty || 0}`, cQty, y, { align: "right" });
    doc.text(money(l.rate), cRate, y, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(money(amt), cAmt, y, { align: "right" });

    y = rowTop + rowH;
  });

  doc.setDrawColor(...LINE).setLineWidth(0.3).line(L, y, R, y);
  y += 10;

  // ---- support notes + payment (left) / totals (right) ----
  const leftW = 82, rightX = L + leftW + 8, rightW = W - leftW - 8, blockTop = y;
  let ly = y;

  if ((inv.notes || "").trim()) {
    doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...BRASS);
    doc.text("SUPPORT NOTES", L, ly);
    ly += 5;
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...TX2);
    const noteLines = doc.splitTextToSize(inv.notes.trim(), leftW);
    doc.text(noteLines, L, ly);
    ly += noteLines.length * 4.4 + 6;
  }

  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...BRASS);
  doc.text("PAYMENT DETAILS", L, ly);
  ly += 5;
  doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK);
  doc.text(profile.bankName || "—", L, ly);
  ly += 4.8;
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...TX2);
  doc.text(`BSB ${profile.bsb || "—"}   Account ${profile.account || "—"}`, L, ly);
  ly += 4.8;
  doc.text(`Reference: INV${inv.number}`, L, ly);
  ly += 4.8;

  const subtotal = invTotal(inv);
  const boxH = 40;
  doc.setFillColor(...SOFT).rect(rightX, blockTop - 5, rightW, boxH, "F");
  let ty2 = blockTop + 2;
  doc.setFont("helvetica", "normal").setFontSize(9.5).setTextColor(...TX2);
  doc.text("Subtotal", rightX + 5, ty2);
  doc.setTextColor(...INK).text(money(subtotal), rightX + rightW - 5, ty2, { align: "right" });
  ty2 += 7;
  doc.setTextColor(...TX2).text("GST (0%)", rightX + 5, ty2);
  doc.setTextColor(...INK).text("$0.00", rightX + rightW - 5, ty2, { align: "right" });
  ty2 += 5;
  doc.setDrawColor(...LINE).setLineWidth(0.3).line(rightX + 5, ty2, rightX + rightW - 5, ty2);
  ty2 += 8;
  doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...INK);
  doc.text("TOTAL DUE", rightX + 5, ty2);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...TX2);
  doc.text(inv.due ? `Due ${long(inv.due)}` : "", rightX + 5, ty2 + 4.5);
  doc.setFont("helvetica", "bold").setFontSize(18).setTextColor(...BRASS);
  doc.text(money(subtotal), rightX + rightW - 5, ty2 + 3, { align: "right" });

  y = Math.max(ly, blockTop - 5 + boxH) + 10;

  // A long invoice can genuinely push this far down the page, in which
  // case the footer belongs on a fresh page rather than crowding or
  // overlapping the totals box above it.
  if (y > 230) { doc.addPage(); }

  // ---- footer ----
  doc.setDrawColor(...BRASS).setLineWidth(0.5).line(L, 262, R, 262);

  doc.setFont("helvetica", "bold").setFontSize(9.5).setTextColor(...BRASS);
  doc.text("Thank you for your prompt payment.", L, 269);
  doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...TX2);
  doc.text(doc.splitTextToSize("If you have any questions about this invoice, please get in touch.", 95), L, 274);

  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...TX2);
  doc.text(profile.gstRegistered
    ? "GST $0.00, GST-free NDIS supports under s38-38 of the GST Act."
    : "No GST has been charged. Supplier is not registered for GST.", L, 283);

  // Small brand mark, deliberately subtle, matching the app's own icon
  // treatment (a brass square with a white S) rather than inventing a new
  // logo style just for print.
  doc.setFillColor(...BRASS);
  doc.roundedRect(88, 286.6, 4, 4, 1, 1, "F");
  doc.setFont("helvetica", "bold").setFontSize(6.5).setTextColor(255, 255, 255);
  doc.text("S", 90, 289.4, { align: "center" });
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...TX2);
  doc.text("Created with SupportFlow™", 94, 289.2);
  doc.setTextColor(...BRASS);
  doc.text("www.supportflow.work", R, 289.2, { align: "right" });

  const safe = (r.client || "invoice").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const filename = `invoice-${inv.number}-${safe}.pdf`;

  // Download and Share must be the same PDF, so the document is built once
  // here and only the final step differs. Passing asFile returns it instead
  // of saving, rather than duplicating any of the drawing code above.
  if (asFile) {
    const blob = doc.output("blob");
    return new File([blob], filename, { type: "application/pdf" });
  }
  doc.save(filename);
}

function invoiceText(inv, profile, r) {
  const lines = inv.lines.map((l) => {
    const amt = Number(l.qty || 0) * Number(l.rate || 0);
    return `  ${l.desc}\n    ${l.code}\n    ${l.qty || 0} ${l.unit} @ ${money(l.rate)}   ${money(amt)}`;
  }).join("\n\n");

  return [
    `INVOICE #${inv.number}`,
    ``,
    `From:     ${profile.name || "—"}`,
    `ABN:      ${profile.abn || "—"}`,
    profile.phone ? `Phone:    ${profile.phone}` : "",
    profile.email ? `Email:    ${profile.email}` : "",
    ``,
    `To:       ${r.billToName || "—"}`,
    !r.selfManaged && r.client ? `For:      ${r.client}` : "",
    r.participantNo ? `NDIS no:  ${r.participantNo}` : "",
    ``,
    `Issued:   ${inv.date ? new Date(inv.date + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) : "—"}`,
    inv.due ? `Due:      ${new Date(inv.due + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}` : "",
    ``,
    `SUPPORTS DELIVERED`,
    ``,
    lines,
    ``,
    `TOTAL DUE:  ${money(invTotal(inv))}`,
    profile.gstRegistered
      ? `GST:        $0.00, GST-free NDIS supports (s38-38 GST Act)`
      : `No GST has been charged. Supplier is not registered for GST.`,
    ``,
    `PAYMENT`,
    `  ${profile.bankName || ""}`.trimEnd(),
    `  BSB ${profile.bsb || "—"}   Account ${profile.account || "—"}`,
    `  Reference: INV${inv.number}`,
    ``,
    `Thank you.`,
  ].filter((x) => x !== "").join("\n");
}

function composeURL(kind, to, subject, body) {
  const s = encodeURIComponent(subject);
  const b = encodeURIComponent(body);
  const t = encodeURIComponent(to || "");
  if (kind === "gmail") return `https://mail.google.com/mail/?view=cm&fs=1&to=${t}&su=${s}&body=${b}`;
  if (kind === "outlook") return `https://outlook.office.com/mail/deeplink/compose?to=${t}&subject=${s}&body=${b}`;
  return `mailto:${t}?subject=${s}&body=${b}`;
}

const BLANK = {
  // gstLookupConflict holds the outcome the one time an ABN/GST lookup
  // genuinely runs: null while nothing has ever been checked, or
  // { looked_up: "yes"|"no", checkedAt } when a lookup result disagreed
  // with the status already saved. The stored gstRegistered value is never
  // overwritten by a lookup automatically, per the rule that a conflict
  // gets surfaced for the person to confirm, not silently applied.
  profile: { name: "", abn: "", email: "", phone: "", bankName: "", bsb: "", account: "", nextInv: 1, gstLookupConflict: null,
    // Reminders default to on, daily, for a brand-new install, since the
    // real risk with local-only data is someone never backing up at all
    // and finding out only once it's too late. Existing installs are never
    // touched by this, it only shapes what a fresh profile starts with.
    backupEvery: "daily", backupAt: "18:00" },
  participants: [], managers: [], shifts: [], claimCache: {}, onboarded: false, clients: [], invoices: [], expenses: [], trips: [], notes: [], incidents: [], priorTotals: null,
  chaseEvents: [], trackerSettings: null,
};
// Three simple stroked-line icons, matching the weight of the app's own
// mark rather than pulling in an icon package this file has no bundler to
// install. Icons only ever appear beside their own NAV label, id kept
// separate from label so existing routes/keys never change.
const NAV_ICONS = {
  home: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 11 9-8 9 8"/><path d="M5 10v11h14V10"/><path d="M9 21v-7h6v7"/>
    </svg>
  ),
  workhub: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>
    </svg>
  ),
  moneyhub: <span className="mobnav-dollar" aria-hidden="true">$</span>,
  participantshub: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 6.2a3 3 0 0 1 0 5.8"/><path d="M21 20c0-2.8-1.8-5.1-4.3-5.8"/>
    </svg>
  ),
};
const NAV = [["home", "Home"], ["workhub", "Work"], ["moneyhub", "Money"], ["participantshub", "People"]];

function ShortcutIcon({ type, tone }) {
  const paths = {
    shift: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></>,
    travel: <><path d="M5 16l1.4-4.3A2 2 0 0 1 8.3 10h7.4a2 2 0 0 1 1.9 1.7L19 16"/><path d="M4 16h16v3a1 1 0 0 1-1 1h-1M4 16v3a1 1 0 0 0 1 1h1"/><circle cx="7" cy="17" r="1.5"/><circle cx="17" cy="17" r="1.5"/><path d="M8 10l1.5-4h5L16 10"/></>,
    notes: <><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></>,
    incident: <><path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/></>,
    invoice: <><path d="M12 2v20"/><path d="M17 5.5H9.5a3.5 3.5 0 0 0 0 7H14a3.5 3.5 0 0 1 0 7H6"/></>,
    expense: <><path d="M6 2l2 2 2-2 2 2 2-2 2 2 2-2v20l-2-2-2 2-2-2-2 2-2-2-2 2Z"/><path d="M8 9h8M8 13h8M8 17h5"/></>,
    income: <><path d="M3 3v18h18"/><path d="m7 16 4-4 3 3 5-7"/></>,
    tax: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
    claim: <><path d="M12 3a9 9 0 1 0 9 9h-9Z"/><path d="M12 3v9h9"/></>,
    people: <><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16.5 3.1a4 4 0 0 1 0 7.8"/></>,
    personAdd: <><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2"/><path d="M19 8v6M16 11h6"/></>,
    document: <><path d="M6 2h9l5 5v15H6Z"/><path d="M14 2v6h6M9 13h6M9 17h6"/></>,
    agreement: <><path d="M5 3h14v18H5Z"/><path d="M8 7h8M8 11h8M8 15h5"/></>,
  };
  return <span className={`shorticon ${tone || "yellow"}`}><svg viewBox="0 0 24 24" aria-hidden="true">{paths[type]}</svg></span>;
}

function ShortcutCard({ icon, tone, title, sub, onClick, wide, badge, noIcon, locked }) {
  return <button className={`shortcard${wide ? " wide" : ""}`} onClick={onClick} style={badge || locked ? { position: "relative" } : undefined}>
    {noIcon ? null : <ShortcutIcon type={icon} tone={tone}/>}<b>{title}{locked ? " \u{1F512}" : ""}</b><small>{locked ? "Part of Full" : sub}</small><span className="shortchev">›</span>
    {badge ? <span className="pill overdue lower" style={{ position: "absolute", top: 10, right: 10 }}>{badge}</span> : null}
  </button>;
}

function SectionReturnHeader({ section, title, onBack }) {
  return <div className="pinhead featurepin">
    <div className="disp featuretitle">{title}</div>
    <button className="sectionback" onClick={onBack} aria-label={`Back to ${section} shortcuts`} style={{ marginLeft: "auto" }}>
      <span className="arr" aria-hidden="true">←</span><span>Back</span>
    </button>
  </div>;
}



/* ---------------- app lock ---------------- */
// A screen lock, not encryption. It keeps someone who picks up an unlocked
// phone from reading participant details. The data underneath is still plain
// browser storage — the backup passphrase is what actually encrypts anything.
const LOCK_KEY = "ndis:lock";
const LOCK_IDLE_MS = 10 * 60 * 1000;  // re-lock after this long in the background
const LOCK_HIDDEN_AT_KEY = "ndis:lockHiddenAt";

// Whether the app should show the lock screen right now. Checked both on
// first mount and whenever the tab becomes visible again, using a
// timestamp in localStorage rather than an in-memory ref -- a ref resets
// to nothing the moment the page actually reloads, which on mobile happens
// often just from backgrounding for a while (the OS reclaims the tab). An
// in-memory-only timer would then lock instantly on the next open no
// matter how long it had actually been, which is the bug this avoids.
function shouldLockNow() {
  if (!readLock()) return false;
  let hiddenAt = null;
  try { hiddenAt = Number(localStorage.getItem(LOCK_HIDDEN_AT_KEY)) || null; } catch (e) { }
  if (!hiddenAt) return false; // never recorded as backgrounded -- e.g. just set the PIN
  return Date.now() - hiddenAt > LOCK_IDLE_MS;
}

// PIN is hashed before storage, with a random salt, so the stored value can't
// be read back off the device as a number to type in.
async function hashPin(pin, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 120000, hash: "SHA-256" }, key, 256);
  return bytesToB64(bits);
}

function readLock() {
  try { return JSON.parse(localStorage.getItem(LOCK_KEY) || "null"); } catch (e) { return null; }
}
function writeLock(v) {
  try { v ? localStorage.setItem(LOCK_KEY, JSON.stringify(v)) : localStorage.removeItem(LOCK_KEY); } catch (e) { }
}

// Biometrics via WebAuthn. Support is uneven across browsers, so this is only
// ever offered as a shortcut — the PIN always works as a fallback.
async function biometricsAvailable() {
  try {
    if (!window.PublicKeyCredential) return false;
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch (e) { return false; }
}

async function enrolBiometric() {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "SupportFlow™" },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "supportflow", displayName: "SupportFlow" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
      timeout: 60000,
    },
  });
  return bytesToB64(cred.rawId);
}

async function verifyBiometric(idB64) {
  const raw = Uint8Array.from(atob(idB64), (c) => c.charCodeAt(0));
  await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: "public-key", id: raw }],
      userVerification: "required",
      timeout: 60000,
    },
  });
  return true;
}


/* ---------------- member device: PIN first, Google never ---------------- */
// A device that already holds a licence session/lease is a MEMBER device.
// There, unlock is PIN or fingerprint only and licence checks run silently in
// the background. Google sign-in is only for (1) linking a new purchase and
// (2) finding an existing licence on a NEW device (both via /app?buy=1).
const MEMBER_FLAG = "ndis:memberDevice";
const ASK_PIN_FLAG = "ndis:askPin";
function isMemberDevice() { try { return localStorage.getItem(MEMBER_FLAG) === "1"; } catch (e) { return false; } }
function PinSetupPrompt({ onDone }) {
  return <div role="dialog" aria-modal="true" aria-label="Set a PIN" style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(10,11,8,.72)", display: "grid", placeItems: "center", padding: 16 }}>
    <div className="panel" style={{ maxWidth: 440, width: "100%", maxHeight: "90vh", overflow: "auto" }}>
      <div className="disp" style={{ fontSize: 20, marginBottom: 6 }}>Licence linked to this device</div>
      <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 12 }}>Set a PIN (or fingerprint) to open SupportFlow from now on. You won't need to sign in with Google again on this device.</div>
      <LockPanel onChange={(c) => { if (c) onDone(); }} />
      <button className="btn ghost tiny" style={{ marginTop: 10 }} onClick={onDone}>Later</button>
    </div>
  </div>;
}

/* ---------------- new-user offer banner + upgrade reminder ---------------- */
// One slot only: while the free offer is active the offer banner shows; the
// upgrade reminder only appears once the offer has ended/used up, at most once
// per session and then not again for 3 days after "Remind me later".
// Never shown to paid users (device licence or lifetime).
const REMIND_KEY = "ndis:upgradeRemindAt";
const BUY_URL = "/app?buy=1";
function wantsLicenceFlow() { try { const b = new URLSearchParams(location.search).get("buy"); return b === "1" || b === "upgrade"; } catch (e) { return false; } }
function wantsBuyChooser() { try { return new URLSearchParams(location.search).get("buy") === "1"; } catch (e) { return false; } }
function wantsUpgradeChooser() { try { return new URLSearchParams(location.search).get("buy") === "upgrade"; } catch (e) { return false; } }
// /app?buy=upgrade (Basic card "Upgrade" button, opens in a new tab): after
// Google sign-in / licence restore, pick an upgrade and go to Stripe Checkout.
function UpgradeChooser({ licence, theme }) {
  const [open, setOpen] = useState(() => wantsUpgradeChooser() || wantsBuyChooser());
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState("");
  const [premiumQuote, setPremiumQuote] = useState(() => premiumQuoteFrom(null));
  useEffect(() => {
    let gone = false;
    fetch(TRACKER_API + "?action=config", { cache: "no-store" }).then((r) => r.json()).then((d) => { if (!gone) setPremiumQuote(premiumQuoteFrom(d)); }).catch(() => {});
    return () => { gone = true; };
  }, []);
  if (!open) return null;
  const close = () => {
    try { const sp = new URLSearchParams(location.search); sp.delete("buy"); history.replaceState(null, "", location.pathname + (sp.toString() ? "?" + sp : "") + location.hash); } catch (e) { }
    setOpen(false);
  };
  const plan = licence.info?.plan;
  const signedIn = !!licence.account;
  const isBuy = wantsBuyChooser();
  const buyBasicNow = async () => {
    setBusy("one"); setErr("");
    const r = await licence.checkout("one");
    if (r?.error) { setErr(r.error); setBusy(null); }
  };
  const addDevice = async () => {
    setBusy("upgrade"); setErr("");
    const r = await licence.checkout("upgrade");
    if (r?.error) { setErr(r.error); setBusy(null); }
  };
  const buyTrackerProduct = async (product, busyKey) => {
    setBusy(busyKey); setErr("");
    try {
      const session = await licGet("session");
      const deviceId = await licenceDeviceId();
      const r = await fetch(TRACKER_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checkout", product, session: session?.token, deviceId }) });
      const d = await r.json().catch(() => ({}));
      if (d.url) { location.href = d.url; return; }
      setErr(d.error || "Couldn't start checkout.");
    } catch (e) { setErr("You're offline. Connect and try again."); }
    setBusy(null);
  };
  const buyPremium = () => buyTrackerProduct("tracker_full", "premium");
  const buyTracker = () => buyTrackerProduct("tracker", "tracker");
  return <div role="dialog" aria-modal="true" aria-label="Upgrade" style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(10,11,8,.72)", display: "grid", placeItems: "center", padding: 16 }}>
    <div className="sl" data-theme={theme || "dark"} style={{ maxWidth: 440, width: "100%", maxHeight: "90vh", overflow: "auto", background: "transparent", borderRadius: 14, minHeight: 0, alignSelf: "center" }}>
    <div className="panel">
      <div className="disp" style={{ fontSize: 20, marginBottom: 6 }}>{isBuy && !plan ? "Buy SupportFlow" : "Add to your licence"}</div>
      <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 14 }}>Choose the option you want. You'll pay securely on Stripe Checkout.</div>
      {!signedIn ? <>
        <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 12 }}>{isBuy ? "Sign in with Google first. Your licence is linked to your Google account, so you can restore it on any phone later." : "Sign in with the Google account you bought with first."}</div>
        <LicenceGoogleButton clientId={licence.clientId} onCredential={(c) => licence.signIn(c)} />
      </> : !plan ? <>
        <UpgradeOffer onUnlock={buyPremium} busy={busy === "premium"} err={err} />
      </> : <>
        <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 10 }}>
          This Google account already has Full. That includes two devices and overdue payment reminders.
        </div>
      </>}
      {err && <div style={{ fontSize: 12.5, color: "var(--warn)", marginBottom: 10 }}>{err}</div>}
      <button className="btn ghost tiny" onClick={close}>Not now</button>
    </div>
    </div>
  </div>;
}
function OfferOrUpgradeBanner({ paid, known }) {
  const [hidden, setHidden] = useState(() => { try { return sessionStorage.getItem("ndis:bannerHidden") === "1"; } catch (e) { return false; } });
  if (paid || hidden || !known) return null;
  const hide = () => {
    try { sessionStorage.setItem("ndis:bannerHidden", "1"); } catch (e) { }
    setHidden(true);
  };
  const box = { position: "fixed", left: 12, right: 12, bottom: "calc(76px + env(safe-area-inset-bottom))", zIndex: 60, maxWidth: 560, margin: "0 auto",
    display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 14, background: "#1C1E17", color: "#EDE6D6",
    border: "1px solid rgba(224,168,63,.45)", boxShadow: "0 10px 30px rgba(0,0,0,.35)", fontSize: 13.5, lineHeight: 1.45 };
  const btn = { background: "none", border: 0, color: "#C9C2B0", fontSize: 12.5, cursor: "pointer", padding: 6, whiteSpace: "nowrap" };
  return <div role="status" style={box}>
    <div style={{ flex: 1 }}><b style={{ color: "#E8C171" }}>Free version</b><br />
      After the first month: 1 participant, 1 plan manager, and 4 invoices a month.</div>
    <button className="btn" style={{ whiteSpace: "nowrap", minHeight: 44 }} onClick={() => { location.href = BUY_URL; }}>Unlock everything for A$99</button>
    <button style={btn} onClick={() => { location.href = BUY_URL; }}>Already a member?</button>
    <button style={btn} onClick={hide} aria-label="Hide free offer banner">Hide</button>
  </div>;
}

/* ---------------- restore link (opened from the confirmation email) ---------------- */
function RestoreLinkHandler() {
  const [state, setState] = useState(() => {
    try { return /sf_restore=/.test(location.hash || "") ? "working" : "idle"; } catch (e) { return "idle"; }
  });
  const [err, setErr] = useState("");
  useEffect(() => {
    if (state !== "working") return;
    const m = (location.hash || "").match(/sf_restore=([^&]+)/);
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { }
    if (!m) { setState("idle"); return; }
    fetch("/.netlify/functions/restore-purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: decodeURIComponent(m[1]) }),
    })
      .then((r) => r.json().then((data) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        if (ok && data && data.deviceRef) {
          try { localStorage.setItem("ndis:deviceRef", data.deviceRef); } catch (e) { }
          setState("done");
          setTimeout(() => window.location.reload(), 1200);
          return;
        }
        throw new Error((data && data.error) || "That link didn't work. Ask for a new one.");
      })
      .catch((e) => { setErr(e.message || "Something went wrong."); setState("failed"); });
  }, []);
  if (state === "idle") return null;
  return <div role="dialog" aria-modal="true" aria-label="Restore licence" style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(0,0,0,.6)", display: "grid", placeItems: "center", padding: 16 }}>
    <div className="panel" style={{ maxWidth: 400, width: "100%", textAlign: "center", borderColor: "var(--brass)" }}>
      <div className="disp" style={{ fontSize: 20, marginBottom: 8 }}>Restore your licence</div>
      {state === "working" && <div style={{ fontSize: 13.5, color: "var(--tx-2)" }}>Checking your link\u2026</div>}
      {state === "done" && <div style={{ fontSize: 13.5, color: "var(--good, #3F7B57)" }}>Licence found. Reconnecting this device\u2026</div>}
      {state === "failed" && <>
        <div style={{ fontSize: 13.5, color: "var(--warn)", marginBottom: 12 }}>{err}</div>
        <button className="btn ghost tiny" onClick={() => setState("idle")}>Close</button>
      </>}
    </div>
  </div>;
}

/* ---------------- trial ended notice ---------------- */
function TrialEndedNotice({ onClose, startInRestore = false }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showRestore, setShowRestore] = useState(startInRestore);
  const [restoreEmail, setRestoreEmail] = useState("");
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreErr, setRestoreErr] = useState("");
  const [restoreDone, setRestoreDone] = useState(false);
  const [restoreSent, setRestoreSent] = useState("");
  const licence = React.useContext(LicenceContext);
  const [googleErr, setGoogleErr] = useState("");
  const [googleBusy, setGoogleBusy] = useState(false);
  const [premiumBusy, setPremiumBusy] = useState(false);
  const [premium, setPremium] = useState(() => premiumQuoteFrom(null));
  // Buying ties the licence to a Google account, so sign in with Google first when that is available.
  const needGoogle = !!licence?.clientId && !licence?.account;
  const googleBuy = async (credential) => {
    if (!licence?.signIn) return;
    setGoogleBusy(true); setGoogleErr("");
    const out = await licence.signIn(credential);
    setGoogleBusy(false);
    if (out?.error) { setGoogleErr(out.error); return; }
    if (out?.state === "active") { setRestoreDone(true); setTimeout(onClose, 900); }
  };
  const buyBasic = async () => {
    if (!licence?.account || !licence?.checkout) { subscribe("lifetime"); return; }
    setBusy(true); setErr("");
    const r = await licence.checkout("one");
    if (r?.error) { setErr(r.error); setBusy(false); }
  };
  useEffect(() => {
    let gone = false;
    fetch(TRACKER_API + "?action=config", { cache: "no-store" }).then((r) => r.json()).then((d) => { if (!gone) setPremium(premiumQuoteFrom(d)); }).catch(() => {});
    return () => { gone = true; };
  }, []);
  const buyPremium = async () => {
    setPremiumBusy(true); setErr("");
    try {
      const session = await licGet("session");
      const deviceId = await licenceDeviceId();
      const r = await fetch(TRACKER_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checkout", product: "tracker_full", session: session?.token, deviceId }) });
      const d = await r.json().catch(() => ({}));
      if (d.url) { location.href = d.url; return; }
      setErr(d.error || "Couldn't start checkout.");
    } catch (e) { setErr(e.message || "Couldn't start checkout."); }
    setPremiumBusy(false);
  };

  // Restore with the Google account the licence was bought with.
  const googleRestore = async (credential) => {
    if (!licence?.signIn) { setGoogleErr("Google sign-in isn't available right now. Use your checkout email instead."); return; }
    setGoogleBusy(true); setGoogleErr("");
    const out = await licence.signIn(credential);
    setGoogleBusy(false);
    if (out?.error) { setGoogleErr(out.error); return; }
    if (out?.state === "active") { setRestoreDone(true); setTimeout(onClose, 900); return; }
    if (out?.state === "disabled") { setGoogleErr("Google restore isn't switched on yet. Use your checkout email instead."); return; }
    setGoogleErr("No licence found for that Google account. Try the email you used at checkout.");
  };

  const subscribe = (plan) => {
    setBusy(true); setErr("");
    let ref;
    try { ref = localStorage.getItem("ndis:deviceRef"); } catch (e) { }
    if (!ref) {
      ref = (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)));
      try { localStorage.setItem("ndis:deviceRef", ref); } catch (e) { }
    }
    fetch("/.netlify/functions/create-checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ plan, clientReferenceId: ref }),
    })
      .then((r) => r.json().then((data) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        if (ok && data && data.url) { window.location.href = data.url; return; }
        throw new Error((data && data.error) || "Couldn't start checkout.");
      })
      .catch((e) => { setErr(e.message || "Something went wrong."); setBusy(false); });
  };

  // Reconnects this device to a licence that already exists, rather
  // than letting someone accidentally pay again after reinstalling or switching phones. Adopts the original device's
  // id locally, then reloads so the normal status check picks it straight
  // up -- no separate code path needed for "how does the app now know".
  const restore = () => {
    const email = restoreEmail.trim();
    if (!email) { setRestoreErr("Enter the email you used at checkout."); return; }
    setRestoreBusy(true); setRestoreErr("");
    fetch("/.netlify/functions/restore-purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
      .then((r) => r.json().then((data) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        if (ok && data && data.sent) { setRestoreSent(email); setRestoreBusy(false); return; }
        throw new Error((data && data.error) || "Couldn't send the link. Try again.");
      })
      .catch((e) => { setRestoreErr(e.message || "Something went wrong."); setRestoreBusy(false); });
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,.55)",
                  display: "flex", alignItems: "flex-end", justifyContent: "center" }}
      onClick={onClose}>
      <div className="panel" style={{ maxWidth: 440, width: "100%", margin: 16,
        borderColor: "var(--brass)" }} onClick={(e) => e.stopPropagation()}>
        <div className="disp" style={{ fontSize: 20, marginBottom: 8 }}>{startInRestore ? "Restore your licence" : "Buy a licence"}</div>
        {startInRestore ? <>
          <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.7, marginBottom: 14 }}>
            Sign in the same way you bought SupportFlow and this device will pick up your licence.
          </div>
          {restoreDone ? null : <>
            <LicenceGoogleButton clientId={licence?.clientId || ""} onCredential={googleRestore} />
            {googleBusy && <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 8, textAlign: "center" }}>Checking your licence\u2026</div>}
            {googleErr && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 8, textAlign: "center" }}>{googleErr}</div>}
            <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "14px 0 4px", color: "var(--tx-3)", fontSize: 12 }}>
              <span style={{ flex: 1, borderTop: "1px solid var(--line)" }} />or<span style={{ flex: 1, borderTop: "1px solid var(--line)" }} />
            </div>
          </>}
        </> : <>
        {needGoogle ? <>
          <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.7, marginBottom: 14 }}>
            Your licence is tied to your Google account, so sign in with Google before you pay. It also lets you restore the licence on any phone later.
          </div>
          <LicenceGoogleButton clientId={licence.clientId} onCredential={googleBuy} />
          {googleBusy && <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 8, textAlign: "center" }}>Signing you in\u2026</div>}
          {googleErr && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 8, textAlign: "center" }}>{googleErr}</div>}
        </> : <LicencePlans busy={busy ? "one" : (premiumBusy ? "premium" : "")} onBuy={buyBasic} onPremium={buyPremium} premium={premium} />}
        {err && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 10 }}>{err}</div>}
        </>}

        {!showRestore ? (
          <button className="btn ghost tiny" style={{ marginBottom: 4 }} onClick={() => setShowRestore(true)}>
            Already have a licence on another device?
          </button>
        ) : restoreSent ? (
          <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 10, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
            <b>Check your email.</b> If {restoreSent} was used for a purchase, we've sent a link. Open it on this device within 15 minutes to restore your licence. Nothing arrived? Check spam, or <button className="btn ghost tiny" onClick={() => setRestoreSent("")}>try again</button>
          </div>
        ) : restoreDone ? (
          <div style={{ fontSize: 12.5, color: "var(--good, #3F7B57)", marginBottom: 10 }}>
            {restoreDone === "lifetime" ? "Lifetime licence found \u2014 reconnecting this device..." : "Found it, reconnecting this device..."}
          </div>
        ) : (
          <div style={{ marginTop: 4, marginBottom: 10, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
            <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 8 }}>
              {startInRestore ? "Restore with the email you used at checkout." : "Enter the email you used at checkout. This device will pick up your existing credits or Lifetime licence."}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input type="email" value={restoreEmail} onChange={(e) => setRestoreEmail(e.target.value)}
                placeholder="you@example.com" style={{ flex: 1 }}
                onKeyDown={(e) => { if (e.key === "Enter") restore(); }} />
              <button className="btn ghost tiny" onClick={restore} disabled={restoreBusy}>
                {restoreBusy ? "…" : "Restore"}
              </button>
            </div>
            {restoreErr && <div style={{ fontSize: 12, color: "var(--warn)", marginTop: 8 }}>{restoreErr}</div>}
          </div>
        )}

        <button className="btn ghost tiny" onClick={onClose}>Not now</button>
      </div>
    </div>
  );
}

function TrialEndingBanner({ daysLeft, onSubscribe }) {
  if (daysLeft === null || daysLeft > 7 || daysLeft < 0) return null;
  return (
    <div className="band">
      <div className="callout" style={{ borderColor: "var(--brass)" }}>
        <b>You are on the free version.</b>{" "}
        After the first month it keeps 1 participant, 1 plan manager, and 4 invoices a month.
        <div style={{ marginTop: 10 }}>
          <button className="btn tiny" onClick={onSubscribe}>Unlock everything for A$99</button>
        </div>
      </div>
    </div>
  );
}

function LockScreen({ onUnlock, onForgot }) {
  const cfg = readLock();
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [canBio, setCanBio] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);

  useEffect(() => {
    if (cfg && cfg.bioId) biometricsAvailable().then(setCanBio);
  }, []);

  const tryBio = async () => {
    setErr(""); setBusy(true);
    try { await verifyBiometric(cfg.bioId); onUnlock(); }
    catch (e) { setErr("Didn't recognise that. Use your PIN instead."); }
    finally { setBusy(false); }
  };

  // offer biometrics straight away, so it feels like a normal phone unlock
  useEffect(() => { if (canBio) tryBio(); }, [canBio]);

  const submit = async (value) => {
    setBusy(true); setErr("");
    try {
      const h = await hashPin(value, cfg.salt);
      if (h === cfg.hash) { onUnlock(); }
      else { setErr("Wrong PIN."); setPin(""); }
    } catch (e) { setErr("Something went wrong. Try again."); }
    finally { setBusy(false); }
  };

  const press = (d) => {
    if (busy) return;
    const next = (pin + d).slice(0, cfg.len);
    setPin(next); setErr("");
    if (next.length === cfg.len) submit(next);
  };

  return (
    <div className="sl" data-theme="dark">
      <div className="lockwrap">
        <div className="lockmark">
          <svg viewBox="0 0 512 512" width="44" height="44" aria-hidden="true">
            <path d="M344 118C344 118 300 90 232 90C152 90 100 132 100 190C100 244 142 272 214 284L298 298C350 306 380 328 380 366C380 412 336 442 264 442C190 442 148 414 148 414"
              fill="none" stroke="#C8913A" strokeWidth="72" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="disp" style={{ fontSize: 21, marginBottom: 6 }}>SupportFlow</div>
        <div style={{ fontSize: 13, color: "var(--tx-3)", marginBottom: 26 }}>Enter your PIN to continue</div>

        <div className="pindots">
          {Array.from({ length: cfg.len }).map((_, i) => (
            <i key={i} data-on={i < pin.length ? 1 : 0} />
          ))}
        </div>
        {err && <div style={{ fontSize: 12.5, color: "var(--warn)", marginBottom: 14 }}>{err}</div>}

        <div className="pinpad">
          {[1,2,3,4,5,6,7,8,9].map((n) => (
            <button key={n} onClick={() => press(String(n))}>{n}</button>
          ))}
          <button className="ghost" onClick={() => canBio && tryBio()} disabled={!canBio}>
            {canBio ? "☉" : ""}
          </button>
          <button onClick={() => press("0")}>0</button>
          <button className="ghost" onClick={() => setPin(pin.slice(0, -1))}>⌫</button>
        </div>

        {!confirmWipe ? (
          <button className="btn ghost tiny" style={{ marginTop: 22 }} onClick={() => setConfirmWipe(true)}>
            Forgotten your PIN?
          </button>
        ) : (
          <div className="callout" style={{ marginTop: 22, borderColor: "var(--req)", textAlign: "left" }}>
            <b>There's no way to recover it.</b> Nothing was sent to a server that could check who you
            are, so the only way back in is to clear this device and restore from a backup file.
            <div style={{ marginTop: 11, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn tiny" style={{ background: "var(--req)", borderColor: "var(--req)", color: "#fff" }}
                onClick={onForgot}>Clear and start again</button>
              <button className="btn ghost tiny" onClick={() => setConfirmWipe(false)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


function ThemeSunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" stroke="#C9A227" strokeWidth="1.7" />
      <path stroke="#C9A227" strokeWidth="1.7" strokeLinecap="round" d="M12 2.7v2.35M12 18.95v2.35M2.7 12h2.35M18.95 12h2.35M5.45 5.45l1.65 1.65M16.9 16.9l1.65 1.65M18.55 5.45l-1.65 1.65M7.1 16.9l-1.65 1.65" />
    </svg>
  );
}

function ThemeMoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path fill="#8EA0B4" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function HomeDashboard({ data, m, go }) {
  const [hide, setHide] = useState(() => { try { return localStorage.getItem("sf_hide_nums") === "1"; } catch (_) { return false; } });
  const toggleHide = () => { const v = !hide; setHide(v); try { localStorage.setItem("sf_hide_nums", v ? "1" : "0"); } catch (_) {} };
  const mny = (n) => hide ? "$\u2022\u2022\u2022\u2022" : money0(n);
  const t = today();
  const month = t.slice(0, 7);
  const ptOf = (id) => data.participants.find((p) => p.id === id);
  const shiftValue = (sh) => {
    const pt = ptOf(sh.participantId);
    if (pt && pt.nonNdis) return shiftHours(sh) * (Number(pt.defaultRate) || 0);
    const c = classifyShift(sh);
    if (!c || !c.item) return 0;
    const rate = janCap((pt && pt.defaultCode === c.item.code && pt.defaultRate) ? Number(pt.defaultRate) : c.item.rate, c.item, data.profile, sh.date);
    return c.hours * rate;
  };
  const unbilled = data.shifts.filter((x) => isBillable(x) && !shiftInvoice(x, data.invoices));
  const unbilledTrips = data.trips.filter((x) => x.billable && x.participantId && !tripInvoice(x, data.invoices));
  const uninvoiced = unbilled.reduce((n, x) => n + shiftValue(x), 0) + unbilledTrips.reduce((n, x) => n + tripValue(x, data.participants, m.kmRate), 0);
  const uninvoicedHours = unbilled.reduce((n, x) => n + shiftHours(x), 0);
  const nowHM = (() => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); })();
  const nextShift = data.shifts
    .filter((x) => x.date && statusOf(x) !== "cancelled" && (x.date > t || (x.date === t && (x.end || x.start || "23:59") >= nowHM)))
    .sort((a, b) => (a.date + (a.start || "")).localeCompare(b.date + (b.start || "")))[0] || null;
  const nextPt = nextShift ? ptOf(nextShift.participantId) : null;
  const nextDay = nextShift ? (nextShift.date === t ? "Today" : new Date(nextShift.date + "T00:00:00").toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" })) : "";
  const waiting = data.invoices.filter(isAwaitingPayment);
  const owed = m.outstanding;
  const overdue = waiting.filter(isOverdue).length;
  const fy = fyOf(t);
  const invMonth = (i) => String(i.date || i.sentAt || "").slice(0, 7);
  const issued = data.invoices.filter((i) => i.status !== "draft" && invMonth(i) === month);
  const grossMonth = issued.reduce((n, i) => n + invTotal(i), 0);
  const monthPaid = issued.reduce((n, i) => n + invAmountPaid(i), 0);
  const fyIncome = m.income, fyExpenses = m.expenses; // same figures as the Money screen
  const monthShort = new Date().toLocaleDateString("en-AU", { month: "short" });
  const Tile = ({ label, value, sub, tone, onClick, neutral }) => (
    React.createElement(onClick ? "button" : "div", { className: "hdtile" + (neutral ? " neutral" : "") + (onClick ? "" : " static"), onClick: onClick || undefined },
      <div className="eyebrow">{label}</div>,
      <div className="disp num hdval" style={tone ? { color: tone } : null}>{value}</div>,
      <div className="hdsub">{sub}</div>
    )
  );
  return (
    <div style={{ marginBottom: 18, position: "relative" }}>
      <button className="hdeye" onClick={toggleHide} aria-label={hide ? "Show amounts" : "Hide amounts"} title={hide ? "Show amounts" : "Hide amounts"}>
        {hide ? (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18" /><path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6a15 15 0 0 1-3.2 3.7M6.3 7.8C4.4 9.2 3 11 2.5 12c1 1.5 4.5 6 9.5 6 1.5 0 2.8-.4 4-1" /><path d="M9.9 10A3 3 0 0 0 14 14.1" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 12C3.5 10.5 7 6 12 6s8.5 4.5 9.5 6c-1 1.5-4.5 6-9.5 6s-8.5-4.5-9.5-6z" /><circle cx="12" cy="12" r="3" /></svg>
        )}
      </button>
      <div className="hdhero static">
        <div className="eyebrow">Gross income · {fyLabel(fy)}</div>
        <div className="disp num" style={{ fontSize: 34, marginTop: 4, lineHeight: 1.05 }}>{mny(fyIncome)}</div>
        <div style={{ fontSize: 13, marginTop: 6, color: "var(--tx-3)" }}>Financial year to date</div>
      </div>
      <div className="hdgrid">
        <Tile label={`Gross income \u00b7 ${monthShort}`} value={mny(grossMonth)} sub={issued.length ? `${issued.length} invoice${issued.length === 1 ? "" : "s"} \u00b7 ${mny(monthPaid)} paid` : "No invoices yet"} />
        <Tile label="Next shift" value={nextShift ? nextDay : "None"} sub={nextShift ? `${nextShift.start || ""}${nextShift.end ? "\u2013" + nextShift.end : ""}${nextPt ? " \u00b7 " + nextPt.name : ""}` : "Nothing scheduled"} onClick={() => go("invoices", "shifts")} />
        <Tile neutral label="Uninvoiced work" value={mny(uninvoiced)} sub={uninvoiced > 0 ? `${unbilled.length} shift${unbilled.length === 1 ? "" : "s"}${unbilledTrips.length ? ` + ${unbilledTrips.length} trip${unbilledTrips.length === 1 ? "" : "s"}` : ""} \u00b7 ${uninvoicedHours.toFixed(1)}h` : "All caught up"} />
        <Tile label="Expenses this FY" value={mny(fyExpenses)} sub={`Costs · ${fyLabel(fy)}`} />
        <Tile neutral label="Outstanding" value={mny(owed)} sub={waiting.length ? `${waiting.length} invoice${waiting.length === 1 ? "" : "s"}${overdue ? ` \u00b7 ${overdue} overdue` : ""}` : "Nobody owes you"} tone={overdue ? "var(--warn)" : null} onClick={() => go("summary", "invoices", { invoiceFilter: "owing" })} />
        <Tile neutral label="Tax estimate" value={mny(m.setAside)} sub="Put aside this year" />
      </div>
    </div>
  );
}

// Anonymous feature-use counts: only how many records were added, never their content. Skips Do Not Track.
function trackUsage(prev, next) {
  if (!prev || !next || !prev.onboarded || navigator.doNotTrack === "1") return;
  const out = {};
  ["shifts", "invoices", "notes", "expenses", "trips", "incidents"].forEach((k) => {
    const d = (next[k] || []).length - (prev[k] || []).length;
    if (d > 0 && d <= 50) out[k] = d;
  });
  if (!Object.keys(out).length) return;
  const body = JSON.stringify(out), u = "/.netlify/functions/track-usage";
  try { if (!(navigator.sendBeacon && navigator.sendBeacon(u, new Blob([body], { type: "text/plain" })))) fetch(u, { method: "POST", body, keepalive: true, credentials: "omit" }).catch(() => {}); } catch (_) {}
}

function App() {
  // Device licensing. phase "off" (switch off) leaves everything as before.
  const licence = useLicence();
  const trackerAccess = useTrackerAccess();
  const [savedTheme, setTheme] = useState("system"); // "system" | "light" | "dark"
  const [sysLight, setSysLight] = useState(() => { try { return !!window.matchMedia?.("(prefers-color-scheme: light)").matches; } catch (e) { return false; } });
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: light)"); if (!mq) return;
    const on = (e) => setSysLight(e.matches);
    mq.addEventListener ? mq.addEventListener("change", on) : mq.addListener(on);
    return () => { mq.removeEventListener ? mq.removeEventListener("change", on) : mq.removeListener(on); };
  }, []);
  const [tab, setTab] = useState("home");
  const [sumTab, setSumTab] = useState("invoices");   // invoices | expenses | position | bas
  const [invTab, setInvTab] = useState("shifts");     // shifts | travel | notes
  const [openNewShiftRequest, setOpenNewShiftRequest] = useState(false);
  // Shifts get ticked on Money → Invoices, trips get ticked on Work →
  // Travel, but they can both belong to the same invoice, so the ticked
  // set has to live here and survive moving between the two screens,
  // rather than reset every time either component unmounts.
  const [billTick, setBillTick] = useState({ shiftIds: [], tripIds: [] });
  // After saving a brand new shift, offer quick next steps for the same
  // visit, logging its travel or raising an invoice from it. Lives here,
  // not inside Shifts, because "log travel" sends the person to a
  // different tab entirely, and this has to still be here when they come
  // back, rather than resetting the moment Shifts unmounts.
  const [visitFollowUp, setVisitFollowUp] = useState(null);        // { participantId, date, shiftId } | null
  const [suppressVisitFollowUp, setSuppressVisitFollowUp] = useState(false);
  const [travelPrefill, setTravelPrefill] = useState(null);        // { participantId, date, shiftId } | null, hides the follow-up while active
  const [travelFollowUp, setTravelFollowUp] = useState(null);      // { participantId, date, shiftId } | null, asks about a note once travel is logged
  const [notesPrefill, setNotesPrefill] = useState(null);          // { participantId, date } | null, carries the same participant into Notes
  const [pplTab, setPplTab] = useState("participants"); // participants | managers | agreements
  const [openPt, setOpenPt] = useState(null);
  const [openPane, setOpenPane] = useState(null); // null | "help" | "privacy"
  const [helpInitialView, setHelpInitialView] = useState("manual"); // manual | support
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const [showAssistant, setShowAssistant] = useState(false);
  // Bumped when /rates.json loads so screens re-render with live CAR / TRAVEL_ITEM.
  const [liveRates, setLiveRates] = useState(null);
  const [locked, setLocked] = useState(() => {
    const l = shouldLockNow();
    // Opened without needing the PIN: forget the old "went to background" time so a
    // later pull-to-refresh or reload can't re-lock using a stale timestamp.
    if (!l) { try { localStorage.removeItem(LOCK_HIDDEN_AT_KEY); } catch (e) { } }
    return l;
  });
  const [askPin, setAskPin] = useState(() => { try { return localStorage.getItem(ASK_PIN_FLAG) === "1" || (isMemberDevice() && !readLock()); } catch (e) { return false; } });
  const [claimSeed, setClaimSeed] = useState("");
  const [editing, setEditing] = useState(null);
  const [invoiceListFilter, setInvoiceListFilter] = useState(null);
  const [trackerServer, setTrackerServer] = useState({ status: {}, log: null, msg: "" });
  const [data, setData] = useState(BLANK);

  /* ---------------- trial / subscription status ---------------- */
  // "canCreate" is the one flag that matters app-wide: once the trial ends
  // without a payment method, new invoices, shifts, trips, expenses,
  // participants and plan managers stop being creatable. Everything already
  // in the app -- viewing, editing existing records, backup, export, PDFs --
  // stays fully available. The point is never to hold someone's own data
  // hostage, only to stop new billable work piling up unpaid.
  const [subStatus, setSubStatus] = useState(null); // null while unknown
  const [trialEnd, setTrialEnd] = useState(null);

  // Invoice credit balance for the header pill. null = unknown / unlimited
  // (billing unconfigured), so nothing is shown and nothing is blocked.
  const [creditBalance, setCreditBalance] = useState(null);
  const [creditsExpired, setCreditsExpired] = useState(false);
  // Lifetime licence: check-status returns lifetime:true. Never expires, never needs a top-up.
  const [isLifetime, setLifetime] = useState(false);
  // Theme: "system" (default, follows prefers-color-scheme live) or a saved light/dark override. Same for everyone.
  const theme = savedTheme === "system" ? (sysLight ? "light" : "dark") : savedTheme;
  const [creditExpiresIn, setCreditExpiresIn] = useState(null); // days remaining
  const [freeOffer, setFreeOffer] = useState(null); // new-user offer {remaining, daysLeft}
  const [statusKnown, setStatusKnown] = useState(false);

  // Stripe return state — set when app loads with ?checkout=success / ?checkout=cancelled
  const [checkoutResult, setCheckoutResult] = useState(null);
  const [checkoutToastOpen, setCheckoutToastOpen] = useState(false);
  const [whatsNewFrom, setWhatsNewFrom] = useState(null);   // previous version string, when an update notice is due
  const [updateReady, setUpdateReady] = useState(false);    // a new version arrived while the app was open
  useEffect(() => {
    const sw = navigator.serviceWorker; if (!sw) return;
    const had = !!sw.controller;
    const on = () => { if (had) setUpdateReady(true); };
    sw.addEventListener("controllerchange", on);
    return () => sw.removeEventListener("controllerchange", on);
  }, []);
  const closeWhatsNew = () => { try { localStorage.setItem(SEEN_VERSION_KEY, APP_VERSION); } catch (e) { } setWhatsNewFrom(null); };

  useEffect(() => {
    const onCredits = (e) => {
      const d = (e && e.detail) || {};
      // Keep the free-offer banner in step with the header pill; they read the
      // same balance and must never disagree.
      if (typeof d.balance === "number") {
        setCreditBalance(d.balance); if (d.balance > 0) setCreditsExpired(false);
        setFreeOffer((f) => (f ? { ...f, remaining: d.balance } : f));
      } else if (typeof d.delta === "number") {
        setCreditBalance((b) => (typeof b === "number" ? Math.max(0, b + d.delta) : b));
        setFreeOffer((f) => (f ? { ...f, remaining: Math.max(0, Number(f.remaining || 0) + d.delta) } : f));
      }
    };
    window.addEventListener("sf:credits", onCredits);
    return () => window.removeEventListener("sf:credits", onCredits);
  }, []);

  // Detect Stripe return after checkout and show a toast.
  // Stripe redirects to /app?checkout=success or /app?checkout=cancelled.
  // We also schedule a credit re-fetch 4s later (webhook usually lands in ~1-2s).
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const result = params.get("checkout");
    if (result === "success" || result === "cancelled") {
      setCheckoutResult(result);
      setCheckoutToastOpen(true);
      // Strip the param from the URL without a page reload
      const remaining = [...params.entries()].filter(([k]) => k !== "checkout");
      const newSearch = remaining.length
        ? "?" + remaining.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&")
        : "";
      history.replaceState(null, "", location.pathname + newSearch + location.hash);
      const dismiss = setTimeout(() => setCheckoutToastOpen(false), 9000);
      if (result === "success") {
        // Re-fetch credit balance after webhook has had time to land
        const refresh = setTimeout(() => {
          const ref = getDeviceRef();
          fetch(`/.netlify/functions/check-status?ref=${encodeURIComponent(ref)}`)
            .then((r) => r.json())
            .then((d) => {
              if (d.status === "ok" || d.status === "none") {
                setCreditBalance(Number(d.credits) || 0);
                setLifetime(!!d.lifetime);
                setCreditsExpired(!d.lifetime && !!d.expired); setFreeOffer(d.freeOffer || null); setStatusKnown(true);
                if (d.expiresAt) {
                  const exp = new Date(d.expiresAt).getTime();
                  const now = Date.now();
                  const daysLeft = Math.ceil((exp - now) / 86400000);
                  setCreditExpiresIn(daysLeft > 0 ? daysLeft : null);
                } else {
                  setCreditExpiresIn(null);
                }
              }
            })
            .catch(() => {});
        }, 4000);
        return () => { clearTimeout(dismiss); clearTimeout(refresh); };
      }
      return () => clearTimeout(dismiss);
    }
  }, []);

  useEffect(() => {
    // Every device needs a stable reference so its free starter credits and
    // purchases can be found; created here on first launch if missing.
    const ref = getDeviceRef();

    let cancelled = false;
    // Silent on failure: offline or error keeps the built-in rates.
    fetch("/rates.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (!cancelled && applyLiveRates(j)) setLiveRates(j); })
      .catch(() => {});
    const check = () => {
      fetch(`/.netlify/functions/check-status?ref=${encodeURIComponent(ref)}`)
        .then((r) => r.json())
        .then((d) => {
          if (cancelled) return;
          setSubStatus(d.status || "error");
          setTrialEnd(d.trialEnd || null);
          if (d.status === "ok" || d.status === "none") {
            setCreditBalance(Number(d.credits) || 0);
            setLifetime(!!d.lifetime);
            setCreditsExpired(!d.lifetime && !!d.expired); setFreeOffer(d.freeOffer || null); setStatusKnown(true);
            if (d.expiresAt) {
              const exp = new Date(d.expiresAt).getTime();
              const now = Date.now();
              const daysLeft = Math.ceil((exp - now) / 86400000);
              setCreditExpiresIn(daysLeft > 0 ? daysLeft : null);
            } else {
              setCreditExpiresIn(null);
            }
          } else if (d.status === "unconfigured") {
            setCreditBalance(null); // dev mode: unlimited
            setCreditsExpired(false);
          }
        })
        .catch(() => { if (!cancelled) setSubStatus((s) => s || "error"); });
    };
    check();
    const iv = setInterval(check, 6 * 60 * 60 * 1000); // recheck a few times a day, not on every render
    return () => { cancelled = true; clearInterval(iv); };
  }, []);

  const daysUntilTrialEnd = trialEnd ? Math.ceil((new Date(trialEnd) - new Date()) / 86400000) : null;

  // Read-only once the trial has genuinely ended without converting, or a
  // subscription was cancelled/failed with nothing else active. Anything we
  // could not confirm ("unconfigured", "error", "none", still loading) is
  // treated as fully open -- a broken status check should never lock someone
  // out of their own records.
  // A confirmed device licence (only once the owner switch is on) always may.
  const canCreate = licence.phase === "ok" || !(subStatus === "canceled" || subStatus === "past_due" ||
    (subStatus === "trialing" && trialEnd && new Date(trialEnd) < new Date()));

  // The one shared guard. Every "create a new record" action calls this
  // first; every edit, view, backup and export path never touches it at all.
  const [showTrialNotice, setShowTrialNotice] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState(null);
  const [upgradeBusy, setUpgradeBusy] = useState(false);
  const [upgradeErr, setUpgradeErr] = useState("");
  const [trialNoticeRestore, setTrialNoticeRestore] = useState(false); // open straight into "Restore licence"
  const freemiumAccount = {
    demo: !!data._demo,
    lifetime: !!isLifetime || !!(licence.info && licence.info.full) || isMemberDevice(),
    plan: licence.phase === "ok" ? (Number(licence.info && licence.info.plan) || 1) : 0,
    status: licence.phase === "ok" ? "active" : "none",
    trial: data._demo ? null : data.trial,
    now: new Date(),
  };
  const paidFull = isFullAccess({ ...freemiumAccount, trial: null });
  const fullAccess = isFullAccess(freemiumAccount);
  const firstMonth = trialStatus(freemiumAccount.trial, freemiumAccount.now);
  const askUpgrade = (reason) => { setUpgradeErr(""); setUpgradeReason(reason); };
  const startFullPurchase = async () => {
    setUpgradeBusy(true); setUpgradeErr("");
    try {
      const session = await licGet("session");
      const deviceId = await licenceDeviceId();
      if (session && session.token) {
        const r = await fetch(TRACKER_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checkout", product: "tracker_full", session: session.token, deviceId }) });
        const d = await r.json().catch(() => ({}));
        if (d.url) { location.href = d.url; return; }
        if (d.error) { setUpgradeErr(d.error); setUpgradeBusy(false); return; }
      }
      location.href = BUY_URL;
    } catch (e) {
      setUpgradeErr("Couldn't start checkout. Check your connection and try again.");
      setUpgradeBusy(false);
    }
  };
  const guardCreate = (fn) => (...args) => {
    if (!canCreate) { setShowTrialNotice(true); return; }
    fn(...args);
  };
  const [loaded, setLoaded] = useState(false);
  const fy = fyOf(today());

  useEffect(() => {
    const s = document.createElement("style"); s.textContent = CSS;
    document.head.appendChild(s); return () => s.remove();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const r = await storage.get("ndis:data");
        if (r?.value) {
          const d = { ...BLANK, ...JSON.parse(r.value) };
          // A stored file can carry an explicit null for a field, not just
          // leave it absent, an object spread only backfills genuinely
          // missing keys from BLANK, not ones present-but-null. That gap is
          // invisible on load itself, since none of this migration step
          // touches "managers", it only surfaces later, silently, inside
          // whatever event handler first tries to .find/.filter/.map it,
          // somewhere React's error boundary can't see or report it.
          ["participants", "managers", "shifts", "invoices", "expenses", "trips", "notes", "clients", "chaseEvents"].forEach((k) => {
            if (!Array.isArray(d[k])) d[k] = [];
          });
          // Payment tracker: invoices sent before sentAt existed get the
          // issue date as an estimate, flagged so the worker can correct it.
          d.invoices = d.invoices.map((i) => (i && (i.status === "sent" || i.status === "paid") && !i.sentAt && i.date
            ? { ...i, sentAt: i.date, sentAtEstimated: true } : i));
          // profile isn't an array, but the same explicit-null gap applies,
          // and virtually every screen in the app reads data.profile.X
          // directly with no guard at all, so this one has to be whole,
          // not just present, backfilling any sub-field a stored file is
          // missing from an older version of the profile shape.
          d.profile = (d.profile && typeof d.profile === "object" && !Array.isArray(d.profile))
            ? { ...BLANK.profile, ...d.profile } : { ...BLANK.profile };
          if (!d.claimCache || typeof d.claimCache !== "object" || Array.isArray(d.claimCache)) d.claimCache = {};
          // legacy: plain client names become directory entries
          // 2025-26 codes that pointed at the wrong support in earlier builds
          const RECODE = { "01_002_0107_1_1_OLDSAT": "01_013_0107_1_1" };
          const fixCode = (c) => RECODE[c] || c;
          d.participants = d.participants.map((x) => {
            // A private client's defaultCode is meant to be empty, that's
            // not a stale NDIS code to fix up, don't touch their custom
            // rate. This check has to come first, or every reload would
            // silently wipe the rate they'd set for themselves.
            if (x.nonNdis) return x;
            const it = SUPPORT_ITEMS.find((i) => i.code === fixCode(x.defaultCode));
            return it ? { ...x, defaultCode: it.code } : { ...x, defaultCode: "", defaultRate: "" };
          });
          const linkByName = (r) => (r.participantId || !r.client) ? r
            : { ...r, participantId: (d.participants.find((x) => x.name === r.client) || {}).id || "" };
          d.trips = d.trips.map(linkByName);
          d.notes = d.notes.map(linkByName);
          if (d.clients.length && !d.participants.length) {
            d.participants = d.clients.map((name) => ({ id: uid(), name, ndisNumber: "", email: "", phone: "", address: "", managerId: "", planType: "plan", planEnd: "", notes: "" }));
          }
          if (!d._demo) {
            const prior = d.trial;
            d.trial = existingTrialRecord(prior);
            const changed = !prior || prior.startedAt !== d.trial.startedAt || !!prior.ineligible !== !!d.trial.ineligible;
            if (changed) {
              try { await storage.set("ndis:data", JSON.stringify(d)); } catch (e) { }
            }
          }
          setData(d);
          if (!d.onboarded) setTab(d.profile.welcomed ? "setup" : "welcome");
          try {
            const seen = localStorage.getItem(SEEN_VERSION_KEY);
            if (d.onboarded && !d._demo && seen !== APP_VERSION) setWhatsNewFrom(seen || "0");
            else if (!seen) localStorage.setItem(SEEN_VERSION_KEY, APP_VERSION);
          } catch (e) { }
        } else {
          setTab("welcome"); // nothing stored at all, brand new
        }
      } catch (e) { }
      // Default "system" follows the phone's light/dark setting live; a saved
      // "light"/"dark" override wins and sticks across reloads.
      try {
        const t = await storage.get("ndis:theme");
        setTheme(t?.value === "light" || t?.value === "dark" ? t.value : "system");
      } catch (e) { }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!fullAccess || !loaded || !data.onboarded || !cloudBackupConnected() || !hasBackupMasterKey()) return;
    let pending=false; try { pending=localStorage.getItem("sf_backup_pending_v1")==="1"; } catch(_){}
    const changed=countRecords(data)!==(data.profile.backedUpCount||0);
    if (pending || changed) scheduleGoogleAutoBackup(data);
  }, [loaded]);

  const save = async (next, skipAutoBackup = false) => {
    try { trackUsage(data, next); } catch (_) {}
    setData(next);
    try { await storage.set("ndis:data", JSON.stringify(next)); } catch (e) { console.error(e); }
    if (!skipAutoBackup && next.onboarded && fullAccess) scheduleGoogleAutoBackup(next);
  };
  // Saved as ndis:theme. Missing or "system" follows the phone live. The header
  // pill is the only switch and writes an explicit "light" or "dark".
  const setThemePref = async (n) => {
    if (!["system", "light", "dark"].includes(n)) return;
    setTheme(n);
    try { await storage.set("ndis:theme", n); } catch (e) { }
  };
  const toggleTheme = () => setThemePref(theme === "dark" ? "light" : "dark");


  const m = useMemo(() => {
    const inv = data.invoices.filter((i) => inFY(i.date, fy));
    // Cash-basis: income is attributed to the FY in which payment was received,
    // not when the invoice was issued. An invoice issued in one FY but paid in
    // another belongs to the FY the money arrived.
    const income = data.invoices.filter((i) => i.status === "paid" && inFY(i.paidAt || i.date, fy)).reduce((s, i) => s + invAmountPaid(i), 0);
    const invoiced = inv.reduce((s, i) => s + invTotal(i), 0);
    const expenses = data.expenses.filter((e) => inFY(e.date, fy)).reduce((s, e) => s + Number(e.amount || 0), 0);
    const km = data.trips.filter((t) => inFY(t.date, fy)).reduce((s, t) => s + Number(t.km || 0), 0);
    // Deductible kilometres are a genuinely different figure from total
    // logged kilometres: every trip counts toward the total, but only trips
    // marked as genuine business travel count toward the vehicle deduction.
    // A trip can be billable to a participant, tax-deductible, both, or
    // neither, they are two separate questions. Trips saved before this
    // field existed have taxDeductible === undefined, treated as deductible
    // to match the app's prior behaviour rather than silently dropping
    // deductions someone already had.
    const deductibleKm = data.trips
      .filter((t) => inFY(t.date, fy) && t.taxDeductible !== false)
      .reduce((s, t) => s + Number(t.km || 0), 0);
    const carOn = data.profile.carMethod !== "off";
    const carRate = Number(data.profile.carRate || CAR.rate);
    const kmRate = Number(data.profile.kmRate || TRAVEL_ITEM.rate);
    // A rough starting point for someone switching to SupportFlow partway
    // through the year. Only counted when it's tagged to this exact financial
    // year, so it can never silently carry over once the year rolls.
    const prior = data.priorTotals && data.priorTotals.fy === fy ? data.priorTotals : null;
    const priorIncome = prior ? Number(prior.income || 0) : 0;
    const priorExpenses = prior ? Number(prior.expenses || 0) : 0;
    const priorKm = prior ? Number(prior.km || 0) : 0;

    const car = carOn ? carDeduction(deductibleKm + priorKm, carRate) : 0;
    const overCap = (deductibleKm + priorKm) > CAR.cap;

    // The comparison the app can honestly make: cents/km against a logbook
    // estimate built from real logged expenses and a business-use percentage
    // the user got from their own 12-week logbook. Only shown once a
    // percentage is actually entered, since a made-up figure would be worse
    // than no comparison at all.
    const logbookPct = Number(data.profile.logbookPct || 0);
    const vehicleExpenseFY = data.expenses
      .filter((e) => inFY(e.date, fy) && expenseCatGroup(normaliseExpenseCat(e.cat)) === "vehicle")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const logbookEstimate = logbookPct > 0 ? (logbookPct / 100) * vehicleExpenseFY : null;
    const centsEstimate = carDeduction(deductibleKm + priorKm, carRate);
    // A GST credit on a vehicle only makes sense against the logbook method.
    // Cents/km is a deemed ATO rate standing in for real costs, there's no
    // actual GST-bearing purchase behind that number to claim a credit
    // against, so this is genuinely null (not zero, not skipped) whenever
    // logbook isn't the method in use, meaning "not applicable" is kept
    // visibly different from "applicable but nothing to claim".
    const vehicleGstFY = data.expenses
      .filter((e) => inFY(e.date, fy) && expenseCatGroup(normaliseExpenseCat(e.cat)) === "vehicle")
      .reduce((s, e) => s + gstCreditFor(e, !!data.profile.gstRegistered), 0);
    const vehicleGstCredit = (logbookPct > 0 && data.profile.gstRegistered) ? (logbookPct / 100) * vehicleGstFY : null;
    // Whole-year GST picture for the Money screen's own summary card. Non-
    // vehicle expenses use their own recorded businessUsePct as normal.
    // Vehicle expenses are treated differently on purpose: gstCreditFor's
    // generic businessUsePct field isn't the right test for a vehicle,
    // whether logbook is even the method in use is, so vehicle credit here
    // reuses vehicleGstCredit (already correctly gated to logbook-only)
    // rather than letting a vehicle expense's own businessUsePct silently
    // produce a credit under the cents/km method, which would be wrong.
    const gstDetectedFY = data.expenses
      .filter((e) => inFY(e.date, fy))
      .reduce((s, e) => s + Number(e.gstAmount || 0), 0);
    const nonVehicleCreditFY = data.expenses
      .filter((e) => inFY(e.date, fy) && expenseCatGroup(normaliseExpenseCat(e.cat)) !== "vehicle")
      .reduce((s, e) => s + gstCreditFor(e, !!data.profile.gstRegistered), 0);
    const potentialCreditsFY = nonVehicleCreditFY + (vehicleGstCredit || 0);
    // The "would registering help" comparison needs the credit figure as if
    // registered, regardless of the person's real, current status, so this
    // recomputes with gstRegistered forced true rather than reusing
    // potentialCreditsFY, which correctly returns 0 for someone genuinely
    // not registered. Same logbook-only rule for vehicle expenses applies
    // here too, a hypothetical scenario is still not license to imply a
    // credit under a method that doesn't produce one.
    const hypotheticalVehicleCredit = logbookPct > 0 ? (logbookPct / 100) * vehicleGstFY : 0;
    const hypotheticalNonVehicleCredit = data.expenses
      .filter((e) => inFY(e.date, fy) && expenseCatGroup(normaliseExpenseCat(e.cat)) !== "vehicle")
      .reduce((s, e) => s + gstCreditFor(e, true), 0);
    const hypotheticalGstCredits = hypotheticalNonVehicleCredit + hypotheticalVehicleCredit;
    // "income" and "invoiced" above stay pure, real invoices only, since
    // they drive the Received / Still owed figures. The prior total only
    // ever feeds the tax estimate, never those tracking figures.
    const taxableIncome = income + priorIncome;
    const deductions = expenses + priorExpenses + car;
    const taxable = Math.max(0, taxableIncome - deductions);
    const setAside = incomeTax(taxable) + medicare(taxable);
    const turnover = gstTurnover(data);
    const gstReg = !!data.profile.gstRegistered;
    const gstDue = turnover >= GST_THRESHOLD && !gstReg;
    const gstNear = !gstReg && !gstDue && turnover >= GST_THRESHOLD * 0.8;
    const noAgreement = data.participants.filter((x) => !x.agreement);
    const agReview = data.participants.filter((x) => x.agreement && x.agreementReview && x.agreementReview <= addDays(today(), 30));
    return { inv, income, invoiced, outstanding: ovOutstanding(data.invoices), expenses, km, deductibleKm, car, carOn, carRate, kmRate, overCap,
      turnover, gstReg, gstDue, gstNear, noAgreement, agReview, priorIncome, priorExpenses, priorKm,
      taxableIncome, deductions, taxable, setAside, eff: taxable > 0 ? (setAside / taxable) * 100 : 0,
      logbookEstimate, centsEstimate, vehicleExpenseFY, logbookPct, vehicleGstFY, vehicleGstCredit,
      gstDetectedFY, potentialCreditsFY, hypotheticalGstCredits };
  }, [data, fy, liveRates]);

  // Re-lock if the app has been in the background a while. Not on every
  // blur — that would be maddening when switching to the mail app to send
  // an invoice and straight back. The timestamp is written to localStorage
  // (not just kept in a ref) so it survives an actual page reload, see
  // shouldLockNow above.
  useEffect(() => {
    if (!readLock()) return;
    const onVis = () => {
      if (document.hidden) {
        try { localStorage.setItem(LOCK_HIDDEN_AT_KEY, String(Date.now())); } catch (e) { }
        return;
      }
      if (shouldLockNow()) setLocked(true);
      try { localStorage.removeItem(LOCK_HIDDEN_AT_KEY); } catch (e) { }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const go = (t, sub, opts) => {
    setTab(t); setEditing(null); if (t !== "settings") setOpenPane(null);
    if (sub) { if (t === "summary") setSumTab(sub); if (t === "invoices") setInvTab(sub); if (t === "people") setPplTab(sub); }
    setInvoiceListFilter(opts && opts.invoiceFilter ? opts.invoiceFilter : null);
  };
  const trackerSyncSig = !loaded ? "" : data.invoices.map((i) => (ovSyncInvoice(i) ? [i.id, i.sentAt, i.due || "", i.status, i.amountPaid ?? "", ovReminderAmount(i), i.number, i.chase && i.chase.paused ? 1 : 0, JSON.stringify((i.chase && i.chase.custom) || null)].join(":") : "")).join("|") + "\n" + JSON.stringify(trackerSettingsOf(data));
  useEffect(() => {
    // Sync open sent invoices even when the Payment Tracker screen is closed.
    if (!loaded || trackerAccess.phase !== "unlocked" || trackerAccess.preview) return;
    if (!trackerSettingsOf(data).autoSend) return;
    const t = setTimeout(() => { syncTrackerNow(data, trackerAccess, null, setTrackerServer).catch(() => {}); }, 1500);
    return () => clearTimeout(t);
  }, [trackerSyncSig, trackerAccess.phase, trackerAccess.preview, loaded]);
  const goHub = (t) => { setTab(t); setEditing(null); setOpenPane(null); setMenuOpen(false); setHelpMenuOpen(false); };
  const navActive = (k) => k === "home" ? tab === "home"
    : k === "workhub" ? (tab === "workhub" || tab === "invoices")
    : k === "moneyhub" ? (tab === "moneyhub" || tab === "summary")
    : k === "participantshub" ? (tab === "participantshub" || tab === "people")
    : false;
  const firstName = ((data.profile.name || "").trim().split(/\s+/)[0] || "there");
  const hourNow = new Date().getHours();
  const greeting = hourNow < 12 ? "Good morning" : hourNow < 17 ? "Good afternoon" : "Good evening";
  // A pill shows a dot only when there is something behind it to act on.
  const flags = {
    shifts: data.shifts.some((x) => needsConfirm(x)) ? "warn" : null,
    travel: null,
    invoices: data.invoices.some((i) => isOverdue(i) || (invoiceChase(i, data)?.stage >= 1)) ? "warn"
      : (data.shifts.some((x) => isBillable(x) && !shiftInvoice(x, data.invoices))
          || data.trips.some((t) => t.billable && t.participantId && !tripInvoice(t, data.invoices))) ? "on" : null,
    agreements: data.participants.some((x) => !x.agreement) ? "warn"
      : data.participants.some((x) => x.agreement && x.agreementReview && x.agreementReview <= addDays(today(), 30)) ? "on" : null,
  };

  const askClaim = (term) => { setClaimSeed(term || ""); setTab("summary"); setSumTab("position"); };

  const wipeAll = () => save({ ...data, managers: [], participants: [], invoices: [], expenses: [], trips: [], notes: [], clients: [], shifts: [], chaseEvents: [], priorTotals: null });

  // The one path every "raise an invoice" action goes through, whether it's
  // opened blank from a participant or pre-loaded from a specific shift or
  // trip already sitting in Summary, Work or Trips. A contextual button that
  // knows which record it's next to should never hand that record's data
  // over to a blank editor and make someone re-pick it, that's the exact bug
  // this replaces. accepts either a bare participant id (unchanged, existing
  // callers keep working) or { participantId, shiftIds, tripIds }.
  // Wrapped in its own try/catch, not relying on the app's usual crash
  // screen, since that only catches errors thrown while rendering, never
  // ones thrown inside a click handler like this. Without this, a genuine
  // bug here fails completely silently, the screen just sits there and
  // nothing happens, with no way for anyone, including the person hitting
  // it, to know what actually went wrong.
  const [invoiceError, setInvoiceError] = useState(null);
  const newInvoice = guardCreate((arg) => {
   try {
    if (!fullAccess && !invoiceGate(data.invoices, new Date(), freemiumAccount).allowed) { askUpgrade(isReadOnly(freemiumAccount) ? "trialEnded" : "invoices"); return; }
    const opts = (arg && typeof arg === "object") ? arg : { participantId: arg };
    const participantId = opts.participantId;
    const shiftIds = opts.shiftIds || [];
    // A trip on the same date as a ticked shift is included automatically,
    // even if it was never separately ticked on Travel, since a shift and
    // the travel to get there almost always belong together on the same
    // invoice. Only trips that are genuinely available, billable and not
    // already sitting on some other invoice, get pulled in this way. The
    // Set dedupes in case the same trip was also explicitly ticked, so it
    // can never end up counted twice.
    const shiftDates = new Set(data.shifts.filter((x) => shiftIds.includes(x.id)).map((x) => x.date).filter(Boolean));
    const autoTripIds = shiftDates.size
      ? data.trips.filter((t) => t.participantId === participantId && t.billable
          && shiftDates.has(t.date) && !tripInvoice(t, data.invoices)).map((t) => t.id)
      : [];
    const tripIds = [...new Set([...(opts.tripIds || []), ...autoTripIds])];

    const pt = data.participants.find((x) => x.id === participantId) || null;

    const lines = [];
    if (shiftIds.length) {
      // One line per shift rather than merging same-item shifts into a
      // single combined line. NDIS plan managers reconcile claims against
      // a specific date and time, a line that just says "3 shifts, 18
      // hours" can't be checked against anything, each date has to stand
      // on its own so the invoice is self-explanatory without cross
      // referencing separate shift records.
      const picked = data.shifts.filter((x) => shiftIds.includes(x.id)).sort((a, b) => (a.date < b.date ? -1 : 1));
      picked.forEach((x) => {
        const cancelled = x.status === "cancelled";
        // A private client has no NDIS item to classify against at all --
        // bill their agreed description and rate directly, rather than
        // running them through the NDIS weekday/evening/weekend system
        // that has nothing to do with a privately agreed rate.
        if (pt && pt.nonNdis) {
          const hrs = shiftHours(x);
          if (!hrs) return;
          const desc = pt.defaultDescription || "Support work";
          lines.push({ id: "auto-shift-" + x.id, code: "",
            desc: cancelled
              ? `${desc} · short notice cancellation, ${fmtDate(x.date)}`
              : `${desc} · ${fmtDate(x.date)}, ${x.start}–${x.end}`,
            qty: String(hrs), rate: Number(pt.defaultRate) || 0, unit: "hr",
            dates: x.date ? [x.date] : [] });
          return;
        }
        const c = classifyShift(x);
        if (!c || !c.item) return;
        const rate = janCap((pt && pt.defaultCode === c.item.code && pt.defaultRate) ? Number(pt.defaultRate) : c.item.rate, c.item, data.profile, x.date);
        lines.push({ id: "auto-shift-" + x.id, code: c.item.code,
          desc: cancelled
            ? `${c.item.name} · short notice cancellation, ${fmtDate(x.date)}`
            : `${c.item.name} · ${fmtDate(x.date)}, ${x.start}–${x.end}`,
          qty: String(c.hours), rate, unit: c.item.unit || "hr",
          dates: x.date ? [x.date] : [] });
      });
    }
    if (tripIds.length) {
      const selectedTrips = data.trips.filter((t) => tripIds.includes(t.id));
      const km = selectedTrips.reduce((n, t) => n + Number(t.km || 0), 0);
      if (km > 0) {
        // A private client's travel isn't an NDIS claim either -- same km
        // rate (that part was already the account's own configured rate,
        // not an NDIS figure), but no NDIS code or "non-labour costs"
        // wording on their invoice.
        const isNonNdis = pt && pt.nonNdis;
        lines.push({ id: "auto-travel", code: isNonNdis ? "" : TRAVEL_ITEM.code,
          desc: isNonNdis
            ? `Travel · ${tripIds.length} trip${tripIds.length === 1 ? "" : "s"} logged`
            : `${TRAVEL_ITEM.name} · ${tripIds.length} trip${tripIds.length === 1 ? "" : "s"} logged`,
          qty: String(km), rate: m.kmRate, unit: "km",
          dates: [...new Set(selectedTrips.map((t) => t.date).filter(Boolean))].sort() });
      }
      // Travel time is a separate claim from kilometres, capped per trip
      // (each way), not as a total, so each trip's own minutes are capped
      // before they're added together. This is an NDIS-specific claim
      // (the PAPL cap by remoteness), not a general concept -- skipped
      // for a private client rather than guessing at an equivalent; they
      // can add a line manually if their arrangement includes it.
      if (!(pt && pt.nonNdis)) {
      const cap = travelCap(pt?.zone || "mmm13");
      const withTime = selectedTrips.filter((t) => Number(t.travelMins) > 0);
      const totalMins = withTime.reduce((n, t) => n + (cap ? Math.min(Number(t.travelMins), cap) : Number(t.travelMins)), 0);
      if (totalMins > 0) {
        const base = (pt && pt.defaultCode && SUPPORT_ITEMS.find((x) => x.code === pt.defaultCode)) || SUPPORT_ITEMS[0];
        const rate = (pt && pt.defaultRate) ? Number(pt.defaultRate) : base.rate;
        const hrs = Math.round((totalMins / 60) * 100) / 100;
        lines.push({ id: "auto-travel-time", code: base.code,
          desc: `${base.name} · provider travel time`,
          qty: String(hrs), rate, unit: "hr",
          dates: [...new Set(withTime.map((t) => t.date).filter(Boolean))].sort() });
      }
      }
    }

    const prev = (!lines.length && pt) ? [...data.invoices].reverse().find((i) => i.participantId === pt.id) : null;

    setTab("summary"); setSumTab("invoices");
    setEditing({
      id: uid(), number: String((data.profile || {}).nextInv || 1).padStart(4, "0"),
      participantId: pt?.id || "",
      date: today(),
      due: pt ? dueFrom(today(), pt, data) : "",
      status: "draft",
      notes: "",
      tripIds, shiftIds,
      lines: lines.length ? lines
        : prev ? prev.lines.filter((l) => l.id !== "auto-travel" && !String(l.id).startsWith("auto-shift")).map((l) => ({ ...l, id: uid() }))
        : [defaultLine(pt)],
      _new: true, _prefilled: !lines.length && !!prev,
    });
   } catch (err) {
    setInvoiceError(String((err && (err.stack || err.message)) || err));
   }
  });

  const saveInvoice = (inv, opts) => {
    const clean = { ...inv }; delete clean._new; delete clean._prefilled;
    clean.tripIds = inv.tripIds || [];
    clean.shiftIds = inv.shiftIds || [];
    const exists = data.invoices.some((i) => i.id === inv.id);
    if (!exists && !fullAccess && !invoiceGate(data.invoices, new Date(), freemiumAccount).allowed) { askUpgrade(isReadOnly(freemiumAccount) ? "trialEnded" : "invoices"); return; }
    const invoices = exists ? data.invoices.map((i) => (i.id === inv.id ? clean : i)) : [...data.invoices, clean];
    const profile = inv._new ? { ...data.profile, nextInv: Number(inv.number) + 1 } : data.profile;
    save({ ...data, invoices, profile });
    if (!(opts && opts.keepOpen)) setEditing(null);
  };

  // Raised in error, never actually issued to anyone, so the number it
  // used shouldn't be treated as spent. Only rolls the counter back when
  // this was genuinely the highest number out there, since reusing a
  // number that a newer invoice already carries would create a real
  // collision, two different invoices claiming the same number. Works
  // off the actual invoices left behind rather than the stored nextInv
  // counter, so it self-heals if that counter ever drifted, always
  // landing one past whatever invoice is now the most recent. Any other
  // deletion just leaves that number unused, which is honest, a real gap
  // rather than a fabricated continuity.
  const deleteInvoice = (inv) => {
    const invoices = data.invoices.filter((i) => i.id !== inv.id);
    const higherExists = invoices.some((i) => Number(i.number) > Number(inv.number));
    const maxRemaining = invoices.reduce((m, i) => Math.max(m, Number(i.number) || 0), 0);
    const profile = higherExists ? data.profile : { ...data.profile, nextInv: maxRemaining + 1 };
    save({ ...data, invoices, profile });
    setEditing(null);
  };

  if (!loaded) return <div className="sl" data-theme="dark" style={{ padding: 60 }}><div className="eyebrow">Loading…</div></div>;

  // PIN / fingerprint comes first on every open; licence checks run behind it.
  if (locked) return (
    <LockScreen
      onUnlock={() => { try { localStorage.removeItem(LOCK_HIDDEN_AT_KEY); } catch (e) { } setLocked(false); }}
      onForgot={() => {
        writeLock(null);
        try { localStorage.removeItem("ndis:data"); } catch (e) { }
        window.location.reload();
      }}
    />
  );

  if (licence.phase === "checking" && !isMemberDevice()) return <LicenceChecking theme={theme} />;
  // Google sign-in is only for linking a PAID licence. A signed-out visitor on
  // the free version (1 participant, 1 plan manager, 4 invoices a month, no expiry) is
  // never shown the sign-in gate; it appears only when they choose to buy or
  // restore (?buy=1, set by plan buttons, the upgrade reminder and paywall).
  if (licence.phase === "locked" && !(licence.info?.state === "signed_out" && !wantsLicenceFlow())
      && !(isMemberDevice() && licence.info?.state === "offline")) return <LicenceGate licence={licence} theme={theme} />;

  const exitDemo = () => {
    const blank = { ...BLANK, trial: grantTrial(), profile: { ...BLANK.profile, welcomed: true, introTourVersion: 2 } };
    save(blank);
    setTab("setup");
  };

  return (
    <LicenceContext.Provider value={licence}>
    <FreemiumContext.Provider value={{ full: fullAccess, ask: askUpgrade, unlock: startFullPurchase, account: freemiumAccount, readOnly: isReadOnly(freemiumAccount) }}>
    <UpgradeChooser licence={licence} theme={theme} />
    {licence.notice && (
      <div className="checkout-toast" data-type={licence.notice.type === "cancelled" ? "cancelled" : "success"} role="status" aria-live="polite">
        <span className="ti">{licence.notice.type === "cancelled" ? "\u2715" : "\u2713"}</span>
        <span className="tm">{licence.notice.text}</span>
        <button className="tc" onClick={licence.dismissNotice} aria-label="Dismiss">{"\u00d7"}</button>
      </div>
    )}
    {whatsNewFrom !== null && <WhatsNew fromVersion={whatsNewFrom} theme={theme} onClose={closeWhatsNew} />}
    {updateReady && (
      <div className="checkout-toast" data-type="success" role="status" aria-live="polite">
        <span className="ti">{"\u2191"}</span>
        <span className="tm">A new version of SupportFlow is ready. Refresh to get it.</span>
        <button className="btn tiny" style={{ marginLeft: 8 }} onClick={() => window.location.reload()}>Refresh</button>
        <button className="tc" onClick={() => setUpdateReady(false)} aria-label="Dismiss">{"\u00d7"}</button>
      </div>
    )}
    {checkoutToastOpen && checkoutResult && (
      <div className="checkout-toast" data-type={checkoutResult} role="status" aria-live="polite">
        <span className="ti">{checkoutResult === "success" ? "✓" : "✕"}</span>
        <span className="tm">
          {checkoutResult === "success"
            ? "Payment confirmed! Your Lifetime licence is being activated — it'll show in the menu above within a few seconds."
            : "Purchase cancelled — you haven't been charged."}
        </span>
        <button className="tc" onClick={() => setCheckoutToastOpen(false)} aria-label="Dismiss">×</button>
      </div>
    )}
    <div className="sl" data-theme={theme} data-demo={(SF_DEMO_ACTIVE = !!data._demo) ? "1" : undefined}>
      {data._demo && (
        <div className="demo-banner">
          <span>Sample data only. Not your real records.</span>
          <button onClick={exitDemo}>Start setup for real</button>
        </div>
      )}
      <div className="top">
        <div className="topin">
          <div className="mark">
            <div className="seal" aria-label="SupportFlow">
              <svg viewBox="0 0 512 512" width="20" height="20" aria-hidden="true">
                <path d="M344 118C344 118 300 90 232 90C152 90 100 132 100 190C100 244 142 272 214 284L298 298C350 306 380 328 380 366C380 412 336 442 264 442C190 442 148 414 148 414"
                  fill="none" stroke="#C8913A" strokeWidth="72" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <div>
              <div className="disp" style={{ fontSize: 16, lineHeight: 1.1 }}>SupportFlow</div>
              <div className="eyebrow" style={{ fontSize: 9, marginTop: 1 }}>{fy}–{String(fy + 1).slice(2)}</div>
            </div>
          </div>
          <div className="topactions">
            <button className="themetoggle" data-mode={theme === "dark" ? "dark" : "light"}
              onClick={() => { setMenuOpen(false); setHelpMenuOpen(false); toggleTheme(); }}
              aria-label={theme === "dark" ? "Dark mode. Switch to light mode" : "Light mode. Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
              <span aria-hidden="true" style={{ display: "flex" }}>{theme === "dark" ? <ThemeMoonIcon /> : <ThemeSunIcon />}</span>
            </button>

            <div style={{ position: "relative" }}>
              <button className="helpbtn" onClick={() => { setMenuOpen(false); setHelpMenuOpen(!helpMenuOpen); }}
                title="Help and SupportFlow Assistant" aria-label="Help and SupportFlow Assistant" aria-expanded={helpMenuOpen}>?</button>
              {helpMenuOpen && (
                <>
                  <div className="menuveil" onClick={() => setHelpMenuOpen(false)} />
                  <div className="menu" style={{ minWidth: 250 }}>
                    {FEATURES.supportFlowAssistant && (
                      <button onClick={() => { setHelpMenuOpen(false); setShowAssistant(true); }}>
                        <b>Ask SupportFlow</b><br/><span style={{ fontSize: 11, color: "var(--tx-3)" }}>Ask a question and get help using SupportFlow.</span>
                      </button>
                    )}
                    <button onClick={() => { setHelpMenuOpen(false); setHelpInitialView("manual"); setOpenPane("help"); go("settings"); }}>
                      <b>Manual &amp; Help</b><br/><span style={{ fontSize: 11, color: "var(--tx-3)" }}>Browse the SupportFlow user guide.</span>
                    </button>
                  </div>
                </>
              )}
            </div>
            <div style={{ position: "relative" }}>
              <button className="avatar menubtn" data-on={menuOpen ? 1 : 0} onClick={() => { setHelpMenuOpen(false); setMenuOpen(!menuOpen); }}
                title="Menu" aria-label="Menu" aria-expanded={menuOpen}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>

            {menuOpen && (
              <>
                <div className="menuveil" onClick={() => setMenuOpen(false)} />
                <div className="menu">
                  <div className="menuhead">
                    <div className="disp" style={{ fontSize: 15 }}>{data.profile.name || "Your details"}</div>
                    <div className="eyebrow" style={{ marginTop: 3 }}>
                      {data.profile.abn ? `ABN ${data.profile.abn}` : "No ABN set"}
                    </div>
                    <div style={{ fontSize: 10.5, color: "var(--tx-3)", marginTop: 6 }}>Version {APP_VERSION}</div>
                  </div>
                  {licence.phase === "ok" ? (
                    <button className="buycredits" onClick={() => { setMenuOpen(false); setOpenPane("settings"); go("settings"); }} aria-label="Licence and devices">
                      <span style={{ fontSize: 16, fontWeight: 700, color: "var(--brass-lift)", lineHeight: 1.2 }}>{licence.info?.planName || "Licensed"}</span>
                    </button>
                  ) : isLifetime ? (
                    <div className="buycredits" style={{ display: "flex", alignItems: "center", gap: 9, padding: "10px 16px", cursor: "default" }} aria-label="Lifetime licence">
                      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: "var(--brass)" }}>
                        <path d="M18.2 8.6c-1.9 0-3.4 1.6-6.2 3.4-2.8 1.8-4.3 3.4-6.2 3.4a3.4 3.4 0 0 1 0-6.8c1.9 0 3.4 1.6 6.2 3.4 2.8 1.8 4.3 3.4 6.2 3.4a3.4 3.4 0 0 0 0-6.8z" />
                      </svg>
                      <span style={{ fontSize: 16, fontWeight: 700, color: "var(--brass-lift)", lineHeight: 1.2 }}>Lifetime</span>
                    </div>
                  ) : firstMonth.active ? (
                    <button className="buycredits" onClick={() => { setMenuOpen(false); startFullPurchase(); }} aria-label="First month of full access">
                      <span>
                        <span style={{ fontSize: 16, fontWeight: 700, color: "var(--brass-lift)", lineHeight: 1.2, display: "block" }}>{firstMonth.newModel ? "Free trial" : "First month"}</span>
                        <span style={{ fontSize: 11, color: "var(--tx-3)" }}>{firstMonth.daysLeft === 1 ? "1 day" : `${firstMonth.daysLeft} days`} of full access left</span>
                      </span>
                    </button>
                  ) : fullAccess ? (
                    <div className="buycredits" style={{ display: "flex", alignItems: "center", gap: 9, padding: "10px 16px", cursor: "default" }} aria-label="Full licence">
                      <span style={{ fontSize: 16, fontWeight: 700, color: "var(--brass-lift)", lineHeight: 1.2 }}>Full</span>
                    </div>
                  ) : (
                    <button className="buycredits" onClick={() => { setMenuOpen(false); askUpgrade(firstMonth.readOnly ? "trialEnded" : "invoices"); }}>
                      <span>
                        <span style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", lineHeight: 1.2, display: "block" }}>{firstMonth.readOnly ? "Trial ended" : "Free version"}</span>
                        <span style={{ fontSize: 11, color: "var(--tx-3)" }}>{firstMonth.readOnly ? "Read-only. Unlock Full for A$99" : "1 participant, 1 plan manager, 4 invoices a month"}</span>
                      </span>
                    </button>
                  )}
                  {licence.phase !== "ok" && !isLifetime && subStatus !== "active" && (
                    <button className="buycredits" onClick={() => { setMenuOpen(false); setTrialNoticeRestore(true); setShowTrialNotice(true); }}>
                      <span style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", lineHeight: 1.2 }}>Restore licence</span>
                    </button>
                  )}
                  <button onClick={() => { setMenuOpen(false); setHelpInitialView("support"); setOpenPane("help"); go("settings"); }}>
                    Feedback &amp; support
                  </button>
                  <button onClick={() => { setMenuOpen(false); setOpenPane(null); go("settings"); }}>Settings</button>
                  <button onClick={() => { setMenuOpen(false); setOpenPane("privacy-security"); go("settings"); }}>Privacy &amp; security</button>
                  {!!readLock() && (
                    <button onClick={() => { setMenuOpen(false); try { localStorage.setItem(LOCK_HIDDEN_AT_KEY, "1"); } catch (e) { } setLocked(true); }}>Lock now</button>
                  )}
                </div>
              </>
            )}
            </div>
          </div>
        </div>
      </div>

      <div className="wrap">
        {!data._demo && <FirstMonthNotice info={firstMonth} paid={paidFull} onUnlock={startFullPurchase} />}

        {tab === "home" && (
          <div className="homehub hubpage">
            <div className="hubfixed">
              <div className="homehello">
                <div className="greet">{greeting}, {firstName}</div>
                <div className="sub">Let's get organised today.</div>
              </div>
            </div>
            <div className="hubscroll">
              {!data._demo && <FirstMonthNotice info={firstMonth} paid={paidFull} onUnlock={startFullPurchase} />}
              <HomeDashboard data={data} m={m} go={go} />
            </div>
          </div>
        )}

        {tab === "workhub" && (
          <div className="hubpage">
            <div className="hubfixed">
              <div className="hubhead"><div className="disp">Work</div><p>Choose what you want to do. No shift or record data is shown on this page.</p></div>
            </div>
            <div className="hubscroll">
              {!data._demo && <FirstMonthNotice info={firstMonth} paid={paidFull} onUnlock={startFullPurchase} />}
              <div className="shortgrid">
                <ShortcutCard icon="shift" tone="pink" title="Shifts" sub="Add and manage shifts." onClick={() => go("invoices", "shifts")}/>
                <ShortcutCard icon="travel" tone="violet" title="Travel" sub="Log trips and kilometres." onClick={() => go("invoices", "travel")}/>
                <ShortcutCard icon="notes" tone="teal" title="Notes" sub="Record progress notes." onClick={() => go("invoices", "notes")}/>
              </div>
            </div>
          </div>
        )}

        {tab === "moneyhub" && (
          <div className="hubpage">
            <div className="hubfixed">
              <div className="hubhead"><div className="disp">Money</div><p>Choose a money tool. Your invoices, expenses and tax records only appear after you open one.</p></div>
            </div>
            <div className="hubscroll">
              {!data._demo && <FirstMonthNotice info={firstMonth} paid={paidFull} onUnlock={startFullPurchase} />}
              <div className="shortgrid">
                <ShortcutCard icon="invoice" tone="blue" title="Invoices" sub="Raise, send and mark invoices paid." onClick={() => go("summary", "invoices")}
                  badge={(() => { const n = data.invoices.filter(isOverdue).length; return n ? `${n} overdue` : null; })()}/>
                <ShortcutCard icon="document" tone="teal" title="Overdue invoice payment tracker" sub="See who owes you and chase it." locked={!fullAccess} onClick={() => go("summary", "tracker")}/>
                <ShortcutCard icon="expense" tone="pink" title="Expenses" sub="Log and review expenses." onClick={() => go("summary", "expenses")}/>
                <ShortcutCard icon="tax" tone="yellow" title="Tax" sub="Set-aside, claim check and accountant pack." locked={!fullAccess} onClick={() => { setClaimSeed(""); go("summary", "position"); }}/>
                <ShortcutCard icon="tax" tone="yellow" title="BAS" sub="GST and BAS worksheet." locked={!fullAccess} onClick={() => go("summary", "bas")} wide/>
              </div>
            </div>
          </div>
        )}

        {tab === "participantshub" && (
          <div className="hubpage">
            <div className="hubfixed">
              <div className="hubhead"><div className="disp">People</div><p>Choose what you want to manage. Participant details only appear after you open a section.</p></div>
            </div>
            <div className="hubscroll">
              {!data._demo && <FirstMonthNotice info={firstMonth} paid={paidFull} onUnlock={startFullPurchase} />}
              <div className="shortgrid">
                <ShortcutCard icon="document" tone="blue" title="Plan managers" sub="Manage plan manager details." onClick={() => go("people", "managers")}/>
                <ShortcutCard icon="people" tone="violet" title="Participants" sub="View and manage participants." onClick={() => go("people", "participants")}/>
                <ShortcutCard icon="agreement" tone="pink" title="Service agreements" sub="Manage participant agreements." onClick={() => go("people", "agreements")}/>
                <ShortcutCard icon="incident" tone="orange" title="Incidents" sub="Record and manage incidents." onClick={() => go("invoices", "incidents")}/>
              </div>
            </div>
          </div>
        )}

        {tab === "summary" && (editing
          ? <Editor inv={editing} setInv={setEditing} onSave={saveInvoice} onCancel={() => setEditing(null)} onDelete={deleteInvoice} profile={data.profile} data={data} go={go} />
          : (
            <>
              <SectionReturnHeader
                section="Money"
                title={({ invoices: "Invoices", expenses: "Expenses", position: "Tax", bas: "BAS", tracker: "Overdue invoice payment tracker" })[sumTab] || "Money"}
                onBack={() => { setClaimSeed(""); goHub("moneyhub"); }}
              />
              {sumTab === "invoices" && <InvoiceList data={data} m={m} fy={fy} save={save} newInvoice={newInvoice} open={setEditing} go={go} billTick={billTick} setBillTick={setBillTick} listFilter={invoiceListFilter} />}
              {sumTab === "bas" && (fullAccess ? <BAS data={data} fy={fy} /> : <div className="panel"><UpgradeOffer onUnlock={startFullPurchase} busy={upgradeBusy} err={upgradeErr} /></div>)}
              {sumTab === "tracker" && (fullAccess ? <PaymentTracker data={data} save={save} go={go} access={trackerAccess} server={trackerServer} setServer={setTrackerServer} /> : <div className="panel"><UpgradeOffer onUnlock={startFullPurchase} busy={upgradeBusy} err={upgradeErr} /></div>)}
              {sumTab === "position" && (fullAccess ? <Summary data={data} save={save} m={m} go={go} newInvoice={newInvoice} resume={() => setTab("setup")}              snoozeBackup={() => save({ ...data, profile: { ...data.profile, remindedOn: today() } })}
                dismissBackupNotice={() => save({ ...data, profile: { ...data.profile, backupNoticeSeen: true } })}
                daysUntilTrialEnd={daysUntilTrialEnd} onSubscribe={() => askUpgrade("taxReports")} claimSeed={claimSeed} /> : <div className="panel"><UpgradeOffer onUnlock={startFullPurchase} busy={upgradeBusy} err={upgradeErr} /></div>)}
              {sumTab === "expenses" && <Expenses data={data} save={save} m={m} fy={fy} askClaim={askClaim} canCreate={canCreate} onBlocked={() => setShowTrialNotice(true)} />}
            </>
          ))}

        {/* Work — the doing, not the getting paid. Invoices moved to Money,
            since who's been paid is a financial-position question, not a
            work-log one. */}
        {tab === "invoices" && (
          <>
            <SectionReturnHeader
              section="Work"
              title={({ shifts: "Shifts", travel: "Travel", notes: "Notes", incidents: "Incidents" })[invTab] || "Work"}
              onBack={() => goHub("workhub")}
            />
            {invTab === "shifts" && <Shifts data={data} save={save} fy={fy} newInvoice={newInvoice} canCreate={canCreate} onBlocked={() => setShowTrialNotice(true)}
              openNewRequest={openNewShiftRequest} onOpenNewConsumed={() => setOpenNewShiftRequest(false)}
              onShiftSaved={(ctx) => { if (!suppressVisitFollowUp) setVisitFollowUp(ctx); }} />}
            {invTab === "travel" && <Trips data={data} save={save} m={m} fy={fy} canCreate={canCreate} onBlocked={() => setShowTrialNotice(true)}
              prefill={travelPrefill}
              onSaved={() => { setTravelFollowUp(travelPrefill); setTravelPrefill(null); }} />}
            {invTab === "notes" && <Notes data={data} save={save} prefill={notesPrefill} onPrefillConsumed={() => setNotesPrefill(null)} />}
            {invTab === "incidents" && <Incidents data={data} save={save} />}
          </>
        )}

        {/* People — who you work with, and the notes about them. */}
        {tab === "people" && (
          <>
            <SectionReturnHeader
              section="Participants"
              title={({ participants: "Participants", managers: "Plan managers", agreements: "Service agreements" })[pplTab] || "Participants"}
              onBack={() => goHub("participantshub")}
            />
            {pplTab === "agreements" && <Agreements data={data} save={save} open={(pt) => { setPplTab("participants"); setOpenPt(pt.id); }} />}
            {(pplTab === "participants" || pplTab === "managers") &&
              <Directory data={data} save={save} view={pplTab} setView={setPplTab} openId={openPt} clearOpen={() => setOpenPt(null)} canCreate={canCreate} onBlocked={() => setShowTrialNotice(true)} />}
          </>
        )}

        {tab === "welcome" && (
          <Welcome
            onSetup={() => {
              const trial = data.trial && (data.trial.startedAt || data.trial.ineligible) ? data.trial : grantTrial();
              save({ ...data, trial, profile: { ...data.profile, welcomed: true, introTourVersion: 2 } });
              setTab("setup");
            }}
            onDemo={() => { const demo = buildDemoData(); save(demo); setTab("home"); }}
          />
        )}

        {tab === "setup" && <Onboarding data={data} save={save} close={() => go("home")} help={() => go("settings")}
          openPrivacy={() => { setOpenPane("privacy"); go("settings"); }} startStep={firstIncompleteStep(data)} />}

        {tab === "settings" && <Settings data={data} save={save} wipeAll={wipeAll} rerun={() => setTab("setup")} startPane={openPane || "settings"} helpInitialView={helpInitialView} />}
      </div>

      {(!data.onboarded && !(licence.phase === "ok" || isMemberDevice())) ? null : (
      <div className="mob">
        {NAV.map(([k, l]) => (
          <button key={k} className="mobnav" data-on={navActive(k) ? 1 : 0} onClick={() => goHub(k)}>
            <span className="mobnav-icon">{NAV_ICONS[k]}</span>
            <span>{l}</span>
            {k === "moneyhub" && flags.invoices === "warn" && <span className="navdot" aria-label="Unpaid invoices need attention" />}
          </button>
        ))}
      </div>
      )}

      {askPin && licence.phase === "ok" && !readLock() && <PinSetupPrompt onDone={() => { try { localStorage.removeItem(ASK_PIN_FLAG); } catch (e) { } setAskPin(false); }} />}

      <RestoreLinkHandler />
      {showTrialNotice && <TrialEndedNotice startInRestore={trialNoticeRestore} onClose={() => { setShowTrialNotice(false); setTrialNoticeRestore(false); }} />}
      {upgradeReason && <UpgradePrompt reason={upgradeReason} busy={upgradeBusy} err={upgradeErr} onUnlock={startFullPurchase} onClose={() => { setUpgradeReason(null); setUpgradeErr(""); setUpgradeBusy(false); }} />}

      {FEATURES.supportFlowAssistant && showAssistant && (
        <SupportFlowAssistant
          onClose={() => setShowAssistant(false)}
          go={go}
          currentScreen={
            tab === "settings" ? "Settings"
              : tab === "home" ? "Home"
              : tab === "workhub" ? "Work"
              : tab === "moneyhub" ? "Money"
              : tab === "participantshub" ? "Participants"
              : tab === "summary" ? { invoices: "Invoices", bas: "BAS", position: "Tax", expenses: "Expenses" }[sumTab] || "Money"
              : tab === "invoices" ? { shifts: "Shifts", travel: "Trips", notes: "Notes", incidents: "Incidents" }[invTab] || "Work"
              : tab === "people" ? "Participants"
              : ""
          }
          openHelp={() => { setHelpInitialView("manual"); setOpenPane("help"); go("settings"); }}
        />
      )}

      {invoiceError && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 90,
          display: "flex", alignItems: "flex-end", justifyContent: "center" }}
          onClick={() => setInvoiceError(null)}>
          <div className="sl" data-theme={theme} style={{ width: "100%", maxWidth: 460, padding: 20,
            borderRadius: "16px 16px 0 0", background: "var(--bg)" }} onClick={(e) => e.stopPropagation()}>
            <div className="disp" style={{ fontSize: 19, marginBottom: 8 }}>Couldn't raise that invoice</div>
            <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 14 }}>
              Nothing was created or changed, your records are untouched. The detail below is exactly what's needed to fix it, please copy it and send it through.
            </div>
            <pre style={{ fontSize: 10.5, lineHeight: 1.5, color: "var(--tx-3)", background: "var(--bg-2)",
              border: "1px solid var(--line)", borderRadius: 10, padding: 12,
              whiteSpace: "pre-wrap", wordBreak: "break-word", overflowX: "auto", marginBottom: 14 }}>
              v{APP_VERSION}{"\n\n"}{invoiceError}
            </pre>
            <button className="btn" style={{ width: "100%" }} onClick={() => setInvoiceError(null)}>Close</button>
          </div>
        </div>
      )}

      {visitFollowUp && !travelPrefill && (() => {
        const vf = visitFollowUp;
        const pt = data.participants.find((p) => p.id === vf.participantId);
        const shift = data.shifts.find((x) => x.id === vf.shiftId);
        const canInvoiceNow = shift && isBillable(shift);
        return (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 90,
            display: "flex", alignItems: "flex-end", justifyContent: "center" }}
            onClick={() => setVisitFollowUp(null)}>
            <div className="sl" data-theme={theme} style={{ width: "100%", maxWidth: 460, padding: 20,
              borderRadius: "16px 16px 0 0", background: "var(--bg)" }} onClick={(e) => e.stopPropagation()}>
              <div className="disp" style={{ fontSize: 19, marginBottom: 4 }}>Shift saved</div>
              <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginBottom: 16 }}>
                {pt?.name || "No participant"} · {fmtDate(vf.date)}
              </div>

              <button className="btn ghost" style={{ width: "100%", justifyContent: "flex-start", textAlign: "left",
                marginBottom: 10, display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}
                onClick={() => { setTravelPrefill({ participantId: vf.participantId, date: vf.date, shiftId: vf.shiftId }); setInvTab("travel"); setVisitFollowUp(null); }}>
                <span aria-hidden="true" style={{ fontSize: 16, fontWeight: 700, color: "var(--brass)", flex: "0 0 20px", textAlign: "center" }}>→</span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontWeight: 600, fontSize: 14 }}>Log travel for this shift</span>
                  <span style={{ display: "block", fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>Same participant and date, already filled in</span>
                </span>
              </button>

              <button className="btn ghost" style={{ width: "100%", justifyContent: "flex-start", textAlign: "left",
                marginBottom: 16, display: "flex", alignItems: "center", gap: 12, padding: "14px 16px",
                opacity: canInvoiceNow ? 1 : .5, cursor: canInvoiceNow ? "pointer" : "default" }}
                disabled={!canInvoiceNow}
                onClick={() => { if (!canInvoiceNow) return; newInvoice({ participantId: vf.participantId, shiftIds: [vf.shiftId] }); setVisitFollowUp(null); }}>
                <span aria-hidden="true" style={{ fontSize: 16, fontWeight: 700, color: canInvoiceNow ? "var(--brass)" : "var(--tx-3)", flex: "0 0 20px", textAlign: "center" }}>$</span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontWeight: 600, fontSize: 14 }}>Create invoice from this shift</span>
                  <span style={{ display: "block", fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>
                    {canInvoiceNow ? "Any travel logged for the same day comes with it" : "Available once the shift's finish time has passed"}
                  </span>
                </span>
              </button>

              <button className="btn ghost tiny" style={{ width: "100%", color: "var(--tx-3)", marginBottom: 14 }}
                onClick={() => setVisitFollowUp(null)}>
                Not now, just save the shift
              </button>

              <label className="check" style={{ marginBottom: 0, fontSize: 11.5, color: "var(--tx-3)" }}>
                <input type="checkbox" onChange={(e) => { if (e.target.checked) { setSuppressVisitFollowUp(true); setVisitFollowUp(null); } }} />
                <span>Don't show this again while I'm adding shifts</span>
              </label>
            </div>
          </div>
        );
      })()}

      {travelFollowUp && (() => {
        const tf = travelFollowUp;
        const pt = data.participants.find((p) => p.id === tf.participantId);
        return (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 90,
            display: "flex", alignItems: "flex-end", justifyContent: "center" }}
            onClick={() => setTravelFollowUp(null)}>
            <div className="sl" data-theme={theme} style={{ width: "100%", maxWidth: 460, padding: 20,
              borderRadius: "16px 16px 0 0", background: "var(--bg)" }} onClick={(e) => e.stopPropagation()}>
              <div className="disp" style={{ fontSize: 19, marginBottom: 4 }}>Travel saved</div>
              <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginBottom: 16 }}>
                {pt?.name || "No participant"} · {fmtDate(tf.date)}
              </div>

              <button className="btn ghost" style={{ width: "100%", justifyContent: "flex-start", textAlign: "left",
                marginBottom: 10, display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}
                onClick={() => { setNotesPrefill({ participantId: tf.participantId, date: tf.date }); setInvTab("notes"); setTravelFollowUp(null); }}>
                <span aria-hidden="true" style={{ fontSize: 16, fontWeight: 700, color: "var(--brass)", flex: "0 0 20px", textAlign: "center" }}>→</span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontWeight: 600, fontSize: 14 }}>Yes, add a note</span>
                  <span style={{ display: "block", fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>Anything worth remembering about the visit</span>
                </span>
              </button>

              <button className="btn ghost" style={{ width: "100%", justifyContent: "flex-start", textAlign: "left",
                marginBottom: 16, display: "flex", alignItems: "center", gap: 12, padding: "14px 16px" }}
                onClick={() => { newInvoice({ participantId: tf.participantId, shiftIds: tf.shiftId ? [tf.shiftId] : [] }); setTravelFollowUp(null); }}>
                <span aria-hidden="true" style={{ fontSize: 16, fontWeight: 700, color: "var(--brass)", flex: "0 0 20px", textAlign: "center" }}>$</span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontWeight: 600, fontSize: 14 }}>No, that's it</span>
                  <span style={{ display: "block", fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>Straight to the invoice, travel included</span>
                </span>
              </button>
            </div>
          </div>
        );
      })()}
    </div>
    </FreemiumContext.Provider>
  </LicenceContext.Provider>
);
}

/* ---------------- Accountant pack ---------------- */
function AccountantPackPanel({ data }) {
  const current = fyOf(today());
  const years = accountantPackYears(data, current);
  const [year, setYear] = useState(years.includes(current) ? current : years[0]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const run = async (mode) => {
    setBusy(true);
    setMsg("");
    let popup = null;
    if (mode === "print") popup = window.open("about:blank", "_blank");
    try {
      const result = await makeAccountantPackPDF(data, year, mode, popup);
      setMsg(result === "print"
        ? "The accountant pack opened for printing. If no dialog appeared, use Print in that tab. It is only this pack, not the rest of the app."
        : result === "popup"
          ? "The browser blocked the print window, so the PDF was downloaded. Open that file and print it. It is only this pack."
          : "PDF downloaded. It leaves out participant and client personal information.");
    } catch (e) {
      if (popup && !popup.closed) popup.close();
      setMsg("Couldn't build the PDF. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <div className="eyebrow" style={{ marginBottom: 8 }}>Accountant pack</div>
      <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 12 }}>
        A PDF of these figures for your accountant. It includes your business name and ABN, income from paid invoices, expenses by category, kilometres, the cents-per-kilometre deduction, and the tax set-aside{data.profile.gstRegistered ? ", plus GST and BAS figures" : ""}. It does not include participant or client personal information: no names, NDIS numbers, notes, incidents, addresses, contacts, plan manager or payer names, or support descriptions.
      </div>
      <label className="f">
        <span>Financial year</span>
        <select value={year} onChange={(e) => { setYear(Number(e.target.value)); setMsg(""); }}>
          {years.map((y) => <option key={y} value={y}>{fyLabel(y)} · {financialYearPeriod(y)}</option>)}
        </select>
      </label>
      <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.55, marginTop: -6, marginBottom: 12 }}>
        {year === current
          ? "This is the current financial year, 1 July to 30 June. The pack uses the same paid-invoice, expense, kilometre, and set-aside rules as this screen."
          : `The figures on this screen stay on ${fyLabel(current)}. The pack will use ${fyLabel(year)} only.`}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" disabled={busy} onClick={() => run("save")}>{busy ? "Working…" : "Download PDF"}</button>
        <button className="btn ghost" disabled={busy} onClick={() => run("print")}>Print</button>
      </div>
      {msg && <div style={{ fontSize: 12.5, color: "var(--tx-2)", marginTop: 10, lineHeight: 1.5 }}>{msg}</div>}
    </div>
  );
}

/* ---------------- Summary ---------------- */
function Summary({ data, save, m, go, newInvoice, resume, snoozeBackup, dismissBackupNotice, daysUntilTrialEnd, onSubscribe, claimSeed }) {
  // taxableIncome, not income: once a prior total exists it includes both,
  // so "what's genuinely yours" reflects the whole year, not just the part
  // tracked here, and doesn't silently understate itself.
  // Cash left after paying expenses and setting tax aside. The vehicle
  // (cents-per-km) deduction lowers taxable income but is not money spent, so
  // it is not subtracted here.
  const cashExpenses = m.deductions - m.car;
  const keep = m.taxableIncome - cashExpenses - m.setAside;
  const pct = m.taxable > 0 ? (m.setAside / m.taxable) * 100 : 0;
  const feed = [
    ...data.invoices.map((i) => ({ d: i.date, t: "invoice", label: resolve(i, data).client || "Invoice", v: invTotal(i), s: i.status })),
    ...data.expenses.map((e) => ({ d: e.date, t: "expense", label: e.desc || e.cat, v: -Number(e.amount || 0) })),
    ...data.shifts.map((x) => ({ d: x.date, t: "shift",
      label: `${(data.participants.find((p) => p.id === x.participantId) || {}).name || "Shift"} · ${shiftHours(x).toFixed(1)}h`, v: 0 })),
    ...data.trips.map((t) => ({ d: t.date, t: "travel", label: `${(data.participants.find((x) => x.id === t.participantId) || {}).name || "Travel"} · ${t.km} km`, v: t.billable ? Number(t.km) * m.kmRate : 0 })),
  ].filter((x) => x.d).sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 6);
  // Feed alone answers "has any activity been logged", not "has this been
  // set up at all". Someone who has added a participant and plan manager
  // but hasn't logged a shift yet is genuinely further along than someone
  // who has touched nothing, this card previously couldn't tell the
  // difference and showed the same "start from scratch" prompt to both.
  const empty = feed.length === 0 && data.participants.length === 0 && data.managers.length === 0;
  const todo = [
    !data.profile.name || !data.profile.abn ? "Your name and ABN" : "",
    data.participants.length === 0 ? "At least one participant" : "",
    data.participants.some((x) => x.planType === "plan" && !x.managerId) ? "A plan manager linked to every plan-managed participant" : "",
    data.managers.some((x) => !x.terms) || data.participants.some((x) => x.planType !== "plan" && !x.terms) ? "Payment terms on every payer: they set the invoice due date" : "",
    data.participants.some((x) => !x.defaultCode) ? "A usual support item on every participant: it opens their invoices" : "",
    data.participants.some((x) => !x.agreement) ? "A written service agreement with each participant. Participants → Service agreements can write one" : "",
    (m.agReview || []).length ? `A service agreement review for ${m.agReview.map((x) => x.name).join(", ")}` : "",
  ].filter(Boolean);
  const needsSetup = todo.length > 0;
  const toConfirm = data.shifts.filter(needsConfirm);
  const recCount = countRecords(data);
  const newSince = recCount - (data.profile.backedUpCount || 0);
  // Two separate things: a reminder the user asked for, and a single notice for
  // someone with real data who has never backed up and never chosen a setting.
  const remindNow = backupDue(data);
  const neverWarned = !data.profile.backedUp && !data.profile.backupEvery
    && !data.profile.backupNoticeSeen && recCount >= 8;

  return (
    <>
      <TrialEndingBanner daysLeft={daysUntilTrialEnd} onSubscribe={onSubscribe} />
      <div className="hero">
        <div className="eyebrow">Put aside for tax · {fyLabel(fyOf(today()))}</div>
        <div className="disp num bignum">{money0(m.setAside)}</div>
        <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.55, marginTop: 12, maxWidth: "48ch", position: "relative" }}>
          {m.taxableIncome > 0
            ? <>On {money0(m.taxable)} taxable income (receipts less expenses{m.car > 0 ? " and vehicle deduction" : ""}), set aside about {m.eff.toFixed(1)}%. After expenses and tax, roughly <b style={{ color: "var(--tx)" }}>{money0(keep)}</b> is left{m.car > 0 ? <>. The {money0(m.car)} vehicle deduction cuts your tax but isn't cash you spent</> : null}.</>
            : <>Nothing to set aside yet. This updates the moment you mark your first invoice as paid.</>}
        </div>
        {data.priorTotals && data.priorTotals.fy === fyOf(today()) && (m.priorIncome > 0 || m.priorExpenses > 0) && (
          <div style={{ fontSize: 12, color: "var(--brass)", lineHeight: 1.55, marginTop: 8, position: "relative" }}>
            Counted in this figure: your {money0(m.priorIncome)} income and {money0(m.priorExpenses)} expenses from
            before you switched, entered as a starting point in Settings.
          </div>
        )}
        {m.taxableIncome > 0 && (
          <>
            <div className="bar" style={{ marginTop: 18, position: "relative" }}><i style={{ width: pct + "%" }} /></div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8, fontSize: 11.5, color: "var(--tx-3)", position: "relative" }}>
              <span>{money0(keep)} left after expenses and tax</span><span>{money0(m.setAside)} set aside for tax</span>
            </div>
            <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 10, position: "relative" }}>
              Received {money0(m.taxableIncome)} − expenses {money0(cashExpenses)} − tax set aside {money0(m.setAside)} = {money0(keep)} left.
              {m.car > 0 ? <> Taxable income is lower ({money0(m.taxable)}) because the {money0(m.car)} vehicle deduction also counts.</> : null}
            </div>
          </>
        )}
      </div>

      <div className="band" style={{ marginTop: 16 }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>Net income · {fyLabel(fyOf(today()))}</div>
        <div className="split">
          <div>
            <div className="eyebrow">Received</div>
            <div className="disp num" style={{ fontSize: 22, marginTop: 6 }}>{money0(m.income)}</div>
          </div>
          <div>
            <div className="eyebrow">Expenses</div>
            <div className="disp num" style={{ fontSize: 22, marginTop: 6 }}>{money0(m.expenses)}</div>
          </div>
        </div>
        {data.priorTotals && data.priorTotals.fy === fyOf(today()) && (m.priorIncome > 0 || m.priorExpenses > 0) && (
          <div style={{ fontSize: 12, color: "var(--tx-3)", marginTop: 10 }}>
            Doesn't include the {money0(m.priorIncome)} starting point from before you switched, that's
            already counted in the tax figure above.
          </div>
        )}
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="eyebrow" style={{ marginBottom: 12 }}>This financial year · GST</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8 }}>
          <span style={{ color: "var(--tx-2)" }}>GST status</span>
          <span style={{ fontWeight: 600 }}>{m.gstReg ? "Registered" : "Not registered"}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8 }}>
          <span style={{ color: "var(--tx-2)" }}>{m.gstReg ? "GST-free NDIS income" : "NDIS/work income"}</span>
          <span style={{ fontWeight: 600 }}>{money0(m.income)}</span>
        </div>
        {m.gstReg && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8 }}>
              <span style={{ color: "var(--tx-2)" }}>GST detected on eligible expenses</span>
              <span style={{ fontWeight: 600 }}>{money0(m.gstDetectedFY)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13,
                          paddingTop: 10, marginTop: 4, borderTop: "1px solid var(--line-2)" }}>
              <span style={{ color: "var(--tx-2)" }}>Potential GST credits</span>
              <span style={{ fontWeight: 600, color: "var(--good)" }}>{money0(m.potentialCreditsFY)}</span>
            </div>
          </>
        )}
        <div style={{ fontSize: 11, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 14 }}>
          Estimate based on records entered into SupportFlow, not lodged figures. Qualifying NDIS supports stay
          GST-free whether or not you're registered, this doesn't add GST to anything you've invoiced.
        </div>
      </div>

      <AccountantPackPanel data={data} />

      {needsSetup && (
        <div className="stepcard">
          <span className="stepnum">!</span>
          <div className="steplead">Setup incomplete</div>
          <div className="stephint" style={{ marginBottom: 12 }}>
            {todo.length === 1 ? "Invoices won't be valid until this is done:" : "Invoices won't be valid until these are done:"}
          </div>
          {todo.map((t, i) => (
            <div key={i} style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.9, display: "flex", gap: 9 }}>
              {todo.length > 1 && <span style={{ color: "var(--req)", fontWeight: 700 }}>{i + 1}</span>}{t}
            </div>
          ))}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 15 }}>
            <button className="btn" onClick={resume}>Finish setup</button>
            {data.participants.some((x) => !x.agreement) && (
              <button className="btn ghost" onClick={() => go("people", "agreements")}>Agreements</button>
            )}
          </div>
        </div>
      )}

      {remindNow && (
        <div className="callout" style={{ borderColor: "var(--brass)", marginBottom: 16 }}>
          <b>Time to back up:</b> you asked to be reminded {(BACKUP_EVERY.find((x) => x[0] === data.profile.backupEvery) || [])[1].toLowerCase()}.
          {newSince > 0 && <> {newSince} record{newSince === 1 ? "" : "s"} added since the last one.</>}
          <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn tiny" onClick={() => go("settings")}>Back up now</button>
            <button className="btn ghost tiny" onClick={snoozeBackup}>Later</button>
          </div>
        </div>
      )}

      {neverWarned && (
        <div className="callout" style={{ marginBottom: 16 }}>
          <b>Your records are only on this device.</b> There's no account and no cloud copy, so if
          this browser's data is cleared they're gone. Backing up takes a few seconds, and you can
          set a reminder if you'd like one.
          <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn tiny" onClick={() => go("settings")}>Open backup</button>
            <button className="btn ghost tiny" onClick={dismissBackupNotice}>Got it</button>
          </div>
        </div>
      )}

      {ratesStale() && (
        <div className="callout" style={{ borderColor: "var(--warn)", marginBottom: 16 }}>
          <b>The NDIS rates in this app are over a year old.</b> A newer pricing schedule has almost
          certainly been published. Check before you invoice. Settings has the link.
          <div style={{ marginTop: 10 }}>
            <button className="btn tiny" onClick={() => go("settings")}>Open Settings</button>
          </div>
        </div>
      )}

      {toConfirm.length > 0 && (
        <div className="callout" style={{ borderColor: "var(--warn)", marginBottom: 16 }}>
          <b>{toConfirm.length} shift{toConfirm.length === 1 ? "" : "s"} still marked scheduled</b>, 
          the date has passed. Mark them completed if they went ahead, or cancelled if they didn't,
          so they can be invoiced.
          <div style={{ marginTop: 10 }}>
            <button className="btn tiny" onClick={() => go("invoices", "shifts")}>Open the calendar</button>
          </div>
        </div>
      )}

      {empty && (
        <div className="panel" style={{ borderColor: "var(--brass)" }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Nothing in here yet</div>
          <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 14 }}>
            Add the people you work with first, their plan manager, NDIS number and usual support item.
            After that an invoice takes about a minute.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={() => go("people", "participants")}>Add a participant</button>
            <button className="btn ghost" onClick={() => go("settings")}>How this works</button>
          </div>
        </div>
      )}

      {needsSetup && (
        <div className="callout" style={{ marginBottom: 16 }}>
          Add your name and ABN before issuing invoices. Without an ABN, the payer may have to withhold 47%.
          <div style={{ marginTop: 10 }}><button className="btn tiny" onClick={() => go("settings")}>Open settings</button></div>
        </div>
      )}

      <div className="panel">
        <div className="split">
          <div>
            <div className="eyebrow">Received</div>
            <div className="disp num midnum" style={{ marginTop: 8, color: "var(--good)" }}>{money0(m.income)}</div>
            <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 6 }}>{money0(m.invoiced)} invoiced</div>
          </div>
          <div>
            <div className="eyebrow">Still owed</div>
            <div className="disp num midnum" style={{ marginTop: 8, color: m.outstanding > 0 ? "var(--warn)" : "var(--tx-3)" }}>{money0(m.outstanding)}</div>
            <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 6 }}>{m.expenses > 0 ? money0(m.expenses) + " in deductions" : "no expenses yet"}</div>
          </div>
        </div>
      </div>


      {m.carOn && m.km > 0 && (
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 12 }}>Vehicle deduction</div>
          <div>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div className="disp num" style={{ fontSize: 30 }}>{money0(m.car)}</div>
                <div style={{ fontSize: 12.5, color: "var(--tx-2)", marginTop: 4 }}>
                  {m.km.toFixed(0)} km at {(m.carRate * 100).toFixed(0)}c
                </div>
              </div>
              <div style={{ textAlign: "right", fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6 }}>
                cents per km<br />{CAR.year}
              </div>
            </div>

            <div className="bar" style={{ marginTop: 16 }}>
              <i style={{ width: Math.min(100, (m.km / CAR.cap) * 100) + "%", background: m.overCap ? "var(--warn)" : undefined }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 7, fontSize: 11, color: "var(--tx-3)" }}>
              <span>{Math.min(m.km, CAR.cap).toFixed(0)} of {CAR.cap.toLocaleString()} km claimed</span>
              <span>{money0(CAR.cap * m.carRate)} ceiling</span>
            </div>

            {m.overCap ? (
              <div className="callout" style={{ marginTop: 16, marginBottom: 0, borderColor: "var(--brass)" }}>
                You've driven {m.km.toFixed(0)} km, past the {CAR.cap.toLocaleString()} km ceiling, so this method
                stops counting. The logbook method has no cap and would likely give you more, but it needs a
                12-week logbook and receipts for running costs. Worth raising with an accountant before year end.
              </div>
            ) : (
              <div style={{ marginTop: 15, fontSize: 12, color: "var(--tx-3)", lineHeight: 1.65 }}>
                This rate already covers fuel, servicing, rego, insurance and depreciation, so don't claim those
                again as expenses.
              </div>
            )}

            <div style={{ marginTop: 16, paddingTop: 15, borderTop: "1px solid var(--line-2)" }}>
              <div className="eyebrow" style={{ marginBottom: 8, fontSize: 10.5 }}>What counts as a business trip</div>
              <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.65 }}>
                Travelling between participants, taking a participant somewhere as part of the support, and
                travelling between work locations all count. Ordinary commuting doesn't, home to your first
                participant and your last participant home are usually private, the same as any other job, even
                though the work itself is mobile. There are exceptions depending on your circumstances, so if
                that's how you're logging trips, it's worth checking with an accountant rather than assuming.
                Each trip you log has its own tax-deductible tick, so a personal errand between visits can be
                logged without counting it here.
              </div>
            </div>

            {m.logbookEstimate !== null && (
              <div style={{ marginTop: 16, paddingTop: 15, borderTop: "1px solid var(--line-2)" }}>
                <div className="eyebrow" style={{ marginBottom: 10, fontSize: 10.5 }}>
                  Cents per km against your logbook estimate
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--tx-2)", marginBottom: 6 }}>
                  <span>Cents per km</span><span>{money0(m.centsEstimate)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--tx-2)", marginBottom: 6 }}>
                  <span>Logbook, {m.logbookPct}% of {money0(m.vehicleExpenseFY)} vehicle expenses logged</span>
                  <span>{money0(m.logbookEstimate)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600,
                              color: m.logbookEstimate > m.centsEstimate ? "var(--good)" : "var(--tx)",
                              marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line-2)" }}>
                  <span>Difference</span>
                  <span>{m.logbookEstimate >= m.centsEstimate ? "+" : ""}{money0(m.logbookEstimate - m.centsEstimate)}
                    {m.logbookEstimate > m.centsEstimate ? ", logbook looks better" : ", cents per km looks better"}</span>
                </div>

                {m.vehicleGstCredit !== null && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--tx-2)",
                                marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line-2)" }}>
                    <span>Potential GST credit on vehicle expenses, logbook method only</span>
                    <span>{money0(m.vehicleGstCredit)}</span>
                  </div>
                )}

                <div style={{ fontSize: 11, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 10 }}>
                  Both figures are estimates, not tax advice. The logbook one only counts vehicle expenses you've
                  actually logged in Expenses this year, log everything for it to mean anything. Switching methods
                  is a real decision, a registered tax agent can confirm which applies to your situation.
                  {m.vehicleGstCredit !== null && (
                    <> A GST credit only applies against the logbook method, since cents per km is a set ATO rate,
                    not a real purchase with GST attached.</>
                  )}
                </div>
              </div>
            )}

            {m.gstReg && (
              <div style={{ marginTop: 16, paddingTop: 15, borderTop: "1px solid var(--line-2)" }}>
                <div className="eyebrow" style={{ marginBottom: 8, fontSize: 10.5 }}>If you're registered for GST</div>
                <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.65 }}>
                  There may be a separate GST credit available on vehicle expenses, depending on which method
                  you use and how the vehicle was acquired. This app doesn't calculate that figure, the rules
                  are genuinely specific to your circumstances, and getting it wrong on a BAS has real
                  consequences. Ask a registered tax agent or BAS agent rather than estimate it yourself.
                </div>
              </div>
            )}
          </div>
        </div>
      )}


      {(m.gstDue || m.gstNear) && (
        <div className="stepcard" style={m.gstNear ? { borderColor: "var(--warn)", background: "transparent" } : {}}>
          <span className="stepnum" style={m.gstNear ? { background: "var(--warn)" } : {}}>!</span>
          <div className="steplead" style={m.gstNear ? { color: "var(--warn)" } : {}}>
            {m.gstDue ? "You must register for GST" : "Approaching the GST threshold"}
          </div>
          <div className="disp" style={{ fontSize: 21, marginBottom: 8 }}>{money0(m.turnover)} in the last 12 months</div>
          <div className="stephint" style={{ marginBottom: 12 }}>
            {m.gstDue
              ? <>You've passed {money0(GST_THRESHOLD)}, so registration is required within 21 days. Your NDIS work
                 staying GST-free doesn't change this. GST-free income still counts toward the threshold.</>
              : <>You're at {Math.round((m.turnover / GST_THRESHOLD) * 100)}% of the {money0(GST_THRESHOLD)} threshold.
                 GST-free NDIS income counts toward it, so plan for this before you cross.</>}
          </div>
          <div className="bar"><i style={{ width: Math.min(100, (m.turnover / GST_THRESHOLD) * 100) + "%", background: m.gstDue ? "var(--req)" : "var(--warn)" }} /></div>
          <div style={{ marginTop: 14, fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.7 }}>
            Registering doesn't mean charging GST. Qualifying NDIS supports stay GST-free. You'd lodge a BAS
            showing nil GST, and you could claim back the GST on fuel, phone and equipment.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
            <button className="btn" onClick={() => go("settings")}>Set up GST</button>
            <a className="btn ghost tiny" href="https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/registering-for-gst"
              target="_blank" rel="noreferrer">ATO: registering for GST ↗</a>
          </div>
        </div>
      )}

      {!m.gstReg && m.hypotheticalGstCredits > 0 && (
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 12 }}>Would GST registration help?</div>
          <div style={{ fontSize: 12.5, color: "var(--tx-3)", lineHeight: 1.6, marginBottom: 16 }}>
            Based on {money0(m.income)} recorded income and {money0(m.gstDetectedFY)} of GST already detected
            on your expenses this year.
          </div>

          <div className="split">
            <div>
              <div className="eyebrow" style={{ fontSize: 10.5, marginBottom: 8 }}>Now, not registered</div>
              <div style={{ fontSize: 13, marginBottom: 6 }}>Recorded income</div>
              <div className="disp num" style={{ fontSize: 20, marginBottom: 10 }}>{money0(m.income)}</div>
              <div style={{ fontSize: 12, color: "var(--tx-3)" }}>GST credits claimed: $0</div>
            </div>
            <div>
              <div className="eyebrow" style={{ fontSize: 10.5, marginBottom: 8 }}>If registered</div>
              <div style={{ fontSize: 13, marginBottom: 6 }}>Qualifying NDIS supports stay GST-free</div>
              <div className="disp num" style={{ fontSize: 20, marginBottom: 10, color: "var(--good)" }}>{money0(m.hypotheticalGstCredits)}</div>
              <div style={{ fontSize: 12, color: "var(--tx-3)" }}>estimated GST credits on this year's expenses</div>
            </div>
          </div>

          <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.65, marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--line-2)" }}>
            Based on the information currently recorded, GST registration may allow you to claim GST credits on
            some eligible business purchases. Your qualifying GST-free NDIS services would not automatically have
            10% GST added simply because you registered. Registration also means lodging a BAS, usually every
            quarter, whether or not you're required to register.
          </div>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 10 }}>
            Registration may be worth considering based on your recorded activity. Review the estimate and
            confirm your circumstances with the ATO or a registered tax professional.
          </div>
        </div>
      )}

      <div className="eyebrow" style={{ margin: "18px 0 14px" }}>Deductions</div>
      <Claimable data={data} save={save} seed={claimSeed} />

      <div className="callout" style={{ marginTop: 16 }}>Estimates use current Australian resident tax rates and the Medicare levy. They ignore other income, HELP debt and PAYG instalments. Confirm with a registered tax agent.</div>
    </>
  );
}

/* ---------------- Invoices ---------------- */
/* ---- BAS (Business Activity Statement) summary ---- */
function BAS({ data, fy }) {
  // Build the four quarters of the current financial year.
  // fy is a calendar year number (e.g. 2025 means FY 2025-26, Jul 2025–Jun 2026).
  const quarters = [
    { label: "Q1", range: `Jul–Sep ${fy}`,       start: `${fy}-07-01`,   end: `${fy}-09-30`,   due: `${fy}-10-28` },
    { label: "Q2", range: `Oct–Dec ${fy}`,       start: `${fy}-10-01`,   end: `${fy}-12-31`,   due: `${fy + 1}-02-28` },
    { label: "Q3", range: `Jan–Mar ${fy + 1}`,   start: `${fy + 1}-01-01`, end: `${fy + 1}-03-31`, due: `${fy + 1}-04-28` },
    { label: "Q4", range: `Apr–Jun ${fy + 1}`,   start: `${fy + 1}-04-01`, end: `${fy + 1}-06-30`, due: `${fy + 1}-07-28` },
  ];

  // Default to whichever quarter today falls in — but if that quarter is
  // genuinely empty and another one isn't, land there instead. Every other
  // Money screen shows the whole financial year at once, so a quarter
  // narrowed down to nothing looks like a broken feature rather than an
  // empty period, if the person's actual records happen to sit elsewhere.
  const currentQ = (() => {
    const t = today();
    const idx = quarters.findIndex((q) => t >= q.start && t <= q.end);
    return idx < 0 ? 0 : idx;
  })();
  const quarterHasData = (q) => {
    const has = (d) => d && d >= q.start && d <= q.end;
    return data.invoices.some((i) => i.status === "paid" && has(i.paidAt || i.date)) || data.expenses.some((e) => has(e.date));
  };
  const initialQ = quarterHasData(quarters[currentQ]) ? currentQ : (() => {
    const withData = quarters.findIndex(quarterHasData);
    return withData < 0 ? currentQ : withData;
  })();
  const [qIdx, setQIdx] = useState(initialQ);
  const q = quarters[qIdx];

  const inPeriod = (d) => d && d >= q.start && d <= q.end;

  // G1 — Total sales: cash basis, attributed by the date the money arrived
  // (paidAt), never the invoice issue date.
  const paidInPeriod = data.invoices.filter((i) => i.status === "paid" && inPeriod(i.paidAt || i.date));
  const G1 = paidInPeriod.reduce((s, i) => s + invTotal(i), 0);
  // G3 — All GST-free (NDIS supports, s38-38). G2 (exports) = $0 for this use case.
  const G3 = G1;
  // 1A — GST on sales: $0 because all sales are GST-free.
  const oneA = 0;

  // G11 — Non-capital purchases in period.
  const expInPeriod = data.expenses.filter((e) => inPeriod(e.date));
  const G11 = expInPeriod.reduce((s, e) => s + Number(e.amount || 0), 0);
  // 1B — GST credits: GST paid on eligible expenses, adjusted for business-use %.
  const oneB = expInPeriod.reduce((s, e) => s + gstCreditFor(e, true), 0);

  // Net GST position for the quarter (positive = you receive a refund).
  const net = oneB - oneA;

  const Row = ({ label, code, amount, sub, highlight }) => (
    <div style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "11px 0",
      borderBottom: "1px solid var(--line-2)" }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13.5, fontWeight: highlight ? 700 : 500 }}>{label}</div>
        {sub && <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 2, lineHeight: 1.5 }}>{sub}</div>}
      </div>
      <div style={{ textAlign: "right", minWidth: 70 }}>
        <div style={{ fontSize: 11, color: "var(--tx-3)", marginBottom: 1 }}>{code}</div>
        <div className="num" style={{ fontSize: 15, fontWeight: highlight ? 700 : 600,
          color: highlight ? (net >= 0 ? "var(--good)" : "var(--warn)") : "var(--tx)" }}>
          {money(amount)}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="hero">
        <div className="eyebrow">Business Activity Statement · {fyLabel(fy)}</div>
        <div style={{ fontSize: 13.5, color: "var(--tx-2)", marginTop: 8, lineHeight: 1.6 }}>
          Quarterly GST summary. Use these figures when completing your BAS in MyGov or with your BAS agent. Figures are on a <b>cash basis</b> — income when invoices are marked paid, expenses when dated.
        </div>
      </div>

      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 10 }}>Select quarter</div>
        <div className="tabnav" style={{ marginBottom: 0 }}>
          {quarters.map((q2, i) => (
            <button key={i} data-on={qIdx === i ? 1 : 0} onClick={() => setQIdx(i)}
              style={{ fontSize: 12.5 }}>{q2.label}</button>
          ))}
        </div>
        <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 10 }}>
          {q.range} · Due {new Date(q.due + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}
        </div>
      </div>

      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 4 }}>GST on sales</div>
        <Row label="Total sales" code="G1" amount={G1}
          sub="All invoices marked paid in this quarter" />
        <Row label="GST-free sales" code="G3" amount={G3}
          sub="NDIS supports are GST-free under s38-38 of the GST Act" />
        <Row label="GST collected on sales" code="1A" amount={oneA}
          sub="$0 — no GST charged on GST-free NDIS income" />
      </div>

      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 4 }}>GST credits on purchases</div>
        <Row label="Non-capital purchases" code="G11" amount={G11}
          sub="Total business expenses recorded in this quarter" />
        <Row label="GST credits" code="1B" amount={oneB}
          sub={expInPeriod.filter((e) => Number(e.gstAmount || 0) > 0).length
            ? `From ${expInPeriod.filter((e) => Number(e.gstAmount || 0) > 0).length} expense${expInPeriod.filter((e) => Number(e.gstAmount || 0) > 0).length === 1 ? "" : "s"} with GST recorded, adjusted for business-use %`
            : "No GST recorded on expenses this quarter"} />
      </div>

      <div className="panel">
        <Row label={net >= 0 ? "GST refund due to you" : "GST payable to ATO"}
          code={net >= 0 ? "Refund" : "Payable"} amount={Math.abs(net)} highlight />
        <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.65, marginTop: 14 }}>
          {paidInPeriod.length === 0 && expInPeriod.length === 0
            ? (data.invoices.some((i) => i.status === "paid") || data.expenses.length
                ? "Nothing recorded in this quarter. Try a different quarter above, your figures may sit in another one."
                : "No invoices marked paid and no expenses recorded yet this financial year.")
            : net >= 0
              ? `You can claim back ${money(net)} in GST credits this quarter. Enter 1A and 1B in your BAS.`
              : `You owe ${money(Math.abs(net))} in net GST this quarter.`}
        </div>
      </div>

      <div className="callout" style={{ fontSize: 12.5, lineHeight: 1.65 }}>
        These figures are a reference prepared from your SupportFlow records. Verify them before lodging — your BAS agent or registered tax agent is the right person to check and lodge. Lodge via MyGov Business Portal or through your BAS agent.
      </div>
    </>
  );
}


/* ---------------- Mark paid (date + amount, app-flow-review D3) ---------------- */
function MarkPaidSheet({ inv, onSave, onCancel }) {
  const [paidAt, setPaidAt] = useState(localToday());
  const already = hasAmountPaid(inv) ? Number(inv.amountPaid) : 0;
  const [amount, setAmount] = useState((already > 0 ? already : invTotal(inv)).toFixed(2));
  return (
    <div className="callout" style={{ marginTop: 8, textAlign: "left" }}>
      <div style={{ fontWeight: 600, marginBottom: 8 }}>Mark invoice #{inv.number} paid</div>
      <div className="two" style={{ marginBottom: 8 }}>
        <label className="f" style={{ marginBottom: 0 }}><span>Date the money arrived</span><AuDateInput value={paidAt} onChange={setPaidAt} /></label>
        <label className="f" style={{ marginBottom: 0 }}><span>Total received so far</span><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
      </div>
      <div style={{ fontSize: 12.5, color: "var(--tx-2)", marginBottom: 8, lineHeight: 1.5 }}>
        {already > 0
          ? `${money(already)} is already recorded. Enter the total received so far, including that amount. If another $20 arrives, add it to ${money(already)} and enter the new total.`
          : "Enter the total received. Leave the invoice total if it has been paid in full."}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn" style={{ minHeight: 44 }} disabled={!paidAt || isNaN(Number(amount))} onClick={() => onSave({ paidAt, amountPaid: Number(amount) })}>Save total received</button>
        <button className="btn ghost" style={{ minHeight: 44 }} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
const markPaid = (data, id, { paidAt, amountPaid }) => ({
  ...data,
  invoices: data.invoices.map((i) => (i.id === id ? { ...i, status: "paid", paidAt, amountPaid } : i)),
  chaseEvents: [...(data.chaseEvents || []), { id: uid(), invoiceId: id, type: "paid", at: paidAt, summary: `total received ${money(amountPaid)}` }],
});

/* ---------------- Payment tracker access (paywall) ----------------
   Unlocked = the server says this Google account has a paid tracker
   (A$29 add-on, Premium, or an older tracker purchase), plus a seat for
   this device. A second device is the separate A$29 licence add-on, not a
   tracker price. Written only by the Stripe webhook. The last answer is
   cached so the screens work offline. Server-side auto-send re-checks the
   unlock itself, so editing this cache can't send anything. */
function useTrackerAccess() {
  const [st, setSt] = useState(() => {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem("sf_tracker_access_v1") || "null"); } catch (e) { }
    let preview = false;
    try { preview = localStorage.getItem(TRACKER_PREVIEW_FLAG) === "1"; } catch (e) { }
    return { phase: preview ? "unlocked" : cached?.unlocked ? "unlocked" : "loading", preview, cfg: null, session: null, deviceId: "", product: cached?.product || null, error: "" };
  });
  const ref = useRef({});
  const post = async (body) => {
    const r = await fetch(TRACKER_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deviceId: ref.current.deviceId, session: ref.current.session?.token, ...body }) });
    const d = await r.json().catch(() => ({}));
    return { status: r.status, data: d };
  };
  const refresh = async () => {
    try {
      const sp = new URLSearchParams(location.search);
      if (sp.get("trackerpreview") === "1") localStorage.setItem(TRACKER_PREVIEW_FLAG, "1");
      if (sp.get("trackerpreview") === "0") localStorage.removeItem(TRACKER_PREVIEW_FLAG);
    } catch (e) { }
    const preview = (() => { try { return localStorage.getItem(TRACKER_PREVIEW_FLAG) === "1"; } catch (e) { return false; } })();
    ref.current.deviceId = await licenceDeviceId();
    ref.current.session = await licGet("session");
    let cfg = null;
    try { cfg = await (await fetch(TRACKER_API + "?action=config", { cache: "no-store" })).json(); } catch (e) { }
    // Offline / signed-out fallback: the last server answer for this account, or the owner preview flag.
    const cachedUnlocked = (() => { try { const c = JSON.parse(localStorage.getItem("sf_tracker_access_v1") || "null"); return !!(c && c.unlocked && (!ref.current.session?.sub || c.sub === ref.current.session.sub)); } catch (e) { return false; } })();
    if (!ref.current.session?.token) { setSt((c) => ({ ...c, cfg, preview, phase: preview ? "unlocked" : "signedout" })); return; }
    try {
      const { status, data } = await post({ action: "status" });
      if (status === 401) { setSt((c) => ({ ...c, cfg, preview, phase: preview ? "unlocked" : "signedout" })); return; }
      if (status >= 400) throw new Error(data.error || "error");
      try { localStorage.setItem("sf_tracker_access_v1", JSON.stringify({ unlocked: !!data.unlocked, product: data.product, sub: ref.current.session.sub })); } catch (e) { }
      setSt((c) => ({ ...c, cfg, preview, session: ref.current.session, phase: data.unlocked || preview ? "unlocked" : "locked", paid: !!data.paid, devices: data.devices || 0, sms: data.sms || null, deviceLimit: !!data.deviceLimit, product: data.product, serverPrefs: data.prefs, autosendServer: !!data.autosendServer, autosendDryRun: !!data.autosendDryRun }));
    } catch (e) {
      setSt((c) => ({ ...c, cfg, preview, session: ref.current.session, phase: preview || cachedUnlocked ? "unlocked" : "offline" }));
    }
  };
  useEffect(() => {
    refresh();
    // Back from Stripe: the webhook unlocks; poll briefly until it lands.
    let n = 0, t = null;
    try {
      if (new URLSearchParams(location.search).get("tracker") === "success") {
        const tick = async () => { await refresh(); if (++n < 8) t = setTimeout(tick, 2500); };
        t = setTimeout(tick, 1500);
      }
    } catch (e) { }
    return () => t && clearTimeout(t);
  }, []);
  const signIn = async (idToken) => {
    ref.current.deviceId = ref.current.deviceId || await licenceDeviceId();
    const { data } = await post({ action: "signin", idToken });
    if (data.session) { const s = licenceSessionInfo(data.session); await licSet("session", s); LICENCE_CTX.session = s.token; }
    else setSt((c) => ({ ...c, error: data.error || "Sign-in failed." }));
    await refresh();
  };
  const buy = async (product) => {
    setSt((c) => ({ ...c, busy: product, error: "" }));
    try {
      const { data } = await post({ action: "checkout", product });
      if (data.url) { location.href = data.url; return; }
      setSt((c) => ({ ...c, busy: null, error: data.error || "Couldn't start checkout." }));
    } catch (e) { setSt((c) => ({ ...c, busy: null, error: "You're offline. Connect and try again." })); }
  };
  return { ...st, refresh, signIn, buy, post };
}

function TrackerUpsell({ access, owed, count, go }) {
  // One short card. The tracker is A$29 on top of Basic. Premium, second
  // device is not pitched here: Premium is not an upgrade path for
  // someone who already owns Basic, 
  // once it is unlocked.
  const tracker = (access.cfg?.offer || []).find((o) => o.id === "tracker" && !o.retired && (o.available || access.preview));
  const canBuy = access.phase === "locked" && !access.deviceLimit;
  const needsBasic = canBuy && !access.paid;
  return (
    <div className="panel" style={{ borderColor: "var(--brass)" }}>
      <div className="eyebrow" style={{ color: "var(--brass)" }}>Overdue invoice payment tracker</div>
      <div className="disp" style={{ fontSize: 24, margin: "6px 0 8px" }}>Get paid on time without chasing</div>
      {count > 0 && <div style={{ fontSize: 14, marginBottom: 10 }}>You're owed <b>{money(owed)}</b> across {count} invoice{count === 1 ? "" : "s"}.</div>}
      <div style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--tx-2)" }}>
        ✓ Counts business days on every invoice you send<br />
        ✓ Reminder at day 7, firmer one at day 12. You can edit both<br />
        ✓ Day 20: a complaint draft for you to file. Nothing is filed for you
      </div>
      {access.phase === "signedout" && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 13, marginBottom: 8 }}>Sign in with Google so your licence follows you.</div>
          <a className="btn" style={{ display: "inline-flex", minHeight: 44, alignItems: "center" }} href={BUY_URL}>Sign in</a>
        </div>
      )}
      {access.phase === "locked" && access.deviceLimit && <div style={{ fontSize: 13, marginTop: 12 }}>The overdue invoice payment tracker is already in use on your other device.</div>}
      {canBuy && tracker && !needsBasic && (
        <button className="btn" style={{ width: "100%", marginTop: 12, minHeight: 48 }} disabled={!!access.busy} onClick={() => access.buy(tracker.id)}>
          {access.busy === tracker.id ? "One moment..." : `Add overdue invoice payment tracker · A$${tracker.priceAud} once`}
        </button>
      )}
      {needsBasic && (
        <a className="btn" style={{ width: "100%", marginTop: 12, minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center" }} href={BUY_URL}>
          Overdue payment reminders are part of Full. Unlock everything for A$99
        </a>
      )}
      {canBuy && !tracker && !needsBasic && <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 12 }}>The overdue invoice payment tracker isn't available to buy yet.</div>}
      {access.phase === "offline" && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 12 }}>Connect to the internet to unlock the overdue invoice payment tracker.</div>}
      {access.phase === "loading" && <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 12 }}>Checking…</div>}
      {access.error && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 10 }}>{access.error}</div>}
      <button className="btn ghost" style={{ width: "100%", marginTop: 10, minHeight: 44 }} onClick={() => go("summary", "invoices")}>See my invoices</button>
    </div>
  );
}

const copyText = (t) => { try { navigator.clipboard.writeText(t); return true; } catch (e) { return false; } };
const urlB64ToUint8 = (b) => { const s = atob((b + "=".repeat((4 - (b.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
const isIOS = () => /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/* ---------------- Payment tracker (brief screens 2-8) ---------------- */
function PaymentTracker({ data, save, go, access, server, setServer }) {
  const [view, setView] = useState("list");
  const [sel, setSel] = useState(null);       // invoice id
  const [stageSel, setStageSel] = useState(1);
  const [filter, setFilter] = useState(() => (data.invoices.some((i) => isAwaitingPayment(i) && invoiceChase(i, data, localToday())?.stage >= 1) ? "action" : "all"));
  const [paying, setPaying] = useState(null);
  const [logForm, setLogForm] = useState(null);
  const s = trackerSettingsOf(data);
  const setS = (p) => save({ ...data, trackerSettings: { ...s, ...p } });
  const asOf = localToday();
  const open = data.invoices.filter(isAwaitingPayment);
  const rows = data.invoices.filter((i) => i.status !== "draft").map((i) => ({ i, c: invoiceChase(i, data, asOf), r: resolve(i, data) }));
  const needs = (x) => x.c && x.c.stage >= 1 && !x.c.paused;
  const shown = rows.filter((x) => (filter === "all" ? isAwaitingPayment(x.i) : filter === "paid" ? isFullyPaid(x.i) : needs(x)))
    .sort((a, b) => (b.c?.bd || 0) - (a.c?.bd || 0) || (a.i.paidAt < b.i.paidAt ? 1 : -1));
  const owed = open.reduce((n, i) => n + ovBalanceDue(i), 0);
  const inv = sel ? data.invoices.find((i) => i.id === sel) : null;
  const setInv = (id, p) => save({ ...data, invoices: data.invoices.map((i) => (i.id === id ? { ...i, ...p } : i)) });
  const addEvent = (ev) => save({ ...data, chaseEvents: [...(data.chaseEvents || []), { id: uid(), at: localToday(), ...ev }] });

  // Turning automatic reminders on syncs immediately. Later changes sync from
  // App, so a sent invoice is uploaded even if this screen is not open.
  const syncNow = (prefsOverride) => syncTrackerNow(data, access, prefsOverride, setServer);

  if (access.phase !== "unlocked") return <TrackerUpsell access={access} owed={owed} count={open.length} go={go} />;

  const chip = (k, label, n) => (
    <button key={k} className={"btn" + (filter === k ? "" : " ghost")} style={{ minHeight: 44, flex: 1 }} onClick={() => setFilter(k)} aria-pressed={filter === k}>{label}{n != null ? ` (${n})` : ""}</button>
  );
  const back = (v = "list") => <button className="btn ghost" style={{ minHeight: 44, marginBottom: 12 }} onClick={() => setView(v)}>← Back</button>;

  if (view === "detail" && inv) {
    const c = invoiceChase(inv, data, asOf);
    const r = resolve(inv, data);
    const ev = (data.chaseEvents || []).filter((e) => e.invoiceId === inv.id).sort((a, b) => (a.at < b.at ? -1 : 1));
    const srv = server.status[inv.id];
    return (
      <div className="band">
        {back()}
        <div className="panel">
          <div className="eyebrow">Invoice #{inv.number} · {planLabel(r.pt?.planType)}</div>
          <div className="disp" style={{ fontSize: 24, marginTop: 4 }}>{money(invTotal(inv))} · {r.billToName || "No payer"}</div>
          <div style={{ fontSize: 13.5, marginTop: 8, lineHeight: 1.7 }}>
            Sent {inv.sentAt ? fmtAu(inv.sentAt) : "—"}{inv.sentAtEstimated ? " (estimated from the issue date, tap Edit to fix)" : ""} · Due {inv.due ? fmtAu(inv.due) : "—"}<br />
            {c && <>{c.bd} business day{c.bd === 1 ? "" : "s"} since sent · <span className={"pill " + STAGE_TONE[c.stage]}>{c.label}</span>{c.next ? <> · next step {fmtAu(c.next)}</> : null}</>}
            {inv.status === "paid" && <>Paid {inv.paidAt ? fmtAu(inv.paidAt) : ""} · {money(invAmountPaid(inv))} received</>}
          </div>
          {srv?.stageSent > 0 && <div style={{ fontSize: 12.5, color: "var(--good)", marginTop: 6 }}>Step {srv.stageSent} sent automatically {srv.sentAt ? fmtAu(srv.sentAt.slice(0, 10)) : ""}.</div>}
          {srv?.stop === "unsubscribed" && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 6 }}>The payer asked not to get automatic reminders. Contact them yourself.</div>}
          <label className="f" style={{ marginTop: 12 }}><span>Date sent</span><AuDateInput value={inv.sentAt || ""} onChange={(v) => setInv(inv.id, { sentAt: v, sentAtEstimated: false })} /></label>
        </div>
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 8 }}>Timeline</div>
          <div style={{ fontSize: 13.5, lineHeight: 1.8 }}>
            {inv.sentAt && <div>{fmtAu(inv.sentAt)} · Invoice sent</div>}
            {ev.map((e) => <div key={e.id}>{fmtAu(e.at)} · {CHASE_TYPES[e.type] || e.type}{e.summary ? ` · ${e.summary}` : ""}</div>)}
          </div>
        </div>
        {isAwaitingPayment(inv) && (
          <div style={{ display: "grid", gap: 8 }}>
            {[1, 2].map((n) => <button key={n} className={"btn" + (c && c.stage === n ? "" : " ghost")} style={{ minHeight: 48 }} onClick={() => { setStageSel(n); setView("message"); }}>
              {c?.payerType === "agency" ? (n === 1 ? "Portal check reminder" : "Hold/rejection check") : n === 1 ? "Review reminder 1 (day 7)" : "Review reminder 2 (day 12)"}</button>)}
            <button className={"btn" + (c && c.stage === 3 ? "" : " ghost")} style={{ minHeight: 48 }} onClick={() => setView("draft")}>NDIA {c?.payerType === "agency" ? "enquiry" : "complaint"} draft</button>
            <button className="btn ghost" style={{ minHeight: 48 }} onClick={() => setLogForm({ type: "call", summary: "", at: localToday() })}>Log a call or reply</button>
            <button className="btn ghost" style={{ minHeight: 48 }} onClick={() => setInv(inv.id, { chase: { ...(inv.chase || {}), paused: !c?.paused } })}>{c?.paused ? "Resume chasing" : "Pause chasing"}</button>
            <button className="btn" style={{ minHeight: 48 }} onClick={() => setPaying(inv.id)}>Mark paid</button>
          </div>
        )}
        {logForm && (
          <div className="callout" style={{ marginTop: 10 }}>
            <label className="f"><span>What happened</span>
              <select value={logForm.type} onChange={(e) => setLogForm({ ...logForm, type: e.target.value })}>
                <option value="call">Phone call</option><option value="reply">Reply received</option><option value="complaint_pm">Complaint to plan manager</option><option value="complaint_ndia">NDIA complaint filed</option><option value="note">Note</option>
              </select></label>
            <label className="f"><span>Date</span><AuDateInput value={logForm.at} onChange={(v) => setLogForm({ ...logForm, at: v })} /></label>
            <label className="f"><span>Summary</span><input value={logForm.summary} placeholder='e.g. "They said next week"' onChange={(e) => setLogForm({ ...logForm, summary: e.target.value })} /></label>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" style={{ minHeight: 44 }} onClick={() => { addEvent({ invoiceId: inv.id, ...logForm }); setLogForm(null); }}>Save</button>
              <button className="btn ghost" style={{ minHeight: 44 }} onClick={() => setLogForm(null)}>Cancel</button>
            </div>
          </div>
        )}
        {paying === inv.id && <MarkPaidSheet inv={inv} onCancel={() => setPaying(null)} onSave={(p) => { save(markPaid(data, inv.id, p)); setPaying(null); }} />}
      </div>
    );
  }

  if (view === "message" && inv) {
    const msgs = trackerMessages(inv, data);
    const m = msgs[stageSel];
    const c = invoiceChase(inv, data, asOf);
    const fill = (t) => trackerFillDynamic(t, { sentAt: inv.sentAt, state: s.state, asOf });
    const edit = (p) => setInv(inv.id, { chase: { ...(inv.chase || {}), custom: { ...((inv.chase && inv.chase.custom) || {}), [stageSel]: { ...m, ...p } } } });
    const toWorker = msgs.payerType === "agency";
    const when = c?.dates?.[stageSel - 1];
    return (
      <div className="band">
        {back("detail")}
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 8 }}>{toWorker ? "Reminder to you" : `Reminder ${stageSel}`} · invoice #{inv.number}</div>
          {s.autoSend && !inv.chase?.paused && when && <div className="callout" style={{ marginBottom: 10 }}>
            {toWorker ? "SupportFlow will remind you" : "SupportFlow will send this automatically"} on {fmtAu(when)} if the invoice is still unpaid. Change anything below and the new text is what goes.</div>}
          {!toWorker && <label className="f"><span>To</span><input value={msgs.to} readOnly /></label>}
          {!toWorker && !msgs.to && <div style={{ fontSize: 12.5, color: "var(--warn)", marginBottom: 8 }}>No email address for this payer. Add one in People.</div>}
          <label className="f"><span>Subject</span><input value={m.subject} onChange={(e) => edit({ subject: e.target.value })} /></label>
          <label className="f"><span>Message</span><textarea rows={14} value={m.body} onChange={(e) => edit({ body: e.target.value })} /></label>
          <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 10 }}>{"{bdays}"} and {"{reply_by}"} are filled in on the day it's sent. The participant is named by first name and initial unless you turn on NDIS numbers in settings.</div>
          <div style={{ display: "grid", gap: 8 }}>
            {!toWorker && <a className="btn" style={{ minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center" }}
              href={`mailto:${encodeURIComponent(msgs.to || "")}?subject=${encodeURIComponent(fill(m.subject))}&body=${encodeURIComponent(fill(m.body) + "\n\n(Remember to attach the invoice PDF before sending)")}`}
              onClick={() => setTimeout(() => { if (confirm("Did you send it?")) addEvent({ invoiceId: inv.id, type: stageSel === 1 ? "nudge1" : "nudge2", summary: "from my email" }); }, 1200)}>Send now from my email</a>}
            <button className="btn ghost" style={{ minHeight: 44 }} onClick={() => copyText(fill(m.subject) + "\n\n" + fill(m.body))}>Copy text</button>
            {!toWorker && <button className="btn ghost" style={{ minHeight: 44 }} onClick={() => addEvent({ invoiceId: inv.id, type: stageSel === 1 ? "nudge1" : "nudge2", summary: "sent another way" })}>I sent it another way</button>}
            {inv.chase?.custom?.[stageSel] && <button className="btn ghost" style={{ minHeight: 44 }} onClick={() => { const cu = { ...inv.chase.custom }; delete cu[stageSel]; setInv(inv.id, { chase: { ...inv.chase, custom: cu } }); }}>Reset to the standard wording</button>}
          </div>
        </div>
      </div>
    );
  }

  if (view === "draft" && inv) {
    const d = trackerMessages(inv, data)[3];
    const fill = (t) => trackerFillDynamic(t, { sentAt: inv.sentAt, state: s.state, asOf });
    return (
      <div className="band">
        {back("detail")}
        <div className="callout">This is a draft for you to file. SupportFlow never files anything with the NDIA for you{s.autoSend ? ", and at the last step it emails this draft to you, not to anyone else" : ""}. The NDIS Commission doesn't handle unpaid invoices; contact it only about conduct, or if supports to the participant may stop.</div>
        {d.fields.map(([k, v]) => (
          <div className="panel" key={k} style={{ padding: 12 }}>
            <div className="eyebrow">{k}</div>
            <div style={{ fontSize: 13.5, whiteSpace: "pre-wrap", margin: "6px 0" }}>{fill(v)}</div>
            <button className="btn ghost tiny" style={{ minHeight: 36 }} onClick={() => copyText(fill(v))}>Copy</button>
          </div>
        ))}
        <div style={{ display: "grid", gap: 8 }}>
          <a className="btn" style={{ minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center" }} href="https://www.ndis.gov.au/contact/feedback-and-complaints" target="_blank" rel="noopener">Open the NDIA feedback form</a>
          <a className="btn ghost" style={{ minHeight: 48, display: "flex", alignItems: "center", justifyContent: "center" }} href="tel:1800800110">Call the NDIA 1800 800 110</a>
          <button className="btn ghost" style={{ minHeight: 44 }} onClick={() => addEvent({ invoiceId: inv.id, type: "complaint_ndia", summary: "" })}>I filed it</button>
        </div>
      </div>
    );
  }

  if (view === "patterns") {
    const pats = trackerPatterns(data);
    return (
      <div className="band">
        {back()}
        {pats.length === 0 && <div className="empty">Patterns show here once you've sent a few invoices.</div>}
        {pats.map((g) => (
          <div className="panel" key={g.key}>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{g.name}</div>
            <div style={{ fontSize: 13, color: "var(--tx-2)", marginTop: 4 }}>Late on {g.late} of {g.inv.length} invoices · average {g.avg} business days · {money(g.owed)} owed now</div>
            {g.rules.map((t) => <div key={t} style={{ fontSize: 13, marginTop: 6, color: "var(--warn)" }}>• {t}</div>)}
          </div>
        ))}
        <button className="btn" style={{ minHeight: 48, width: "100%" }} onClick={() => setView("report")}>Export evidence</button>
      </div>
    );
  }

  if (view === "report") return <TrackerReport data={data} onBack={() => setView("list")} />;

  if (view === "settings") {
    const enableAuto = async (on) => {
      if (on && !/^\S+@\S+\.\S+$/.test(s.replyTo || "")) { setServer((c) => ({ ...c, msg: "Add your email address first, so replies come back to you." })); return; }
      if (on && !confirm("Turn on automatic emails?\n\nSupportFlow will keep a minimal, encrypted copy of your unpaid invoices (invoice number, amount, dates, the payer's email and the message text) on its server so it can send reminders when your phone is off. Reminders go from a SupportFlow address with replies to you. The day-20 complaint draft is emailed to you only.")) return;
      setS({ autoSend: on });
      if (!access.preview) { if (on) await syncNow({ autoSend: true }); else await access.post({ action: "forget" }); }
    };
    const enablePush = async () => {
      try {
        if (isIOS() && !licenceStandalone()) { setServer((c) => ({ ...c, msg: "On iPhone and iPad, add SupportFlow to your Home Screen first (Share → Add to Home Screen, iOS 16.4 or later), then turn this on from the Home Screen app." })); return; }
        if (!("PushManager" in window) || !navigator.serviceWorker) { setServer((c) => ({ ...c, msg: "This browser can't show notifications." })); return; }
        const key = access.cfg?.vapidPublicKey;
        if (!key) { setServer((c) => ({ ...c, msg: "Notifications aren't set up on the server yet." })); return; }
        if ((await Notification.requestPermission()) !== "granted") { setServer((c) => ({ ...c, msg: "Notifications were not allowed. You can change this in your browser settings." })); return; }
        const reg = await navigator.serviceWorker.ready;
        const subn = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8(key) });
        const { status } = await access.post({ action: "push", subscription: subn.toJSON() });
        setServer((c) => ({ ...c, msg: status < 400 ? "Notifications are on for this device." : "Couldn't turn notifications on." }));
      } catch (e) { setServer((c) => ({ ...c, msg: "Couldn't turn notifications on: " + (e.message || e) })); }
    };
    const loadLog = async () => { const { data: d } = await access.post({ action: "log" }); setServer((c) => ({ ...c, log: d.log || [] })); };
    return (
      <div className="band">
        {back()}
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Automatic emails</div>
          <label className="f"><span>Your email (replies come here)</span><input type="email" value={s.replyTo} onChange={(e) => setS({ replyTo: e.target.value })} /></label>
          <label className="check" style={{ marginBottom: 10 }}><input type="checkbox" checked={!!s.autoSend} onChange={(e) => enableAuto(e.target.checked)} /><span>Send reminders automatically at day 7 and day 12, and email me the NDIA draft at day 20</span></label>
          <label className="check" style={{ marginBottom: 10 }}><input type="checkbox" checked={!!s.includeNdis} onChange={(e) => setS({ includeNdis: e.target.checked })} /><span>Include the participant's NDIS number (only with their consent)</span></label>
          <label className="check" style={{ marginBottom: 10 }}><input type="checkbox" checked={s.notifyEmail !== false} onChange={(e) => setS({ notifyEmail: e.target.checked })} /><span>Also email me when a reminder goes out (to the address above)</span></label>
          {server.msg && <div style={{ fontSize: 12.5, color: "var(--warn)", marginBottom: 8 }}>{server.msg}</div>}
          <button className="btn ghost" style={{ minHeight: 44, marginRight: 8 }} onClick={enablePush}>Turn on phone notifications</button>
          <button className="btn ghost" style={{ minHeight: 44 }} onClick={loadLog}>What was sent</button>
          {server.log && <div style={{ marginTop: 10, fontSize: 12.5, lineHeight: 1.7 }}>
            {server.log.length === 0 ? "Nothing sent yet." : server.log.map((l, k) => <div key={k}>{fmtAu(l.created_at.slice(0, 10))} · #{l.invoice_no || "—"} · {l.channel} to {l.recipient_masked || "—"} · {l.status}{l.subject ? ` · ${l.subject}` : ""}</div>)}
          </div>}
        </div>
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Counting business days</div>
          <label className="f"><span>Your state (for public holidays)</span>
            <select value={s.state} onChange={(e) => setS({ state: e.target.value })}>{TRACKER_STATES.map((x) => <option key={x}>{x}</option>)}</select></label>
          {[["plan", "Plan managed"], ["self", "Self managed"], ["agency", "NDIA managed"]].map(([k, l]) => (
            <label className="f" key={k}><span>{l}: business days for each step</span>
              <input value={(s.thresholds[k] || []).join(", ")} onChange={(e) => {
                const n = e.target.value.split(/[,\s]+/).map(Number).filter((x) => x > 0);
                if (n.length === 3 && n[0] < n[1] && n[1] < n[2]) setS({ thresholds: { ...s.thresholds, [k]: n } });
              }} /></label>
          ))}
        </div>
      </div>
    );
  }

  const needCount = rows.filter(needs).length;
  const hasSent = rows.some((x) => x.i.status === "sent" || isAwaitingPayment(x.i));
  const emailOk = /^\S+@\S+\.\S+$/.test(s.replyTo || "");
  return (
    <div className="band">
      <div className="panel">
        <div className="eyebrow">Money owed to you</div>
        <div className="disp num" style={{ fontSize: 30, marginTop: 6 }}>{money(owed)}</div>
        <div style={{ fontSize: 13.5, color: "var(--tx-2)", marginTop: 4 }}>{open.length} invoice{open.length === 1 ? "" : "s"} waiting · {needCount} need action</div>
      </div>
      <div className="panel" style={{ padding: 12, marginBottom: 12, borderColor: s.autoSend ? "var(--good)" : "var(--brass)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
            <b>Automatic reminders: {s.autoSend ? "On" : "Off"}</b>
            <div style={{ color: "var(--tx-2)", fontSize: 12.5 }}>
              {s.autoSend
                ? (access.autosendServer === false
                  ? "Automatic reminders are switched on here, but sending is switched off on the server for now."
                  : access.autosendDryRun
                    ? "Automatic reminders are on, but SupportFlow is still in test mode and is not emailing anyone yet."
                    : `Day 7 and day 12 emails go out for you. Replies come to ${s.replyTo || "your email"}.`)
                : emailOk ? "Switch on to send day 7 and day 12 reminders for you. Until then you review and send each one." : "Add your email in Settings to turn on day 7 and day 12 reminders. Until then you review and send each one."}
            </div>
          </div>
          {!s.autoSend && <button className="btn tiny" style={{ minHeight: 40 }} onClick={() => setView("settings")}>Set up</button>}
        </div>
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
        {chip("action", "Needs action", needCount)}{chip("all", "Waiting", open.length)}{chip("paid", "Paid", null)}
      </div>
      {shown.length === 0 && (
        <div className="empty">
          {!hasSent && filter !== "paid"
            ? <>Nothing to track yet. Mark an invoice as <b>Sent</b> and it appears here, and the day count starts.</>
            : filter === "action" ? <>Nothing needs chasing today.{open.length > 0 ? <> <button className="btn ghost tiny" style={{ marginLeft: 6 }} onClick={() => setFilter("all")}>See waiting invoices</button></> : null}</>
            : "Nothing here yet."}
        </div>
      )}
      {shown.map(({ i, c, r }) => (
        <div className="panel" key={i.id} style={{ padding: 12 }}>
          <button style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }} onClick={() => { setSel(i.id); setView("detail"); }} aria-label={`Open invoice ${i.number}`}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <div style={{ fontWeight: 600, fontSize: 14.5 }}>{r.billToName || "No payer"}</div>
              <div className="num" style={{ fontWeight: 600 }}>{money(isAwaitingPayment(i) ? ovBalanceDue(i) : invTotal(i))}</div>
            </div>
            <div style={{ fontSize: 13, color: "var(--tx-2)", marginTop: 3 }}>
              #{i.number} · {(r.client || "").split(/\s+/).map((w) => w[0]).join("")} · {isFullyPaid(i) ? `Paid ${i.paidAt ? fmtAu(i.paidAt) : ""}` : isPartPaid(i) ? `Part paid · ${money(ovBalanceDue(i))} still owed` : c ? `Sent ${c.bd} business day${c.bd === 1 ? "" : "s"} ago` : "No sent date"}
              {c && <> · <span className={"pill " + STAGE_TONE[c.stage]}>{c.paused ? "Paused" : c.label}</span></>}
            </div>
          </button>
          {c && c.stage >= 1 && !c.paused && (
            <button className="btn" style={{ width: "100%", minHeight: 48, marginTop: 10 }} onClick={() => { setSel(i.id); if (c.stage === 3) setView("draft"); else { setStageSel(c.stage); setView("message"); } }}>
              {c.stage === 3 ? "Open the NDIA draft" : c.payerType === "agency" ? "Check the portal" : s.autoSend ? "View the reminder" : "Review the reminder"}
            </button>
          )}
        </div>
      ))}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {[["patterns", "Patterns", "Who pays late"], ["report", "Report", "Export history"], ["settings", "Settings", "Reminders"]].map(([v, l, sub]) => (
          <button key={v} className="btn ghost" style={{ minHeight: 56, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, lineHeight: 1.2, minWidth: 0, padding: "6px 4px", textAlign: "center" }} onClick={() => setView(v)}>
            {l}<span style={{ fontSize: 10.5, fontWeight: 400, color: "var(--tx-3)" }}>{sub}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function TrackerReport({ data, onBack }) {
  const fyStart = (() => { const t = localToday(); const y = Number(t.slice(0, 4)) - (t.slice(5, 7) < "07" ? 1 : 0); return `${y}-07-01`; })();
  const [from, setFrom] = useState(fyStart);
  const [to, setTo] = useState(localToday());
  const [payer, setPayer] = useState("");
  const [mode, setMode] = useState("accountant");
  const download = () => {
    const blob = new Blob([trackerCsv(data, { from, to, payer, mode })], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `supportflow-payments-${mode}-${from}-to-${to}.csv`; document.body.appendChild(a); a.click(); a.remove();
  };
  return (
    <div className="band">
      <button className="btn ghost" style={{ minHeight: 44, marginBottom: 12 }} onClick={onBack}>← Back</button>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 10 }}>Payment history report</div>
        <div className="two"><label className="f"><span>From</span><AuDateInput value={from} onChange={setFrom} /></label><label className="f"><span>To</span><AuDateInput value={to} onChange={setTo} /></label></div>
        <label className="f"><span>Plan manager</span><select value={payer} onChange={(e) => setPayer(e.target.value)}><option value="">All</option>{data.managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        <label className="f"><span>For</span><select value={mode} onChange={(e) => setMode(e.target.value)}><option value="accountant">My accountant (initials, no chase log)</option><option value="complaint">A complaint (full names and chase log)</option></select></label>
        <button className="btn" style={{ minHeight: 48, width: "100%" }} onClick={download}>Download CSV</button>
      </div>
    </div>
  );
}

function InvoiceList({ data, m, fy, save, newInvoice, open, go, billTick, setBillTick, listFilter }) {
  const [invFilter, setInvFilter] = useState(listFilter || "all");
  useEffect(() => { if (listFilter) setInvFilter(listFilter); }, [listFilter]);
  const [paying, setPaying] = useState(null);
  const allRows = [...m.inv].reverse();
  const FILTERS = [["all", "All"], ["draft", "Not sent"], ["sent", "Waiting"], ["overdue", "Overdue"], ["paid", "Paid"]];
  const inFilter = (i, k) => ovInFilter(i, k, localToday());
  const register = invFilter === "owing" ? [...data.invoices].reverse() : allRows;
  const rows = register.filter((i) => inFilter(i, invFilter));
  const nameOf = (id) => (data.participants.find((x) => x.id === id) || {}).name || "No participant";
  const unbilled = data.shifts.filter((x) => isBillable(x) && !shiftInvoice(x, data.invoices))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  // Billing everything happens from this one screen now, shifts and trips
  // both. A shift's matching same-day travel already rides along
  // automatically when you raise the invoice, this list is for the rest,
  // travel with no matching shift, or from a different day.
  const unbilledTrips = data.trips.filter((t) => t.billable && t.participantId && !tripInvoice(t, data.invoices))
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  // Shifts and trips are ticked together here, one shared selection, so
  // whichever mix you pick ends up on the same invoice. Scoped to one
  // participant at a time, a running total across two people wouldn't
  // mean anything.
  const tick = billTick.shiftIds;
  const tripTick = billTick.tripIds;
  const tickedShifts = data.shifts.filter((s) => tick.includes(s.id));
  const tickedTrips = data.trips.filter((t) => tripTick.includes(t.id));
  const tickedParticipantId = tickedShifts[0]?.participantId || tickedTrips[0]?.participantId || null;
  const toggleTick = (x) => {
    if (tick.includes(x.id)) { setBillTick({ ...billTick, shiftIds: tick.filter((id) => id !== x.id) }); return; }
    setBillTick(tickedParticipantId && tickedParticipantId !== x.participantId
      ? { shiftIds: [x.id], tripIds: [] }
      : { ...billTick, shiftIds: [...tick, x.id] });
  };
  const toggleTripTick = (t) => {
    if (tripTick.includes(t.id)) { setBillTick({ ...billTick, tripIds: tripTick.filter((id) => id !== t.id) }); return; }
    setBillTick(tickedParticipantId && tickedParticipantId !== t.participantId
      ? { shiftIds: [], tripIds: [t.id] }
      : { ...billTick, tripIds: [...tripTick, t.id] });
  };
  const tickedHours = tickedShifts.reduce((n, s) => n + shiftHours(s), 0);
  const tickedAmount = tickedShifts.reduce((n, s) => {
    const pt = data.participants.find((p) => p.id === s.participantId);
    if (pt && pt.nonNdis) return n + shiftHours(s) * (Number(pt.defaultRate) || 0);
    const c = classifyShift(s);
    if (!c || !c.item) return n;
    const rate = janCap((pt && pt.defaultCode === c.item.code && pt.defaultRate) ? Number(pt.defaultRate) : c.item.rate, c.item, data.profile, s.date);
    return n + c.hours * rate;
  }, 0) + tickedTrips.reduce((n, t) => n + tripValue(t, data.participants, m.kmRate), 0);

  return (
    <>
      <div className="bandhead" style={{ marginBottom: 14 }}>
        <div className="eyebrow">Your invoices</div>
      </div>

      {(unbilled.length > 0 || unbilledTrips.length > 0) && (
        <div className="band" style={{ paddingTop: 0 }}>
          <div className="panel">
            <div className="bandhead" style={{ marginBottom: 12 }}>
              <div className="eyebrow">Ready to bill</div>
              {(tick.length > 0 || tripTick.length > 0) && <div className="num" style={{ fontSize: 13.5, fontWeight: 600, color: "var(--tx)" }}>{money(tickedAmount)}</div>}
            </div>
            {unbilled.map((x) => (
              <label className="check" key={"s-" + x.id} style={{ marginBottom: 12, alignItems: "center" }}>
                <input type="checkbox" checked={tick.includes(x.id)} onChange={() => toggleTick(x)}
                  style={{ width: 17, height: 17, flex: "0 0 17px", accentColor: "var(--brass)" }} />
                <span style={{ flex: 1, color: "var(--tx)" }}>
                  <span style={{ fontWeight: 500 }}>{nameOf(x.participantId)}</span>
                  <span style={{ fontSize: 11.5, color: "var(--tx-3)", display: "block", marginTop: 1 }}>
                    {fmtDate(x.date)} · {x.start}–{x.end}
                  </span>
                </span>
                <span className="num" style={{ color: "var(--tx-3)" }}>{shiftHours(x).toFixed(2)}h</span>
              </label>
            ))}
            {unbilledTrips.map((t) => (
              <label className="check" key={"t-" + t.id} style={{ marginBottom: 12, alignItems: "center" }}>
                <input type="checkbox" checked={tripTick.includes(t.id)} onChange={() => toggleTripTick(t)}
                  style={{ width: 17, height: 17, flex: "0 0 17px", accentColor: "var(--brass)" }} />
                <span style={{ flex: 1, color: "var(--tx)" }}>
                  <span style={{ fontWeight: 500 }}>{nameOf(t.participantId)}</span>
                  <span style={{ fontSize: 11.5, color: "var(--tx-3)", display: "block", marginTop: 1 }}>
                    {fmtDate(t.date)} · travel
                  </span>
                </span>
                <span className="num" style={{ color: "var(--tx-3)" }}>{Number(t.km).toFixed(1)} km</span>
              </label>
            ))}
            {(tick.length > 0 || tripTick.length > 0) && (
              <button className="btn" style={{ width: "100%", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis" }}
                onClick={() => { newInvoice({ participantId: tickedParticipantId, shiftIds: billTick.shiftIds, tripIds: billTick.tripIds }); setBillTick({ shiftIds: [], tripIds: [] }); }}>
                Raise invoice for {nameOf(tickedParticipantId)}
              </button>
            )}
          </div>
        </div>
      )}

      {m.outstanding > 0 && (() => {
        // Sent and not yet paid in full. Drafts were never sent. A part payment stays here until the balance is gone.
        const unpaid = data.invoices.filter(isAwaitingPayment).sort((a, b) => ((a.due || "9999") < (b.due || "9999") ? -1 : 1));
        if (!unpaid.length) return null;
        return (
          <div className="band" style={{ paddingTop: 0 }}>
            <div className="panel">
              <div className="bandhead" style={{ marginBottom: 10 }}>
                <div className="eyebrow">Awaiting payment</div>
                <div className="num" style={{ fontSize: 13.5, fontWeight: 600, color: "var(--tx)" }}>{money(m.outstanding)}</div>
              </div>
              {unpaid.map((i) => {
                const overdue = isOverdue(i);
                return (
                  <div className="row" key={i.id} style={overdue ? { borderLeft: "4px solid var(--req)", paddingLeft: 10, background: "rgba(192,57,43,.10)", borderRadius: 8 } : undefined}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {resolve(i, data).client || "Untitled"}
                      </div>
                      <div style={{ fontSize: overdue ? 12 : 11, fontWeight: overdue ? 700 : 400, color: overdue ? "var(--req)" : "var(--tx-3)", marginTop: 2 }}>
                        {overdue && <span className="pill overdue" role="img" aria-label="Warning: overdue" style={{ marginRight: 6, border: "1px solid var(--req)" }}>&#9888; Overdue</span>}
                        {isPartPaid(i) && <span className="pill lower part" style={{ marginRight: 6 }}>Part paid</span>}
                        {i.due ? (overdue ? "Overdue since " : "Due ") + fmtDate(i.due) : "No due date"}
                        {isPartPaid(i) ? ` · ${money(invAmountPaid(i))} received` : ""}
                      </div>
                    </div>
                    <div className="num" style={{ fontSize: 13.5, fontWeight: 600 }}>{money(ovBalanceDue(i))}</div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {(allRows.length > 0 || invFilter === "owing") && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }} role="group" aria-label="Filter invoices">
          {FILTERS.map(([k, l]) => (
            <button key={k} className={"btn tiny" + (invFilter === k ? "" : " ghost")} style={{ minHeight: 40 }} aria-pressed={invFilter === k} onClick={() => setInvFilter(k)}>
              {l} ({allRows.filter((i) => inFilter(i, k)).length})
            </button>
          ))}
        </div>
      )}
      {invFilter === "owing" && <div style={{ fontSize: 12.5, color: "var(--tx-2)", margin: "-4px 0 10px" }}>Showing invoices still owed: waiting and overdue.</div>}
      <div className="band">
        {register.length > 0 && rows.length === 0 && <div className="empty">No invoices match this filter.</div>}
        {register.length === 0
          ? (
            <div className="empty">
              No invoices yet this year.<br />
              {(unbilled.length > 0 || unbilledTrips.length > 0)
                ? "Tick what's above once it's ready, and raise an invoice from there."
                : "Log a shift or a trip on the Work tab, and once it's ready it'll show up here to bill."}
            </div>
          )
          : rows.map((i) => {
            const displayStatus = invStatusKey(i);
            const chase = invoiceChase(i, data);
            return (
              <React.Fragment key={i.id}>
              <div className="row">
                <div style={{ flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => open({ ...i })}>
                  <div style={{ fontSize: 14, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{resolve(i, data).client || "Untitled"}</div>
                  <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 3, display: "flex", gap: 8, alignItems: "center" }}>
                    <span className="mono">#{i.number}</span><span>{fmtDate(i.date)}</span><span className={"pill lower " + displayStatus}>{INV_STATUS_LABEL[displayStatus]}</span>
                    {isPartPaid(i) && displayStatus !== "part" && <span className="pill lower part">Part paid</span>}
                    {chase && chase.stage >= 1 && <span className={"pill lower " + STAGE_TONE[chase.stage]}>{chase.label}</span>}
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="num" style={{ fontSize: 15, fontWeight: 600 }}>{money(isAwaitingPayment(i) ? ovBalanceDue(i) : invTotal(i))}</div>
                  {isAwaitingPayment(i) && <button className="btn ghost" style={{ marginTop: 6, minHeight: 44 }} onClick={() => setPaying(i.id)}>Mark paid</button>}
                </div>
              </div>
              {paying === i.id && <MarkPaidSheet inv={i} onCancel={() => setPaying(null)} onSave={(pp) => { save(markPaid(data, i.id, pp)); setPaying(null); }} />}
              </React.Fragment>
            );
          })}
      </div>
    </>
  );
}


function Editor({ inv, setInv, onSave, onCancel, onDelete, profile, data, go }) {
  const set = (p) => setInv({ ...inv, ...p });
  const total = invTotal(inv);
  const r = resolve(inv, data);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <div className="bandhead" style={{ marginBottom: 18 }}>
        <div>
          <div className="eyebrow">Invoice #{inv.number}</div>
          <div className="disp" style={{ fontSize: 27, marginTop: 4 }}>{r.client || "New invoice"}</div>
        </div>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
      <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginBottom: 12 }}>
        Item codes and rates are built in for convenience. Check them against the current NDIS Pricing Arrangements before you send. SupportFlow is not endorsed by the NDIA and does not guarantee a claim will be accepted.
      </div>

      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 14 }}>Participant</div>
        <label className="f"><span>Participant</span>
          <select value={inv.participantId || ""} onChange={(e) => {
            // Re-selecting the same participant, which some mobile picker
            // UIs fire onChange for even without an actual change, must
            // never wipe out shifts and trips someone already ticked. Only
            // a genuine switch to a different person clears them, since
            // billed work belonging to person A can't sensibly stay
            // attached to an invoice now made out to person B. If nothing
            // is left afterward, the empty state below already explains
            // what to do next, a blank placeholder line would just be
            // confusing with no way left in this screen to fill it in.
            if (e.target.value === (inv.participantId || "")) return;
            const np = data.participants.find((x) => x.id === e.target.value);
            const kept = inv.lines.filter((l) => l.id !== "auto-travel" && l.id !== "auto-travel-time");
            const cleaned = kept.filter((l) => !String(l.id).startsWith("auto-shift"));
            set({ participantId: e.target.value, tripIds: [], shiftIds: [], due: dueFrom(inv.date, np, data), dueManual: false, lines: cleaned });
          }}>
            <option value="">Choose from your directory…</option>
            {data.participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>

        {r.pt ? (
          <div style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "11px 14px", marginBottom: 14 }}>
            <div style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--tx-2)" }}>
              <span className="mono">{r.participantNo || "no NDIS number"}</span> · {planLabel(r.pt.planType)} ·
              {" "}Bills <b style={{ color: "var(--tx)" }}>{r.billToName || "—"}</b>{!r.selfManaged && r.mgr ? " (plan manager)" : ""} ·
              {" "}{r.terms ? `Due ${r.terms} days` : <span style={{ color: "var(--req)" }}>no payment terms set</span>}
            </div>
            {!r.billToEmail && <div style={{ fontSize: 12, color: "var(--warn)", marginTop: 4 }}>No billing email on file</div>}
            <button className="btn ghost tiny" style={{ marginTop: 9 }} onClick={() => go("people", "participants")}>Edit details</button>
          </div>
        ) : (
          <div className="callout" style={{ marginBottom: 14 }}>
            Pick a participant and their NDIS number, plan manager and billing address fill in automatically.
            <div style={{ marginTop: 10 }}><button className="btn tiny" onClick={() => go("people", "participants")}>Add someone</button></div>
          </div>
        )}
        <div className="three" style={{ marginBottom: 0 }}>
          <label className="f" style={{ marginBottom: 0 }}><span>Issued</span><AuDateInput value={inv.date} onChange={(v) => { const pt = data.participants.find((x) => x.id === inv.participantId); set(ovIssuedChange(inv, v, payerTermsDays(pt, data))); }} /></label>
          <label className="f" style={{ marginBottom: 0 }}>
            <span style={{ color: inv.due ? undefined : "var(--req)" }}>Due{inv.due ? "" : " (required)"}</span>
            <AuDateInput value={inv.due} style={inv.due ? {} : { borderColor: "var(--req)" }} onChange={(v) => set({ due: v, dueManual: true })} />
          </label>
          <label className="f" style={{ marginBottom: 0 }}><span>Status</span>
            <select value={inv.status} onChange={(e) => {
              const v = e.target.value;
              set({ status: v,
                ...(v !== "draft" && !inv.sentAt ? { sentAt: localToday(), sentAtEstimated: false } : {}),
                ...(v === "paid" && !inv.paidAt ? { paidAt: localToday() } : {}) });
            }}>
              <option value="draft">Not sent yet</option><option value="sent">Sent, waiting</option><option value="paid">Paid</option>
            </select>
          </label>
        </div>
        {inv.status !== "draft" && (
          <div className="three" style={{ marginTop: 12, marginBottom: 0 }}>
            <label className="f" style={{ marginBottom: 0 }}><span>Date sent{inv.sentAtEstimated ? " (estimated)" : ""}</span>
              <AuDateInput value={inv.sentAt || ""} onChange={(v) => set({ sentAt: v, sentAtEstimated: false })} /></label>
            {inv.status === "paid" && <>
              <label className="f" style={{ marginBottom: 0 }}><span>Date paid</span><AuDateInput value={inv.paidAt || ""} onChange={(v) => set({ paidAt: v })} /></label>
              <label className="f" style={{ marginBottom: 0 }}><span>Amount received</span>
                <input inputMode="decimal" value={inv.amountPaid ?? ""} placeholder={invTotal(inv).toFixed(2)} onChange={(e) => set({ amountPaid: e.target.value })} /></label>
            </>}
          </div>
        )}
      </div>

      {/* What's on the invoice, read-only. Every line here came from ticking
          shifts or trips on the Work tab, changing an amount means the
          underlying shift or trip was wrong, so that's where it gets
          fixed, not here, where a correction could drift from what was
          actually logged and worked. */}
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 4 }}>What's on this invoice</div>
        {inv.lines.length === 0 ? (
          <div style={{ fontSize: 12.5, color: "var(--tx-3)", padding: "10px 0" }}>
            Nothing yet. Tick shifts on the Work tab to build this invoice.
          </div>
        ) : inv.lines.map((l) => (
          <div className="row" key={l.id}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 500 }}>{l.desc}</div>
              <div className="mono" style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 2 }}>
                {l.code} · {l.qty || 0} {l.unit} @ {money(l.rate)}
              </div>
            </div>
            <div className="num" style={{ fontSize: 14, fontWeight: 600 }}>{money(Number(l.qty || 0) * Number(l.rate || 0))}</div>
          </div>
        ))}

        <div className="lineitem" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: inv.lines.length ? 8 : 0 }}>
          <div>
            <div className="eyebrow">Total due</div>
            <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 4 }}>{profile.gstRegistered ? "GST-free NDIS supports, supplier registered for GST" : "No GST, supplier not registered"}</div>
          </div>
          <div className="disp num" style={{ fontSize: 34 }}>{money(total)}</div>
        </div>
      </div>

      {(() => {
        const usedS = billedShiftIds(data.invoices, inv.id);
        const usedT = billedTripIds(data.invoices, inv.id);
        const picked = inv.shiftIds || [];
        const pickedT = inv.tripIds || [];
        const missS = data.shifts.filter((x) => x.participantId === inv.participantId
          && isBillable(x) && !usedS.has(x.id) && !picked.includes(x.id));
        const missT = data.trips.filter((t) => t.participantId === inv.participantId
          && t.billable && !usedT.has(t.id) && !pickedT.includes(t.id));
        if (missS.length + missT.length === 0) return null;
        const bits = [];
        if (missS.length) bits.push(`${missS.length} shift${missS.length === 1 ? "" : "s"}`);
        if (missT.length) bits.push(`${missT.length} trip${missT.length === 1 ? "" : "s"}`);
        return (
          <div className="callout" style={{ borderColor: "var(--warn)" }}>
            <b>{bits.join(" and ")} left off this invoice.</b> Logged for {r.client || "this participant"} and
            not billed anywhere. {missS.length ? "Tick them on the Work tab if they belong here, " : ""}otherwise they'll stay waiting for the next one.
          </div>
        );
      })()}

      <div className="panel">
        <label className="f" style={{ marginBottom: 0 }}>
          <span>Notes for this invoice, optional</span>
          <textarea rows={2} value={inv.notes || ""} onChange={(e) => set({ notes: e.target.value })}
            placeholder="Supports delivered as planned, anything worth telling the payer" />
        </label>
      </div>

      <SendPanel inv={inv} profile={profile} r={r} onSent={() => { const next = ovMarkSent(inv, localToday()); setInv(next); onSave(next, { keepOpen: true }); }} />

      {(() => {
        const gaps = [];
        if (!profile.name) gaps.push("business name");
        if (!profile.abn) gaps.push("ABN");
        if (!profile.bankName || !profile.bsb || !profile.account) gaps.push("bank details");
        if (r.pt?.planType === "plan" && !r.mgr) gaps.push("plan manager for " + (r.client || "this participant"));
        if (gaps.length > 0 && inv.status !== "draft") return (
          <div className="callout" style={{ borderColor: "var(--req)", marginTop: 8, marginBottom: 4 }}>
            <b>Missing details for a real invoice:</b> {gaps.join(", ")}.
            <div style={{ marginTop: 6, fontSize: 12.5, color: "var(--tx-2)" }}>
              You can save as a draft, but fill these in before sending.
              <button className="btn ghost tiny" style={{ marginLeft: 8 }} onClick={() => go("settings")}>Open Settings</button>
              {r.pt?.planType === "plan" && !r.mgr && <button className="btn ghost tiny" style={{ marginLeft: 6 }} onClick={() => go("people", "managers")}>Add manager</button>}
            </div>
          </div>
        );
        return null;
      })()}
      <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
        <button className="btn" onClick={() => onSave(inv)} disabled={!inv.participantId || !inv.due}>Save</button>
      </div>

      {!inv._new && (
        confirmDelete ? (
          <div className="callout" style={{ marginTop: 14 }}>
            Deletes invoice #{inv.number} for good, there's no undo. If this number was the last one
            you'd given out, the next invoice you raise reuses it, otherwise it's simply retired.
            <div style={{ marginTop: 11, display: "flex", gap: 8 }}>
              <button className="btn tiny" style={{ color: "var(--warn)" }} onClick={() => onDelete(inv)}>Yes, delete it</button>
              <button className="btn ghost tiny" onClick={() => setConfirmDelete(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <button className="btn ghost tiny" style={{ marginTop: 14, color: "var(--warn)" }} onClick={() => setConfirmDelete(true)}>
            Delete this invoice, raised in error
          </button>
        )
      )}
    </>
  );
}


/* ---------------- invoice credits ---------------- */
// 1 credit is charged server-side (charge-invoice.mjs) the FIRST time a new
// invoice number is previewed or shared; re-previews of that number are free.
const PRICING_URL = "https://supportflow.work/pricing";
const CHARGED_KEY = "ndis:chargedInvoices";

function getDeviceRef() {
  let ref = null;
  try { ref = localStorage.getItem("ndis:deviceRef"); } catch (e) { }
  if (!ref) {
    ref = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try { localStorage.setItem("ndis:deviceRef", ref); } catch (e) { }
  }
  return ref;
}
function readCharged() {
  try { return JSON.parse(localStorage.getItem(CHARGED_KEY) || "[]"); } catch (e) { return []; }
}
function rememberCharged(num) {
  try {
    const list = readCharged();
    if (!list.includes(num)) { list.push(num); localStorage.setItem(CHARGED_KEY, JSON.stringify(list.slice(-2000))); }
  } catch (e) { }
}
// Tells the App shell to update the header credit pill.
function announceCredits(detail) {
  try { window.dispatchEvent(new CustomEvent("sf:credits", { detail })); } catch (e) { }
}

// Resolves to "ok" (go ahead), "no_credits" (402: block, show buy link) or
// "error" (couldn't confirm: block, ask to retry).
async function chargeInvoiceCredit(invoiceNumber) {
  const num = String(invoiceNumber || "").trim();
  if (!num) return "ok";
  if (SF_DEMO_ACTIVE) return "ok"; // demo invoices are free and never touch real credits
  if (readCharged().includes(num)) return "ok"; // already paid for: free, works offline
  let resp;
  try {
    resp = await fetch("/.netlify/functions/charge-invoice", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...licenceHeaders() },
      body: JSON.stringify({ clientReferenceId: getDeviceRef(), invoiceNumber: num }),
    });
  } catch (e) {
    return "error";
  }
  // Billing not wired up on this deployment (dev / local): never block.
  if (resp.status === 503 || resp.status === 404) return "ok";
  if (resp.status === 402) { announceCredits({ balance: 0 }); return "no_credits"; }
  if (!resp.ok) return "error";
  const d = await resp.json().catch(() => ({}));
  if (d.charged === true) {
    rememberCharged(num);
    announceCredits(typeof d.creditsRemaining === "number" ? { balance: d.creditsRemaining } : { delta: -1 });
    return "ok";
  }
  if (d.reason === "already_charged") { rememberCharged(num); return "ok"; }
  if (d.reason === "licensed") return "ok"; // device licence: no credits needed
  return "error";
}

function CreditNotice({ kind, onUpgrade }) {
  if (kind === "no_credits") return <div className="creditnotice">
    <div style={{ marginBottom: 8 }}>You've used the free invoices for this month.</div>
    <button className="btn" type="button" onClick={onUpgrade || (() => { location.href = BUY_URL; })}>Unlock everything for A$99</button>
  </div>;
  if (kind === "error") return <div className="creditnotice">
    Couldn't check your invoice credits. Check your connection and try again.
  </div>;
  return null;
}

function SendPanel({ inv, profile, r, onSent }) {
  const [pdf, setPdf] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [creditBlock, setCreditBlock] = useState(null); // null | "no_credits" | "error"
  const hasBody = inv.participantId && invTotal(inv) > 0;
  const ready = ovCanShare(inv);

  // Share the real PDF through the device's own share sheet, so Gmail,
  // Outlook, Messages and the rest receive it as a genuine attachment.
  const share = async () => {
    if (!ovCanShare(inv)) { setPdf("needdue"); return; }
    setPdf("working");
    setCreditBlock(null);
    const gate = await chargeInvoiceCredit(inv.number);
    if (gate !== "ok") { setCreditBlock(gate); setPdf(null); return; }
    try {
      const file = await makeInvoicePDF(inv, profile, r, true);
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Invoice ${inv.number}`,
          text: subject,
          files: [file],
        });
        setPdf(null);
        onSent && onSent();
        return;
      }
      // No file sharing on this device: fall back to the download that does work,
      // then mark Sent on the same path as a completed share.
      await makeInvoicePDF(inv, profile, r);
      setPdf("fellback");
      onSent && onSent();
    } catch (e) {
      // Cancelling the share sheet is a normal user action, not a failure.
      if (e && e.name === "AbortError") { setPdf(null); return; }
      console.error(e);
      setPdf("fail");
    }
  };
  // "New invoice from {you} for {participant}" — the participant's first
  // name, so it reads naturally rather than a full legal name in a subject line.
  const firstName = (r.client || "").trim().split(/\s+/)[0] || "";
  const subject = firstName
    ? `New invoice from ${profile.name || "your support worker"} for ${firstName}`
    : `Invoice #${inv.number}, ${profile.name || "support services"}`;

  // Builds the real PDF and opens it in a new tab so it can actually be
  // looked at before it goes anywhere, rather than the old text-only
  // preview, which showed the plain-text email body, not the document
  // itself. The object URL is revoked after a short delay, long enough for
  // the new tab to have loaded it.
  const preview = async () => {
    setPreviewing(true);
    setCreditBlock(null);
    // Open the tab synchronously (inside the click) so pop-up blockers allow
    // it, then fill it once the credit check passes.
    const tab = window.open("", "_blank");
    const gate = await chargeInvoiceCredit(inv.number);
    if (gate !== "ok") {
      if (tab) tab.close();
      setCreditBlock(gate);
      setPreviewing(false);
      return;
    }
    try {
      const file = await makeInvoicePDF(inv, profile, r, true);
      const url = URL.createObjectURL(file);
      if (tab) tab.location.href = url; else window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) {
      console.error(e);
      if (tab) tab.close();
      setPdf("fail");
    } finally {
      setPreviewing(false);
    }
  };

  return (
    <div className="panel">
      <div className="bandhead" style={{ marginBottom: 12 }}>
        <div className="eyebrow">Send it</div>
        {!hasBody && <div style={{ fontSize: 11.5, color: "var(--tx-3)" }}>Add a participant and an amount first</div>}
      </div>

      {hasBody ? (
        <>
          <button className="btn" style={{ width: "100%" }} onClick={share} disabled={!ready || pdf === "working"}>
            {pdf === "working" ? "Building…" : "Share invoice"}
          </button>
          {!inv.due && <div style={{ fontSize: 12.5, color: "var(--req)", marginTop: 9, lineHeight: 1.6 }}>Add a due date before sharing. Save needs one too.</div>}
          <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button className="btn ghost tiny" onClick={preview} disabled={previewing}>{previewing ? "Opening…" : "Preview PDF"}</button>
          </div>
          {pdf === "fellback" && <div style={{ fontSize: 12.5, color: "var(--tx-2)", marginTop: 9, lineHeight: 1.6 }}>
            Sharing isn't supported on this device. The invoice PDF has been downloaded, and this invoice is marked Sent. Attach the PDF to your email from Downloads.
          </div>}
          {pdf === "needdue" && <div style={{ fontSize: 12.5, color: "var(--req)", marginTop: 9 }}>Add a due date before sharing.</div>}
          {pdf === "fail" && <div style={{ fontSize: 12.5, color: "var(--warn)", marginTop: 9 }}>Couldn't build the PDF. Try again in a moment.</div>}
          <CreditNotice kind={creditBlock} />
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 12, lineHeight: 1.6 }}>
            Share invoice lets you send the PDF using Gmail, Outlook, Messages or any compatible app on your device.
          </div>
        </>
      ) : (
        <div style={{ fontSize: 13, color: "var(--tx-3)", lineHeight: 1.6 }}>
          Choose a participant and add at least one line, then share the invoice PDF straight to whichever app you use.
        </div>
      )}
    </div>
  );
}





/* ---------------- demo data ---------------- */
function buildDemoData() {
  const d = (offset) => { const dt = new Date(); dt.setDate(dt.getDate() + offset); return localIso(dt); };
  const id = () => Math.random().toString(36).slice(2, 10);
  const mgr1 = id(), mgr2 = id();
  const p1 = id(), p2 = id(), p3 = id();
  const s1 = id(), s2 = id(), s3 = id(), s4 = id(), s5 = id(), s6 = id();
  return {
    profile: {
      name: "Sam Taylor", abn: "51 824 753 556", email: "sam@example.com", phone: "0412 345 678",
      bankName: "CommBank", bsb: "065-000", account: "1234 5678",
      nextInv: 4, gstRegistered: true, gstLookupConflict: null,
      backupEvery: "daily", backupAt: "18:00", welcomed: true, introTourVersion: 2,
    },
    managers: [
      { id: mgr1, name: "Plan Partners Australia", contact: "Jane Lee", email: "accounts@planpartners.example.com", phone: "08 8100 2000", abn: "43 111 222 333", address: "100 King William St, Adelaide SA 5000", terms: "14", notes: "" },
      { id: mgr2, name: "My Plan Manager", contact: "Tom Nguyen", email: "invoices@myplanmgr.example.com", phone: "1300 000 123", abn: "13 444 555 666", address: "50 Flinders St, Melbourne VIC 3000", terms: "21", notes: "" },
    ],
    participants: [
      { id: p1, name: "Alex Johnson", ndisNumber: "431234567", nonNdis: false, planType: "plan", managerId: mgr1, terms: "", defaultCode: "01_011_0107_1_1", defaultRate: "73.58", agreement: true, agreementDate: d(-60), agreementReview: d(305), agreementWhere: "", email: "alex.j@example.com", phone: "0423 111 222", address: "12 Sunrise Ave, Adelaide SA 5000", planEnd: d(180), notes: "Likes routine. Morning shifts preferred." },
      { id: p2, name: "Morgan Chen", ndisNumber: "432345678", nonNdis: false, planType: "plan", managerId: mgr2, terms: "", defaultCode: "04_104_0125_6_1", defaultRate: "73.58", agreement: true, agreementDate: d(-90), agreementReview: d(275), agreementWhere: "", email: "morgan.c@example.com", phone: "0434 222 333", address: "7 Elm Rd, Glenelg SA 5045", planEnd: d(90), notes: "Community access focus. Enjoys art activities." },
      { id: p3, name: "Riley Williams", ndisNumber: "433456789", nonNdis: false, planType: "self", managerId: "", terms: "7", defaultCode: "01_011_0107_1_1", defaultRate: "73.58", agreement: false, agreementDate: "", agreementReview: "", agreementWhere: "", email: "riley.w@example.com", phone: "0445 333 444", address: "3/20 Beach Rd, Brighton SA 5048", planEnd: d(120), notes: "" },
    ],
    shifts: [
      { id: s1, date: d(-7), participantId: p1, start: "08:00", end: "14:00", publicHoliday: false, family: "selfcare", notes: "Morning routine and shopping", status: "done", cancelledOn: "" },
      { id: s2, date: d(-5), participantId: p2, start: "10:00", end: "14:00", publicHoliday: false, family: "community", notes: "Art class at the community centre", status: "done", cancelledOn: "" },
      { id: s3, date: d(-3), participantId: p1, start: "08:00", end: "12:00", publicHoliday: false, family: "selfcare", notes: "", status: "done", cancelledOn: "" },
      { id: s4, date: d(-1), participantId: p3, start: "09:00", end: "15:00", publicHoliday: false, family: "selfcare", notes: "Helped with meal prep", status: "done", cancelledOn: "" },
      { id: s5, date: d(0), participantId: p2, start: "13:00", end: "17:00", publicHoliday: false, family: "community", notes: "", status: "", cancelledOn: "" },
      { id: s6, date: d(2), participantId: p1, start: "08:00", end: "14:00", publicHoliday: false, family: "selfcare", notes: "", status: "", cancelledOn: "" },
    ],
    trips: [
      { id: id(), date: d(-7), participantId: p1, kmMode: "manual", km: "18", odoStart: "", odoEnd: "", travelMins: "25", billable: true, taxDeductible: true },
      { id: id(), date: d(-5), participantId: p2, kmMode: "manual", km: "12", odoStart: "", odoEnd: "", travelMins: "20", billable: true, taxDeductible: true },
    ],
    expenses: [
      { id: id(), date: d(-10), cat: "Phone", desc: "Monthly phone plan", amount: "49.00", gstAmount: "4.45", businessUsePct: 50 },
      { id: id(), date: d(-4), cat: "Fuel", desc: "Petrol", amount: "85.00", gstAmount: "7.73", businessUsePct: 60 },
    ],
    notes: [
      { id: id(), date: d(-7), participantId: p1, shared: false, rough: "Alex had a great morning. Completed shopping list independently for the first time.", tidied: false, supportProvided: "Verbal prompting and transport", participantInvolvement: "Alex chose all items and handled payment", progress: "Growing independence with community errands", observations: "", followUp: "" },
    ],
    invoices: [],
    incidents: [],
    claimCache: {},
    onboarded: true,
    clients: [],
    chaseEvents: [],
    trackerSettings: null,
    priorTotals: null,
    _demo: true,
  };
}

/* ---------------- welcome ---------------- */
// The first thing a new user sees. Not the manual — a wall of text before
// anyone has seen the app loses more people than it helps — but an honest
// orientation, with the manual one tap away and no wrong first move.
function Welcome({ onSetup, onDemo }) {
  return (
    <>
      <div className="hero" style={{ marginBottom: 18 }}>
        <div className="eyebrow">Welcome to SupportFlow</div>
        <div className="disp" style={{ fontSize: 29, lineHeight: 1.12, marginTop: 10, marginBottom: 13 }}>
          We'll guide you while you set it up.
        </div>
        <div style={{ fontSize: 14, color: "var(--tx-2)", lineHeight: 1.75, maxWidth: "46ch" }}>
          Instead of showing you a tutorial and asking you to remember it, SupportFlow will explain each step while you actually do it.
        </div>
      </div>
      <div className="panel">
        {["Secure the app with your PIN","Add your business and invoice details","Add your first participant. Your 7 day free trial includes every feature"].map((x,i)=>(
          <div key={x} style={{display:"flex",gap:10,padding:"8px 0",alignItems:"flex-start"}}>
            <span style={{color:"var(--brass)",fontWeight:800}}>{i+1}</span>
            <div style={{fontSize:13.5,lineHeight:1.55}}>{x}</div>
          </div>
        ))}
      </div>
      <button className="btn" style={{width:"100%",marginTop:16}} onClick={onSetup}>Start guided setup</button>
      <button className="btn ghost" style={{width:"100%",marginTop:10}} onClick={onDemo}>Try with demo data first</button>
      <div style={{ fontSize: 11.5, color: "var(--tx-3)", textAlign: "center", marginTop: 8, lineHeight: 1.5 }}>
        Your 7 day free trial of real records includes every feature. After that, SupportFlow is read-only until you unlock Full for A$99, once. Demo loads sample data so you can explore every screen. Nothing is real. Start setup when you are ready and the sample set is replaced.
      </div>
    </>
  );
}
/* ---------------- onboarding ---------------- */
const STEPS = [
  { n: 1, title: "Your details", lead: "Required", hint: "Your name and ABN appear on every invoice you issue. Without them an invoice isn't valid, so this comes first." },
  { n: 2, title: "Plan managers", lead: "Required if you invoice any", hint: "Add every plan management company you deal with, including their payment terms. That\u2019s what pre-fills the due date on invoices. Do this before participants, so each one can be linked in a tap." },
  { n: 3, title: "Participants", lead: "Required", hint: "Add the people you support and flag how each plan is managed. Plan managed links to the manager who pays you; self or NDIA managed needs their own payment terms. Set the item you usually bill them for and new invoices open on it." },
];

const SETUP_LABELS = ["PIN", "Backup", "Details", "Managers", "Participants"];
function SetupProgress({ current, total }) {
  const items = [];
  for (let i = 1; i <= total; i++) {
    if (i > 1) items.push(<div className="setup-bar" key={"b" + i} data-done={i <= current ? "1" : "0"} />);
    items.push(
      <div className="setup-step" key={i} data-state={i < current ? "done" : i === current ? "active" : ""}>
        <div className="circle">{i < current ? "✓" : i}</div>
        <div className="slabel">{SETUP_LABELS[i - 1]}</div>
      </div>
    );
  }
  return <div className="setup-progress">{items}</div>;
}

function Onboarding({ data, save, close, help, openPrivacy, startStep }) {
  const licence = React.useContext(LicenceContext);
  const isPaid = licence && (licence.phase === "ok" || isMemberDevice());
  // Security is asked about before any business or participant data, not
  // buried further down Settings where a new user has no reason to look
  // for it yet. Deliberately its own gate, not step "0" in the numbered
  // 1/2/3 flow below, so it can't get tangled with that flow's own
  // numbering, validation and back/forward logic.
  const [lockDecided, setLockDecided] = useState(() => !!readLock());
  // Mirrors LockPanel's own state, purely so this component re-renders when
  // it changes. readLock() reads localStorage directly, which React has no
  // way to observe on its own -- without this, the button below keeps
  // showing "Skip for now" even after a PIN's been set, since nothing ever
  // told this component the lock config had changed underneath it.
  const [lockCfg, setLockCfg] = useState(() => readLock());
  // Same reasoning as the lock gate, and shown right after it: the two
  // things that protect what you're about to enter, before you've entered
  // any of it. "Decided" here just means they've seen this screen and
  // moved on -- there's nothing to actually back up yet on a fresh
  // account, so this isn't gated on data.profile.backedUp.
  const [backupDecided, setBackupDecided] = useState(false);
  const [backupRefresh, setBackupRefresh] = useState(0);
  const [step, setStep] = useState(startStep || 1);
  // Plan managers is genuinely optional, so completion here can't just mean
  // "at least one exists". It means a real decision was made: either a
  // manager was added, or someone explicitly said they don't deal with any.
  // Starts true if managers already exist (someone returning to a later
  // step shouldn't be asked to re-decide something already settled).
  const [mgrDecided, setMgrDecided] = useState(data.managers.length > 0);
  const [p, setP] = useState(data.profile);
  const [mf, setMf] = useState(null);
  const [pf, setPf] = useState(null);

  const pf0 = { name: "", ndisNumber: "", nonNdis: false, planType: "plan", managerId: "", terms: "", defaultCode: "", defaultDescription: "", defaultRate: "", agreement: false, agreementDate: "", agreementReview: "", agreementWhere: "", email: "", phone: "", address: "", planEnd: "", notes: "" };
  const mf0 = { name: "", contact: "", email: "", phone: "", abn: "", address: "", terms: "14", notes: "" };

  const profileOK = !!(p.name || "").trim() && isValidAbn(p.abn);
  const partsOK = data.participants.length > 0;
  const needsMgr = data.participants.some((x) => x.planType === "plan" && !x.managerId);

  const saveProfile = () => save({ ...data, profile: { ...p, name: toProperName(p.name), abn: formatAbn(p.abn) } });
  const addMgr = () => {
    if (fm && fm.full === false && !managerGate(data.managers, fm.account).allowed) { fm.ask(fm.readOnly ? "trialEnded" : "managers"); return; }
    save({ ...data, managers: [...data.managers, { ...mf, abn: formatAbn(mf.abn), id: uid() }] }); setMf(null); setMgrDecided(true);
  };
  const fm = React.useContext(FreemiumContext);
  const addPart = () => {
    if (fm && fm.full === false && !participantGate(data.participants, fm.account).allowed) { fm.ask(fm.readOnly ? "trialEnded" : "participants"); return; }
    save({ ...data, participants: [...data.participants, { ...pf, name: toProperName(pf.name), ndisNumber: ndisDigits(pf.ndisNumber), id: uid() }] }); setPf(null);
  };
  const finish = () => { save({ ...data, profile: p, onboarded: true }); close(); };

  const Head = ({ i, ok }) => {
    const st = STEPS[i - 1];
    return (
      <>
        <span className="stepnum">{ok ? "✓" : st.n}</span>
        <div className="steplead">{ok ? "Complete" : st.lead}</div>
        <div className="disp" style={{ fontSize: 21, marginBottom: 7 }}>{st.title}</div>
        <div className="stephint">{st.hint}</div>
      </>
    );
  };

  if (!lockDecided) {
    return (
      <>
        <SetupProgress current={1} total={5} />
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div>
            <div className="disp" style={{ fontSize: 26, marginTop: 5 }}>First, secure SupportFlow</div>
            <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 5 }}>Create your PIN here. When it is set, we will take you to the next step.</div>
          </div>
        </div>
        <div className="stepcard">
          <span className="stepnum">1</span>
          <div className="steplead">Security</div>
          <div className="disp" style={{ fontSize: 21, marginBottom: 7 }}>Lock the app</div>
          <div className="stephint" style={{ marginBottom: 16 }}>
            Ask for a PIN or your fingerprint before the app opens. Worth having the moment you
            start entering real participant details, not something to come back to later.
          </div>
          <LockPanel onChange={setLockCfg} />
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: isPaid ? "space-between" : "flex-end", marginTop: 4 }}>
          {isPaid && <button className="btn ghost" onClick={close}>Cancel</button>}
          <button className="btn" disabled={!lockCfg} onClick={() => setLockDecided(true)}>
            {lockCfg ? "PIN set — continue" : "Set your PIN above to continue"}
          </button>
        </div>
      </>
    );
  }

  if (!backupDecided && fm && fm.full === false) {
    return (
      <>
        <SetupProgress current={2} total={5} />
        <div className="panel">
          <div className="disp" style={{ fontSize: 22, marginBottom: 8 }}>Encrypted backups are part of Full</div>
          <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 12 }}>The free version keeps records on this device. You can continue without cloud backup.</div>
          <UpgradeOffer onUnlock={fm.unlock} />
          <button className="btn ghost" style={{ width: "100%", marginTop: 8, minHeight: 44 }} onClick={() => setBackupDecided(true)}>Continue on the free version</button>
        </div>
      </>
    );
  }

  if (!backupDecided) {
    return (
      <>
        <SetupProgress current={2} total={5} />
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div>
            <div className="disp" style={{ fontSize: 26, marginTop: 5 }}>Now protect your backup</div>
            <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 5 }}>Create your backup password and connect Google Drive or OneDrive below. Continue unlocks only when both are ready.</div>
          </div>
        </div>
        <div className="stepcard">
          <span className="stepnum">2</span>
          <div className="steplead">Safety net</div>
          <div className="disp" style={{ fontSize: 21, marginBottom: 7 }}>Secure your backups</div>
          <div className="stephint" style={{ marginBottom: 16 }}>
            Create one backup password now. It protects every new SupportFlow backup until you change it.
            SupportFlow cannot recover this password, so keep it somewhere safe away from this device.
          </div>
          <GoogleDriveSetup onConnected={() => setBackupRefresh((n) => n + 1)} />
          <BackupPasswordSetup data={data} save={save} onReady={() => setBackupRefresh((n) => n + 1)} />
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4 }}>
          <button className="btn" disabled={!hasBackupMasterKey() || backupRecoveryState() !== "ok" || !cloudBackupConnected()} onClick={async () => { try { await performGoogleAutoBackup(data); setBackupDecided(true); } catch (e) { alert("The first encrypted " + cloudBackupLabel() + " backup could not be completed. Check your connection and try again."); } }}>
            Continue
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <SetupProgress current={step + 2} total={5} />
      <div className="bandhead" style={{ marginBottom: 16 }}>
        <div>
          <div className="disp" style={{ fontSize: 26, marginTop: 5 }}>
            {step === 1 ? "Add your business details" : step === 2 ? "Add plan managers" : "Add your first participant"}
          </div>
          <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 5 }}>
            {step === 1 ? "These details identify you on invoices. Fill in the highlighted required fields, then continue." :
             step === 2 ? "Add the plan managers you deal with, or confirm that you do not use any." :
             "Add the first person you support. This shows you exactly where participant information belongs."}
          </div>
        </div>

      </div>

      {/* ---- 1 ---- */}
      {step === 1 && (
        <div className={"stepcard" + (profileOK ? " done" : "")}>
          <Head i={1} ok={profileOK} />
          <BusinessDetailsFields p={p} setP={setP} variant="onboarding" data={data} save={save} />
          <div style={{ marginBottom: 0 }}>
            <PaymentDetailsFields p={p} setP={setP} />
          </div>
        </div>
      )}

      {/* ---- 2 ---- */}
      {step === 2 && (
        <div className={"stepcard" + (data.managers.length ? " done" : "")}>
          <Head i={2} ok={data.managers.length > 0} />
          {data.managers.map((mg) => (
            <div className="row" key={mg.id}>
              <span className="dot" style={{ background: "var(--brass)" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{mg.name}</div>
                <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 2 }}>{mg.email || "no accounts email"}</div>
              </div>
            </div>
          ))}
          {mf ? (
            <div className="panel" style={{ marginTop: 14 }}>
              <div className="two">
                <label className="f"><span>Company</span><input {...F(mf, setMf)("name")} /></label>
                <label className="f">
                  <span style={{ color: mf.contact?.trim() ? undefined : "var(--req)" }}>Contact person, required</span>
                  <input style={mf.contact?.trim() ? {} : { borderColor: "var(--req)" }} {...F(mf, setMf)("contact")} />
                </label>
              </div>
              <div className="two">
                <label className="f">
                  <span style={{ color: isValidEmail(mf.email) ? undefined : "var(--req)" }}>Accounts email, required</span>
                  <input type="email" style={isValidEmail(mf.email) ? {} : { borderColor: "var(--req)" }}
                    value={mf.email || ""} onChange={(e) => setMf({ ...mf, email: e.target.value })}
                    onBlur={() => setMf({ ...mf, email: normaliseEmail(mf.email) })} />
                  {mf.email?.trim() && !isValidEmail(mf.email) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>Enter a valid email address.</em>
                  )}
                </label>
                <label className="f">
                  <span style={{ color: isValidPhone(mf.phone) ? undefined : "var(--req)" }}>Phone, required</span>
                  <input style={isValidPhone(mf.phone) ? {} : { borderColor: "var(--req)" }}
                    value={mf.phone || ""} onChange={(e) => setMf({ ...mf, phone: e.target.value })}
                    onBlur={() => setMf({ ...mf, phone: normalisePhone(mf.phone) })} />
                  {mf.phone?.trim() && !isValidPhone(mf.phone) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>Enter a full phone number with area code.</em>
                  )}
                </label>
              </div>
              <div className="two" style={{ marginBottom: 0 }}>
                <label className="f" style={{ marginBottom: 0 }}>
                  <span style={{ color: isValidAbn(mf.abn) ? undefined : "var(--req)" }}>ABN, required</span>
                  <input value={mf.abn || ""} onChange={(e) => setMf({ ...mf, abn: e.target.value })}
                    onBlur={() => setMf({ ...mf, abn: formatAbn(mf.abn) })}
                    style={isValidAbn(mf.abn) ? {} : { borderColor: "var(--req)" }} placeholder="11 digits" />
                  {mf.abn && !isValidAbn(mf.abn) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                      Doesn't check out as a valid ABN.
                    </em>
                  )}
                  <AbnValidateButton value={mf.abn} />
                </label>
                <label className="f" style={{ marginBottom: 0 }}>
                  <span style={{ color: mf.terms ? undefined : "var(--req)" }}>Payment terms in days, required</span>
                  <input type="number" style={mf.terms ? {} : { borderColor: "var(--req)" }} {...F(mf, setMf)("terms")} placeholder="e.g. 14" />
                  {mf.terms ? <em style={{ fontSize: 11.5, color: "var(--good)", fontStyle: "normal", marginTop: 5, display: "block" }}>{termsHint(mf.terms)}</em> : null}
                </label>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <button className="btn" onClick={addMgr}
                  disabled={!mf.name.trim() || !mf.contact?.trim() || !isValidEmail(mf.email) || !isValidPhone(mf.phone) || !isValidAbn(mf.abn) || !mf.terms}>Add manager</button>
                <button className="btn ghost" onClick={() => setMf(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <button className="btn ghost" onClick={() => setMf(mf0)}>
                {data.managers.length === 0 ? "Add a plan manager" : "Add another plan manager"}
              </button>
              {data.managers.length === 0
                ? <button className="btn ghost" onClick={() => { setMgrDecided(true); setStep(3); }}>I don't deal with any</button>
                : <button className="btn" onClick={() => setStep(3)}>Continue to participants</button>}
            </div>
          )}
        </div>
      )}

      {/* ---- 3 ---- */}
      {step === 3 && (
        <div className={"stepcard" + (partsOK && !needsMgr ? " done" : "")}>
          <Head i={3} ok={partsOK && !needsMgr} />
          {data.participants.map((x) => {
            const mg = data.managers.find((g) => g.id === x.managerId);
            const gap = x.planType === "plan" && !x.managerId;
            return (
              <div className="row" key={x.id}>
                <span className="dot" style={{ background: gap ? "var(--req)" : "var(--good)" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{x.name}</div>
                  <div style={{ fontSize: 11, color: gap ? "var(--req)" : "var(--tx-3)", marginTop: 2 }}>
                    {gap ? "Plan managed, no manager linked" : x.planType === "plan" ? mg?.name : planLabel(x.planType)}
                  </div>
                </div>
              </div>
            );
          })}
          {pf ? (
            <div className="panel" style={{ marginTop: 14 }}>
              <div className="two">
                <label className="f req"><span>Full name</span>
                  <input value={pf.name || ""} onChange={(e) => setPf({ ...pf, name: e.target.value })}
                    onBlur={() => setPf({ ...pf, name: toProperName(pf.name) })} />
                </label>
                <label className={"f" + (pf.nonNdis ? "" : " req")}>
                  <span style={{ color: (pf.nonNdis || isValidNdisNumber(pf.ndisNumber)) ? undefined : "var(--req)" }}>
                    NDIS number{pf.nonNdis ? ", optional" : ", required"}
                  </span>
                  <input value={pf.ndisNumber || ""} onChange={(e) => setPf({ ...pf, ndisNumber: e.target.value })}
                    onBlur={() => setPf({ ...pf, ndisNumber: ndisDigits(pf.ndisNumber) })}
                    disabled={pf.nonNdis}
                    style={(pf.nonNdis || isValidNdisNumber(pf.ndisNumber)) ? {} : { borderColor: "var(--req)" }}
                    placeholder="9 digits" />
                  {!pf.nonNdis && !isValidNdisNumber(pf.ndisNumber) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                      {pf.ndisNumber ? NDIS_NUMBER_ERROR : "A participant needs their NDIS number recorded."}
                    </em>
                  )}
                  <label style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 8, fontSize: 12.5, color: "var(--tx-2)", cursor: "pointer" }}>
                    <input type="checkbox" checked={!!pf.nonNdis}
                      onChange={(e) => setPf({ ...pf, nonNdis: e.target.checked, ndisNumber: e.target.checked ? "" : pf.ndisNumber })}
                      style={{ width: "auto" }} />
                    Not an NDIS participant, private client
                  </label>
                </label>
              </div>
              <label className="f"><span>How is their plan managed?</span>
                <select value={pf.planType} onChange={(e) => setPf({ ...pf, planType: e.target.value, managerId: e.target.value === "plan" ? pf.managerId : "" })}>
                  {PLAN_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              {pf.planType !== "plan" && (
                <label className="f req">
                  <span style={{ color: pf.terms ? undefined : "var(--req)" }}>Payment terms in days: required, they pay you directly</span>
                  <input type="number" style={pf.terms ? {} : { borderColor: "var(--req)" }} value={pf.terms || ""} placeholder="e.g. 7"
                    onChange={(e) => setPf({ ...pf, terms: e.target.value })} />
                  {pf.terms ? <em style={{ fontSize: 11.5, color: "var(--good)", fontStyle: "normal", marginTop: 5, display: "block" }}>{termsHint(pf.terms)}</em> : null}
                </label>
              )}
              {pf.planType !== "plan" && (
                <div style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "12px 14px", marginBottom: 14 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Who pays the invoices</div>
                  <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginBottom: 8 }}>Leave empty if the participant pays. If someone pays for them, such as a family member or nominee, add them here. No ABN needed.</div>
                  <div className="two">
                    <label className="f"><span>Their name</span><input value={pf.payerName || ""} placeholder="e.g. Simone Smith" onChange={(e) => setPf({ ...pf,  payerName: e.target.value })} /></label>
                    <label className="f"><span>Their email</span><input type="email" value={pf.payerEmail || ""} placeholder="name@example.com" onChange={(e) => setPf({ ...pf,  payerEmail: e.target.value })} /></label>
                  </div>
                  <label className="f" style={{ marginBottom: 0 }}><span>Their phone (optional)</span><input value={pf.payerPhone || ""} onChange={(e) => setPf({ ...pf,  payerPhone: e.target.value })} /></label>
                </div>
              )}
              {pf.planType === "plan" && (
                data.managers.length ? (
                  <label className="f"><span>Link their plan manager: this is who gets invoiced</span>
                    <select value={pf.managerId} onChange={(e) => setPf({ ...pf, managerId: e.target.value })}>
                      <option value="">Choose…</option>
                      {data.managers.map((mg) => <option key={mg.id} value={mg.id}>{mg.name}</option>)}
                    </select>
                    {pf.managerId ? (
                      <em style={{ fontSize: 11.5, color: "var(--good)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                        {termsHint((data.managers.find((mg) => mg.id === pf.managerId) || {}).terms)}
                      </em>
                    ) : null}
                  </label>
                ) : (
                  <div className="callout" style={{ borderColor: "var(--req)" }}>
                    No plan managers on file yet. Go back to step 2 and add theirs first, or set them as self managed.
                  </div>
                )
              )}
              {pf.nonNdis ? (
                <>
                  <label className="f req">
                    <span style={{ color: (pf.defaultDescription || "").trim() ? undefined : "var(--req)" }}>What do you usually bill them for, required</span>
                    <input value={pf.defaultDescription || ""} placeholder="e.g. Support work, hourly"
                      style={(pf.defaultDescription || "").trim() ? {} : { borderColor: "var(--req)" }}
                      onChange={(e) => setPf({ ...pf, defaultDescription: e.target.value })} />
                    <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                      No NDIS item codes for a private client, this description prints on their invoice instead.
                    </em>
                  </label>
                  <label className="f req">
                    <span style={{ color: pf.defaultRate ? undefined : "var(--req)" }}>Rate, required</span>
                    <input type="number" step="0.01" value={pf.defaultRate || ""}
                      style={pf.defaultRate ? {} : { borderColor: "var(--req)" }}
                      onChange={(e) => setPf({ ...pf, defaultRate: e.target.value })} />
                  </label>
                </>
              ) : (
                <>
                  <label className="f req">
                    <span style={{ color: pf.defaultCode ? undefined : "var(--req)" }}>Item you usually bill them for, required</span>
                    <select value={pf.defaultCode || ""} style={pf.defaultCode ? {} : { borderColor: "var(--req)" }}
                      onChange={(e) => {
                        const it = SUPPORT_ITEMS.find((x) => x.code === e.target.value);
                        setPf({ ...pf, defaultCode: e.target.value, defaultRate: it ? it.rate : "" });
                      }}>
                      <option value="">Choose their usual support…</option>
{ITEM_GROUPS.map((g) => (
                        <optgroup key={g} label={g}>
                          {SUPPORT_ITEMS.filter((it) => it.group === g).map((it) => (
                            <option key={it.code} value={it.code}>{it.name}, {money(it.rate)}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    {pf.defaultCode ? (
                      <em style={{ fontSize: 11.5, color: "var(--good)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                        New invoices for {pf.name || "them"} will open on this item. You can still change it per invoice.
                      </em>
                    ) : null}
                  </label>
                  {pf.defaultCode && (
                    <label className="f"><span>Rate, edit if yours differs</span>
                      <input type="number" step="0.01" value={pf.defaultRate || ""}
                        onChange={(e) => setPf({ ...pf, defaultRate: e.target.value })} />
                    </label>
                  )}
                </>
              )}
              <div className="two" style={{ marginBottom: 0 }}>
                <label className="f req" style={{ marginBottom: 0 }}>
                  <span style={{ color: isValidEmail(pf.email) ? undefined : "var(--req)" }}>Their email, required</span>
                  <input type="email" style={isValidEmail(pf.email) ? {} : { borderColor: "var(--req)" }} {...F(pf, setPf)("email")} />
                  {(pf.email || "").trim() && !isValidEmail(pf.email) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>Enter a valid email address.</em>
                  )}
                </label>
                <label className="f req" style={{ marginBottom: 0 }}>
                  <span style={{ color: isValidPhone(pf.phone) ? undefined : "var(--req)" }}>Their phone, required</span>
                  <input style={isValidPhone(pf.phone) ? {} : { borderColor: "var(--req)" }} {...F(pf, setPf)("phone")} />
                  {(pf.phone || "").trim() && !isValidPhone(pf.phone) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>Enter a full phone number with area code.</em>
                  )}
                </label>
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <button className="btn" onClick={addPart}
                  disabled={!pf.name.trim() || (pf.nonNdis ? (!(pf.defaultDescription || "").trim() || !pf.defaultRate) : !pf.defaultCode) ||
                    (pf.planType === "plan" ? !pf.managerId : !pf.terms) ||
                    (!pf.nonNdis && !isValidNdisNumber(pf.ndisNumber)) || !isValidEmail(pf.email) || !isValidPhone(pf.phone)}>Add participant</button>
                <button className="btn ghost" onClick={() => setPf(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button className="btn" style={{ marginTop: 14 }} onClick={() => setPf(pf0)}>Add a participant</button>
          )}
        </div>
      )}

      {step === 3 && (
        <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 4, marginBottom: 12 }}>
          By continuing, you acknowledge that you have read our{" "}
          <span style={{ color: "var(--brass-lift)", textDecoration: "underline", cursor: "pointer" }}
            onClick={openPrivacy}>Privacy Policy</span>.
        </div>
      )}

      <div style={{ display: "flex", gap: 8, justifyContent: step > 1 || isPaid ? "space-between" : "flex-end", marginTop: 4 }}>
        {(step > 1 || isPaid) && <button className="btn ghost" onClick={() => (step > 1 ? setStep(step - 1) : close())}>{step > 1 ? "Back" : "Cancel"}</button>}
        {step < 3
          ? <button className="btn" onClick={() => { if (step === 1) saveProfile(); setStep(step + 1); }}
              disabled={(step === 1 && !profileOK) || (step === 2 && !mgrDecided)}>Continue</button>
          : <button className="btn" onClick={finish} disabled={!partsOK || needsMgr}>Finish setup</button>}
      </div>

      {step === 1 && !profileOK && <div style={{ fontSize: 12, color: "var(--req)", marginTop: 10, textAlign: "right" }}>Your name and a valid ABN are needed to continue.</div>}
      {step === 2 && !mgrDecided && <div style={{ fontSize: 12, color: "var(--req)", marginTop: 10, textAlign: "right" }}>Add a plan manager, or say you don't deal with any, to continue.</div>}
      {step === 3 && needsMgr && <div style={{ fontSize: 12, color: "var(--req)", marginTop: 10, textAlign: "right" }}>Every plan-managed participant needs a manager linked.</div>}
    </>
  );
}

/* ---------------- claimable check (live ATO lookup) ---------------- */
const CLAIM_SUGGESTIONS = [
  "NDIS worker screening check", "First aid and CPR course", "Car travel between participants",
  "Home to first participant travel", "Uniform and branded shirts", "Gloves, masks and sanitiser",
  "Mobile phone bill", "Working with children check", "Professional indemnity insurance",
  "Laundering work clothing", "Parking and tolls on shift", "Study for a Cert IV in disability",
];

const VERDICTS = {
  yes: { label: "Claimable", color: "var(--good)" },
  partial: { label: "Partly claimable", color: "var(--brass)" },
  no: { label: "Not claimable", color: "var(--warn)" },
  unclear: { label: "Depends", color: "var(--tx-3)" },
};

async function checkClaimable(item) {
  const { text, sources } = await askModel(
    `You are answering a work-expense question for an Australian NDIS disability support ` +
    `worker who is a sole trader with an ABN and is not registered for GST.\n\n` +
    `Search the ATO website for the current rules on whether this expense is deductible: "${item}".\n\n` +
    `Your search is restricted to ato.gov.au. Use the occupation guide for community support and ` +
    `care workers where it applies. Pay attention to the difference between travel between ` +
    `workplaces and ordinary home-to-work travel, to conventional clothing versus compulsory or ` +
    `protective uniforms, and to apportioning private use.\n\n` +
    `Answer ONLY from what the ATO pages actually say. If the ATO pages do not cover it, say so ` +
    `rather than reasoning it out yourself.\n\n` +
    `Reply with ONLY a JSON object, no preamble and no markdown fences:\n` +
    `{"verdict":"yes|partial|no|unclear","short":"one plain sentence answer",` +
    `"rule":"2-3 sentences on why, in plain English, no jargon",` +
    `"apportion":"how to split work vs private use, or empty string if not relevant",` +
    `"records":"what evidence to keep"}`,
    { search: true, kind: "check" }
  );
  const raw = text.replace(/```json|```/g, "").trim();
  const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Could not read the answer");
  const out = JSON.parse(raw.slice(start, end + 1));
  // The model no longer supplies its own links. These are the ATO pages the
  // search actually retrieved, so a citation can't be invented.
  out.sources = sources;
  if (sources.length === 0) out.verdict = "unclear";
  return out;
}



function Claimable({ data, save, seed }) {
  const [q, setQ] = useState(seed || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ans, setAns] = useState(null);
  const cache = data.claimCache || {};
  useEffect(() => { if (seed) setQ(seed); }, [seed]);

  const run = async (term) => {
    const item = (term ?? q).trim();
    if (!item) return;
    setQ(item); setErr(""); setAns(null);
    const hit = cache[item.toLowerCase()];
    if (hit) { setAns(hit); return; }          // instant on anything asked before
    setBusy(true);
    try {
      const out = await checkClaimable(item);
      out.item = item; out.checked = today();
      setAns(out);
      save({ ...data, claimCache: { ...cache, [item.toLowerCase()]: out } });
    } catch (e) {
      setErr(
        e.message === "not-configured" ? "The checker isn't switched on for this site yet. Everything else works as normal."
        : e.message === "daily-cap" ? `That's ${AI_CAPS.check} checks today, the daily limit. Anything you've already asked still opens instantly, and it resets tomorrow.`
        : e.message === "busy" ? "Too many checks at once. Give it a minute and try again."
        : (e.message || "Something went wrong. Try again in a moment."));
    } finally { setBusy(false); }
  };

  const recent = Object.values(cache).sort((a, b) => (a.checked < b.checked ? 1 : -1)).slice(0, 8);
  const v = ans ? VERDICTS[ans.verdict] || VERDICTS.unclear : null;

  return (
    <>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 8 }}>Can I claim this?</div>
        {!AI.enabled() ? (
          <>
            <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.7, marginBottom: 14 }}>
              The automatic checker isn't connected in this build. The common ones for support work are
              covered in the guide, and the ATO publishes an occupation guide for community support and
              care workers with the current rules.
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a className="btn ghost tiny" href="https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/deductions-you-can-claim/occupation-and-industry-specific-guides" target="_blank" rel="noreferrer">ATO occupation guides ↗</a>
            </div>
          </>
        ) : (
          <>
        <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 14 }}>
          Reads the ATO site, and only the ATO site, then shows you the pages the answer came from.
        </div>
        <div style={{ fontSize: 11.5, color: "var(--warn)", lineHeight: 1.6, marginBottom: 12,
                      background: "var(--req-soft)", border: "1px solid var(--req)", borderRadius: 9, padding: "9px 11px" }}>
          Do not enter participant names, NDIS numbers, health information or other personal
          information. Ask about the expense in general terms.
        </div>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input style={{ flex: 1 }} value={q} placeholder="Steel cap boots, phone bill, travel between clients…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") run(); }} />
          <button className="btn" onClick={() => run()} disabled={busy || !q.trim()}>{busy ? "Checking…" : "Check"}</button>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {CLAIM_SUGGESTIONS.slice(0, 6).map((c) => (
            <button key={c} className="btn ghost tiny" onClick={() => run(c)} disabled={busy}>{c}</button>
          ))}
        </div>
        {aiLeft("check") <= 5 && (
          <div style={{ fontSize: 11.5, color: aiLeft("check") === 0 ? "var(--warn)" : "var(--tx-3)", marginTop: 12, lineHeight: 1.6 }}>
            {aiLeft("check") === 0
              ? "You've used today's checks. Anything asked before still opens instantly, and it resets tomorrow."
              : `${aiLeft("check")} check${aiLeft("check") === 1 ? "" : "s"} left today.`}
          </div>
        )}
        {aiLeft() <= 5 && (
          <div style={{ fontSize: 11.5, color: aiLeft() === 0 ? "var(--warn)" : "var(--tx-3)", marginTop: 12, lineHeight: 1.6 }}>
            {aiLeft() === 0
              ? `You've used today's ${AI_CAPS.check} checks. Ones you've asked before still open instantly.`
              : `${aiLeft()} new check${aiLeft() === 1 ? "" : "s"} left today. Repeats don't count.`}
          </div>
        )}
        </>
        )}
      </div>

      {busy && <div className="panel"><div className="eyebrow">Searching the ATO…</div>
        <div style={{ fontSize: 13, color: "var(--tx-3)", marginTop: 8 }}>Usually a few seconds.</div></div>}

      {err && <div className="callout" style={{ borderColor: "var(--warn)" }}>{err}</div>}

      {ans && !busy && (
        <div className="panel" style={{ borderColor: v.color }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 10 }}>
            <span className="dot" style={{ background: v.color }} />
            <span style={{ fontSize: 12.5, fontWeight: 600, color: v.color, letterSpacing: ".04em", textTransform: "uppercase" }}>{v.label}</span>
          </div>
          <div className="disp" style={{ fontSize: 19, lineHeight: 1.35, marginBottom: 12 }}>{ans.short}</div>
          <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.7 }}>{ans.rule}</div>

          {ans.apportion && (
            <div style={{ marginTop: 14 }}>
              <div className="eyebrow" style={{ marginBottom: 5 }}>Splitting work and private use</div>
              <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65 }}>{ans.apportion}</div>
            </div>
          )}
          {ans.records && (
            <div style={{ marginTop: 14 }}>
              <div className="eyebrow" style={{ marginBottom: 5 }}>Keep this</div>
              <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65 }}>{ans.records}</div>
            </div>
          )}

          <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>
              {ans.sources.length ? `Read from the ATO, ${ans.sources.length} page${ans.sources.length === 1 ? "" : "s"}` : "Where this came from"}
            </div>
            {ans.sources.length === 0 ? (
              <div style={{ fontSize: 12.5, color: "var(--warn)", lineHeight: 1.7 }}>
                Nothing on the ATO site answered this one. That doesn't mean you can't claim it. It means the answer isn't on a page this could find, so it's worth asking a
                registered tax agent rather than guessing.
              </div>
            ) : ans.sources.map((sc, i) => (
              <a key={i} href={sc.url} target="_blank" rel="noreferrer"
                style={{ display: "block", fontSize: 12.5, color: "var(--brass)", marginBottom: 6, wordBreak: "break-word" }}>
                {sc.title} ↗
              </a>
            ))}
          </div>

          <div style={{ marginTop: 14, fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6 }}>
            General information, not tax advice. Rules turn on your own circumstances, check the source pages,
            or a registered tax agent, before you rely on it.
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="band">
          <div className="eyebrow" style={{ marginBottom: 10 }}>Checked before, these open instantly</div>
          {recent.map((rr) => {
            const rv = VERDICTS[rr.verdict] || VERDICTS.unclear;
            return (
              <div className="row tap" key={rr.item} onClick={() => { setQ(rr.item); setAns(rr); setErr(""); }}>
                <span className="dot" style={{ background: rv.color }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>{rr.item}</div>
                  <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 2 }}>{rv.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

/* ---------------- Directory ---------------- */

/* ---------------- agreement signatures ---------------- */
function withAgreementParties(participant, parties) {
  return { ...participant, ...agreementStatusFromParties(participant, parties, today()) };
}

function drawSignatureStrokes(canvas, strokes) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cssW = rect.width || canvas.clientWidth || 300;
  const cssH = rect.height || canvas.clientHeight || 148;
  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = Math.max(2, 2.4 * dpr);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#1A1B18";
  (strokes || []).forEach((pts) => {
    if (!pts || !pts.length) return;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = p[0] * canvas.width;
      const y = p[1] * canvas.height;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    if (pts.length === 1) ctx.lineTo(pts[0][0] * canvas.width + dpr, pts[0][1] * canvas.height);
    ctx.stroke();
  });
}

let signatureImageToken = 0;
function drawUploadedSignature(canvas, src) {
  const token = ++signatureImageToken;
  const img = new Image();
  img.onload = () => {
    if (token !== signatureImageToken) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cssW = rect.width || canvas.clientWidth || 300;
    const cssH = rect.height || canvas.clientHeight || 148;
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
  };
  img.src = src;
}

function compressSignatureFile(file) {
  return new Promise((resolve, reject) => {
    const type = (file && file.type) || "";
    const name = (file && file.name) || "";
    if (!/image\/(png|jpeg|jpg|pjpeg|webp)/i.test(type) && !/\.(png|jpe?g|webp)$/i.test(name)) {
      reject(new Error("Use a PNG or JPG photo."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that image."));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let box = signatureFit(img.naturalWidth || img.width, img.naturalHeight || img.height);
        let quality = 0.72;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        let url = "";
        for (let attempt = 0; attempt < 6; attempt++) {
          canvas.width = box.width;
          canvas.height = box.height;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, box.width, box.height);
          ctx.drawImage(img, 0, 0, box.width, box.height);
          url = canvas.toDataURL("image/jpeg", quality);
          if (isSignatureImage(url) && url.length <= SIGNATURE_UPLOAD_MAX_CHARS) {
            resolve(url);
            return;
          }
          quality = Math.max(0.4, quality - 0.1);
          box = {
            width: Math.max(80, Math.round(box.width * 0.75)),
            height: Math.max(40, Math.round(box.height * 0.75)),
          };
        }
        if (isSignatureImage(url)) resolve(url);
        else reject(new Error("That image is too large to store."));
      };
      img.onerror = () => reject(new Error("Couldn't read that image. Use a PNG or JPG."));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function SignaturePad({ party, label, onChange }) {
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const partyRef = useRef(party);
  partyRef.current = party;
  const drawing = useRef(null);
  const [fileErr, setFileErr] = useState("");

  const redraw = (strokes, active) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (active && active.length) {
      drawSignatureStrokes(canvas, [...(strokes || []), active]);
      return;
    }
    if (strokes && strokes.length) {
      drawSignatureStrokes(canvas, strokes);
      return;
    }
    const image = partyRef.current && partyRef.current.signature;
    if (image) drawUploadedSignature(canvas, image);
    else drawSignatureStrokes(canvas, []);
  };

  useEffect(() => {
    redraw(party.strokes || [], drawing.current);
  }, [party.signature, party.strokes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const block = (e) => { if (e.cancelable) e.preventDefault(); };
    canvas.addEventListener("touchstart", block, { passive: false });
    canvas.addEventListener("touchmove", block, { passive: false });
    let ro;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => redraw(partyRef.current.strokes || [], drawing.current));
      ro.observe(canvas);
    }
    return () => {
      canvas.removeEventListener("touchstart", block);
      canvas.removeEventListener("touchmove", block);
      if (ro) ro.disconnect();
    };
  }, []);

  const pointOf = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    const w = r.width || 1;
    const h = r.height || 1;
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / w));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / h));
    return [Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000];
  };

  const down = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    try { canvasRef.current.setPointerCapture(e.pointerId); } catch (_) {}
    canvasRef.current.dataset.lastPointer = e.pointerType || "mouse";
    drawing.current = [pointOf(e)];
    redraw(partyRef.current.strokes || [], drawing.current);
  };
  const move = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    drawing.current.push(pointOf(e));
    redraw(partyRef.current.strokes || [], drawing.current);
  };
  const up = (e) => {
    if (!drawing.current) return;
    if (e && e.preventDefault) e.preventDefault();
    const stroke = drawing.current;
    drawing.current = null;
    if (!stroke.length) return;
    const current = partyRef.current;
    redraw([...(current.strokes || []), stroke], null);
    const png = canvasRef.current.toDataURL("image/png");
    onChange(commitStroke(current, stroke, png, today()));
  };

  const undo = () => {
    const dropped = dropLastStroke(partyRef.current);
    if (!dropped.changed) return;
    redraw(dropped.party.strokes, null);
    const png = dropped.party.strokes.length ? canvasRef.current.toDataURL("image/png") : "";
    onChange({ ...dropped.party, signature: png });
  };

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setFileErr("");
    try {
      const url = await compressSignatureFile(file);
      onChange(importSignature(partyRef.current, url, today()));
    } catch (err) {
      setFileErr(err && err.message ? err.message : "Couldn't use that image.");
    }
  };

  const ink = !!(party.signature || (party.strokes && party.strokes.length));
  const uploaded = !!(party.signature && !(party.strokes && party.strokes.length));
  return (
    <div>
      <canvas
        ref={canvasRef}
        className="sigpad"
        role="img"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div className="sigactions">
        <button type="button" className="btn ghost tiny" onClick={undo} disabled={!(party.strokes && party.strokes.length)}>Undo</button>
        <button type="button" className="btn ghost tiny" onClick={() => onChange(redoParty(partyRef.current))} disabled={!party.redo}>Redo</button>
        <button type="button" className="btn ghost tiny" onClick={() => { setFileErr(""); onChange(clearParty(partyRef.current)); }} disabled={!ink}>Clear</button>
        <button type="button" className="btn ghost tiny" onClick={() => fileRef.current && fileRef.current.click()}>{uploaded ? "Replace image" : "Upload signature"}</button>
        <input
          ref={fileRef}
          className="sigfile"
          type="file"
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          aria-label={`Upload a signature image, ${label}`}
          onChange={onFile}
        />
      </div>
      {fileErr ? <div style={{ fontSize: 12, color: "var(--warn)", marginTop: 6 }}>{fileErr}</div> : null}
    </div>
  );
}

function AgreementSigners({ participant, profile, managers, parties, onChange, storedNote }) {
  const [addRole, setAddRole] = useState("witness");
  const update = (next) => onChange(partiesForSave(next));
  const signed = (parties || []).filter((p) => p.signature);
  return (
    <div>
      <div className="eyebrow" style={{ marginBottom: 8 }}>Signing parties</div>
      <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 10 }}>
        The participant and the sole trader are here to start. Add anyone else who needs to sign,
        such as a nominee or guardian, a plan manager, a support coordinator or a witness.
        Each person signs with a finger, a mouse or a trackpad, or uploads a PNG or JPG of their signature.
      </div>
      {signed.length > 0 && (
        <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.55, marginBottom: 10 }}>
          {signed.map((p) => `${p.name || "Unnamed"} (${agreementRoleLabel(p)})${p.signedAt ? `, signed ${fmtDate(p.signedAt)}` : ", signed"}`).join(" · ")}
        </div>
      )}
      {(parties || []).map((party) => (
        <div key={party.id} data-party-id={party.id} data-party-role={party.role} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: "12px 12px 10px", marginBottom: 10, background: "var(--bg)" }}>
          <div className="two">
            <label className="f"><span>Role</span>
              <select aria-label={`Role for ${party.name || agreementRoleLabel(party)}`} value={party.role} onChange={(e) => {
                const role = e.target.value;
                const patch = { role };
                if (!(party.name || "").trim()) patch.name = suggestedPartyName(role, participant, profile, managers);
                update(replaceParty(parties, party.id, patchParty(party, patch)));
              }}>
                {AGREEMENT_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </label>
            <label className="f"><span>Name</span>
              <input aria-label={`Name for ${agreementRoleLabel(party)}`} value={party.name || ""} onChange={(e) => update(replaceParty(parties, party.id, patchParty(party, { name: e.target.value })))} />
            </label>
          </div>
          {party.role === "other" && (
            <label className="f"><span>Role title</span>
              <input aria-label="Custom role title" value={party.customRole || ""} placeholder="Advocate, family member…"
                onChange={(e) => update(replaceParty(parties, party.id, patchParty(party, { role: "other", customRole: e.target.value })))} />
            </label>
          )}
          <label className="f"><span>Date signed</span>
            <AuDateInput value={party.signedAt} onChange={(v) => update(replaceParty(parties, party.id, patchParty(party, { signedAt: v })))} />
          </label>
          <SignaturePad
            party={party}
            label={`Signature for ${agreementRoleLabel(party)}${party.name ? ", " + party.name : ""}`}
            onChange={(next) => update(replaceParty(parties, party.id, next))}
          />
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 8, alignItems: "center" }}>
            <span style={{ fontSize: 11.5, color: party.signature ? "var(--good)" : "var(--tx-3)" }}>
              {party.signature ? "Signature saved with this agreement" : "Not signed yet"}
            </span>
            <button type="button" className="btn ghost tiny" onClick={() => confirmAndRun("this signing party", () => update(removeParty(parties, party.id)))}>Remove</button>
          </div>
        </div>
      ))}
      {(parties || []).length === 0 && (
        <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginBottom: 10 }}>No signing parties yet.</div>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
        <label className="f" style={{ marginBottom: 0, flex: "1 1 200px" }}><span>Add a signing party</span>
          <select aria-label="Role to add" value={addRole} onChange={(e) => setAddRole(e.target.value)}>
            {AGREEMENT_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </label>
        <button type="button" className="btn tiny" onClick={() => update(addParty(parties, blankParty({
          id: "party-" + uid(),
          role: addRole,
          name: suggestedPartyName(addRole, participant, profile, managers),
        })))}>Add</button>
      </div>
      {storedNote ? <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.55, marginTop: 8 }}>{storedNote}</div> : null}
    </div>
  );
}

/* ---------------- Agreements ---------------- */
// Service agreements had been living at the bottom of the participant form,
// where nobody found them. They carry GST-free status, so they get their own place.
// Lets the provider change any of the time-of-day rates before the agreement is
// printed or signed. A rate can be lowered but never set above the NDIS price limit.
function AgreementRateEditor({ pt, onPatch }) {
  const [manual, setManual] = useState(() => Object.keys(pt.agreementRates || {}));
  const rows = agreementLoadingRows(pt).filter((x) => !x.isBase);
  if (!rows.length) return <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 8 }}>Choose this participant's usual support item first (Participants), so the rates can be listed.</div>;
  const setRate = (code, limit, raw) => {
    const v = Math.round(Number(raw) * 100) / 100;
    const rates = { ...(pt.agreementRates || {}) };
    if (!Number.isFinite(v) || v <= 0 || v >= limit) delete rates[code]; else rates[code] = v;
    onPatch({ agreementRates: rates });
  };
  const custom = Object.keys(pt.agreementRates || {}).length > 0;
  const isManual = (code) => manual.includes(code);
  const tick = (x, standard) => {
    if (standard) { setManual(manual.filter((c) => c !== x.code)); setRate(x.code, x.limit, 0); }
    else setManual([...manual, x.code]);
  };
  const allStandard = () => { setManual([]); onPatch({ agreementRates: {} }); };
  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
      <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginBottom: 8 }}>
        For each time, tick Standard to charge the NDIS price limit, or untick it and type a lower rate. A rate can't go above the limit.
        {pt.agreement ? " This agreement is already marked as signed: if you change a rate, sign a fresh copy." : ""}
      </div>
      {rows.map((x) => (
        <div key={x.code + x.limit} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 12.5, flexWrap: "wrap" }}>
          <span style={{ flex: "1 1 130px" }}>{x.label}</span>
          <label style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer", fontSize: 12 }}>
            <input type="checkbox" checked={!isManual(x.code)} onChange={(e) => tick(x, e.target.checked)} aria-label={x.label + " standard rate"} />
            Standard {money(x.limit)}
          </label>
          {isManual(x.code) && (
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span>$</span>
              <input type="number" inputMode="decimal" step="0.01" min="0" max={x.limit} placeholder="lower rate"
                defaultValue={(pt.agreementRates || {})[x.code] ? Number(pt.agreementRates[x.code]).toFixed(2) : ""} aria-label={x.label + " lower rate per hour"}
                style={{ width: 96 }} onBlur={(e) => { const n = Number(e.target.value); if (!(n > 0) || n >= x.limit) { e.target.value = ""; tick(x, true); } else setRate(x.code, x.limit, n); }} />
            </span>
          )}
        </div>
      ))}
      {(custom || manual.length > 0) && <button className="btn ghost tiny" onClick={allStandard}>Tick all as standard</button>}
    </div>
  );
}

const AGREEMENT_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
function joinDays(list) {
  return list.length < 2 ? (list[0] || "") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1];
}
function agreementPickedDays(value) {
  return AGREEMENT_DAYS.filter((d) => new RegExp("\\b" + d + "\\b", "i").test(value || ""));
}
function fmtClock(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ap = h >= 12 ? "pm" : "am", h12 = h % 12 || 12;
  return h12 + (m ? ":" + String(m).padStart(2, "0") : "") + ap;
}
// A day can have more than one block of time (e.g. 10:30-2:30 and 4:30-8:30).
// Older records stored one {start, end} per day; they read as a single slot.
function daySlots(times, d) {
  const t = (times || {})[d];
  if (Array.isArray(t)) return t.length ? t : [{}];
  return [t || {}];
}
function slotMins(t) { const [h, m] = String(t || "").split(":").map(Number); return h * 60 + (m || 0); }
function slotsTotalMins(times, days) {
  let total = 0, any = false;
  days.forEach((d) => daySlots(times, d).forEach((t) => {
    if (!t.start || !t.end) return;
    let diff = slotMins(t.end) - slotMins(t.start);
    if (diff <= 0) diff += 24 * 60;
    total += diff; any = true;
  }));
  return any ? total : null;
}
function agreementHoursCalc(pt) {
  const total = slotsTotalMins(pt.agreementDayTimes || {}, agreementPickedDays(pt.agreementDays));
  return total == null ? "" : String(Math.round((total / 60) * 100) / 100);
}
function dayTimesPatch(pt, days, times) {
  const picked = agreementPickedDays(days);
  const parts = picked.map((d) => {
    const ss = daySlots(times, d).filter((t) => t.start || t.end)
      .map((t) => (fmtClock(t.start) || "____") + " to " + (fmtClock(t.end) || "____"));
    return ss.length ? d + " " + ss.join(" and ") : null;
  }).filter(Boolean);
  const total = slotsTotalMins(times, picked);
  const hrs = total == null ? "" : String(Math.round((total / 60) * 100) / 100);
  return { agreementDays: days, agreementDayTimes: times, agreementTimes: picked.length ? parts.join("; ") : pt.agreementTimes || "",
    ...(picked.length ? { agreementHours: hrs } : {}) };
}
function AgreementDayTimes({ pt, onPatch }) {
  const picked = agreementPickedDays(pt.agreementDays);
  const times = pt.agreementDayTimes || {};
  const write = (next) => onPatch(dayTimesPatch(pt, pt.agreementDays, next));
  const set = (d, i, k, v) => {
    const slots = daySlots(times, d).map((t, j) => (j === i ? { ...t, [k]: v } : t));
    write({ ...times, [d]: slots });
  };
  const addSlot = (d) => write({ ...times, [d]: [...daySlots(times, d), {}] });
  const removeSlot = (d, i) => write({ ...times, [d]: daySlots(times, d).filter((_, j) => j !== i) });
  const source = picked.find((d) => daySlots(times, d).some((t) => t.start || t.end));
  const copyFirst = () => {
    const first = daySlots(times, source).map((t) => ({ start: t.start || "", end: t.end || "" }));
    const next = { ...times };
    picked.forEach((d) => { next[d] = first.map((t) => ({ ...t })); });
    write(next);
  };
  const ti = { minWidth: 0, width: "100%", fontSize: 13, paddingLeft: 8, paddingRight: 4 };
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ fontSize: 12, marginBottom: 4 }}>Times for each day</div>
      {picked.map((d) => {
        const slots = daySlots(times, d);
        return (
          <div key={d} style={{ marginBottom: 8 }}>
            {slots.map((t, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "72px minmax(0,1fr) minmax(0,1fr) 28px", gap: 6, alignItems: "center", marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{i === 0 ? d : ""}</span>
                <input type="time" style={ti} aria-label={d + (i ? ` time ${i + 1}` : "") + " start"} value={t.start || ""} onChange={(e) => set(d, i, "start", e.target.value)} />
                <input type="time" style={ti} aria-label={d + (i ? ` time ${i + 1}` : "") + " finish"} value={t.end || ""} onChange={(e) => set(d, i, "end", e.target.value)} />
                {i > 0
                  ? <button type="button" className="btn ghost tiny" aria-label={"Remove " + d + " time " + (i + 1)} style={{ padding: "4px 0", width: 28 }} onClick={() => removeSlot(d, i)}>{"\u00d7"}</button>
                  : <span />}
              </div>
            ))}
            <button type="button" className="btn ghost tiny" style={{ marginLeft: 78 }} onClick={() => addSlot(d)}>+ Add another time on {d}</button>
          </div>
        );
      })}
      {picked.length > 1 && source && <button className="btn ghost tiny" onClick={copyFirst}>Use {source}'s times for every day</button>}
    </div>
  );
}
function AgreementDaysPicker({ value, onChange }) {
  const picked = agreementPickedDays(value);
  const toggle = (d) => {
    const next = picked.includes(d) ? picked.filter((x) => x !== d) : [...picked, d];
    onChange(joinDays(AGREEMENT_DAYS.filter((x) => next.includes(x))));
  };
  return (
    <div className="f" style={{ marginBottom: 8 }} role="group" aria-label="Days">
      <span style={{ fontSize: 12 }}>Days</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {AGREEMENT_DAYS.map((d) => (
          <label key={d} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", border: "1px solid var(--line)", borderRadius: 999, fontSize: 12.5, cursor: "pointer", background: picked.includes(d) ? "var(--bg-2, rgba(0,0,0,.04))" : "transparent" }}>
            <input type="checkbox" checked={picked.includes(d)} onChange={() => toggle(d)} />
            {d.slice(0, 3)}
          </label>
        ))}
      </div>
    </div>
  );
}

function AgreementDetailsEditor({ pt, onPatch }) {
  const f = (label, key, type, ph) => (
    <label className="f" style={{ marginBottom: 8 }}>
      <span style={{ fontSize: 12 }}>{label}</span>
      <input type={type || "text"} value={pt[key] || ""} placeholder={ph || ""} inputMode={type === "number" ? "decimal" : undefined}
        onChange={(e) => onPatch({ [key]: e.target.value })} />
    </label>
  );
  return (
    <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
      <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Agreement details</div>
      <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginBottom: 8 }}>Fill these in and they appear in the agreement. Anything you leave empty stays a blank line to write on.</div>
      <div className="two">{f("NDIS plan starts", "planStart", "date")}{f("NDIS plan ends", "planEnd", "date")}</div>
      <div className="two">{f("Agreement starts", "agreementStart", "date")}{f("Agreement ends", "agreementEnd", "date")}</div>
      {f("What each visit includes", "agreementIncludes", "text", "e.g. personal care, meals, community access")}
      <AgreementDaysPicker value={pt.agreementDays || ""} onChange={(v) => onPatch(dayTimesPatch(pt, v, pt.agreementDayTimes || {}))} />
      {agreementPickedDays(pt.agreementDays).length > 0 && <AgreementDayTimes pt={pt} onPatch={onPatch} />}
      <div className="f" style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 12 }}>Hours per week</span>
        <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>{agreementHoursCalc(pt) ? `${agreementHoursCalc(pt)} hours` : agreementPickedDays(pt.agreementDays).length ? "Add a start and finish time for each day" : "Tick the days above, then add the times"}</div>
        <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>Worked out from the days and times above.</div>
      </div>
    </div>
  );
}

function AgreementRatesField({ pt, onPatch }) {
  return (
    <>
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", marginTop: 4, marginBottom: 10, fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.55, cursor: "pointer" }}>
        <input type="checkbox" style={{ marginTop: 3, width: "auto", flex: "none" }} checked={!!pt.agreementLoadings} onChange={(e) => onPatch({ agreementLoadings: e.target.checked })} />
        <span>Include the Saturday, Sunday, after 8pm and public holiday rates in the agreement</span>
      </label>
      {pt.agreementLoadings && <AgreementRateEditor key={(pt.defaultCode || "") + "|" + (pt.defaultRate || "")} pt={pt} onPatch={onPatch} />}
    </>
  );
}

function AgreementPreview({ pt, profile, r }) {
  const item = SUPPORT_ITEMS.find((x) => x.code === pt.defaultCode);
  const rows = pt.agreementLoadings ? agreementLoadingRows(pt).filter((x) => !x.isBase) : [];
  const lab = { fontSize: 10.5, letterSpacing: ".08em", color: "var(--tx-3)", textTransform: "uppercase", marginBottom: 4 };
  const line = { display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, padding: "3px 0" };
  return (
    <div style={{ marginTop: 12, padding: 14, border: "1px solid var(--line)", borderRadius: 10, background: "var(--bg)" }}>
      <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 2 }}>Service agreement</div>
      <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 12 }}>NDIS supports provided by a sole trader</div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 12 }}>
        <div style={{ flex: "1 1 160px" }}>
          <div style={lab}>Support worker</div>
          <div style={{ fontSize: 13 }}>{profile.name || "—"}</div>
          {[profile.abn ? `ABN ${profile.abn}` : "", profile.phone, profile.email].filter(Boolean).map((t) => <div key={t} style={{ fontSize: 12, color: "var(--tx-3)" }}>{t}</div>)}
        </div>
        <div style={{ flex: "1 1 160px" }}>
          <div style={lab}>Participant</div>
          <div style={{ fontSize: 13 }}>{pt.name || "—"}</div>
          {[pt.ndisNumber ? `NDIS ${pt.ndisNumber}` : "", planLabel(pt.planType), pt.phone, pt.address].filter(Boolean).map((t) => <div key={t} style={{ fontSize: 12, color: "var(--tx-3)" }}>{t}</div>)}
        </div>
      </div>
      {!r.selfManaged && r.mgr && (
        <div style={{ fontSize: 12.5, color: "var(--tx-2)", marginBottom: 12 }}>Invoices are sent to {[r.mgr.name, r.mgr.email, r.terms ? `${r.terms} day payment terms` : ""].filter(Boolean).join(" · ")}</div>
      )}
      <div style={lab}>Agreed supports and rates</div>
      {item ? (
        <>
          <div style={line}><span>{item.name}<span style={{ color: "var(--tx-3)", fontSize: 11 }}> · {item.code}</span></span><span>{money(pt.defaultRate || item.rate)} per {item.unit === "each" ? "night" : "hour"}</span></div>
        </>
      ) : <div style={{ fontSize: 13, color: "var(--tx-3)" }}>To be agreed</div>}
      {rows.map((x) => (
        <div key={x.code} style={line}><span>{x.label}<span style={{ color: "var(--tx-3)", fontSize: 11 }}> · {x.code}</span></span><span>{money(x.rate)} per hour</span></div>
      ))}
      <div style={line}><span>Travel<span style={{ color: "var(--tx-3)", fontSize: 11 }}> · {TRAVEL_ITEM.code}</span></span><span>{money(Number(profile.kmRate || TRAVEL_ITEM.rate))} per km</span></div>
      <div style={{ borderTop: "1px solid var(--line)", margin: "12px 0" }} />
      {agreementClauses(pt, profile, r).map(([h, body], i) => (
        <div key={h} style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3 }}>{i + 1}. {h}</div>
          <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.65 }}>{body}</div>
        </div>
      ))}
    </div>
  );
}

function Agreements({ data, save, open }) {
  const [reading, setReading] = useState([]);
  const [openIds, setOpenIds] = useState([]);   // every agreement starts closed; tap one to open and fill it in
  const toggleOpen = (id) => setOpenIds((o) => (o.includes(id) ? o.filter((i) => i !== id) : [...o, id]));
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [hint, setHint] = useState("");
  const [savedAt, setSavedAt] = useState({});
  const saveFor = (id, next) => { save(next); setSavedAt((m) => ({ ...m, [id]: Date.now() })); };

  const make = async (pt) => {
    setErr(""); setHint(""); setBusy(pt.id);
    try {
      await makeAgreementPDF(pt, data.profile,
        resolve({ participantId: pt.id }, data));
      setHint("Downloaded. Keep it somewhere safe — it contains participant details.");
    } catch (e) { setErr("Couldn't build the PDF. Check your connection and try again."); }
    finally { setBusy(""); }
  };

  const mark = (pt, on) => saveFor(pt.id, {
    ...data,
    participants: data.participants.map((x) => (x.id === pt.id
      ? {
          ...x,
          agreement: on,
          agreementDate: on && !x.agreementDate ? today() : x.agreementDate,
          agreementSignedSource: on ? "explicit" : "",
        }
      : x)),
  });

  const patchPt = (pt, patch) => saveFor(pt.id, { ...data, participants: data.participants.map((x) => (x.id === pt.id ? { ...x, ...patch } : x)) });
  const persistParties = (pt, parties) => saveFor(pt.id, {
    ...data,
    participants: data.participants.map((x) => (x.id === pt.id ? withAgreementParties(x, parties) : x)),
  });

  const missing = data.participants.filter((x) => !x.agreement);
  const due = data.participants.filter((x) => x.agreement && x.agreementReview && x.agreementReview <= addDays(today(), 30));

  return (
    <>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 10 }}>Why these matter</div>
        <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.7 }}>
          A written agreement is one of four conditions that keep your supports GST-free. Without one,
          a support may be taxable, meaning you could owe 10% you never charged. The app can write
          one from the details you've already entered.
        </div>
      </div>

      {missing.length > 0 && (
        <div className="callout" style={{ borderColor: "var(--warn)" }}>
          <b>{missing.length} participant{missing.length === 1 ? "" : "s"} without an agreement</b>, {missing.map((x) => x.name).join(", ")}.
        </div>
      )}
      {due.length > 0 && (
        <div className="callout" style={{ borderColor: "var(--brass)" }}>
          <b>Review due soon</b>, {due.map((x) => x.name).join(", ")}.
        </div>
      )}
      {err && <div className="callout" style={{ borderColor: "var(--warn)" }}>{err}</div>}
      {hint && <div className="callout" style={{ borderColor: "var(--good)", fontSize: 13 }}>{hint}</div>}

      {data.participants.length === 0 ? (
        <div className="empty">Add a participant first. An agreement is between you and someone.</div>
      ) : data.participants.map((pt) => {
        const reviewSoon = pt.agreement && pt.agreementReview && pt.agreementReview <= addDays(today(), 30);
        return (
          <div className="panel" key={pt.id} style={{ borderColor: pt.agreement ? (reviewSoon ? "var(--brass)" : "var(--line)") : "var(--warn)" }}>
            <div className="bandhead" style={{ marginBottom: openIds.includes(pt.id) ? 8 : 0, cursor: "pointer" }} onClick={() => toggleOpen(pt.id)}
              role="button" tabIndex={0} aria-expanded={openIds.includes(pt.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(pt.id); } }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{pt.name}</div>
                <div style={{ fontSize: 11.5, marginTop: 3, color: pt.agreement ? "var(--tx-3)" : "var(--warn)" }}>
                  {!pt.agreement ? "No agreement recorded"
                    : reviewSoon ? `Signed ${fmtDate(pt.agreementDate)} · review due ${fmtDate(pt.agreementReview)}`
                    : pt.agreementDate ? `Signed ${fmtDate(pt.agreementDate)}` : "Signed"}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {savedAt[pt.id] && <span role="status" aria-live="polite" style={{ fontSize: 11.5, color: "var(--good)", fontWeight: 600 }}>{"\u2713"} Saved {new Date(savedAt[pt.id]).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" })}</span>}
                <span className="dot" style={{ background: pt.agreement ? (reviewSoon ? "var(--brass)" : "var(--good)") : "var(--warn)" }} />
                <span className="btn ghost tiny" aria-hidden="true">{openIds.includes(pt.id) ? "Close" : "Open"}</span>
              </div>
            </div>
            {openIds.includes(pt.id) && (<>

            {pt.agreement && pt.agreementWhere && (
              <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 12 }}>Kept: {pt.agreementWhere}</div>
            )}

            <AgreementSigners
              participant={pt}
              profile={data.profile}
              managers={data.managers}
              parties={resolveAgreementParties(pt, data.profile)}
              onChange={(parties) => persistParties(pt, parties)}
              storedNote="Signatures are stored with this agreement on this device, and they are included when you download the PDF."
            />

            <AgreementDetailsEditor pt={pt} onPatch={(patch) => saveFor(pt.id, { ...data, participants: data.participants.map((x) => (x.id === pt.id ? { ...x, ...patch } : x)) })} />
            <div style={{ marginTop: 14 }}><AgreementRatesField pt={pt} onPatch={(patch) => saveFor(pt.id, { ...data, participants: data.participants.map((x) => (x.id === pt.id ? { ...x, ...patch } : x)) })} /></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
              <button className="btn tiny" onClick={() => setReading(reading.includes(pt.id) ? reading.filter((i) => i !== pt.id) : [...reading, pt.id])}>
                {reading.includes(pt.id) ? "Hide agreement" : "Read in full"}
              </button>
              <button className="btn ghost tiny" onClick={() => make(pt)} disabled={busy === pt.id}>
                {busy === pt.id ? "Downloading…" : "Download"}
              </button>
              {!pt.agreement
                ? <button className="btn ghost tiny" onClick={() => mark(pt, true)}>Mark as signed</button>
                : <button className="btn ghost tiny" onClick={() => mark(pt, false)}>Mark as not signed</button>}
            </div>
            {pt.agreement && (
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Signed copy</div>
                <div className="two">
                  <label className="f"><span>Date signed</span><AuDateInput value={pt.agreementDate} onChange={(v) => patchPt(pt, { agreementDate: v })} /></label>
                  <label className="f"><span>Review by</span><AuDateInput value={pt.agreementReview} onChange={(v) => patchPt(pt, { agreementReview: v })} /></label>
                </div>
                <label className="f" style={{ marginBottom: 0 }}><span>Where the signed copy is kept</span>
                  <input value={pt.agreementWhere || ""} onChange={(e) => patchPt(pt, { agreementWhere: e.target.value })} placeholder="Google Drive, filing cabinet, email from 3 March…" />
                </label>
              </div>
            )}
            <div style={{ fontSize: 11.5, color: savedAt[pt.id] ? "var(--good)" : "var(--tx-3)", marginTop: 10 }}>
              {savedAt[pt.id] ? `${"\u2713"} All changes saved on this device at ${new Date(savedAt[pt.id]).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" })}. Download or Read in full shows them in the agreement.` : "Changes save automatically on this device as you type."}
            </div>
            {reading.includes(pt.id) && <AgreementPreview pt={pt} profile={data.profile} r={resolve({ participantId: pt.id }, data)} />}
            </>)}
          </div>
        );
      })}

      <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.65, marginTop: 16 }}>
        Generated agreements are a starting point built from your records, not legal advice.
        Read one through before it gets signed.
      </div>
    </>
  );
}

// A quick, read-only look at one participant, aggregated from records that
// already exist elsewhere rather than tracked separately. Collapsed by
// default, so opening someone to fix a typo in their phone number doesn't
// suddenly load a report they didn't ask for.
function ParticipantHistory({ pt, data }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button className="btn ghost tiny" style={{ marginBottom: 16 }} onClick={() => setOpen(true)}>View history</button>
    );
  }

  const fy = fyOf(today());
  const shifts = data.shifts.filter((x) => x.participantId === pt.id && inFY(x.date, fy) && statusOf(x) === "done");
  const hours = shifts.reduce((n, x) => n + shiftHours(x), 0);
  const lastShift = [...data.shifts].filter((x) => x.participantId === pt.id && statusOf(x) === "done")
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];

  const invoices = data.invoices.filter((i) => i.participantId === pt.id && inFY(i.date, fy));
  const invoiced = invoices.reduce((s, i) => s + invTotal(i), 0);
  const outstanding = invoices.filter(isAwaitingPayment).reduce((s, i) => s + ovBalanceDue(i), 0);


  return (
    <div className="panel" style={{ marginBottom: 16 }}>
      <div className="bandhead" style={{ marginBottom: 12 }}>
        <div className="eyebrow">History · {fyLabel(fy)}</div>
        <button className="btn ghost tiny" onClick={() => setOpen(false)}>Hide</button>
      </div>

      <div className="split" style={{ marginBottom: 12 }}>
        <div>
          <div className="eyebrow">Worked</div>
          <div className="disp num" style={{ fontSize: 20, marginTop: 6 }}>{hours.toFixed(1)}h</div>
          <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 3 }}>{shifts.length} shift{shifts.length === 1 ? "" : "s"}</div>
        </div>
        <div>
          <div className="eyebrow">Outstanding</div>
          <div className="disp num" style={{ fontSize: 20, marginTop: 6, color: outstanding > 0 ? "var(--warn)" : "var(--tx)" }}>{money0(outstanding)}</div>
          <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 3 }}>of {money0(invoiced)} invoiced</div>
        </div>
      </div>

      <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.8 }}>
        <div>Last shift: {lastShift ? fmtDate(lastShift.date) : "none logged"}</div>
      </div>
    </div>
  );
}

function Directory({ data, save, view, setView, openId, clearOpen, canCreate, onBlocked }) {
  const fm = React.useContext(FreemiumContext);
  const [edit, setEdit] = useState(null);
  const agreementPartiesRef = useRef({ id: null, parties: null });
  const agreementEditKey = useRef("");
  useEffect(() => {
    if (!openId) return;
    const pt = data.participants.find((x) => x.id === openId);
    if (pt) setEdit({ _k: "participants", rec: { ...pt } });
    if (clearOpen) clearOpen();
  }, [openId]);
  const [agBusy, setAgBusy] = useState(false);
  const [agErr, setAgErr] = useState("");
  const [agHint, setAgHint] = useState("");

  const blankP = { id: "", name: "", ndisNumber: "", nonNdis: false, planType: "plan", managerId: "", terms: "", defaultCode: "", defaultDescription: "", defaultRate: "", agreement: false, agreementDate: "", agreementReview: "", agreementWhere: "", email: "", phone: "", address: "", planEnd: "", notes: "" };
  const blankM = { id: "", name: "", contact: "", email: "", phone: "", address: "", abn: "", terms: "14", notes: "" };

  const put = (key, rec) => {
    if (key === "participants" && !rec.id && fm && fm.full === false && !participantGate(data.participants, fm.account).allowed) {
      fm.ask(fm.readOnly ? "trialEnded" : "participants");
      return;
    }
    if (key === "managers" && !rec.id && fm && fm.full === false && !managerGate(data.managers, fm.account).allowed) {
      fm.ask(fm.readOnly ? "trialEnded" : "managers");
      return;
    }
    const list = data[key];
    const next = rec.id ? list.map((x) => (x.id === rec.id ? rec : x)) : [...list, { ...rec, id: uid() }];
    save({ ...data, [key]: next });
    setEdit(null);
  };
  const drop = (key, id) => { save({ ...data, [key]: data[key].filter((x) => x.id !== id) }); setEdit(null); };
  const list = view === "participants" ? data.participants : data.managers;

  if (!edit && agreementEditKey.current) {
    agreementEditKey.current = "";
    agreementPartiesRef.current = { id: null, parties: null };
  }

  if (edit) {
    const isP = edit._k === "participants";
    const r = edit.rec;
    const editKey = (edit._k || "") + ":" + (r.id || "new");
    if (agreementEditKey.current !== editKey) {
      agreementEditKey.current = editKey;
      agreementPartiesRef.current = { id: null, parties: null };
    }
    const set = (patch) => setEdit({ ...edit, rec: { ...r, ...patch } });
    const makeAgreement = async () => {
      setAgErr(""); setAgHint(""); setAgBusy(true);
      try {
        await makeAgreementPDF(r, data.profile, resolve({ participantId: r.id }, { ...data, participants: [r, ...data.participants.filter((x) => x.id !== r.id)] }));
        setAgHint("Downloaded. Keep it somewhere safe — it contains participant details.");
      }
      catch (e) { setAgErr("Couldn't build the PDF. Check your connection and try again."); }
      finally { setAgBusy(false); }
    };
    const f = (k) => ({ value: r[k] || "", onChange: (e) => set({ [k]: e.target.value }) });

    const doSave = () => {
                if (!r.id && !canCreate) { onBlocked(); return; }
                const buf = agreementPartiesRef.current;
                const base = isP
                  ? { ...r, name: toProperName(r.name), ndisNumber: ndisDigits(r.ndisNumber) }
                  : { ...r, abn: formatAbn(r.abn) };
                const rec = isP && buf && buf.id === (r.id || "") && buf.parties
                  ? withAgreementParties(base, buf.parties)
                  : base;
                put(edit._k, rec);
    };
    const cantSave = !r.name || (isP && (r.nonNdis ? (!(r.defaultDescription || "").trim() || !r.defaultRate) : !r.defaultCode)) || (isP && (r.planType === "plan" ? !r.managerId : !r.terms)) ||
                (isP && !r.nonNdis && !isValidNdisNumber(r.ndisNumber)) ||
                (!isP && (!r.terms || !r.contact?.trim() || !isValidEmail(r.email) || !isValidPhone(r.phone) || !isValidAbn(r.abn)));

    return (
      <>
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div className="disp" style={{ fontSize: 27 }}>{r.id ? r.name || "Edit" : isP ? "New participant" : "New plan manager"}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn ghost" onClick={() => setEdit(null)}>Cancel</button>
            <button className="btn" onClick={doSave} disabled={cantSave}>Save</button>
          </div>
        </div>

        {isP && r.id && <ParticipantHistory pt={r} data={data} />}

        <div className="panel">
          {isP ? (
            <>
              <div className="two">
                <label className="f"><span>Full name</span>
                  <input value={r.name || ""} onChange={(e) => set({ name: e.target.value })}
                    onBlur={() => set({ name: toProperName(r.name) })} />
                </label>
                <label className={"f" + (r.nonNdis ? "" : " req")}>
                  <span style={{ color: (r.nonNdis || isValidNdisNumber(r.ndisNumber)) ? undefined : "var(--req)" }}>
                    NDIS number{r.nonNdis ? ", optional" : ", required"}
                  </span>
                  <input value={r.ndisNumber || ""} onChange={(e) => set({ ndisNumber: e.target.value })}
                    onBlur={() => set({ ndisNumber: ndisDigits(r.ndisNumber) })}
                    disabled={r.nonNdis}
                    style={(r.nonNdis || isValidNdisNumber(r.ndisNumber)) ? {} : { borderColor: "var(--req)" }}
                    placeholder="9 digits" />
                  {!r.nonNdis && !isValidNdisNumber(r.ndisNumber) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                      {r.ndisNumber ? NDIS_NUMBER_ERROR : "A participant needs their NDIS number recorded."}
                    </em>
                  )}
                  <label style={{ display: "flex", alignItems: "center", gap: 7, marginTop: 8, fontSize: 12.5, color: "var(--tx-2)", cursor: "pointer" }}>
                    <input type="checkbox" checked={!!r.nonNdis}
                      onChange={(e) => set({ nonNdis: e.target.checked, ndisNumber: e.target.checked ? "" : r.ndisNumber })}
                      style={{ width: "auto" }} />
                    Not an NDIS participant, private client
                  </label>
                </label>
              </div>
              <div className="two">
                <label className="f"><span>Plan type</span>
                  <select value={r.planType} onChange={(e) => set({ planType: e.target.value })}>
                    {PLAN_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </label>
                <label className="f"><span>Plan ends</span><AuDateInput value={r.planEnd} onChange={(v) => set({ planEnd: v })} /></label>
              </div>
              <label className="f"><span>Where they are, sets your travel time cap</span>
                <select value={r.zone || "mmm13"} onChange={(e) => set({ zone: e.target.value })}>
                  {TRAVEL_CAPS.map((z) => <option key={z.zone} value={z.zone}>{z.label}</option>)}
                </select>
                <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                  {travelCap(r.zone || "mmm13")
                    ? `You can claim up to ${travelCap(r.zone || "mmm13")} minutes of travel time each way to this participant.`
                    : "No travel time cap applies in remote and very remote areas."}
                </em>
              </label>
              {r.planType !== "plan" && (
                <label className="f">
                  <span style={{ color: r.terms ? undefined : "var(--req)" }}>Payment terms in days, required{r.terms ? "" : ", sets the due date"}</span>
                  <input type="number" style={r.terms ? {} : { borderColor: "var(--req)" }} {...f("terms")} placeholder="e.g. 7" />
                  {r.terms ? <em style={{ fontSize: 11.5, color: "var(--good)", fontStyle: "normal", marginTop: 5, display: "block" }}>{termsHint(r.terms)}</em> : null}
                </label>
              )}
              {r.planType !== "plan" && (
                <div style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "12px 14px", marginBottom: 14 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Who pays the invoices</div>
                  <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginBottom: 8 }}>Leave empty if the participant pays. If someone pays for them, such as a family member or nominee, add them here. No ABN needed.</div>
                  <div className="two">
                    <label className="f"><span>Their name</span><input value={r.payerName || ""} placeholder="e.g. Simone Smith" onChange={(e) => set({ payerName: e.target.value })} /></label>
                    <label className="f"><span>Their email</span><input type="email" value={r.payerEmail || ""} placeholder="name@example.com" onChange={(e) => set({ payerEmail: e.target.value })} /></label>
                  </div>
                  <label className="f" style={{ marginBottom: 0 }}><span>Their phone (optional)</span><input value={r.payerPhone || ""} onChange={(e) => set({ payerPhone: e.target.value })} /></label>
                </div>
              )}
              {r.planType === "plan" && (
                <label className="f"><span>Plan manager, invoices go here</span>
                  <select value={r.managerId || ""} onChange={(e) => set({ managerId: e.target.value })}>
                    <option value="">Not set</option>
                    {data.managers.map((mg) => <option key={mg.id} value={mg.id}>{mg.name}</option>)}
                  </select>
                </label>
              )}
              {r.nonNdis ? (
                <>
                  <label className="f req">
                    <span style={{ color: (r.defaultDescription || "").trim() ? undefined : "var(--req)" }}>What do you usually bill them for, required</span>
                    <input value={r.defaultDescription || ""} placeholder="e.g. Support work, hourly"
                      style={(r.defaultDescription || "").trim() ? {} : { borderColor: "var(--req)" }}
                      onChange={(e) => set({ defaultDescription: e.target.value })} />
                    <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                      No NDIS item codes for a private client, this description prints on their invoice instead.
                    </em>
                  </label>
                  <label className="f req">
                    <span style={{ color: r.defaultRate ? undefined : "var(--req)" }}>Rate, required</span>
                    <input type="number" step="0.01" value={r.defaultRate || ""}
                      style={r.defaultRate ? {} : { borderColor: "var(--req)" }}
                      onChange={(e) => set({ defaultRate: e.target.value })} />
                  </label>
                </>
              ) : (
                <>
                  <label className="f">
                    <span style={{ color: r.defaultCode ? undefined : "var(--req)" }}>Item you usually bill them for</span>
                    <select value={r.defaultCode || ""} style={r.defaultCode ? {} : { borderColor: "var(--req)" }}
                      onChange={(e) => {
                        const it = SUPPORT_ITEMS.find((x) => x.code === e.target.value);
                        set({ defaultCode: e.target.value, defaultRate: it ? it.rate : "" });
                      }}>
                      <option value="">Choose…</option>
{ITEM_GROUPS.map((g) => (
                        <optgroup key={g} label={g}>
                          {SUPPORT_ITEMS.filter((it) => it.group === g).map((it) => (
                            <option key={it.code} value={it.code}>{it.name}, {money(it.rate)}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  {r.defaultCode && (
                    <label className="f"><span>Rate</span>
                      <input type="number" step="0.01" value={r.defaultRate || ""} onChange={(e) => set({ defaultRate: e.target.value })} />
                    </label>
                  )}
                </>
              )}
              <div className="two">
                <label className="f"><span>Their email</span>
                  <input type="email" value={r.email || ""} onChange={(e) => set({ email: e.target.value })}
                    onBlur={() => set({ email: normaliseEmail(r.email) })} />
                </label>
                <label className="f"><span>Their phone</span>
                  <input value={r.phone || ""} onChange={(e) => set({ phone: e.target.value })}
                    onBlur={() => set({ phone: normalisePhone(r.phone) })} />
                </label>
              </div>
              <label className="f"><span>Address</span>
                <input value={r.address || ""} onChange={(e) => set({ address: e.target.value })}
                  onBlur={() => set({ address: toAddressCase(r.address) })} />
              </label>
              <div className="two">
                <label className="f"><span>Emergency contact name</span>
                  <input value={r.emergencyName || ""} onChange={(e) => set({ emergencyName: e.target.value })}
                    onBlur={() => set({ emergencyName: toProperName(r.emergencyName) })}
                    placeholder="Full name" />
                </label>
                <label className="f"><span>Relationship</span>
                  <input value={r.emergencyRel || ""} onChange={(e) => set({ emergencyRel: e.target.value })}
                    placeholder="Mother, carer, guardian…" />
                </label>
              </div>
              <label className="f"><span>Emergency contact phone</span>
                <input value={r.emergencyPhone || ""} onChange={(e) => set({ emergencyPhone: e.target.value })}
                  onBlur={() => set({ emergencyPhone: normalisePhone(r.emergencyPhone) })}
                  placeholder="Mobile or home" />
              </label>
              <label className="f" style={{ marginBottom: 0 }}><span>Support notes</span>
                <textarea style={{ minHeight: 70 }} value={r.notes || ""} onChange={(e) => set({ notes: e.target.value })}
                  onBlur={() => set({ notes: toSentenceCase(r.notes) })}
                  placeholder="Preferences, access, routines, anything worth remembering" /></label>
            </>
          ) : (
            <>
              <div className="two">
                <label className="f"><span>Company</span><input {...f("name")} /></label>
                <label className="f">
                  <span style={{ color: r.contact?.trim() ? undefined : "var(--req)" }}>Contact person, required</span>
                  <input style={r.contact?.trim() ? {} : { borderColor: "var(--req)" }} {...f("contact")} />
                </label>
              </div>
              <div className="two">
                <label className="f">
                  <span style={{ color: isValidEmail(r.email) ? undefined : "var(--req)" }}>Accounts email, required</span>
                  <input type="email" style={isValidEmail(r.email) ? {} : { borderColor: "var(--req)" }}
                    value={r.email || ""} onChange={(e) => set({ email: e.target.value })}
                    onBlur={() => set({ email: normaliseEmail(r.email) })} placeholder="accounts@…" />
                  {r.email?.trim() && !isValidEmail(r.email) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>Enter a valid email address.</em>
                  )}
                </label>
                <label className="f">
                  <span style={{ color: isValidPhone(r.phone) ? undefined : "var(--req)" }}>Phone, required</span>
                  <input style={isValidPhone(r.phone) ? {} : { borderColor: "var(--req)" }}
                    value={r.phone || ""} onChange={(e) => set({ phone: e.target.value })}
                    onBlur={() => set({ phone: normalisePhone(r.phone) })} />
                  {r.phone?.trim() && !isValidPhone(r.phone) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>Enter a full phone number with area code.</em>
                  )}
                </label>
              </div>
              <div className="two">
                <label className="f">
                  <span style={{ color: isValidAbn(r.abn) ? undefined : "var(--req)" }}>ABN, required</span>
                  <input value={r.abn || ""} onChange={(e) => set({ abn: e.target.value })}
                    onBlur={() => set({ abn: formatAbn(r.abn) })}
                    style={isValidAbn(r.abn) ? {} : { borderColor: "var(--req)" }} placeholder="11 digits" />
                  {r.abn && !isValidAbn(r.abn) && (
                    <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                      Doesn't check out as a valid ABN, worth a second look.
                    </em>
                  )}
                  <AbnValidateButton value={r.abn} />
                </label>
                <label className="f">
                  <span style={{ color: r.terms ? undefined : "var(--req)" }}>Payment terms in days, required</span>
                  <input type="number" style={r.terms ? {} : { borderColor: "var(--req)" }} {...f("terms")} placeholder="e.g. 14" />
                  {r.terms ? <em style={{ fontSize: 11.5, color: "var(--good)", fontStyle: "normal", marginTop: 5, display: "block" }}>{termsHint(r.terms)}</em> : null}
                </label>
              </div>
              <label className="f"><span>Postal address</span><input {...f("address")} /></label>
              <label className="f" style={{ marginBottom: 0 }}><span>Notes</span>
                <textarea style={{ minHeight: 70 }} value={r.notes || ""} onChange={(e) => set({ notes: e.target.value })}
                  onBlur={() => set({ notes: toSentenceCase(r.notes) })}
                  placeholder="How they like invoices submitted, portal details, quirks" /></label>
              <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 10 }}>
                The ABN is checked against the ATO's own checksum, so a mistyped digit gets caught
                immediately. That confirms it's a validly structured ABN, not that it's currently
                registered, a live lookup against the ABN or ACN register needs its own access and
                isn't built into the app yet.
              </div>
            </>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
          <button className="btn ghost" style={{ flex: 1, minHeight: 48 }} onClick={() => setEdit(null)}>Cancel</button>
          <button className="btn" style={{ flex: 1, minHeight: 48 }} onClick={doSave} disabled={cantSave}>Save</button>
        </div>

        {r.id && (
          <div style={{ marginTop: 14 }}>
            <button className="btn ghost tiny" style={{ color: "var(--warn)" }} onClick={() => confirmAndRun("this directory entry", () => drop(edit._k, r.id))}>Remove from directory</button>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <div className="bandhead" style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12.5, color: "var(--tx-3)" }}>
          {list.length} {view === "participants" ? (list.length === 1 ? "participant" : "participants") : (list.length === 1 ? "manager" : "managers")}
        </div>
        <button className="btn tiny" onClick={() => {
          if (view === "participants" && fm && fm.full === false && !participantGate(data.participants, fm.account).allowed) { fm.ask(fm.readOnly ? "trialEnded" : "participants"); return; }
          if (view === "managers" && fm && fm.full === false && !managerGate(data.managers, fm.account).allowed) { fm.ask(fm.readOnly ? "trialEnded" : "managers"); return; }
          setEdit({ _k: view, rec: view === "participants" ? blankP : blankM });
        }}>
          Add {view === "participants" ? "participant" : "manager"}
        </button>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          {view === "participants"
            ? <>No participants yet.<br />Add one and their NDIS number, plan manager and billing details fill every future invoice.</>
            : <>No plan managers yet.<br />Add the companies you invoice, then link participants to them.</>}
        </div>
      ) : view === "participants" ? list.map((p) => {
        const mg = data.managers.find((x) => x.id === p.managerId);
        return (
          <div className="row tap" key={p.id} onClick={() => setEdit({ _k: "participants", rec: { ...p } })}>
            <span className="dot" style={{ background: "var(--good)" }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</div>
              <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {p.nonNdis ? <span style={{ color: "var(--tx-3)" }}>Non-NDIS</span> : p.ndisNumber ? <span className="mono">{p.ndisNumber}</span> : "no NDIS number"} · {p.planType === "plan" ? (mg ? mg.name : "no manager linked") : planLabel(p.planType)}
              </div>
            </div>
          </div>
        );
      }) : list.map((mg) => {
        const count = data.participants.filter((p) => p.managerId === mg.id).length;
        return (
          <div className="row tap" key={mg.id} onClick={() => setEdit({ _k: "managers", rec: { ...mg } })}>
            <span className="dot" style={{ background: "var(--brass)" }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{mg.name}</div>
              <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {mg.email || "no accounts email"}{mg.terms ? ` · ${mg.terms} day terms` : ""}
              </div>
            </div>
            <div style={{ fontSize: 11.5, color: "var(--tx-3)" }}>{count} participant{count === 1 ? "" : "s"}</div>
          </div>
        );
      })}
    </>
  );
}

/* ---------------- Expenses ---------------- */
function Expenses({ data, save, m, fy, askClaim, canCreate, onBlocked }) {
  const gstRegistered = !!data.profile.gstRegistered;
  // GST shown on a receipt and a GST credit the user can actually claim are
  // two different questions, not the same figure under two names. A private
  // fuel top-up still shows GST on the receipt but isn't creditable; a
  // partly-business phone bill is only creditable for its business-use
  // share. So gstAmount is what the receipt says, businessUsePct is how much
  // of the purchase was genuinely for the business (100 by default, since
  // most logged expenses are wholly business, but editable), and the actual
  // credit is derived from both, never stored as its own number that could
  // drift out of sync with the two real inputs.
  const [f, setF] = useState({ date: today(), cat: EXPENSE_CATS[0], desc: "", amount: "", gstAmount: "", businessUsePct: 100 });
  const rows = data.expenses.filter((e) => inFY(e.date, fy));
  const add = () => {
    if (!f.amount) return;
    if (!canCreate) { onBlocked(); return; }
    save({ ...data, expenses: [...data.expenses, { ...f, id: uid() }] });
    setF({ date: today(), cat: EXPENSE_CATS[0], desc: "", amount: "", gstAmount: "", businessUsePct: 100 });
  };
  const byCat = useMemo(() => {
    // Grouped by the canonical name so an old "Vehicle running costs" entry
    // and a new "Fuel" entry land in one bucket for this breakdown rather
    // than reading as two unrelated categories, the stored record itself is
    // never rewritten, this only affects how the total is displayed.
    const o = {}; rows.forEach((e) => { const c = normaliseExpenseCat(e.cat); o[c] = (o[c] || 0) + Number(e.amount || 0); });
    return Object.entries(o).sort((a, b) => b[1] - a[1]);
  }, [rows]);

  return (
    <>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 14 }}>Add an expense</div>
        <div className="two">
          <label className="f"><span>Date</span><AuDateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} /></label>
          <label className="f"><span>Category</span>
            <select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>
              <optgroup label="Vehicle">{EXPENSE_CAT_GROUPS.vehicle.map((c) => <option key={c}>{c}</option>)}</optgroup>
              <optgroup label="Work expenses">{EXPENSE_CAT_GROUPS.work.map((c) => <option key={c}>{c}</option>)}</optgroup>
            </select>
          </label>
        </div>
        <div className="two">
          <label className="f"><span>What was it</span><input value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Manual handling refresher" /></label>
          <label className="f"><span>Amount</span>
            <div className="affix"><i>$</i>
              <input type="number" step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="0.00" />
            </div>
          </label>
        </div>

        {gstRegistered && (
          <div className="two" style={{ marginBottom: 8 }}>
            <label className="f" style={{ marginBottom: 0 }}><span>GST shown on receipt</span>
              <div className="affix">
                <i>$</i>
                <input type="number" step="0.01" value={f.gstAmount} onChange={(e) => setF({ ...f, gstAmount: e.target.value })} placeholder="Leave blank if none shown" />
              </div>
            </label>
            <label className="f" style={{ marginBottom: 0 }}><span>Business-use %</span>
              <div className="affix suffix">
                <i>%</i>
                <input type="number" min="0" max="100" value={f.businessUsePct} onChange={(e) => setF({ ...f, businessUsePct: e.target.value })} />
              </div>
            </label>
          </div>
        )}
        {gstRegistered && f.gstAmount && (
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginBottom: 16 }}>
            Potential GST credit: <b style={{ color: "var(--tx-2)" }}>{money0(gstCreditFor(f, true))}</b>, an estimate,
            not every business purchase is creditable.
          </div>
        )}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn" onClick={add} disabled={!f.amount}>Add expense</button>
          {f.desc.trim() && (
            <button className="btn ghost" onClick={() => askClaim(f.desc.trim())}>Can I claim this?</button>
          )}
        </div>
      </div>

      {byCat.length > 0 && (
        <div className="panel">
          <div className="bandhead" style={{ marginBottom: 12 }}><div className="eyebrow">Where it went</div><div className="num" style={{ fontSize: 12.5, fontWeight: 600 }}>{money0(m.expenses)}</div></div>
          {byCat.map(([c, v]) => (
            <div key={c} style={{ marginBottom: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: "var(--tx-2)" }}>{c}</span><span className="num" style={{ fontWeight: 600 }}>{money0(v)}</span>
              </div>
              <div className="bar"><i style={{ width: (v / m.expenses) * 100 + "%" }} /></div>
            </div>
          ))}
        </div>
      )}

      <div className="panel">
        {rows.length === 0 ? <div className="empty">Nothing logged yet.</div> : [...rows].reverse().map((e) => (
          <div className="row" key={e.id}>
            <span className="dot" style={{ background: "var(--warn)" }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 500 }}>{e.desc || e.cat}</div>
              <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 2 }}>
                {fmtDate(e.date)} · {normaliseExpenseCat(e.cat)}
                {gstRegistered && Number(e.gstAmount || 0) > 0 && ` · ${money0(gstCreditFor(e, true))} credit`}
              </div>
            </div>
            <div className="num" style={{ fontSize: 13.5, fontWeight: 600 }}>{money(e.amount)}</div>
            <button className="btn x" aria-label="Delete" title="Delete" onClick={() => confirmAndRun("this expense", () => save({ ...data, expenses: data.expenses.filter((x) => x.id !== e.id) }))}><TrashIcon /></button>
          </div>
        ))}
      </div>
    </>
  );
}


/* ---------------- Incidents ---------------- */
const INCIDENT_TYPES = [
  ["death", "Death of a person with disability"],
  ["serious_injury", "Serious injury of a person with disability"],
  ["abuse_neglect", "Abuse or neglect"],
  ["assault", "Unlawful sexual or physical contact / assault"],
  ["sexual_misconduct", "Sexual misconduct, including grooming"],
  ["unauthorised_restrictive", "Unauthorised restrictive practice"],
  ["other", "Other safety / quality incident"],
];
const incidentTypeLabel = (v) => INCIDENT_TYPES.find(([k]) => k === v)?.[1] || "Other incident";
const reportableIncidentRule = (r) => {
  if (!r) return null;
  if (["death", "serious_injury", "abuse_neglect", "assault", "sexual_misconduct"].includes(r.type))
    return { label: "Within 24 hours of becoming aware", mode: "24h" };
  if (r.type === "unauthorised_restrictive")
    return r.restrictiveHarm === "yes"
      ? { label: "Potentially within 24 hours because harm was recorded — check the Commission guidance now", mode: "24h" }
      : { label: "Within 5 business days of becoming aware", mode: "5bd" };
  return null;
};
function addBusinessDaysLocal(date, count) {
  const d = new Date(date);
  let left = count;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d;
}
function incidentDueDate(r) {
  const rule = reportableIncidentRule(r);
  if (!rule || !r.awareAt) return null;
  const start = new Date(r.awareAt);
  if (Number.isNaN(start.getTime())) return null;
  return rule.mode === "24h" ? new Date(start.getTime() + 24 * 60 * 60 * 1000) : addBusinessDaysLocal(start, 5);
}
const fmtIncidentDateTime = (d) => {
  if (!d) return "—";
  const x = new Date(d);
  if (Number.isNaN(x.getTime())) return "—";
  return x.toLocaleString("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
};

async function makeIncidentRegisterPDF(data) {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  const incidents = [...(data.incidents || [])].sort((a, b) => `${b.date || ""}${b.time || ""}`.localeCompare(`${a.date || ""}${a.time || ""}`));
  const L = 18, R = 192, W = R - L;
  let y = 20;
  const page = () => { doc.addPage(); y = 20; };
  const need = (h) => { if (y + h > 278) page(); };
  const line = (label, value) => {
    if (!value) return;
    const text = `${label}: ${value}`;
    const rows = doc.splitTextToSize(text, W);
    need(rows.length * 5 + 2);
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(55, 62, 72);
    doc.text(rows, L, y); y += rows.length * 5 + 2;
  };
  doc.setFont("helvetica", "bold").setFontSize(19).setTextColor(20, 32, 56);
  doc.text("INCIDENT REGISTER", L, y);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(100, 110, 125);
  doc.text(data.profile?.name || "SupportFlow user", R, y, { align: "right" }); y += 9;
  doc.text(`Generated ${new Date().toLocaleString("en-AU")}`, L, y); y += 8;
  if (!incidents.length) {
    doc.setTextColor(80, 88, 100).text("No incidents recorded.", L, y);
  }
  incidents.forEach((r, idx) => {
    need(34);
    const pt = data.participants.find((p) => p.id === r.participantId);
    doc.setDrawColor(212, 160, 61); doc.setLineWidth(.5); doc.line(L, y, R, y); y += 6;
    doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(20, 32, 56);
    doc.text(`${idx + 1}. ${incidentTypeLabel(r.type)}`, L, y);
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(100, 110, 125);
    doc.text((r.status || "open").toUpperCase(), R, y, { align: "right" }); y += 6;
    line("Affected person", pt?.name || r.affectedName || "Not linked");
    line("Incident", [r.date, r.time].filter(Boolean).join(" "));
    line("Became aware", fmtIncidentDateTime(r.awareAt));
    line("Location", r.location);
    line("Actual / alleged", r.nature === "alleged" ? "Alleged" : "Actual / observed");
    line("What happened", r.description);
    line("Impact / harm", r.impactHarm);
    line("Immediate action", r.immediateActions);
    line("Participant support", r.participantSupport);
    line("Follow-up", r.followUp);
    line("Corrective / preventative action", r.correctiveActions);
    line("Commission report", r.commissionReported ? `Recorded as reported${r.commissionReference ? ` — ref ${r.commissionReference}` : ""}` : "Not recorded as reported");
    y += 3;
  });
  doc.save(`supportflow-incident-register-${today()}.pdf`);
}

function Incidents({ data, save }) {
  const fresh = () => ({
    id: "", participantId: "", affectedName: "", date: today(), time: "", awareAt: "", location: "",
    nature: "actual", type: "other", restrictiveHarm: "no", description: "", peopleInvolved: "", witnesses: "",
    impactHarm: "", immediateActions: "", medical: "no", emergency: "no", police: "no", notified: "",
    participantSupport: "", followUp: "", correctiveActions: "", commissionReported: false, commissionReference: "",
    status: "open", createdAt: "", updatedAt: ""
  });
  const [edit, setEdit] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfMsg, setPdfMsg] = useState("");
  const incidents = [...(data.incidents || [])].sort((a, b) => `${b.date || ""}${b.time || ""}`.localeCompare(`${a.date || ""}${a.time || ""}`));
  const registered = !!data.profile.registeredProvider;

  const put = (r) => {
    const now = new Date().toISOString();
    const rec = { ...r, id: r.id || uid(), createdAt: r.createdAt || now, updatedAt: now };
    const next = r.id ? incidents.map((x) => x.id === r.id ? rec : x) : [...incidents, rec];
    save({ ...data, incidents: next });
    setEdit(null);
  };
  const drop = (id) => {
    if (!confirm("Delete this incident record? This cannot be undone.")) return;
    save({ ...data, incidents: incidents.filter((x) => x.id !== id) });
    setEdit(null);
  };
  const exportPdf = async () => {
    setPdfBusy(true); setPdfMsg("");
    try { await makeIncidentRegisterPDF(data); setPdfMsg("Incident register downloaded."); }
    catch (_) { setPdfMsg("Couldn't build the PDF. Check your connection and try again."); }
    finally { setPdfBusy(false); }
  };

  if (edit) {
    const r = edit;
    const set = (patch) => setEdit({ ...r, ...patch });
    const rule = registered ? reportableIncidentRule(r) : null;
    const due = rule ? incidentDueDate(r) : null;
    const affectedOK = !!r.participantId || !!(r.affectedName || "").trim();
    return (
      <>
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div>
            <div className="disp" style={{ fontSize: 27 }}>{r.id ? "Edit incident" : "New incident"}</div>
            <div style={{ fontSize: 12, color: "var(--tx-3)", marginTop: 3 }}>Record facts, immediate safety action and follow-up.</div>
          </div>
          <button className="btn ghost" onClick={() => setEdit(null)}>Cancel</button>
        </div>

        <div className="callout" style={{ marginBottom: 16, borderColor: "var(--warn)" }}>
          <b>If anyone is in immediate danger, call 000.</b> SupportFlow records and prompts; it does not submit an incident report for you.
        </div>

        {registered && rule && (
          <div className="callout" style={{ marginBottom: 16, borderColor: "var(--req)" }}>
            <b>This may be a reportable incident for a registered NDIS provider.</b><br />
            Current Commission timeframe: {rule.label}.{due ? <> Estimated deadline: <b>{fmtIncidentDateTime(due)}</b>.</> : <> Enter when you became aware of it to show an estimated deadline.</>}
            {rule.mode === "5bd" && <><br /><span style={{ fontSize: 11.5 }}>The estimate skips weekends only; check public holidays and the Commission guidance.</span></>}
          </div>
        )}

        <div className="panel">
          <div className="two">
            <label className="f req"><span>Affected participant</span>
              <select value={r.participantId || ""} onChange={(e) => set({ participantId: e.target.value, affectedName: e.target.value ? "" : r.affectedName })}>
                <option value="">Other / not in participant list</option>
                {data.participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            {!r.participantId && <label className="f req"><span>Affected person's name</span><input value={r.affectedName || ""} onChange={(e) => set({ affectedName: e.target.value })} /></label>}
          </div>
          <div className="three">
            <label className="f req"><span>Incident date</span><AuDateInput value={r.date || ""} onChange={(v) => set({ date: v })} /></label>
            <label className="f"><span>Incident time</span><input type="time" value={r.time || ""} onChange={(e) => set({ time: e.target.value })} /></label>
            <label className="f req"><span>When you became aware</span><input type="datetime-local" value={r.awareAt || ""} onChange={(e) => set({ awareAt: e.target.value })} /></label>
          </div>
          <label className="f"><span>Location</span><input value={r.location || ""} onChange={(e) => set({ location: e.target.value })} /></label>
          <div className="two">
            <label className="f"><span>Was this actual or alleged?</span><select value={r.nature || "actual"} onChange={(e) => set({ nature: e.target.value })}><option value="actual">Actual / observed</option><option value="alleged">Alleged</option></select></label>
            <label className="f req"><span>Incident type</span><select value={r.type || "other"} onChange={(e) => set({ type: e.target.value })}>{INCIDENT_TYPES.map(([k,l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          </div>
          {r.type === "unauthorised_restrictive" && <label className="f"><span>Did the restrictive practice result in harm?</span><select value={r.restrictiveHarm || "no"} onChange={(e) => set({ restrictiveHarm: e.target.value })}><option value="no">No harm recorded</option><option value="yes">Yes / possible harm</option></select></label>}
          <label className="f req"><span>What happened — factual description</span><textarea rows="5" value={r.description || ""} onChange={(e) => set({ description: e.target.value })} /></label>
          <div className="two">
            <label className="f"><span>People involved</span><textarea rows="3" value={r.peopleInvolved || ""} onChange={(e) => set({ peopleInvolved: e.target.value })} /></label>
            <label className="f"><span>Witnesses</span><textarea rows="3" value={r.witnesses || ""} onChange={(e) => set({ witnesses: e.target.value })} /></label>
          </div>
          <label className="f"><span>Impact, injury or harm</span><textarea rows="3" value={r.impactHarm || ""} onChange={(e) => set({ impactHarm: e.target.value })} /></label>
          <label className="f req"><span>Immediate actions taken</span><textarea rows="3" value={r.immediateActions || ""} onChange={(e) => set({ immediateActions: e.target.value })} /></label>
          <div className="three">
            <label className="f"><span>Medical assistance?</span><select value={r.medical || "no"} onChange={(e) => set({ medical: e.target.value })}><option value="no">No</option><option value="yes">Yes</option></select></label>
            <label className="f"><span>000 / emergency?</span><select value={r.emergency || "no"} onChange={(e) => set({ emergency: e.target.value })}><option value="no">No</option><option value="yes">Yes</option></select></label>
            <label className="f"><span>Police contacted?</span><select value={r.police || "no"} onChange={(e) => set({ police: e.target.value })}><option value="no">No</option><option value="yes">Yes</option></select></label>
          </div>
          <label className="f"><span>Other people / organisations notified</span><textarea rows="2" value={r.notified || ""} onChange={(e) => set({ notified: e.target.value })} /></label>
          <label className="f"><span>Support provided to the participant</span><textarea rows="3" value={r.participantSupport || ""} onChange={(e) => set({ participantSupport: e.target.value })} /></label>
          <label className="f"><span>Follow-up required</span><textarea rows="3" value={r.followUp || ""} onChange={(e) => set({ followUp: e.target.value })} /></label>
          <label className="f"><span>Corrective / preventative action</span><textarea rows="3" value={r.correctiveActions || ""} onChange={(e) => set({ correctiveActions: e.target.value })} /></label>

          {registered && (
            <div style={{ borderTop: "1px solid var(--line-2)", paddingTop: 16, marginTop: 6 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>NDIS Commission reporting record</div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, marginBottom: 12 }}><input type="checkbox" checked={!!r.commissionReported} onChange={(e) => set({ commissionReported: e.target.checked })} /> I have submitted the required Commission notification/report</label>
              <label className="f"><span>Commission reference, if provided</span><input value={r.commissionReference || ""} onChange={(e) => set({ commissionReference: e.target.value })} /></label>
              <a className="btn ghost" href="https://www.ndiscommission.gov.au/rules-and-standards/reportable-incidents-and-incident-management/reportable-incidents" target="_blank" rel="noreferrer">Open NDIS Commission reporting guidance ↗</a>
            </div>
          )}

          <label className="f" style={{ marginTop: 16 }}><span>Status</span><select value={r.status || "open"} onChange={(e) => set({ status: e.target.value })}><option value="open">Open</option><option value="followup">Follow-up</option><option value="closed">Closed</option></select></label>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
            <button className="btn" disabled={!affectedOK || !r.date || !r.awareAt || !(r.description || "").trim() || !(r.immediateActions || "").trim()} onClick={() => put(r)}>Save incident</button>
            <button className="btn ghost" onClick={() => setEdit(null)}>Cancel</button>
            {r.id && <button className="btn ghost" style={{ color: "var(--req)" }} onClick={() => drop(r.id)}>Delete</button>}
          </div>
        </div>
      </>
    );
  }

  const openCount = incidents.filter((x) => x.status !== "closed").length;
  return (
    <>
      <div className="panel">
        <div className="bandhead" style={{ marginBottom: 10 }}>
          <div>
            <div className="eyebrow">Incident register</div>
            <div style={{ fontSize: 13, color: "var(--tx-2)", marginTop: 5 }}>Record incidents, immediate actions, follow-up and closure in one place.</div>
          </div>
          <span className="pill">{openCount} open</span>
        </div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.65, marginBottom: 14 }}>
          {registered
            ? "Registered-provider reporting prompts are on. SupportFlow can flag common reportable-incident categories and timeframes, but you remain responsible for deciding and submitting through the NDIS Commission Portal."
            : "Registered-provider reporting prompts are off. You can still keep a complete incident record here. Turn the setting on under Settings → Business & invoice details if you are a registered NDIS provider."}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn" onClick={() => setEdit(fresh())}>New incident</button>
          <button className="btn ghost" disabled={pdfBusy || !incidents.length} onClick={exportPdf}>{pdfBusy ? "Building PDF…" : "Export register PDF"}</button>
          <a className="btn ghost" href="https://www.ndiscommission.gov.au/rules-and-standards/reportable-incidents-and-incident-management/reportable-incidents" target="_blank" rel="noreferrer">Commission guidance ↗</a>
        </div>
        {pdfMsg && <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 10 }}>{pdfMsg}</div>}
      </div>

      {!incidents.length ? <div className="empty">No incidents recorded.</div> : incidents.map((r) => {
        const pt = data.participants.find((p) => p.id === r.participantId);
        const rule = registered ? reportableIncidentRule(r) : null;
        const due = rule ? incidentDueDate(r) : null;
        const overdue = !!(due && !r.commissionReported && due.getTime() < Date.now());
        return (
          <div className="panel" key={r.id} style={{ borderColor: overdue ? "var(--req)" : rule && !r.commissionReported ? "var(--warn)" : undefined }}>
            <div className="bandhead" style={{ marginBottom: 9 }}>
              <div>
                <div style={{ fontWeight: 650 }}>{incidentTypeLabel(r.type)}</div>
                <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 3 }}>{pt?.name || r.affectedName || "Not linked"} · {r.date ? fmtDate(r.date) : "No date"}{r.time ? ` · ${r.time}` : ""}</div>
              </div>
              <span className="pill" style={{ color: r.status === "closed" ? "var(--good)" : undefined }}>{r.status === "followup" ? "Follow-up" : r.status === "closed" ? "Closed" : "Open"}</span>
            </div>
            {rule && !r.commissionReported && <div className="callout" style={{ margin: "8px 0 12px", borderColor: overdue ? "var(--req)" : "var(--warn)" }}><b>{overdue ? "Reporting timeframe may have passed." : "May be reportable."}</b> {rule.label}{due ? ` · estimated ${fmtIncidentDateTime(due)}` : ""}</div>}
            <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{r.description || "No description"}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}><button className="btn ghost tiny" onClick={() => setEdit({ ...r })}>Open</button>{r.commissionReported && <span className="pill" style={{ color: "var(--good)" }}>Commission report recorded</span>}</div>
          </div>
        );
      })}
    </>
  );
}

/* ---------------- Shifts ---------------- */
// A record of work done, not a rostering system. Each shift carries its own
// times, so the billing rules can pick the correct item, and it flows onto an
// invoice the same way a trip does — logged once, billed once.
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW = ["M","T","W","T","F","S","S"];

// Day-by-day view of what's coming up, so the worker can plan each
// shift's activity (pool, movies, cooking class) ahead of time.
function UpcomingPlanner({ data, save, nameOf, onOpen }) {
  const [days, setDays] = useState(7);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const base = new Date(`${today()}T00:00:00`);
  const list = [];
  for (let i = 0; i < days; i++) list.push(iso(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)));
  const setNote = (id, v) => save({ ...data, shifts: data.shifts.map((x) => (x.id === id ? { ...x, notes: v } : x)) });
  const label = (d, i) => i === 0 ? "Today" : i === 1 ? "Tomorrow" : new Date(d + "T00:00:00").toLocaleDateString("en-AU", { weekday: "long" });
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="bandhead" style={{ marginBottom: 10, alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>Coming up</div>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>Plan what you're doing with each client</div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {[7, 14].map((n) => <button key={n} className={"btn tiny" + (days === n ? "" : " ghost")} onClick={() => setDays(n)}>{n === 7 ? "Week" : "2 weeks"}</button>)}
        </div>
      </div>
      {list.map((d, i) => {
        const items = data.shifts.filter((x) => x.date === d && statusOf(x) !== "cancelled").sort((a, b) => String(a.start).localeCompare(String(b.start)));
        return (
          <div key={d} style={{ borderTop: "1px solid var(--line)", padding: "8px 0" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: i === 0 ? "var(--brass)" : "var(--tx-2)", marginBottom: items.length ? 6 : 0 }}>
              {label(d, i)} <span style={{ fontWeight: 400, color: "var(--tx-3)" }}>· {fmtDate(d)}</span>
              {!items.length && <span style={{ fontWeight: 400, color: "var(--tx-3)" }}> · nothing booked</span>}
            </div>
            {items.map((x) => (
              <div key={x.id} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 4, marginBottom: 8 }}>
                <button className="linkish" onClick={() => onOpen(x)} style={{ textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", color: "var(--tx)", fontSize: 13.5 }}>
                  <b style={{ fontWeight: 600 }}>{nameOf(x.participantId)}</b> <span style={{ color: "var(--tx-3)", fontSize: 12 }}>{fmtClock(x.start)} to {fmtClock(x.end)}</span>
                </button>
                <input key={x.id + (x.notes || "")} defaultValue={x.notes || ""} placeholder="Activities, e.g. pool, movies, cooking class" aria-label={"Activities for " + nameOf(x.participantId) + " on " + fmtDate(d)}
                  style={{ fontSize: 13 }} onBlur={(e) => { const v = e.target.value.trim(); if (v !== (x.notes || "")) setNote(x.id, v); }}
                  onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// Turns the agreed days and times in each participant's service agreement
// into scheduled shifts. Nothing is added until the worker ticks the dates
// they want and presses Add.
function agreementSchedule(pt) {
  const times = pt.agreementDayTimes || {};
  return agreementPickedDays(pt.agreementDays)
    .flatMap((d) => daySlots(times, d).map((t) => ({ day: d, start: t.start, end: t.end })))
    .filter((x) => x.start && x.end);
}
function AgreementShiftPlanner({ data, save, canCreate, onBlocked, conflict, nameOf }) {
  const [open, setOpen] = useState(false);
  const [weeks, setWeeks] = useState(2);
  const [off, setOff] = useState({});
  const [acts, setActs] = useState({});
  const withSched = data.participants.filter((p) => !p.archived && agreementSchedule(p).length);
  if (!withSched.length) return null;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const t0 = today();
  const list = [];
  const base = new Date(`${t0}T00:00:00`);
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const date = iso(d), dayName = AGREEMENT_DAYS[(d.getDay() + 6) % 7];
    withSched.forEach((p) => {
      if (p.agreementStart && date < p.agreementStart) return;
      if (p.agreementEnd && date > p.agreementEnd) return;
      agreementSchedule(p).filter((x) => x.day === dayName).forEach((x) => {
        const key = p.id + "|" + date + "|" + x.start;
        const exists = data.shifts.some((s) => s.participantId === p.id && s.date === date && s.start === x.start);
        const cand = { id: "", date, participantId: p.id, start: x.start, end: x.end, publicHoliday: false,
          family: familyOfCode(p.defaultCode) || "selfcare", notes: "", status: "", cancelledOn: "" };
        list.push({ key, cand, exists, clash: !exists && conflict(cand) });
      });
    });
  }
  const addable = list.filter((r) => !r.exists && !r.clash);
  const chosen = addable.filter((r) => !off[r.key]);
  const add = () => {
    if (!canCreate) { onBlocked(); return; }
    save({ ...data, shifts: [...data.shifts, ...chosen.map((r) => ({ ...r.cand, notes: (acts[r.key] || "").trim(), id: uid() }))] });
    setOff({}); setActs({}); setOpen(false);
  };
  return (
    <div className="card" style={{ marginBottom: 14 }}>
      <div className="bandhead" style={{ marginBottom: open ? 10 : 0, alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>Shifts from service agreements</div>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>{addable.length ? `${addable.length} agreed shift${addable.length === 1 ? "" : "s"} not yet added` : "All agreed shifts are added"}</div>
        </div>
        <button className="btn ghost tiny" onClick={() => setOpen(!open)}>{open ? "Hide" : "Choose shifts"}</button>
      </div>
      {open && (
        <>
          <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
            {[1, 2, 4].map((w) => <button key={w} className={"btn tiny" + (weeks === w ? "" : " ghost")} onClick={() => setWeeks(w)}>Next {w} week{w > 1 ? "s" : ""}</button>)}
          </div>
          {list.length === 0 && <div style={{ fontSize: 12.5, color: "var(--tx-3)" }}>No agreed days fall in this period.</div>}
          {list.map((r) => (
            <React.Fragment key={r.key}><label style={{ display: "flex", gap: 10, alignItems: "center", padding: "7px 0", borderTop: "1px solid var(--line)", fontSize: 12.5, opacity: r.exists || r.clash ? 0.55 : 1, cursor: r.exists || r.clash ? "default" : "pointer" }}>
              <input type="checkbox" style={{ width: "auto", flex: "none", margin: 0 }} disabled={r.exists || !!r.clash} checked={!r.exists && !r.clash && !off[r.key]} onChange={(e) => setOff({ ...off, [r.key]: !e.target.checked })} />
              <span style={{ flex: 1, minWidth: 0, textAlign: "left" }}><b>{fmtDate(r.cand.date)}</b> · {nameOf(r.cand.participantId)} · {fmtClock(r.cand.start)} to {fmtClock(r.cand.end)}</span>
              {r.exists && <span style={{ fontSize: 11, color: "var(--good)" }}>Added</span>}
              {r.clash && <span style={{ fontSize: 11, color: "var(--warn)" }}>Overlaps a shift</span>}
            </label>
            {!r.exists && !r.clash && !off[r.key] && (
              <input value={acts[r.key] || ""} onChange={(e) => setActs({ ...acts, [r.key]: e.target.value })} placeholder="Activities (optional), e.g. pool, movies"
                aria-label={"Activities on " + fmtDate(r.cand.date)} style={{ fontSize: 12.5, margin: "0 0 8px 26px", width: "calc(100% - 26px)" }} />
            )}</React.Fragment>
          ))}
          {addable.length > 0 && (
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button className="btn" disabled={!chosen.length} onClick={add}>Add {chosen.length} shift{chosen.length === 1 ? "" : "s"}</button>
              <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Shifts({ data, save, fy, newInvoice, canCreate, onBlocked, onShiftSaved, openNewRequest, onOpenNewConsumed }) {
  const [month, setMonth] = useState(() => today().slice(0, 7));   // YYYY-MM
  const [pick, setPick] = useState(null);                          // selected date
  const [showCal, setShowCal] = useState(true);                    // month calendar shown by default
  const [f, setF] = useState(null);                                // shift being edited

  const blank = (date) => ({ id: "", date: date, participantId: "", start: "09:00", end: "15:00",
                             publicHoliday: false, family: "selfcare", notes: "",
                             status: "",
                             cancelledOn: "" });

  useEffect(() => {
    if (!openNewRequest) return;
    if (data.participants.length) setF(blank(today()));
    if (onOpenNewConsumed) onOpenNewConsumed();
  }, [openNewRequest]);

  const nameOf = (id) => (data.participants.find((x) => x.id === id) || {}).name || "No participant";
  const rows = data.shifts.filter((x) => inFY(x.date, fy));

  // Prevent accidental double-booking. Back-to-back shifts are allowed, and
  // overnight shifts are handled across midnight. Cancelled shifts do not
  // occupy time.
  const shiftBounds = (sh) => {
    if (!sh?.date || !sh?.start || !sh?.end) return null;
    const toMins = (v) => {
      const [h, m] = String(v).split(":").map(Number);
      return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
    };
    const sm = toMins(sh.start), em = toMins(sh.end);
    if (!Number.isFinite(sm) || !Number.isFinite(em)) return null;
    const base = new Date(`${sh.date}T00:00:00`).getTime();
    if (!Number.isFinite(base)) return null;
    const startAt = base + sm * 60000;
    let endAt = base + em * 60000;
    if (endAt <= startAt) endAt += 24 * 60 * 60 * 1000;
    return [startAt, endAt];
  };
  const shiftConflict = (candidate) => {
    if (!candidate || statusOf(candidate) === "cancelled") return null;
    const cb = shiftBounds(candidate);
    if (!cb) return null;
    return data.shifts.find((x) => {
      if (x.id === candidate.id || statusOf(x) === "cancelled") return false;
      const xb = shiftBounds(x);
      return xb && cb[0] < xb[1] && cb[1] > xb[0];
    }) || null;
  };
  const shiftConflictText = (x) => {
    if (!x) return "";
    const xb = shiftBounds(x);
    const overnight = xb && String(x.end) <= String(x.start) ? " next day" : "";
    return `This shift overlaps an existing shift for ${nameOf(x.participantId)} on ${fmtDate(x.date)} (${x.start}–${x.end}${overnight}). Change the time or edit the existing shift.`;
  };

  // month grid, Monday first
  const [y, mo] = month.split("-").map(Number);
  const first = new Date(y, mo - 1, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(y, mo, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);

  const onDay = (iso) => data.shifts.filter((x) => x.date === iso);
  const shiftMonth = (delta) => {
    // Built with local year/month/day, so it must be read back the same way.
    // Reading it via toISOString() converts to UTC first, and in a timezone
    // ahead of UTC that can roll the date across a day boundary and land on
    // the wrong month entirely, the exact bug that made the arrows seem to
    // stop working after navigating back.
    const d = new Date(y, mo - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); setPick(null);
  };

  const put = () => {
    if (!f.id && !canCreate) { onBlocked(); return; }
    if (shiftConflict(f)) return;
    const isNew = !f.id;
    const rec = f.id ? f : { ...f, id: uid() };
    const next = f.id ? data.shifts.map((x) => (x.id === f.id ? rec : x)) : [...data.shifts, rec];
    save({ ...data, shifts: next });
    // Only offer next steps for a genuinely new shift, not an edit, editing
    // an old one isn't "a visit that just happened", it's a correction.
    if (isNew && onShiftSaved) onShiftSaved({ participantId: rec.participantId, date: rec.date, shiftId: rec.id });
    setF(null);
  };
  const drop = (id) => { save({ ...data, shifts: data.shifts.filter((x) => x.id !== id) }); setF(null); };

  const monthTotal = data.shifts.filter((x) => x.date.slice(0, 7) === month && statusOf(x) !== "cancelled")
    .reduce((n, x) => n + shiftHours(x), 0);

  /* ---- editor ---- */
  if (f) {
    const editPt = data.participants.find((x) => x.id === f.participantId) || null;
    const isNonNdis = !!(editPt && editPt.nonNdis);
    const cls = classifyShift(f);
    const billed = f.id ? shiftInvoice(f, data.invoices) : null;
    const timingConflict = shiftConflict(f);
    return (
      <>
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div className="disp" style={{ fontSize: 27 }}>{f.id ? "Edit shift" : "Add a shift"}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn ghost" onClick={() => setF(null)}>Cancel</button>
            <button className="btn" onClick={put} disabled={!f.participantId || !f.start || !f.end || !!billed || !!timingConflict}>Save</button>
          </div>
        </div>

        {timingConflict && (
          <div className="callout" style={{ borderColor: "var(--warn)" }}>
            <b>Shift not saved.</b> {shiftConflictText(timingConflict)}
          </div>
        )}

        {billed && (
          <div className="callout" style={{ borderColor: "var(--good)" }}>
            Already on invoice #{billed.number}, so it can't be changed. Remove it from that invoice first.
          </div>
        )}

        <div className="panel">
          <label className="f"><span>Participant</span>
            <select value={f.participantId} onChange={(e) => {
              const pid = e.target.value;
              // Starts the shift on whatever type of support this participant
              // usually gets, rather than always landing on self-care and
              // making every shift a manual re-pick. Only for a brand new
              // shift, changing the participant on an existing one shouldn't
              // silently rewrite a family someone already chose deliberately.
              const pt = data.participants.find((x) => x.id === pid);
              const fam = !f.id ? familyOfCode(pt?.defaultCode) : null;
              setF({ ...f, participantId: pid, family: fam || f.family });
            }}>
              <option value="">Choose…</option>
              {data.participants.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <div className="three">
            <label className="f"><span>Date</span><AuDateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} /></label>
            <label className="f"><span>Start</span><AuTimeInput value={f.start} onChange={(v) => setF({ ...f, start: v })} /></label>
            <label className="f"><span>Finish</span><AuTimeInput value={f.end} onChange={(v) => setF({ ...f, end: v })} /></label>
          </div>
          <label className="f"><span>Type of support</span>
            <select value={f.family} onChange={(e) => setF({ ...f, family: e.target.value })} disabled={isNonNdis}
              style={isNonNdis ? { opacity: 0.55 } : {}}>
              <option value="">Not applicable, private client</option>
              {Object.entries(FAMILIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            {isNonNdis && (
              <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                {editPt.name} is a private client, no NDIS category applies. Billed at their own rate below.
              </em>
            )}
          </label>
          <label className="f">
            <span>Status</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: statusColour(statusOf(f)),
                              flex: "0 0 auto" }} />
              <span style={{ fontSize: 14, fontWeight: 600 }}>
                {(SHIFT_STATUS.find((x) => x[0] === statusOf(f)) || [])[1]}
              </span>
              <span style={{ fontSize: 11.5, color: "var(--tx-3)" }}>
                — set by the date, {f.date > today() ? "in the future" : "already passed"}
              </span>
            </div>
            <label className="check" style={{ marginBottom: 0 }}>
              <input type="checkbox" checked={f.status === "cancelled"}
                onChange={(e) => setF({ ...f, status: e.target.checked ? "cancelled" : "" })} />
              <span>This shift was cancelled</span>
            </label>
            <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 8, display: "block" }}>
              {statusOf(f) === "scheduled"
                ? "Shows on the calendar. It won't be ready to bill until the date passes."
                : statusOf(f) === "cancelled"
                  ? "Kept on the calendar as a record. If it's short notice and claimable, it can still be billed like any other shift."
                  : "Ready to bill once its finish time has passed."}
            </em>
          </label>

          {statusOf(f) === "cancelled" && (
            <label className="f"><span>They cancelled on</span>
              <AuDateInput value={f.cancelledOn || ""} onChange={(v) => setF({ ...f, cancelledOn: v })} />
              {f.cancelledOn && f.date && (() => {
                const c = cancellationCheck(f.date, f.cancelledOn);
                return <em style={{ fontSize: 11.5, fontStyle: "normal", marginTop: 5, display: "block",
                  color: c.claimable ? "var(--good)" : "var(--warn)" }}>{c.why}</em>;
              })()}
            </label>
          )}

          <label className="check" style={{ marginBottom: 14 }}>
            <input type="checkbox" checked={!!f.publicHoliday} onChange={(e) => setF({ ...f, publicHoliday: e.target.checked })} />
            <span>Public holiday where the support was delivered</span>
          </label>
          <label className="f" style={{ marginBottom: 0 }}><span>Activities (optional)</span>
            <input value={f.notes || ""} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="e.g. fishing, cooking class, shopping, appointment" />
          </label>
        </div>

        {isNonNdis ? (
          <div className="panel" style={{ borderColor: "var(--brass)" }}>
            <div className="eyebrow" style={{ marginBottom: 9 }}>Billed at</div>
            <div style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 4 }}>
              {editPt.defaultDescription || "Support work"}
            </div>
            <div className="mono" style={{ color: "var(--tx-3)", marginBottom: 10 }}>
              {money(Number(editPt.defaultRate) || 0)}/hr{f.start && f.end
                ? ` · ${shiftHours(f)} hr${shiftHours(f) === 1 ? "" : "s"} = ${money((Number(editPt.defaultRate) || 0) * shiftHours(f))}`
                : ""}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.65 }}>
              {editPt.name} is a private client, no NDIS item code applies. This is the description and
              rate set on their record, edit the participant record if it's changed.
            </div>
          </div>
        ) : cls && cls.item && (
          <div className="panel" style={{ borderColor: "var(--brass)" }}>
            <div className="eyebrow" style={{ marginBottom: 9 }}>The rules give you</div>
            <div style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 4 }}>{cls.item.name}</div>
            <div className="mono" style={{ color: "var(--tx-3)", marginBottom: 10 }}>
              {cls.item.code} · {money(cls.item.rate)}/{cls.item.unit}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.65 }}>{cls.why}</div>
            {cls.note && <div style={{ fontSize: 12, color: "var(--warn)", lineHeight: 1.65, marginTop: 8 }}>{cls.note}</div>}
          </div>
        )}

        {f.id && !billed && (
          <button className="btn ghost tiny" style={{ marginTop: 14, color: "var(--warn)" }} onClick={() => confirmAndRun("this shift", () => drop(f.id))}>Delete this shift</button>
        )}

        <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
          <button className="btn ghost" onClick={() => setF(null)}>Cancel</button>
          <button className="btn" onClick={put} disabled={!f.participantId || !f.start || !f.end || !!billed || !!timingConflict}>Save</button>
        </div>
      </>
    );
  }

  /* ---- calendar ---- */
  return (
    <>
      <div className="hero" style={{ marginBottom: 18 }}>
        <div className="bandhead" style={{ marginBottom: 0, alignItems: "center" }}>
          <div>
            <div className="disp" style={{ fontSize: 19 }}>{MONTHS[mo - 1]} {y}</div>
            <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>
              {monthTotal ? `${monthTotal.toFixed(1)} hours logged` : "nothing logged"}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn tiny"
              onClick={() => setF(blank(pick || today()))} disabled={data.participants.length === 0}>Add a shift</button>
            <button className="btn ghost tiny" onClick={() => setShowCal(!showCal)}>
              {showCal ? "Hide calendar" : "Show calendar"}
            </button>
          </div>
        </div>

        {showCal && (
          <>
            <div className="bandhead" style={{ marginTop: 14, marginBottom: 0, alignItems: "center" }}>
              <button className="btn ghost tiny" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
              <div className="eyebrow">{MONTHS[mo - 1]} {y}</div>
              <button className="btn ghost tiny" onClick={() => shiftMonth(1)} aria-label="Next month">›</button>
            </div>

            <div className="cal">
              {DOW.map((d, i) => <div className="dowlab" key={i}>{d}</div>)}
              {cells.map((iso, i) => {
                if (!iso) return <div key={"e" + i} />;
                const list = onDay(iso);
                const hrs = list.reduce((n, x) => n + shiftHours(x), 0);
                const st = list.some((x) => needsConfirm(x)) ? "var(--warn)"
                  : list.some((x) => statusOf(x) === "scheduled") ? "var(--tx-3)"
                  : list.every((x) => statusOf(x) === "cancelled") ? "var(--warn)"
                  : "var(--good)";
                return (
                  <button key={iso} className="day" data-on={pick === iso ? 1 : 0} data-today={iso === today() ? 1 : 0}
                    onClick={() => setPick(pick === iso ? null : iso)}>
                    <span>{Number(iso.slice(8))}</span>
                    {list.length > 0 && (
                      <em style={{ background: st }} title={hrs + " hours"} />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      <AgreementShiftPlanner data={data} save={save} canCreate={canCreate} onBlocked={onBlocked} conflict={shiftConflict} nameOf={nameOf} />

      {/* Today, at a glance. Hidden entirely when nothing's on, rather
          than showing an empty card most days. Sits above the year
          summary, since "what's next right now" matters more in the
          moment than a running total. Reversible on its own, this block
          doesn't touch anything else on the screen. */}
      {!pick && (() => {
        const todayShifts = data.shifts.filter((x) => x.date === today() && statusOf(x) !== "cancelled")
          .sort((a, b) => mins(a.start) - mins(b.start));
        if (todayShifts.length === 0) return null;
        const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
        const nextIdx = todayShifts.findIndex((x) => mins(x.start) > nowMin);
        const untilText = (start) => {
          const diff = mins(start) - nowMin;
          if (diff <= 0) return null;
          const h = Math.floor(diff / 60), m = diff % 60;
          return h > 0 ? `next up, in ${h}h${m ? ` ${m}m` : ""}` : `next up, in ${m}m`;
        };
        return (
          <div className="panel" style={{ marginBottom: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 12 }}>Today, {new Date().toLocaleDateString("en-AU", { weekday: "long" })}</div>
            {todayShifts.map((x, i) => {
              const isNext = i === nextIdx;
              const until = isNext ? untilText(x.start) : null;
              return (
                <div key={x.id} style={{ display: "flex", gap: 12, cursor: "pointer",
                  paddingBottom: i < todayShifts.length - 1 ? 14 : 0,
                  marginBottom: i < todayShifts.length - 1 ? 14 : 0,
                  borderBottom: i < todayShifts.length - 1 ? "1px solid var(--line-2)" : "none" }}
                  onClick={() => setF({ ...x })}>
                  <div style={{ width: 3, borderRadius: 2, background: isNext ? "var(--brass)" : "var(--line)", flex: "0 0 3px" }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                      <div style={{ fontSize: isNext ? 15 : 14, fontWeight: isNext ? 600 : 500, color: isNext ? "var(--tx)" : "var(--tx-2)",
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{nameOf(x.participantId)}</div>
                      <div className="num" style={{ fontSize: isNext ? 13 : 12.5, fontWeight: isNext ? 600 : 400,
                        color: isNext ? "var(--brass)" : "var(--tx-3)", flex: "0 0 auto" }}>{x.start}</div>
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 2 }}>
                      {x.start}–{x.end}{until ? ` · ${until}` : ""}
                    </div>
                    {x.notes ? <div style={{ fontSize: 12, color: "var(--tx-2)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.notes}</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {pick && (
        <div className="callout" style={{ marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12.5 }}>Showing {fmtDate(pick)} only</span>
          <button className="btn ghost tiny" onClick={() => setPick(null)}>Close</button>
        </div>
      )}

      {(pick || data.participants.length === 0 || rows.some(needsConfirm)) && <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 12 }}>{pick ? fmtDate(pick) : "Did these go ahead?"}</div>

        {data.participants.length === 0 ? (
          <div className="empty">Add a participant first. A shift has to belong to someone.</div>
        ) : pick ? (() => {
          const list = onDay(pick).slice(0, 99);
          if (list.length === 0) return <div className="empty">Nothing logged that day.</div>;
          return list.map((x) => {
            const st = statusOf(x);
            const confirm = needsConfirm(x);
            return (
              <React.Fragment key={x.id}>
              <div className="row" style={{ borderBottom: 0, paddingBottom: 4 }}>
                <span className="dot" style={{ background: confirm ? "var(--warn)" : statusColour(st) }} />
                <div style={{ flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => setF({ ...x })}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>{nameOf(x.participantId)}{x.notes ? <span style={{ fontWeight: 400, color: "var(--tx-2)" }}> · {x.notes}</span> : null}</div>
                  <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {fmtDate(x.date)} · {x.start}–{x.end}
                    {st === "cancelled" ? <span style={{ color: "var(--warn)" }}> · cancelled</span>
                      : confirm ? <span style={{ color: "var(--warn)" }}> · did this go ahead?</span>
                      : st === "scheduled" ? <span style={{ color: "var(--tx-3)" }}> · scheduled</span>
                      : <span style={{ color: "var(--good)" }}> · completed</span>}
                  </div>
                </div>
                {confirm ? (
                  <button className="btn ghost tiny" onClick={(e) => {
                    e.stopPropagation();
                    save({ ...data, shifts: data.shifts.map((y) => (y.id === x.id ? { ...y, status: "done" } : y)) });
                  }}>Yes</button>
                ) : (
                  <div className="num" style={{ fontSize: 13.5, fontWeight: 600, color: st === "cancelled" ? "var(--tx-3)" : undefined }}>
                    {shiftHours(x).toFixed(2)}h
                  </div>
                )}
              </div>
              {st !== "cancelled" && (
                <input key={x.id + "|" + (x.notes || "")} defaultValue={x.notes || ""} placeholder="Activities, e.g. pool, movies, cooking class"
                  aria-label={"Activities for " + nameOf(x.participantId) + " on " + fmtDate(x.date)} style={{ fontSize: 13, marginBottom: 12 }}
                  onBlur={(e) => { const v = e.target.value.trim(); if (v !== (x.notes || "")) save({ ...data, shifts: data.shifts.map((y) => (y.id === x.id ? { ...y, notes: v } : y)) }); }}
                  onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
              )}
              </React.Fragment>
            );
          });
        })() : (() => {
          // Flat, most-recent-first list of every shift this financial
          // year, each row showing exactly what's happening with it, same
          // row shape as the single-day view above and as Travel's list.
          const list = rows.filter(needsConfirm).sort((a, b) => (a.date === b.date ? mins(b.start) - mins(a.start) : b.date < a.date ? -1 : 1));
          return list.map((x) => {
            const st = statusOf(x);
            const confirm = needsConfirm(x);
            const billed = shiftInvoice(x, data.invoices);
            const overdue = billed && isOverdue(billed);
            return (
              <div className="row" key={x.id}>
                <span className="dot" style={{ background: confirm ? "var(--warn)"
                  : billed ? (isFullyPaid(billed) ? "var(--good)" : overdue ? "var(--warn)" : "var(--brass)")
                  : isBillable(x) ? "var(--brass)" : statusColour(st) }} />
                <div style={{ flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => setF({ ...x })}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>{nameOf(x.participantId)}{x.notes ? <span style={{ fontWeight: 400, color: "var(--tx-2)" }}> · {x.notes}</span> : null}</div>
                  <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {fmtDate(x.date)} · {x.start}–{x.end}
                    {st === "cancelled" ? <span style={{ color: "var(--warn)" }}> · cancelled</span>
                      : confirm ? <span style={{ color: "var(--warn)" }}> · did this go ahead?</span>
                      : billed ? (isFullyPaid(billed)
                          ? <span style={{ color: "var(--good)" }}> · paid, invoice #{billed.number}</span>
                          : overdue
                            ? <span style={{ color: "var(--warn)" }}> · overdue, invoice #{billed.number}</span>
                            : isPartPaid(billed)
                              ? <span style={{ color: "var(--brass)" }}> · part paid, invoice #{billed.number}</span>
                              : <span style={{ color: "var(--brass)" }}> · invoiced #{billed.number}</span>)
                      : isBillable(x) ? <span style={{ color: "var(--brass)" }}> · ready to invoice</span>
                      : st === "scheduled" ? <span style={{ color: "var(--tx-3)" }}> · scheduled</span>
                      : <span style={{ color: "var(--good)" }}> · completed</span>}
                  </div>
                </div>
                {confirm ? (
                  <button className="btn ghost tiny" onClick={(e) => {
                    e.stopPropagation();
                    save({ ...data, shifts: data.shifts.map((y) => (y.id === x.id ? { ...y, status: "done" } : y)) });
                  }}>Yes</button>
                ) : (
                  <div className="num" style={{ fontSize: 13.5, fontWeight: 600, color: st === "cancelled" ? "var(--tx-3)" : undefined }}>
                    {shiftHours(x).toFixed(2)}h
                  </div>
                )}
              </div>
            );
          });
        })()}
      </div>}
    </>
  );
}



function Trips({ data, save, m, fy, canCreate, onBlocked, prefill, onSaved }) {
  const blank = () => ({ id: "", date: today(), participantId: "", kmMode: "manual", km: "", odoStart: "", odoEnd: "", travelMins: "", billable: true, taxDeductible: true });
  // A lazy initializer, so this only runs once, at mount, picking up
  // whichever prefill was current the moment this screen was opened.
  // Trips remounts fresh every time Work switches to this tab, so a new
  // prefill from "log travel for this shift" is always seen correctly.
  const [f, setF] = useState(() => prefill ? { ...blank(), ...prefill, billable: true } : blank());
  const rows = data.trips.filter((t) => inFY(t.date, fy));
  const nameOf = (t) => data.participants.find((x) => x.id === t.participantId)?.name || t.client || "Trip";
  const billable = rows.filter((t) => t.billable).reduce((s, t) => s + Number(t.km || 0), 0);
  const billed = f.id ? tripInvoice(f, data.invoices) : null;
  // Two genuine ways in, since not everyone tracks a dash reading, some
  // people just know the distance from memory or a map. Odometer stays
  // available for anyone who wants the more precise, ATO-friendly record.
  const odoKm = (() => {
    const s = Number(f.odoStart), e = Number(f.odoEnd);
    if (f.odoStart !== "" && f.odoEnd !== "" && Number.isFinite(s) && Number.isFinite(e) && e > s) {
      return (e - s).toFixed(1);
    }
    return "";
  })();
  const finalKm = f.kmMode === "odometer" ? odoKm : (f.km !== "" && Number(f.km) > 0 ? Number(f.km).toFixed(1) : "");

  // Prevent accidental double-counting of kilometres. Exact same-day,
  // same-participant distance entries are blocked. Odometer ranges cannot
  // overlap any existing odometer range. A genuinely different second trip
  // on the same day is allowed, but SupportFlow brings it to the worker's
  // attention before they save it.
  const tripProblem = (candidate, kmValue) => {
    if (!candidate || !kmValue) return null;
    const others = data.trips.filter((x) => x.id !== candidate.id);
    const cs = Number(candidate.odoStart), ce = Number(candidate.odoEnd);
    if (candidate.kmMode === "odometer" && candidate.odoStart !== "" && candidate.odoEnd !== "" &&
        Number.isFinite(cs) && Number.isFinite(ce) && ce > cs) {
      const overlap = others.find((x) => {
        const xs = Number(x.odoStart), xe = Number(x.odoEnd);
        return x.odoStart !== "" && x.odoEnd !== "" &&
          Number.isFinite(xs) && Number.isFinite(xe) && xe > xs &&
          cs < xe && ce > xs;
      });
      if (overlap) return { kind: "odometer", other: overlap };
    }
    const duplicate = others.find((x) =>
      x.date === candidate.date &&
      String(x.participantId || "") === String(candidate.participantId || "") &&
      Number(x.km || 0).toFixed(1) === Number(kmValue).toFixed(1)
    );
    return duplicate ? { kind: "duplicate", other: duplicate } : null;
  };
  const tripProblemText = (problem) => {
    if (!problem) return "";
    if (problem.kind === "odometer") {
      const x = problem.other;
      return `These odometer readings overlap travel already recorded${x.date ? ` on ${fmtDate(x.date)}` : ""} (${x.odoStart}–${x.odoEnd}). Change the readings or edit the existing trip.`;
    }
    return "The same kilometres are already recorded for this participant on this date. Edit the existing trip instead of entering it twice.";
  };
  const currentTripProblem = tripProblem(f, finalKm);
  const sameDayExisting = !f.id && f.participantId && data.trips.find((x) =>
    x.date === f.date && x.participantId === f.participantId && !currentTripProblem
  );
  // Being billable to a participant and being tax-deductible are two
  // different questions, a trip can be one, both, or neither, so this is
  // its own field rather than reusing "billable". Existing trips saved
  // before this field existed have taxDeductible === undefined, treated as
  // deductible by default since that matches how the app already behaved,
  // rather than silently zeroing out real deductions people already had.
  const put = () => {
    if (!finalKm || billed) return;
    if (currentTripProblem) return;
    if (!f.id && !canCreate) { onBlocked(); return; }
    const isNew = !f.id;
    const wasPrefilled = isNew && prefill && prefill.participantId === f.participantId && prefill.date === f.date;
    const rec = { ...f, km: finalKm, id: f.id || uid() };
    const next = f.id ? data.trips.map((x) => (x.id === f.id ? rec : x)) : [...data.trips, rec];
    save({ ...data, trips: next });
    // Only reports back if this really was the prefilled trip someone was
    // sent here to log, an unrelated trip added while on this screen
    // shouldn't reopen a follow-up panel for a shift it has nothing to do
    // with.
    if (wasPrefilled && onSaved) onSaved({ participantId: rec.participantId, date: rec.date });
    setF(blank());
  };
  const startEdit = (t) => {
    // A trip already carrying real odometer readings reopens in that mode,
    // so its own numbers show rather than silently landing on the plain
    // total and looking like the readings were never there.
    const hasOdo = t.odoStart && t.odoEnd;
    setF({ ...blank(), ...t, kmMode: hasOdo ? "odometer" : "manual" });
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const cancelEdit = () => setF(blank());
  const drop = (id) => save({ ...data, trips: data.trips.filter((x) => x.id !== id) });

  return (
    <>
      <div className="split" style={{ marginBottom: 14 }}>
        <div>
          <div className="eyebrow">Total</div>
          <div className="disp num midnum" style={{ marginTop: 8 }}>{m.km.toLocaleString("en-AU")} km</div>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 6 }}>
            {rows.length} trip{rows.length === 1 ? "" : "s"}, {m.deductibleKm.toLocaleString("en-AU")} km counted toward tax
          </div>
        </div>
        <div>
          <div className="eyebrow">Billable</div>
          <div className="disp num midnum" style={{ marginTop: 8, color: "var(--good)" }}>{money0(billable * m.kmRate)}</div>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 6 }}>{billable.toLocaleString("en-AU")} km at {money(m.kmRate)}</div>
        </div>
      </div>

      {m.carOn && m.km > 0 && (
        <div className="callout" style={{ borderColor: "var(--brass)" }}>
          These same kilometres are also worth <b>{money0(m.car)}</b> as a tax deduction at {(m.carRate * 100).toFixed(0)}c/km
, counted automatically, whether or not you billed them to anyone.
          {m.overCap && <> You're past the {CAR.cap.toLocaleString()} km ceiling, so further trips add nothing under this method.</>}
        </div>
      )}

      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 14 }}>{f.id ? "Edit trip" : "Log a trip"}</div>

        {currentTripProblem && (
          <div className="callout" style={{ borderColor: "var(--warn)", marginBottom: 16 }}>
            <b>Travel not saved.</b> {tripProblemText(currentTripProblem)}
          </div>
        )}

        {!currentTripProblem && sameDayExisting && (
          <div className="callout" style={{ borderColor: "var(--brass)", marginBottom: 16 }}>
            <b>Check this trip.</b> Travel is already recorded for this participant on {fmtDate(f.date)}. A different second trip is allowed, but make sure these are not kilometres already entered.
          </div>
        )}

        {billed && (
          <div className="callout" style={{ borderColor: "var(--good)", marginBottom: 16 }}>
            Already on invoice #{billed.number}, so it can't be changed. Remove it from that invoice first.
          </div>
        )}

        <div className="two">
          <label className="f"><span>Date</span><AuDateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} /></label>
          <label className="f"><span>Participant</span>
            <select value={f.participantId} onChange={(e) => setF({ ...f, participantId: e.target.value })}>
              <option value="">Not for a participant</option>
              {data.participants.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>

        <div className="tabnav" style={{ marginBottom: 14 }}>
          <button data-on={f.kmMode !== "odometer" ? 1 : 0} onClick={() => setF({ ...f, kmMode: "manual" })}>Kilometres</button>
          <button data-on={f.kmMode === "odometer" ? 1 : 0} onClick={() => setF({ ...f, kmMode: "odometer" })}>Odometer readings</button>
        </div>

        {f.kmMode === "odometer" ? (
          <>
            <div className="two" style={{ marginBottom: 0 }}>
              <label className="f"><span>Odometer start</span>
                <div className="affix suffix"><i>km</i>
                  <input type="number" step="0.1" value={f.odoStart} onChange={(e) => setF({ ...f, odoStart: e.target.value })} placeholder="0" />
                </div>
              </label>
              <label className="f"><span>Odometer finish</span>
                <div className="affix suffix"><i>km</i>
                  <input type="number" step="0.1" value={f.odoEnd} onChange={(e) => setF({ ...f, odoEnd: e.target.value })} placeholder="0" />
                </div>
              </label>
            </div>
            <div style={{ fontSize: 12.5, marginTop: 8, marginBottom: 16,
              color: odoKm ? "var(--tx-2)" : "var(--tx-3)" }}>
              {odoKm
                ? <>Distance: <b style={{ color: "var(--tx)" }}>{odoKm} km</b></>
                : f.odoStart !== "" && f.odoEnd !== ""
                  ? "Finish should be a bigger number than start."
                  : "Distance works itself out once both readings are in."}
            </div>
          </>
        ) : (
          <label className="f"><span>Kilometres</span>
            <div className="affix suffix"><i>km</i>
              <input type="number" step="0.1" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} placeholder="0" />
            </div>
          </label>
        )}

        <label className="check">
          <input type="checkbox" checked={f.billable} onChange={(e) => setF({ ...f, billable: e.target.checked })} />
          <span>Billable, offer it when I next invoice them</span>
        </label>
        {f.billable && (
          <label className="f" style={{ marginTop: 14 }}><span>Travel time, minutes, optional</span>
            <input type="number" value={f.travelMins || ""} onChange={(e) => setF({ ...f, travelMins: e.target.value })} placeholder="e.g. 25" />
            <em style={{ fontSize: 11.5, fontStyle: "normal", color: "var(--tx-3)", marginTop: 5, display: "block" }}>
              Separate from kilometres, claimed at the support rate, capped by the participant's area.
            </em>
          </label>
        )}
        <label className="check" style={{ marginBottom: 16 }}>
          <input type="checkbox" checked={f.taxDeductible !== false} onChange={(e) => setF({ ...f, taxDeductible: e.target.checked })} />
          <span>Genuine business travel, count it toward my vehicle deduction</span>
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={put} disabled={!finalKm || !!billed || !!currentTripProblem}>{f.id ? "Save changes" : "Log trip"}</button>
          {f.id && <button className="btn ghost" onClick={cancelEdit}>Cancel</button>}
        </div>
        {f.id && !billed && (
          <button className="btn ghost tiny" style={{ marginTop: 14, color: "var(--warn)" }} onClick={() => confirmAndRun("this trip", () => { drop(f.id); setF(blank()); })}>Delete this trip</button>
        )}
      </div>

      <div className="panel">
        {rows.length === 0 ? <div className="empty">No trips logged yet.</div> : [...rows].reverse().map((t) => {
          const on = tripInvoice(t, data.invoices);
          return (
            <div className="row" key={t.id}>
              <span className="dot" style={{ background: on ? (isFullyPaid(on) ? "var(--good)" : isOverdue(on) ? "var(--warn)" : "var(--brass)") : t.billable ? "var(--brass)" : "var(--tx-3)" }} />
              <div style={{ flex: 1, minWidth: 0, cursor: on ? "default" : "pointer" }} onClick={() => !on && startEdit(t)}>
                <div style={{ fontSize: 13.5, fontWeight: 500 }}>{nameOf(t)}</div>
                <div style={{ fontSize: 11, color: "var(--tx-3)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {fmtDate(t.date)}
                  {!t.billable && " · private"}
                  {on && (isFullyPaid(on)
                    ? <span style={{ color: "var(--good)" }}> · paid, invoice #{on.number}</span>
                    : isOverdue(on)
                      ? <span style={{ color: "var(--warn)" }}> · overdue, invoice #{on.number}</span>
                      : isPartPaid(on)
                        ? <span style={{ color: "var(--brass)" }}> · part paid, invoice #{on.number}</span>
                        : <span style={{ color: "var(--brass)" }}> · invoiced #{on.number}</span>)}
                  {!on && t.billable && t.participantId && <span style={{ color: "var(--brass)" }}> · ready to invoice</span>}
                </div>
              </div>
              <div className="num" style={{ fontSize: 13.5, fontWeight: 600 }}>{Number(t.km).toFixed(1)} km</div>
              {on
                ? <span style={{ fontSize: 10.5, color: "var(--tx-3)", padding: "0 8px" }} title="Remove it from the invoice first">locked</span>
                : <button className="btn x" aria-label="Delete" title="Delete" onClick={() => confirmAndRun("this trip", () => drop(t.id))}><TrashIcon /></button>}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Notes({ data, save, prefill, onPrefillConsumed }) {
  const fm = React.useContext(FreemiumContext);
  // One box to speak the shift in your own words, then Tidy this up sorts
  // it into the five sections NDIS's own record-keeping guidance points to
  // (what was done, how the participant took part, how it ties to their
  // goals, what was observed, what's next) -- filling in whichever of the
  // five your words actually covered, and clearly flagging any that came
  // back empty. Nothing is enforced: save works with gaps showing, or
  // without ever tidying at all. Assembled into one block of text on save
  // (same `body` shape as before), so nothing downstream -- email, share,
  // print, older notes already saved -- needs to change at all.
  const blank = () => ({
    date: today(), participantId: "", shared: false,
    rough: "", tidied: false,
    supportProvided: "", participantInvolvement: "", progress: "", observations: "", followUp: "",
  });
  const FIELDS = [
    ["supportProvided", "Support provided"],
    ["participantInvolvement", "Participant involvement"],
    ["progress", "Progress toward goals"],
    ["observations", "Observations"],
    ["followUp", "Follow-up"],
  ];
  const HEADINGS = FIELDS.map(([, label]) => label);

  const assembleBody = (x) => FIELDS
    .map(([key, label]) => x[key] && x[key].trim() ? `${label}: ${x[key].trim()}` : null)
    .filter(Boolean).join("\n\n");

  const hasContent = (x) => x.tidied ? FIELDS.some(([key]) => x[key] && x[key].trim()) : !!x.rough.trim();

  // A lazy initializer, so this only runs once, at mount, picking up
  // whichever prefill was current the moment this screen was opened.
  // Notes remounts fresh every time Work switches to this tab, so a new
  // prefill from "add a note" after logging travel is always seen correctly.
  const [f, setF] = useState(() => prefill ? { ...blank(), ...prefill } : blank());
  // Consumed once, immediately, so a later unrelated visit to this tab
  // doesn't silently reapply a participant from an old shift.
  useEffect(() => { if (prefill && onPrefillConsumed) onPrefillConsumed(); }, []);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [sendFor, setSendFor] = useState(null);
  const [tidyErr, setTidyErr] = useState("");
  const [idOn, setIdOn] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  const startEdit = (n) => {
    setEditingId(n.id);
    // Opens exactly like a new note would -- the old text in the one box,
    // untidied. Tidy it or save it as-is, same choice either way, no
    // special-casing needed for a note written before this existed.
    setF({ ...blank(), date: n.date, participantId: n.participantId || "", shared: n.shared || false,
      rough: n.body || "" });
    setTidyErr("");
    setSendFor(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => { setEditingId(null); setF(blank()); setTidyErr(""); };

  const tidy = async () => {
    if (fm && fm.full === false && !data._demo) { fm.ask("tidyUp"); return; }
    const source = f.tidied ? assembleBody(f) : f.rough;
    if (!source.trim()) return;
    if (data._demo) {
      setF({
        ...f,
        tidied: true,
        supportProvided: source.trim(),
        participantInvolvement: "Sample only. The participant took part in the support described above.",
        progress: "Sample only. This organises the note into NDIS compliance sections. It is not a real record and it does not guarantee compliance.",
        observations: "",
        followUp: "",
      });
      setTidyErr("");
      return;
    }
    if (!source.trim()) return;
    setBusy(true); setTidyErr("");
    try {
      const { text: out } = await askModel(
        `You are helping an Australian NDIS support worker write a case note. Sort the rough notes below into a clear, factual, professional note. Objective and observational only, no diagnosis or clinical judgement. Plain language, past tense, third person for the participant. Return the result using exactly these five headings, each on its own line followed by a colon, skip a heading entirely if there's genuinely nothing in the rough notes to say for it, don't invent content for a heading that isn't there: ${HEADINGS.join(", ")}.\n\nRough notes:\n${source}`
      );
      if (out) {
        const next = { ...f, tidied: true };
        FIELDS.forEach(([key, label]) => {
          const re = new RegExp(`${label}:\\s*([\\s\\S]*?)(?=\\n(?:${HEADINGS.join("|")}):|$)`, "i");
          const m = out.match(re);
          next[key] = (m && m[1].trim()) ? m[1].trim() : "";
        });
        setF(next);
      }
    } catch (e) {
      if (e && e.message === "daily-cap") setTidyErr(`That's today's ${AI_CAPS.tidy} NDIS compliance notes. Your note is saved as written.`);
      else {
        console.error(e);
        const msg = e && e.message;
        setTidyErr(msg === "busy" ? "NDIS compliance notes are busy. Try again in a moment. Your note is unchanged."
          : msg && msg !== "not-configured" && !/^Lookup failed/.test(msg) ? msg
          : "Couldn't organise that into NDIS compliance sections just now. Your note is unchanged.");
      }
    }
    setBusy(false);
  };

  const add = () => {
    const body = f.tidied ? assembleBody(f) : f.rough.trim();
    if (!body.trim()) return;
    const record = { date: f.date, participantId: f.participantId, shared: f.shared, body };
    if (editingId) {
      save({ ...data, notes: data.notes.map((x) => x.id === editingId ? { ...x, ...record } : x) });
      setEditingId(null);
    } else {
      save({ ...data, notes: [...data.notes, { ...record, id: uid() }] });
    }
    setF(blank());
    setTidyErr("");
  };

  const rows = data.notes.filter((n) => filter === "all" || (filter === "shared" ? n.shared : !n.shared));

  // Who a note can go to, worked out from the participant's record.
  const recipients = (n) => {
    const pt = data.participants.find((x) => x.id === n.participantId);
    if (!pt) return [];
    const mgr = data.managers.find((x) => x.id === pt.managerId);
    return [
      pt.email ? { who: pt.name, email: pt.email, role: "participant" } : null,
      mgr && mgr.email ? { who: mgr.name, email: mgr.email, role: "plan manager" } : null,
    ].filter(Boolean);
  };

  // withId=false drops the NDIS number and surname-level detail — sensible when
  // the note is going out through a messaging app rather than to a plan manager.
  const noteText = (n, withId) => {
    const pt = data.participants.find((x) => x.id === n.participantId);
    const who = pt ? (withId ? `${pt.name}${pt.ndisNumber ? ` (NDIS ${pt.ndisNumber})` : ""}` : pt.name.split(" ")[0]) : "";
    return [
      `Support note: ${fmtDate(n.date)}`,
      who ? `Participant: ${who}` : "",
      `Support worker: ${data.profile.name || ""}`,
      "",
      n.body,
      "",
      "Sent from SupportFlow™",
    ].filter(Boolean).join("\n");
  };

  const record = (n, to, role) => save({
    ...data,
    notes: data.notes.map((x) => (x.id === n.id
      ? { ...x, sentTo: [...(x.sentTo || []), { to, role, on: today() }] } : x)),
  });

  const subjectFor = (n) => {
    const pt = data.participants.find((x) => x.id === n.participantId);
    return `Support note, ${pt ? pt.name + ", " : ""}${fmtDate(n.date)}`;
  };

  const emailNote = (n, to) => {
    window.location.href = composeURL("mail", to.email, subjectFor(n), noteText(n, idOn));
    record(n, to.who, to.role);
    setSendFor(null);
  };

  // The device sheet covers WhatsApp, Telegram, Messages, email — whatever they
  // have. We can't know which they picked, so the record says so honestly.
  const shareNote = async (n) => {
    try {
      await navigator.share({ title: subjectFor(n), text: noteText(n, idOn) });
      record(n, "shared from this device", "recipient not recorded");
      setSendFor(null);
    } catch (e) {
      if (e && e.name === "AbortError") return;
      setSendFor(null);
    }
  };

  const copyNote = async (n) => {
    try { await navigator.clipboard.writeText(noteText(n, idOn)); record(n, "copied to clipboard", "recipient not recorded"); }
    catch (e) { /* clipboard unavailable */ }
    setSendFor(null);
  };

  return (
    <>
      <div className="panel">
        <div className="two">
          <label className="f"><span>Date</span><AuDateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} /></label>
          <label className="f"><span>Participant</span>
            <select value={f.participantId || ""} onChange={(e) => setF({ ...f, participantId: e.target.value })}>
              <option value="">Not about a participant</option>
              {data.participants.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
        {!f.tidied ? (
          <label className="f"><span>What happened</span>
            <textarea style={{ minHeight: 130 }} value={f.rough} onChange={(e) => setF({ ...f, rough: e.target.value })}
              placeholder="Talk about the shift in your own words. Make NDIS compliance notes organises what you wrote into NDIS compliance sections. It does not guarantee compliance." />
          </label>
        ) : (
          <>
            <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginBottom: 12 }}>
              Sorted into the five NDIS-aligned sections. A section marked <b style={{ color: "var(--warn)" }}>missing</b> just
              means nothing in what you said covered it, fill it in yourself or leave it and save as-is, your call.
            </div>
            {FIELDS.map(([key, label]) => {
              const empty = !f[key] || !f[key].trim();
              return (
                <label className="f" key={key}>
                  <span style={{ color: empty ? "var(--warn)" : undefined }}>{label}{empty ? " — missing" : ""}</span>
                  <textarea style={{ minHeight: 64, borderColor: empty ? "var(--warn)" : undefined }}
                    value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
                </label>
              );
            })}
          </>
        )}
        <label className="check" style={{ marginBottom: 8 }}>
          <input type="checkbox" checked={f.shared} onChange={(e) => setF({ ...f, shared: e.target.checked })} />
          <span>Written to be shared, suitable for the participant, family or plan manager to read</span>
        </label>
        <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.65, marginBottom: 16 }}>
          This is about how you've written it, not where it goes. Nothing is sent by ticking it. Notes stay on this device until you send one yourself.
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {AI.enabled() && (
            <button className="btn ghost" onClick={tidy} disabled={busy || !hasContent(f)}>{busy ? "Writing…" : (fm && fm.full === false && !data._demo ? "\u{1F512} Make NDIS compliance notes" : "Make NDIS compliance notes")}</button>
          )}
          <button className="btn" onClick={add} disabled={!hasContent(f)}>{editingId ? "Save changes" : "Save note"}</button>
          {editingId && <button className="btn ghost" onClick={cancelEdit}>Cancel</button>}
        </div>
        {tidyErr && <div style={{ fontSize: 12, color: "var(--warn)", marginTop: 10 }}>{tidyErr}</div>}
      </div>

      <div className="tabnav" style={{ marginTop: 20 }}>
        {[["all", "All"], ["shared", "Shareable"], ["private", "Private"]].map(([k, l]) => (
          <button key={k} data-on={filter === k ? 1 : 0} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>

      {rows.length === 0 ? <div className="empty">No notes yet.</div> : [...rows].reverse().map((n) => (
        <div className="panel" key={n.id} style={{ marginTop: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 11 }}>
            <div className="eyebrow">{fmtDate(n.date)} · {data.participants.find((x) => x.id === n.participantId)?.name || n.client || "No participant"}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span className={"pill " + (n.shared ? "sent" : "draft")}>{n.shared ? "Shareable" : "Private"}</span>
              <button className="btn ghost tiny" onClick={() => startEdit(n)}>Edit</button>
              <button className="btn x" aria-label="Delete" title="Delete" onClick={() => confirmAndRun("this note", () => save({ ...data, notes: data.notes.filter((x) => x.id !== n.id) }))}><TrashIcon /></button>
            </div>
          </div>
          <div style={{ fontSize: 13.5, lineHeight: 1.7, whiteSpace: "pre-wrap", color: "var(--tx-2)" }}>{n.body}</div>

          {(n.sentTo || []).length > 0 && (
            <div style={{ fontSize: 11.5, color: "var(--good)", marginTop: 12, lineHeight: 1.6 }}>
              Sent to {n.sentTo.map((x) => `${x.who} (${x.role}) on ${fmtDate(x.on)}`).join("; ")}
            </div>
          )}

          {n.shared && (() => {
            const to = recipients(n);
            if (sendFor !== n.id) {
              return (
                <div style={{ marginTop: 12 }}>
                  <button className="btn ghost tiny" onClick={() => setSendFor(n.id)}>
                    {(n.sentTo || []).length ? "Send again" : "Send this note"}
                  </button>
                  {to.length === 0 && (
                    <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 8, lineHeight: 1.6 }}>
                      No email on file for {data.participants.find((x) => x.id === n.participantId)?.name || "this participant"}
                      {" "}or their plan manager, add one in Participants to email it, or share it another way.
                    </div>
                  )}
                </div>
              );
            }
            return (
              <div style={{ marginTop: 12, background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "13px 14px" }}>
                <div className="eyebrow" style={{ marginBottom: 9 }}>Send this note</div>

                {to.length > 0 && (
                  <>
                    <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginBottom: 8 }}>By email, to someone on file</div>
                    <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 14 }}>
                      {to.map((x) => (
                        <button key={x.email} className="btn tiny" onClick={() => emailNote(n, x)}>
                          {x.who} · {x.role}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginBottom: 8 }}>
                  {canShare ? "Or another way" : "Or"}
                </div>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {canShare && (
                    <button className="btn ghost tiny" onClick={() => shareNote(n)}>
                      Share: WhatsApp, Telegram, Messages…
                    </button>
                  )}
                  <button className="btn ghost tiny" onClick={() => copyNote(n)}>Copy the text</button>
                  <button className="btn ghost tiny" onClick={() => setSendFor(null)}>Cancel</button>
                </div>

                <label className="check" style={{ marginTop: 14, marginBottom: 6 }}>
                  <input type="checkbox" checked={idOn} onChange={(e) => setIdOn(e.target.checked)} />
                  <span>Include their full name and NDIS number</span>
                </label>
                <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.65 }}>
                  {idOn
                    ? "A plan manager needs these to match the note to the right person."
                    : "First name only, no NDIS number, sensible if this is going through a messaging app."}
                </div>

                <div style={{ fontSize: 11.5, color: "var(--warn)", lineHeight: 1.65, marginTop: 12 }}>
                  This is personal information about someone else. Send it only to people entitled to
                  see it, and check the participant is comfortable with how you're sending it. Some
                  plan managers require email or their own portal.
                </div>

                <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.65, marginTop: 10 }}>
                  Nothing sends until you press send in whichever app opens.
                </div>
              </div>
            );
          })()}
        </div>
      ))}
    </>
  );
}





/* ---------------- NDIS billing rules ---------------- */
// Encoded from the NDIS Pricing Arrangements and Price Limits 2025-26 v1.1,
// "Time of Day and Day of Week", "Provider Travel" and "Short Notice
// Cancellations". The 2026-27 release published price tables only, so these
// rules still stand. Times are about when the SUPPORT was delivered, not the
// worker's shift under an award.
const RULES_SOURCE = {
  doc: "NDIS Pricing Arrangements and Price Limits 2025-26 (v1.1)",
  url: "https://www.ndis.gov.au/providers/pricing-arrangements",
};

// Support families, so a shift time can be turned into the right item code.
const FAMILIES = {
  selfcare: { label: "Self-care", day: "01_011_0107_1_1", eve: "01_015_0107_1_1", night: "01_002_0107_1_1", sat: "01_013_0107_1_1", sun: "01_014_0107_1_1", ph: "01_012_0107_1_1", sleep: "01_010_0107_1_1" },
  community: { label: "Community access", day: "04_104_0125_6_1", eve: "04_103_0125_6_1", night: null, sat: "04_105_0125_6_1", sun: "04_106_0125_6_1", ph: "04_102_0125_6_1", sleep: null },
  group: { label: "Group activities", day: "04_102_0136_6_1", eve: "04_103_0136_6_1", night: null, sat: "04_104_0136_6_1", sun: "04_105_0136_6_1", ph: "04_106_0136_6_1", sleep: null },
  sil: { label: "Supported independent living", day: "01_801_0115_1_1", eve: "01_802_0115_1_1", night: "01_803_0115_1_1", sat: "01_804_0115_1_1", sun: "01_805_0115_1_1", ph: "01_806_0115_1_1", sleep: "01_832_0115_1_1" },
  sta: { label: "Short term accommodation", day: "01_200_0115_1_1", eve: "01_201_0115_1_1", night: "01_205_0115_1_1", sat: "01_202_0115_1_1", sun: "01_203_0115_1_1", ph: "01_204_0115_1_1", sleep: "01_206_0115_1_1" },
};

// Reverse lookup, a participant's usual item code back to the family it
// belongs to, so a new shift can start on the type of support they usually
// get rather than always defaulting to self-care regardless of who's picked.
const familyOfCode = (code) => {
  if (!code) return null;
  const hit = Object.entries(FAMILIES).find(([, v]) => Object.values(v).includes(code));
  return hit ? hit[0] : null;
};


// Returns the support item that applies, and why — so the worker can check it.
function classifyShift({ date, start, end, publicHoliday, family }) {
  const fam = FAMILIES[family] || FAMILIES.selfcare;
  if (!date || !start || !end) return null;
  const d = new Date(date + "T00:00:00");
  const dow = d.getDay();                      // 0 Sun, 6 Sat
  const a = mins(start);
  let b = mins(end);
  const crossesMidnight = b <= a;
  if (crossesMidnight) b += 1440;
  const hours = (b - a) / 60;

  // A sleepover outranks everything: crosses midnight, 8+ continuous hours,
  // and the worker may sleep when not actively supporting.
  const sleepover = crossesMidnight && hours >= 8;

  const pick = (k, why, note) => ({
    code: fam[k], band: k, hours: Math.round(hours * 100) / 100, why, note,
    item: SUPPORT_ITEMS.find((x) => x.code === fam[k]) || null,
  });

  if (sleepover && fam.sleep) {
    return pick("sleep", "Crosses midnight, runs 8 hours or more, and you can sleep when not needed.",
      "Covers up to 2 hours of active support. A third or later active hour is claimed at Saturday rates on a weekday, or the rate for the day otherwise.");
  }
  if (publicHoliday) return pick("ph", "Delivered on a public holiday, which outranks the day of the week.");
  if (dow === 6) return pick("sat", "Delivered on a Saturday.");
  if (dow === 0) return pick("sun", "Delivered on a Sunday.");

  // Weekday bands
  if (crossesMidnight || a < 360) {
    return fam.night
      ? pick("night", a < 360 ? "Starts before 6:00 am on a weekday." : "Starts at or before midnight and finishes after it.")
      : pick("eve", "Runs outside daytime hours and this support has no night rate.", "Check the item. This family has no weekday night rate.");
  }
  if (a >= 1200) return pick("eve", "Starts at or after 8:00 pm on a weekday.");
  if (b <= 1200) return pick("day", "Runs between 6:00 am and 8:00 pm on a weekday.");
  // Crosses the 8pm boundary with the same worker → the HIGHER limit applies to
  // the whole support, and the PAPL says to discuss this with the participant.
  return pick("eve", "Crosses 8:00 pm, so the higher evening rate applies to the whole support.",
    "The rules require you to discuss this billing arrangement with the participant.");
}

// Travel time caps depend on how remote the PARTICIPANT is, not the worker.
const TRAVEL_CAPS = [
  { zone: "mmm13", label: "Metro or regional centre (MMM 1-3)", cap: 30 },
  { zone: "mmm45", label: "Regional area (MMM 4-5)", cap: 60 },
  { zone: "mmm67", label: "Remote or very remote (MMM 6-7)", cap: null },
];
const travelCap = (zone) => (TRAVEL_CAPS.find((z) => z.zone === zone) || TRAVEL_CAPS[0]).cap;

// Estimate total value of a trip including km and capped travel time.
// Used by Home and Ready to bill so their totals match what the invoice
// builder actually produces (F05 consistency fix).
const tripValue = (trip, participants, kmRate) => {
  let v = Number(trip.km || 0) * kmRate;
  const pt = participants.find((p) => p.id === trip.participantId);
  if (pt && pt.nonNdis) return v; // private clients: km only
  const mins = Number(trip.travelMins || 0);
  if (mins > 0) {
    const cap = travelCap(pt?.zone || "mmm13");
    const capped = cap ? Math.min(mins, cap) : mins;
    const base = (pt && pt.defaultCode && SUPPORT_ITEMS.find((x) => x.code === pt.defaultCode)) || SUPPORT_ITEMS[0];
    const rate = (pt && pt.defaultRate) ? Number(pt.defaultRate) : base.rate;
    v += (Math.round((capped / 60) * 100) / 100) * rate;
  }
  return v;
};

// Short notice cancellation: 7 days for disability support worker supports.
const CANCEL_NOTICE_DAYS = 7;
function cancellationCheck(scheduled, cancelledOn) {
  if (!scheduled || !cancelledOn) return null;
  const days = Math.floor((new Date(scheduled + "T00:00:00") - new Date(cancelledOn + "T00:00:00")) / 86400000);
  return {
    days,
    claimable: days < CANCEL_NOTICE_DAYS,
    why: days < CANCEL_NOTICE_DAYS
      ? `${days} day${days === 1 ? "" : "s"} notice, less than ${CANCEL_NOTICE_DAYS}, so this is a short notice cancellation and you may claim up to 100% of the agreed fee.`
      : `${days} days notice, ${CANCEL_NOTICE_DAYS} or more, so this is not a short notice cancellation and cannot be claimed.`,
  };
}

/* @@AGREEMENT_SIG_START */
// Signing parties on a service agreement.
// build-app.mjs inlines this file into app.jsx between the
// @@AGREEMENT_SIG markers, with the export keywords removed.
// Any number of parties. A missing list means the participant and the
// sole trader, and has not been saved yet. An array, including an empty
// one, is what was saved.

const AGREEMENT_ROLES = [
  { id: "participant", label: "Participant" },
  { id: "representative", label: "Participant's representative" },
  { id: "worker", label: "Sole trader (support worker)" },
  { id: "nominee", label: "Nominee or guardian" },
  { id: "planManager", label: "Plan manager" },
  { id: "coordinator", label: "Support coordinator" },
  { id: "witness", label: "Witness" },
  { id: "other", label: "Other" },
];

const ROLE_IDS = new Set(AGREEMENT_ROLES.map((r) => r.id));
const MAX_SIG_CHARS = 500000;
const MAX_STROKES = 80;
const MAX_POINTS = 2000;

function agreementRoleLabel(party) {
  if (!party) return "";
  if (party.role === "other") {
    const custom = String(party.customRole || "").trim();
    return custom || "Other";
  }
  const hit = AGREEMENT_ROLES.find((r) => r.id === party.role);
  return hit ? hit.label : "Signatory";
}

function clamp01(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return 0;
  return Math.round(Math.min(1, Math.max(0, x)) * 10000) / 10000;
}

function normaliseStrokes(strokes) {
  if (!Array.isArray(strokes)) return [];
  const out = [];
  for (const stroke of strokes.slice(0, MAX_STROKES)) {
    if (!Array.isArray(stroke)) continue;
    const pts = [];
    for (const p of stroke.slice(0, MAX_POINTS)) {
      if (Array.isArray(p)) pts.push([clamp01(p[0]), clamp01(p[1])]);
      else if (p && typeof p === "object") pts.push([clamp01(p.x), clamp01(p.y)]);
    }
    if (pts.length) out.push(pts);
  }
  return out;
}

const SIGNATURE_IMAGE_MAX = { width: 640, height: 220 };
// A stored upload should stay well under this so several parties fit in localStorage.
const SIGNATURE_UPLOAD_MAX_CHARS = 80000;

function isSignatureImage(value) {
  if (typeof value !== "string" || value.length > MAX_SIG_CHARS) return false;
  const png = value.startsWith("data:image/png");
  const jpeg = value.startsWith("data:image/jpeg");
  if (!png && !jpeg) return false;
  const prefix = png ? "data:image/png" : "data:image/jpeg";
  return value.length > prefix.length + 1;
}

function signatureImageFormat(value) {
  if (!isSignatureImage(value)) return "";
  return value.startsWith("data:image/png") ? "PNG" : "JPEG";
}

// Fit a photo inside the signature box without enlarging a small image.
function signatureFit(srcW, srcH, maxW = SIGNATURE_IMAGE_MAX.width, maxH = SIGNATURE_IMAGE_MAX.height) {
  const w = Number(srcW);
  const h = Number(srcH);
  const boxW = Math.max(1, Number(maxW) || SIGNATURE_IMAGE_MAX.width);
  const boxH = Math.max(1, Number(maxH) || SIGNATURE_IMAGE_MAX.height);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return { width: boxW, height: boxH };
  const scale = Math.min(1, boxW / w, boxH / h);
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

function blankParty({ id, role, name, customRole } = {}) {
  return {
    id: id || "",
    role: ROLE_IDS.has(role) ? role : "other",
    customRole: role === "other" ? String(customRole || "") : "",
    name: name || "",
    signature: "",
    strokes: [],
    signedAt: "",
    redo: null,
  };
}

function sanitiseRedo(raw) {
  if (!raw || typeof raw !== "object") return null;
  const signature = isSignatureImage(raw.signature) ? raw.signature : "";
  const strokes = normaliseStrokes(raw.strokes);
  if (!signature && !strokes.length) return null;
  return {
    signature,
    strokes,
    signedAt: typeof raw.signedAt === "string" ? raw.signedAt.slice(0, 10) : "",
  };
}

function sanitiseParty(raw, index) {
  const src = raw && typeof raw === "object" ? raw : {};
  const role = ROLE_IDS.has(src.role) ? src.role : "other";
  const id = typeof src.id === "string" && src.id.trim() ? src.id.trim().slice(0, 40) : `party-${index}`;
  return {
    id,
    role,
    customRole: role === "other" ? String(src.customRole || "").trim().slice(0, 80) : "",
    name: String(src.name || "").slice(0, 120),
    signature: isSignatureImage(src.signature) ? src.signature : "",
    strokes: normaliseStrokes(src.strokes),
    signedAt: typeof src.signedAt === "string" ? src.signedAt.slice(0, 10) : "",
    redo: sanitiseRedo(src.redo),
  };
}

function defaultAgreementParties(participant, profile) {
  const pt = participant || {};
  const prof = profile || {};
  return [
    blankParty({ id: "party-participant", role: "participant", name: pt.name || "" }),
    blankParty({ id: "party-worker", role: "worker", name: prof.name || "" }),
  ];
}

// Missing list → the two defaults, not yet stored.
// A saved array is returned as stored, including when every party was removed.
function resolveAgreementParties(participant, profile) {
  const stored = participant && participant.agreementParties;
  if (!Array.isArray(stored)) return defaultAgreementParties(participant, profile);
  const seen = new Set();
  return stored.map((raw, i) => {
    const party = sanitiseParty(raw, i);
    if (seen.has(party.id)) party.id = `${party.id}-${i}`.slice(0, 40);
    seen.add(party.id);
    return party;
  });
}

function partiesForSave(parties) {
  return resolveAgreementParties({ agreementParties: Array.isArray(parties) ? parties : [] }, {});
}

function suggestedPartyName(role, participant, profile, managers) {
  const pt = participant || {};
  const prof = profile || {};
  if (role === "participant") return pt.name || "";
  if (role === "worker") return prof.name || "";
  if (role === "planManager") {
    const list = Array.isArray(managers) ? managers : [];
    const linked = list.find((m) => m && m.id && m.id === pt.managerId);
    return (linked && linked.name) || "";
  }
  return "";
}

// An uploaded photo replaces whatever was signed before. Strokes are cleared
// because the picture is the signature. Redo can bring the previous one back.
function importSignature(party, dataUrl, signedAt) {
  const p = sanitiseParty(party, 0);
  if (!isSignatureImage(dataUrl)) return p;
  const had = !!(p.signature || (p.strokes && p.strokes.length));
  return {
    ...p,
    strokes: [],
    signature: dataUrl,
    signedAt: p.signedAt || (typeof signedAt === "string" ? signedAt.slice(0, 10) : ""),
    redo: had ? { signature: p.signature, strokes: p.strokes, signedAt: p.signedAt } : null,
  };
}

function commitStroke(party, stroke, png, signedAt) {
  const p = sanitiseParty(party, 0);
  const added = normaliseStrokes([stroke]);
  if (!added.length) return p;
  const strokes = normaliseStrokes([...p.strokes, ...added]);
  return {
    ...p,
    strokes,
    signature: isSignatureImage(png) ? png : p.signature,
    signedAt: p.signedAt || (typeof signedAt === "string" ? signedAt.slice(0, 10) : ""),
    redo: null,
  };
}

function dropLastStroke(party) {
  const p = sanitiseParty(party, 0);
  if (!p.strokes.length) return { changed: false, party: p };
  const strokes = p.strokes.slice(0, -1);
  return {
    changed: true,
    party: {
      ...p,
      strokes,
      signature: "",
      signedAt: strokes.length ? p.signedAt : "",
      redo: { signature: p.signature, strokes: p.strokes, signedAt: p.signedAt },
    },
  };
}

function clearParty(party) {
  const p = sanitiseParty(party, 0);
  if (!p.signature && !p.strokes.length) return p;
  return {
    ...p,
    signature: "",
    strokes: [],
    signedAt: "",
    redo: { signature: p.signature, strokes: p.strokes, signedAt: p.signedAt },
  };
}

function redoParty(party) {
  const p = sanitiseParty(party, 0);
  if (!p.redo) return p;
  return {
    ...p,
    signature: p.redo.signature,
    strokes: p.redo.strokes,
    signedAt: p.redo.signedAt || "",
    redo: null,
  };
}

function patchParty(party, patch) {
  const src = patch && typeof patch === "object" ? patch : {};
  return sanitiseParty({ ...party, ...src, id: party && party.id, redo: src.redo === undefined ? party && party.redo : src.redo }, 0);
}

function replaceParty(parties, id, next) {
  return (Array.isArray(parties) ? parties : []).map((p) => (p.id === id ? sanitiseParty(next, 0) : sanitiseParty(p, 0)));
}

function removeParty(parties, id) {
  return (Array.isArray(parties) ? parties : []).filter((p) => p.id !== id).map((p, i) => sanitiseParty(p, i));
}

function addParty(parties, draft) {
  const list = Array.isArray(parties) ? parties : [];
  return [...list.map((p, i) => sanitiseParty(p, i)), sanitiseParty(draft, list.length)];
}

// The agreement counts as signed from signatures only when both sides have
// signed: the participant or their representative, and the sole trader.
// A witness, plan manager, coordinator or other party does not do that alone.
function requiredPartiesSigned(parties) {
  const list = Array.isArray(parties) ? parties : [];
  const participantSide = list.some((p) => (p.role === "participant" || p.role === "representative") && isSignatureImage(p.signature));
  const worker = list.some((p) => p.role === "worker" && isSignatureImage(p.signature));
  return participantSide && worker;
}

// agreementSignedSource "explicit" is the checkbox or Mark as signed.
// "parties" means the flag was set because the participant and worker had both signed.
// Removing a required signature clears a parties-sourced flag and leaves an explicit one.
function agreementStatusFromParties(participant, parties, todayIso) {
  const clean = partiesForSave(parties);
  const current = participant && typeof participant === "object" ? participant : {};
  const complete = requiredPartiesSigned(clean);
  const dates = clean
    .filter((p) => isSignatureImage(p.signature) && (p.role === "participant" || p.role === "representative" || p.role === "worker"))
    .map((p) => p.signedAt)
    .filter(Boolean)
    .sort();
  let agreement = !!current.agreement;
  let agreementDate = typeof current.agreementDate === "string" ? current.agreementDate : "";
  let agreementSignedSource = current.agreementSignedSource === "explicit" || current.agreementSignedSource === "parties"
    ? current.agreementSignedSource
    : "";
  if (complete) {
    agreement = true;
    if (!agreementDate) agreementDate = dates[0] || (typeof todayIso === "string" ? todayIso : "");
    if (agreementSignedSource !== "explicit") agreementSignedSource = "parties";
  } else if (agreementSignedSource === "parties") {
    agreement = false;
    agreementDate = "";
    agreementSignedSource = "";
  }
  return { agreementParties: clean, agreement, agreementDate, agreementSignedSource };
}
/* @@AGREEMENT_SIG_END */

/* ---------------- service agreement ---------------- */
// The app already holds everything a basic agreement needs, so it writes the
// document rather than asking the user to find one. The barrier to having an
// agreement is usually "I don't know how to write one", not unwillingness.
// Time-of-day rates for the participant's agreed support, for the optional
// "on top of the standard rate" table in the service agreement. Rates follow
// the NDIS price limits for the same support group; if the agreed rate is
// below the limit, the loadings are scaled down by the same proportion.
function agreementLoadingRows(pt) {
  const item = SUPPORT_ITEMS.find((x) => x.code === pt.defaultCode);
  if (!item) return [];
  const group = SUPPORT_ITEMS.filter((x) => x.group === item.group && x.unit !== "each");
  const base = group.find((x) => /Weekday Daytime/i.test(x.name));
  if (!base) return [];
  const agreed = Number(pt.defaultRate) || item.rate;
  const f = Math.min(1, agreed / item.rate);
  const baseRate = Math.round(base.rate * f * 100) / 100;
  const order = ["Weekday Daytime", "Weekday Evening", "Weekday Night", "Saturday", "Sunday", "Public Holiday"];
  return order.map((k) => group.find((x) => x.name.toLowerCase().endsWith(k.toLowerCase()))).filter(Boolean).map((x) => {
    const limit = Math.round(x.rate * f * 100) / 100;
    const over = x === base ? undefined : Number((pt.agreementRates || {})[x.code]);
    const rate = Number.isFinite(over) && over > 0 ? Math.min(over, limit) : limit;
    const lab = x.name.split(", ").slice(1).join(", ") || x.name;
    const nice = { "Weekday Evening": "Weekday after 8pm (to midnight)", "Weekday Night": "Weekday night (midnight to 6am)" }[lab] || lab;
    return { label: nice, code: x.code, rate, limit, pct: x === base ? null : Math.round((rate / baseRate - 1) * 100), isBase: x === base };
  });
}

function agreementClauses(pt, profile, r) {
  const who = profile.name || "the support worker";
  const blank = (v, line) => (String(v || "").trim() ? String(v).trim() : line);
  const dt = (v) => (v ? new Date(v + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) : "____ / ____ / ________");
  return [
    ["The supports", `${who} will provide the supports listed above to ${pt.name}. They are funded under ${pt.name}'s NDIS plan and both parties agree they are reasonable and necessary supports under that plan. The support item, its NDIS support item number and the hourly rate are in the table above. What each visit includes (for example personal care, meal preparation, community access or household tasks) is: ${blank(pt.agreementIncludes, "______________________________________________")}. Where supports are delivered varies and is agreed with ${pt.name} for each visit.`],
    ["When this agreement applies", `This agreement starts on ${dt(pt.agreementStart)} and runs until ${dt(pt.agreementEnd)}, or until ${pt.name}'s current NDIS plan ends, whichever is first. ${pt.name}'s plan runs from ${dt(pt.planStart)} to ${dt(pt.planEnd)} and is ${pt.planType === "self" ? "self-managed" : pt.planType === "agency" ? "NDIA-managed" : "plan-managed"}. The parties will review this agreement together before it ends, and whenever ${pt.name}'s plan or needs change.`],
    ["Rates and invoicing", `Supports are charged at the rates set out above, which do not exceed the price limits in the NDIS Pricing Arrangements and Price Limits in force on the day the support is delivered. Time is charged for the time actually spent delivering the support, in hours to two decimal places. Invoices are issued ${r.billToName ? `to ${r.billToName}` : "to the payer named above"} after supports are delivered, and each invoice shows the date, start and finish time, hours, support item number, rate, any kilometres and the total. Invoices are payable within ${r.terms || "____"} days of the invoice date by bank transfer to the account shown on the invoice. ${who} will not claim a support that was not delivered, and will not claim the same support twice.`],
    ...(pt.agreementLoadings && agreementLoadingRows(pt).length ? [
      ["Rates by time of day", `The weekday daytime rate is shown above. Supports delivered at other times are charged at the rates in the "Other rates" table, which do not exceed the NDIS price limit for that time. The rate that applies depends on when the support is actually delivered, not when it was booked. Any time outside weekday daytime hours will be agreed with ${pt.name} in advance, and ${pt.name} may ask for a different time.`],
      ["Evenings, nights, weekends and public holidays", `A support delivered after 8pm on a weekday is charged at the weekday evening rate, and between midnight and 6am at the weekday night rate. If a shift crosses 8pm, the evening rate applies to the whole shift, provided the same worker delivers all of it, and ${who} will discuss this with ${pt.name} before it happens. Supports on a Saturday or Sunday are charged at the Saturday or Sunday rate. Supports on a public holiday are charged at the public holiday rate, which applies instead of the weekend rate. A short notice cancellation may be charged at the rate that would have applied to that shift, in line with the cancellation terms below.`],
      ["Changes to rates", `If the NDIS price limits change, the rates in this agreement change to match, and ${who} will tell ${pt.name} in writing. Any other change to a rate must be agreed in writing by both parties before it applies.`],
    ] : []),
    ["Agreed schedule", `Days: ${blank(pt.agreementDays, "______________________")}   Start and finish times: ${blank(pt.agreementTimes, "______________________")}   Hours per week: ${blank(agreementHoursCalc(pt) || pt.agreementHours, "________")}. Changes to the schedule are agreed with ${who} in advance.`],
    ["Travel", `Travel is only charged where it is agreed with ${pt.name} before the support. Kilometres in ${who}'s vehicle are charged at ${money(Number(profile.kmRate || TRAVEL_ITEM.rate))} per kilometre (${TRAVEL_ITEM.code}), measured from the start point to the support location and back where that is agreed. Travel time to reach ${pt.name}, where the NDIS allows it, is charged at the hourly rate above and is capped at the NDIS travel limit for the area. Tolls and parking are charged at cost only if agreed beforehand. Travel is a separate line on each invoice.`],
    ["Changes and cancellations", `Either party may change or cancel a booked support. ${pt.name} should give ${who} at least ${CANCEL_NOTICE_DAYS} days' notice, by phone or message. A cancellation with less than ${CANCEL_NOTICE_DAYS} days' notice (a short notice cancellation) may be charged at up to 100% of the agreed fee for the booked time, only where ${who} could not find other paid work for that time, and only for supports where the NDIS allows it. Each short notice charge is shown on the invoice with the date of the booking and the date notice was given. If ${pt.name} is not at home or does not answer when ${who} arrives, ${who} will wait 15 minutes and try to make contact before treating the support as cancelled. A cancellation with ${CANCEL_NOTICE_DAYS} days' notice or more is not charged.`],
    ["If the worker cannot attend", `If ${who} is unwell or otherwise unable to attend a booked support, ${who} will tell ${pt.name} as early as possible and, where reasonably practical, offer another time or arrange cover that ${pt.name} agrees to. ${pt.name} will not be charged for a support that is not delivered because ${who} could not attend.`],
    ["Plan funds", `Supports are delivered only while there are funds available for them in ${pt.name}'s NDIS plan. ${pt.name} agrees to tell ${who} if funds are running low, the plan is changed, suspended or ends, or the payer changes. If funds are not available, or a claim is rejected for a reason that is not ${who}'s error, ${who} may pause supports after giving notice, and the supports already delivered remain payable.`],
    ["Late payment", `Invoices are payable within the time stated above. If an invoice is overdue, ${who} will contact ${r.billToName || "the payer"} and ${pt.name} to resolve it, and may pause supports after giving written notice until it is paid. ${who} will not charge interest or late fees unless both parties have agreed in writing.`],
    ["Incidents and safety", `If an incident, injury, accident or safety concern happens during a support, ${who} will make sure ${pt.name} is safe, get help if needed, and record what happened. ${who} will report serious incidents to ${r.billToName || "the payer"} and, where required, to the NDIS Quality and Safeguards Commission. ${pt.name} agrees to tell ${who} about any known risks, including health, behaviour and home safety.`],
    ["Privacy and consent", `${who} will keep ${pt.name}'s personal and health information private and secure, and will only collect what is needed to provide the supports and invoice for them. Information is shared only with ${r.billToName || "the payer"} and other parties for invoicing, with ${pt.name}'s consent, or where the law requires it. ${pt.name} may ask to see or correct the information held about them.`],
    ["Responsibilities", `${who} will hold a current NDIS Worker Screening Check and appropriate insurance, treat ${pt.name} with respect and dignity, protect their privacy, and communicate openly. ${pt.name} agrees to provide a safe working environment, give notice of cancellations, and advise ${who} if their NDIS plan changes, is suspended, or ends.`],
    ["Ending this agreement", `Either party may end this agreement by giving 14 days written notice (a message is enough). Supports delivered during the notice period are still charged. ${who} will send the final invoice within 7 days of the last support. Either party may end the agreement immediately where there is a serious concern about safety or conduct. ${who} will return or securely delete ${pt.name}'s personal information when it is no longer needed, except records the law requires ${who} to keep for 7 years.`],
    ["Goods and services tax", `The parties agree that the supports provided under this agreement are supports covered by the NDIS plan referred to above, and are GST-free under section 38-38 of the A New Tax System (Goods and Services Tax) Act 1999 and the associated NDIS supports determination.`],
    ["Concerns and complaints", `Concerns can be raised directly with ${who} first, by phone or message. ${who} will acknowledge a concern within 2 business days and aim to resolve it within 14 days. ${pt.name} may also contact the NDIS Quality and Safeguards Commission on 1800 035 544 (free call), or the NDIS on 1800 800 110, at any time, without affecting the supports they receive.`],
  ];
}

async function makeAgreementPDF(pt, profile, r) {
  const JsPDF = await loadJsPDF();
  const doc = new JsPDF({ unit: "mm", format: "a4" });
  const L = 20, R = 190, W = R - L;
  const long = (d) => d ? new Date(d + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }) : "__________________";
  let y = 24;

  const page = (need) => { if (y + need > 272) { doc.addPage(); y = 24; } };

  doc.setFont("times", "normal").setFontSize(24).setTextColor(20, 21, 15);
  doc.text("Service agreement", L, y); y += 7;
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(120, 120, 112);
  doc.text("NDIS supports provided by a sole trader", L, y); y += 10;
  doc.setDrawColor(224, 220, 211).line(L, y, R, y); y += 9;

  // parties
  doc.setFontSize(8).setTextColor(150, 150, 142);
  doc.text("SUPPORT WORKER", L, y); doc.text("PARTICIPANT", L + W / 2, y); y += 5;
  doc.setFontSize(10).setTextColor(20, 21, 15);
  doc.text(profile.name || "—", L, y); doc.text(pt.name || "—", L + W / 2, y); y += 5;
  doc.setFontSize(8.5).setTextColor(110, 110, 104);
  const a = [profile.abn ? `ABN ${profile.abn}` : "", profile.phone, profile.email].filter(Boolean);
  const b = [pt.ndisNumber ? `NDIS ${pt.ndisNumber}` : "", planLabel(pt.planType), pt.phone, pt.address].filter(Boolean);
  const rows = Math.max(a.length, b.length);
  for (let i = 0; i < rows; i++) {
    if (a[i]) doc.text(String(a[i]), L, y);
    if (b[i]) doc.text(doc.splitTextToSize(String(b[i]), W / 2 - 6)[0], L + W / 2, y);
    y += 4.6;
  }
  y += 4;

  if (!r.selfManaged && r.mgr) {
    doc.setFontSize(8).setTextColor(150, 150, 142);
    doc.text("INVOICES ARE SENT TO", L, y); y += 5;
    doc.setFontSize(9).setTextColor(60, 60, 56);
    doc.text([r.mgr.name, r.mgr.email, r.terms ? `${r.terms} day payment terms` : ""].filter(Boolean).join("  ·  "), L, y);
    y += 8;
  }

  if (pt.emergencyName || pt.emergencyPhone) {
    doc.setFontSize(8).setTextColor(150, 150, 142);
    doc.text("EMERGENCY CONTACT", L, y); y += 5;
    doc.setFontSize(9).setTextColor(60, 60, 56);
    const ec = [pt.emergencyName, pt.emergencyRel, pt.emergencyPhone].filter(Boolean).join("  ·  ");
    doc.text(ec, L, y); y += 8;
  }

  doc.setDrawColor(224, 220, 211).line(L, y, R, y); y += 9;

  // supports table
  doc.setFontSize(8).setTextColor(150, 150, 142);
  doc.text("AGREED SUPPORTS AND RATES", L, y); y += 6;
  const item = SUPPORT_ITEMS.find((x) => x.code === pt.defaultCode);
  doc.setFontSize(9).setTextColor(20, 21, 15);
  if (item) {
    doc.text(item.name, L, y);
    doc.text(`${money(pt.defaultRate || item.rate)} per ${item.unit === "each" ? "night" : "hour"}`, R, y, { align: "right" });
    y += 4.6;
    doc.setFontSize(8).setTextColor(130, 130, 122);
    doc.text(item.code, L, y); y += 6;
  } else {
    doc.setTextColor(130, 130, 122).text("To be agreed", L, y); y += 6;
  }
  if (pt.agreementLoadings) {
    const rows = agreementLoadingRows(pt);
    if (rows.length) {
      page(rows.length * 5.2 + 22);
      doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(150, 150, 142);
      doc.text("OTHER RATES BY DAY AND TIME", L, y); y += 5;
      doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(110, 110, 104);
      doc.text("The rate above applies on weekdays in the daytime. Supports delivered at the times below are charged at these rates, none of which is above the NDIS price limit.", L, y, { maxWidth: W }); y += 9;
      rows.filter((x) => !x.isBase).forEach((x) => {
        doc.setFontSize(9).setTextColor(20, 21, 15);
        doc.text(x.label, L, y);
        doc.setTextColor(130, 130, 122).setFontSize(8).text(x.code, L + 55, y);
        doc.setTextColor(20, 21, 15).setFontSize(9).text(`${money(x.rate)} per hour`, R, y, { align: "right" });
        y += 5.2;
      });
      y += 3;
    }
  }
  doc.setFontSize(8.5).setTextColor(110, 110, 104);
  doc.text(`Travel  ·  ${money(Number(profile.kmRate || TRAVEL_ITEM.rate))} per kilometre  ·  ${TRAVEL_ITEM.code}`, L, y); y += 5;
  doc.text("Additional supports may be added in writing by agreement of both parties.", L, y); y += 9;

  doc.setDrawColor(224, 220, 211).line(L, y, R, y); y += 9;

  // clauses
  agreementClauses(pt, profile, r).forEach(([h, body], i) => {
    const wrapped = doc.splitTextToSize(body, W);
    page(wrapped.length * 4.3 + 12);
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(20, 21, 15);
    doc.text(`${i + 1}. ${h}`, L, y); y += 5;
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(70, 70, 66);
    doc.text(wrapped, L, y); y += wrapped.length * 4.3 + 6;
  });

  // signatures — one block per signing party, image plus name and date
  const sigParties = resolveAgreementParties(pt, profile);
  page(36);
  y += 4;
  doc.setDrawColor(224, 220, 211).line(L, y, R, y); y += 10;
  doc.setFontSize(8).setTextColor(150, 150, 142);
  doc.text("SIGNED", L, y); y += 8;
  sigParties.forEach((party) => {
    const roleName = agreementRoleLabel(party);
    const who = doc.splitTextToSize(party.name || "—", 78);
    page(Math.max(40, who.length * 4 + 36));
    doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(150, 150, 142);
    doc.text(String(roleName).toUpperCase(), L, y); y += 5;
    const sigFormat = signatureImageFormat(party.signature);
    if (sigFormat) {
      try {
        doc.addImage(party.signature, sigFormat, L, y, 62, 22, undefined, "FAST");
        y += 24;
      } catch (e) {
        doc.setDrawColor(180, 180, 172).line(L, y + 14, L + 70, y + 14);
        y += 18;
      }
    } else {
      doc.setDrawColor(180, 180, 172).line(L, y + 14, L + 70, y + 14);
      y += 18;
    }
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(60, 60, 56);
    doc.text(who, L, y);
    const signedOn = party.signedAt
      ? new Date(party.signedAt + "T00:00:00").toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })
      : "";
    doc.setTextColor(90, 90, 84);
    doc.text(signedOn ? `Date signed  ${signedOn}` : "Date signed  ________________", L + 90, y);
    y += Math.max(who.length * 4.2, 5) + 8;
  });

  doc.setFontSize(7.5).setTextColor(160, 160, 152);
  const note = doc.splitTextToSize(
    "This document was generated from records held in SupportFlow™ as a starting point. It is not legal advice, have it checked before you rely on it, and adjust anything that does not match what you have actually agreed.", W);
  doc.text(note, L, 282);

  const safe = (pt.name || "participant").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  doc.save(`service-agreement-${safe}.pdf`);
}

/* ---------------- help ---------------- */
// Written for someone new to working for themselves in Australia. Short
// sentences, no tax jargon without explaining it first.
const FAQ = [
  {
    g: "Starting out",
    q: [
      ["What is an ABN, and why do I need one?",
       "An ABN is an Australian Business Number. It is a free number from the government that says you are working for yourself rather than as an employee. You need one to send invoices. Without it, whoever pays you may have to hold back 47% of your money and send it to the tax office. You can apply free at abr.gov.au, never pay a website that offers to do it for you."],
      ["Am I an employee or running my own business?",
       "If an agency puts you on their payroll, takes tax out of your pay and pays your super, you are an employee and this app is not for that work. If you invoice for your hours, set your own arrangements and no tax is taken out, you are a sole trader, working for yourself. This app is for that."],
      ["What is a sole trader?",
       "It means you are the business. There is no separate company. You use your own tax file number, you report the business income on your own tax return, and you keep whatever is left after tax and expenses. It is the simplest way to work for yourself."],
      ["Nobody takes tax out of my pay. What happens at tax time?",
       "You get the full amount now and pay the tax later, in one go after 30 June. This surprises people badly in their first year. That is what the big number on the Summary screen is for, it is the money you should not spend, because it already belongs to the tax office."],
    ],
  },
  {
    g: "Getting paid",
    q: [
      ["Who actually pays me?",
       "It depends how the participant's plan is managed. Plan managed means a company handles their money and you invoice that company. Self managed means the participant or their family pays you directly. NDIA managed means the NDIS pays registered providers through their portal. Set this on each person's record and the app sends every invoice to the right place."],
      ["What is a plan manager?",
       "A company the participant chooses to look after the money side of their NDIS plan. They receive your invoice, check it, and pay you. You are not working for them, the participant is who you support."],
      ["What is a support item number?",
       "A code the NDIS uses for each kind of support, like 01_011_0107_1_1 for weekday daytime self-care. Every line on your invoice needs the right one, because the wrong code can be rejected or paid at the wrong rate. The app has them built in from the official price list."],
      ["Can I charge whatever I like?",
       "The NDIS publishes a maximum price for each support. You can charge less, but not more. What you agree with the participant should be written down before you start."],
      ["How long until I get paid?",
       "Whatever payment terms you agreed, often 7 to 21 days. Put that number on the plan manager or participant record, and the app works out the due date for every invoice by itself."],
    ],
  },
  {
    g: "Tax",
    q: [
      ["How much should I put aside?",
       "The app works it out as you go, using this year's tax rates and the Medicare levy, after subtracting your expenses and car costs. A rough rule while you are starting out is to keep about 25 to 30 cents of every dollar in a separate account. Open a second bank account and move the money as you are paid, it is much easier than finding it later."],
      ["What is the tax-free threshold?",
       "The first $18,200 you earn in a year is not taxed. Above that you pay tax on each extra dollar, at rates that step up as you earn more. This is why your set-aside figure looks small early in the year and grows."],
      ["What can I claim?",
       "Things you pay for because of the work: worker screening checks, first aid courses, gloves and masks, work-related travel, the work share of your phone. Not everyday clothing, not lunch, not the drive from home to a regular workplace. Use the Claim check tool, it checks the tax office website and shows you the pages it used."],
      ["What about my car?",
       "Every trip you log becomes a deduction at the official rate per kilometre, up to 5,000 kilometres a year. That rate already covers fuel, servicing, registration, insurance and the car losing value, so do not also claim those as separate expenses."],
      ["Can I give this to my accountant?",
       "Yes. Money \u2192 Tax \u2192 Accountant pack downloads a PDF for one financial year, 1 July to 30 June, and Print uses that same PDF. It has your business name and ABN, paid income, expenses by category, kilometres, the cents-per-kilometre deduction, and the tax set-aside. GST and BAS figures are included when you are registered. It does not include participant or client personal information: no names, NDIS numbers, notes, incident details, addresses, contacts, plan manager or payer names, or support descriptions. It is not the incident register."],
      ["Do I need receipts?",
       "Yes. Keep them for five years. A photo is fine. If the tax office asks and you cannot show the receipt, you generally cannot keep the deduction."],
      ["What is the Medicare levy?",
       "An extra 2% of your taxable income that helps pay for the public health system. It is included in the figure the app shows you."],
    ],
  },
  {
    g: "GST",
    q: [
      ["What is GST?",
       "A 10% tax added to most things sold in Australia. Most NDIS supports are GST-free, which means you do not add it. But that only holds if certain conditions are met."],
      ["When do I have to register for GST?",
       "When your total sales over any 12 months reach $75,000. Here is the part that catches people: your NDIS income counts toward that $75,000 even though it is GST-free. Being GST-free does not keep you under the line. Once you cross it you have 21 days to register."],
      ["If I register, do I start charging GST?",
       "Not on qualifying NDIS supports. They stay GST-free and your invoice shows GST as $0.00. What changes is that you must lodge a BAS, a short form to the tax office, usually every three months, and you can claim back the GST you paid on business things like fuel, your phone and equipment. That often means money coming back to you."],
      ["What makes a support GST-free?",
       "Four things must all be true at once: the participant has a current NDIS plan, the support is reasonable and necessary under that plan, you have a written service agreement with them, and the support is a type listed in the government's NDIS determination. Miss one and the support may be taxable, meaning you could owe 10% you never collected."],
      ["What is a service agreement?",
       "A written document between you and the participant saying what you will do, when, and at what rate, signed before you start. It protects you in a disagreement, and it is one of the four conditions for being GST-free. It is the one people most often skip."],
    ],
  },
  {
    g: "NDIS billing rules",
    q: [
      ["Which rate applies if my shift crosses 8pm?",
       "The higher one, for the whole shift, provided the same worker does all of it. A shift from 6pm to 10pm is billed entirely at the weekday evening rate, not split. The rules say you must discuss this arrangement with the participant, so it should be in your service agreement."],
      ["What counts as weekday daytime, evening and night?",
       "Daytime starts at or after 6:00am and ends by 8:00pm. Evening starts at or after 8:00pm and finishes by midnight. Night is a shift that starts before 6:00am, or one that runs past midnight. What matters is when the support was delivered, not what shift your award calls it."],
      ["When is it a sleepover instead?",
       "When the support crosses midnight, runs for eight hours or more continuously, and you are allowed to sleep when you are not needed. It is a flat rate for the night and covers up to two hours of active support. A third or later active hour is claimed at Saturday rates on a weekday."],
      ["What if it falls on a public holiday?",
       "Public holiday beats everything except a sleepover, including Saturday and Sunday. It applies based on where the support was delivered, so check the holidays for that state."],
      ["Can I charge for a cancelled shift?",
       "For support worker supports the rule is 7 days. If the participant gives less than seven days notice, or does not show up, you can claim up to 100% of the agreed fee, but only if your service agreement covers cancellations and you could not fill the time with other paid work. There is no limit on how many you can claim, though the NDIA watches for unusual patterns, and you can always choose to waive it."],
      ["Can I charge for my travel time?",
       "Yes, and it is separate from kilometres. On Work \u2192 Travel, tick a trip as billable and a travel time field appears, minutes, optional. It is claimed against the same support item at the same hourly rate, capped at 30 minutes each way in metro and regional centres, or 60 minutes in regional areas. There is no cap in remote areas. The cap depends on where the participant is, not where you live, and each trip's own minutes are capped before they are added together. If you see several people on one trip, split the time between them."],
      ["And the kilometres themselves?",
       "Those are the separate non-labour travel item, up to 99 cents a kilometre for an ordinary vehicle. It has to be agreed in advance with the participant, and shown as its own line on the invoice. You cannot claim travel at all if the support already has travel built into its price."],
    ],
  },
  {
    g: "Protecting yourself",
    q: [
      ["What insurance do I need?",
       "Public liability and professional indemnity are the usual two, and many plan managers will not work with you without them. Premiums are deductible."],
      ["What records do I have to keep?",
       "Invoices, receipts, your kilometres, and your shift notes. Five years is the general rule. Back this app up regularly, everything lives in this one browser, so if the device is lost or its data is cleared, the records go with it."],
      ["When is my tax return due?",
       "The Australian tax year runs 1 July to 30 June. If you lodge it yourself it is due by 31 October. If you use a registered tax agent you usually get longer, but you need to be on their books before 31 October."],
      ["Should I get an accountant?",
       "For a first year of working for yourself, usually yes. A registered tax agent costs a few hundred dollars, the fee is deductible, and they will normally find things you would have missed. This app keeps your records tidy so their job is quicker and cheaper, it does not replace them."],
    ],
  },
];


// Ten public tutorials on the NDIS SupportFlow channel. Each card offers the
// video, or the same topics already written in this manual. Lengths and IDs
// are the "NDIS SupportFlow Tutorial" playlist (PLAmxq9wJKsAg).
const TUTORIALS = [
  {
    n: 1, id: "sXZew6yrAcg", title: "Getting Started", length: "1:56", minutes: 2, section: "Getting started",
    topics: [
      { label: "What SupportFlow handles, and what it does not", section: "Getting started", q: "What this app does, and doesn't" },
      { label: "Five free invoice credits and the Lifetime licence", section: "Getting started", q: "What SupportFlow costs" },
    ],
  },
  {
    n: 2, id: "oBTxFKBki7M", title: "Install on Android, iPhone, Windows & Mac + Your Details", length: "1:47", minutes: 2, section: "Getting started",
    topics: [
      { label: "Install on Android", section: "Getting started", q: "Installing on Android" },
      { label: "Install on iPhone or iPad", section: "Getting started", q: "Installing on iPhone or iPad" },
      { label: "Install on a Windows PC", section: "Getting started", q: "Installing on a Windows PC" },
      { label: "Install on a Mac", section: "Getting started", q: "Installing on a Mac" },
      { label: "Name, ABN and bank details", section: "Getting started", q: "Setup step 3 – Your details" },
    ],
  },
  {
    n: 3, id: "FDNGIsgXMqk", title: "Adding a Plan Manager & Setting Payment Terms (NDIS)", length: "1:03", minutes: 1, section: "People",
    topics: [
      { label: "Add a plan manager", section: "Getting started", q: "Setup step 4 – Plan managers" },
      { label: "Company, accounts email, phone, payment terms and who is linked", section: "People", q: "Participants and plan managers" },
    ],
  },
  {
    n: 4, id: "jW-OcpEeY2A", title: "Adding a Participant, Funding Type & Default Rates (NDIS)", length: "1:13", minutes: 1, section: "People",
    topics: [
      { label: "Add a participant, funding type, usual support item and service agreement", section: "Getting started", q: "Setup step 5 – Participants" },
      { label: "Link their plan manager", section: "People", q: "Participants and plan managers" },
      { label: "Kilometre rate", text: "Invoices use one travel rate for every participant, under Settings → Support item rates. It is not stored separately on each person. The hourly figure on a participant is the rate for the support item you usually bill them for." },
    ],
  },
  {
    n: 5, id: "LalRGuYEhNU", title: "Adding a Shift, NDIS Line Items & Price Limits", length: "1:26", minutes: 1, section: "Work",
    topics: [
      { label: "Add a shift and the NDIS line item", section: "Work", q: "Adding a shift" },
      { label: "Evening, night, midnight and public holidays", section: "Work", q: "How the time-of-day rules work" },
      { label: "Scheduled and completed", section: "Work", q: "Scheduled, completed, cancelled" },
      { label: "Breaks", text: "There is no break field. Enter the start and finish of the support. SupportFlow works out the hours from those two times." },
    ],
  },
  {
    n: 6, id: "AgoKAyv3gDM", title: "Logging Travel Kilometres & Writing Shift Notes (NDIS)", length: "1:38", minutes: 2, section: "Work",
    topics: [
      { label: "Log kilometres", section: "Work", q: "Logging travel" },
      { label: "Write a shift note", section: "Work", q: "Shift notes" },
      { label: "Send a note", section: "Work", q: "Sending a note" },
    ],
  },
  {
    n: 7, id: "pamrCvBMwX0", title: "Creating an NDIS Invoice, PDF Preview & Payment Tracking", length: "1:39", minutes: 2, section: "Invoicing",
    topics: [
      { label: "Create an invoice from unbilled shifts and travel", section: "Invoicing", q: "Creating an invoice" },
      { label: "Preview the PDF, and Sent, Overdue and Paid", section: "Invoicing", q: "Sending it" },
      { label: "Invoiced shifts and trips lock", section: "Invoicing", q: "Why billed work locks" },
    ],
  },
  {
    n: 8, id: "J_risqpSUxk", title: "Logging Expenses, Tax Set-Aside, ATO Claim Check & GST (NDIS)", length: "2:36", minutes: 3, section: "Expenses, tax and GST",
    topics: [
      { label: "Log an expense", section: "Expenses, tax and GST", q: "Logging an expense" },
      { label: "Tax set-aside", section: "Expenses, tax and GST", q: "The set-aside figure" },
      { label: "Cents per kilometre", section: "Expenses, tax and GST", q: "Your vehicle" },
      { label: "ATO claim check", section: "Expenses, tax and GST", q: "The deduction checker" },
      { label: "Accountant pack", section: "Expenses, tax and GST", q: "Accountant pack" },
      { label: "Starting point for this year", section: "Expenses, tax and GST", q: "Starting point for this year" },
      { label: "The $75,000 GST threshold", section: "Expenses, tax and GST", q: "The trap" },
      { label: "Quarterly BAS worksheet", section: "Expenses, tax and GST", q: "Lodging your BAS" },
    ],
  },
  {
    n: 9, id: "---bKNiLHbw", title: "NDIS Service Agreements & Incident Register Walkthrough", length: "3:11", minutes: 3, section: "People",
    topics: [
      { label: "Why a service agreement matters for GST", section: "People", q: "Why service agreements matter" },
      { label: "Generate a service agreement PDF", section: "People", q: "Letting the app write one" },
      { label: "Signed date, where it is kept, and the 30-day review", section: "People", q: "Recording and reviewing" },
      { label: "Record an incident", section: "People", q: "Recording an incident" },
      { label: "Registered provider prompts and the Commission reference", section: "People", q: "Reportable incident prompts" },
      { label: "Export the incident register", section: "People", q: "Incident register PDF" },
    ],
  },
  {
    n: 10, id: "2Qkbfx3qRMs", title: "Backups, PIN Lock & Data Security", length: "3:06", minutes: 3, section: "Your data and security",
    topics: [
      { label: "Encrypted backups to Google Drive or OneDrive", section: "Your data and security", q: "Automatic Google Drive backups" },
      { label: "The backup password", section: "Your data and security", q: "Every backup is encrypted" },
      { label: "The recovery code", section: "Your data and security", q: "Your recovery code" },
      { label: "Back up now", section: "Your data and security", q: "Back up now, change account or disconnect" },
      { label: "Restore a backup", section: "Your data and security", q: "Restoring a backup" },
      { label: "Move to a new device", section: "Your data and security", q: "Moving to a new phone or PC" },
      { label: "Restore your licence", section: "Your data and security", q: "What transfers and what does not" },
      { label: "PIN, fingerprint or face unlock", section: "Your data and security", q: "Setting a PIN and fingerprint unlock" },
      { label: "Lock now", section: "Your data and security", q: "When the app locks again" },
      { label: "Privacy and security", section: "Your data and security", q: "Privacy and security" },
    ],
  },
];

function manualDomId(section, q) {
  return "mq-" + (section + "--" + q).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function TutorialCard({ video, onOpenTopic }) {
  return (
    <div className="tutorial" id={"manual-video-" + video.n}>
      <div className="eyebrow">Video {video.n} · {video.length}</div>
      <div style={{ fontSize: 14.5, fontWeight: 600, color: "var(--tx)", margin: "3px 0 10px", lineHeight: 1.35 }}>{video.title}</div>
      <a className="btn tiny" href={"https://www.youtube.com/watch?v=" + video.id} target="_blank" rel="noopener noreferrer"
        aria-label={"Watch the video (" + video.minutes + " min): " + video.title}>
        Watch the video ({video.minutes} min) ↗
      </a>
      <div style={{ fontSize: 12, color: "var(--tx-3)", margin: "12px 0 2px" }}>Or read these topics</div>
      <ul>
        {video.topics.map((t) => (
          <li key={t.label}>
            {t.q
              ? <button type="button" className="tutoriallink" onClick={() => onOpenTopic(t)}>{t.label}</button>
              : <span><span style={{ fontWeight: 600, color: "var(--tx)" }}>{t.label}.</span> {t.text}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

// The manual, in the app rather than in a file nobody opens. Same accordion
// pattern as the FAQ so there is one thing to learn, not two.
const MANUAL = [
  {
    "t": "Getting started",
    "d": "Install SupportFlow, work through the five setup steps and find your way around.",
    "q": [
      [
        "What this app does, and doesn't",
        "It handles the paperwork around support work: invoices with the right NDIS codes, a running figure for the tax you'll owe, your kilometres, and your service agreements. It is not a rostering system, it records shifts you have done, it does not arrange them. It provides a BAS worksheet with your quarterly GST figures, but it does not lodge anything with the ATO or replace an accountant."
      ],
      [
        "What SupportFlow costs",
        "New real accounts include every feature for a 7 day free trial. When it ends, SupportFlow becomes read-only: you can still open and export your records, but you cannot add participants, plan managers or invoices until you unlock Full. NDIS compliance notes organise a note into NDIS compliance sections. They do not guarantee compliance. Full is A$99 once. Sample data lets you try every feature first and is replaced when you start setup for real. People who already paid, and accounts created before the 7 day trial, keep what they had. Pay once. There is no subscription."
      ],
      [
        "Installing on Android",
        "Open supportflow.work/app in Chrome, open Chrome's menu, then choose Install app or Add to Home screen and confirm. SupportFlow will open from its own Home screen icon. Installing it does not create a SupportFlow cloud account; your working records remain on that app/browser installation and your encrypted backup is stored in the Google Drive account you connect."
      ],
      [
        "Installing on iPhone or iPad",
        "Open supportflow.work/app in Safari, tap Share, choose Add to Home Screen, then tap Add. Open SupportFlow from the new Home screen icon."
      ],
      [
        "Installing on a Windows PC",
        "Open supportflow.work/app in Chrome or Microsoft Edge. Use the Install icon in the address bar, or the browser menu's install-app option, then confirm. SupportFlow opens in its own window and can be pinned to Start or the taskbar."
      ],
      [
        "Installing on a Mac",
        "Open supportflow.work/app in a browser that offers web-app installation and use its Install or Add to Dock option. The wording depends on the browser and macOS version. You can also keep using SupportFlow in the browser without installing it."
      ],
      [
        "The first thing you see",
        "A welcome screen, once, explaining the app in three lines. You can start guided setup, or try the app with demo data first: a made-up business, nothing in it is real, and starting setup for real replaces it. Guided setup is five numbered steps: PIN, Backup, Details, Managers, Participants. The row of numbers stays pinned to the top as you scroll, so you always see which step you are on. All five must be finished before normal use."
      ],
      [
        "Setup step 1 – PIN",
        "First you set a PIN (4 or 6 digits) that locks the app, so participant details are protected from the very first record. The PIN step cannot be skipped in guided setup. Once it is set you can add fingerprint or face unlock as a shortcut. See App lock under Your data and security."
      ],
      [
        "Setup step 2 – Backup",
        "Create your backup password, save the recovery code you are given (you must tick that you have saved it), and connect Google Drive or OneDrive. Continue only unlocks when all three are done and the first encrypted backup has uploaded. Your records live on this device only, so this step is your safety net. See Backups under Your data and security."
      ],
      [
        "Setup step 3 – Your details",
        "Your name and ABN are required, because they print on every invoice and an invoice without an ABN is not valid, whoever pays you may have to withhold 47%. Add your bank details so they appear for payment. No ABN yet? Apply free at abr.gov.au, and never pay a website that offers to do it for you."
      ],
      [
        "Setup step 4 – Plan managers",
        "Add every plan management company you invoice: name, contact, accounts email, and payment terms in days. Emails and phone numbers are checked as you type; if one is not valid, a message appears under the field and Save stays off until it is fixed. The terms are what set the due date on every invoice automatically. Do this before participants so each one can be linked in a tap. If you deal with none, use “I don't deal with any”."
      ],
      [
        "Setup step 5 – Participants",
        "For each person: name, NDIS number, and how their plan is managed. Plan managed means their manager is billed, so link them. Self managed and NDIA managed are billed directly, so they need their own payment terms. Set the item you usually bill them for, so new invoices open on the right code. The rate beside that item is the published price; change it if yours differs. Tick the service agreement if one is already signed. Set their area, which decides your travel time cap. Setting them up as a private client (not NDIS) is covered under Invoicing."
      ],
      [
        "Red means it still needs you",
        "Anything outlined in red is required and not yet done. It turns green with a tick once complete. The Summary screen keeps a numbered checklist of whatever is outstanding until it is all finished."
      ],
      [
        "Finding your way around",
        "Four fixed bottom navigation areas: Home, Work, Money and People. Work, Money and People open clean shortcut pages first; choose the feature you need, then use Back near the top to return to those shortcuts. Home shows your totals. The Light mode / Dark mode control sits in the fixed top header, immediately left of ?. Use ? for the manual, and the profile menu for Settings."
      ],
      [
        "Home and section shortcuts",
        "Home shows your totals at a glance: gross income for the year and month, next shift, uninvoiced work, expenses, outstanding and tax estimate. Only Next shift and Outstanding open anything when tapped; the other tiles are display only. The eye icon hides every dollar amount on Home until you tap it again. Work, Money and People each open a clean shortcut page first. Tap a shortcut to open the existing feature, then use Back near the top to return. The fixed top header and bottom navigation stay available while the middle content scrolls."
      ]
    ]
  },
  {
    "t": "Work",
    "d": "Shifts, travel and shift notes. This is the Work tab.",
    "q": [
      [
        "Adding a shift",
        "Work → Shifts gives you a month calendar. Tap Add a shift and enter the participant, date, start and finish. Add Activities, such as fishing, a cooking class or shopping, and it shows under the shift in your list. The calendar at the top of Shifts marks each day with shifts with a coloured dot; tap a day to see that day's shifts and fill in the Activities for each. That is all, the app works out which support item applies and shows you why before you save. Use it for work you have done and for work coming up."
      ],
      [
        "Your shifts, at a glance",
        "Below the calendar, Work → Shifts groups everything by participant rather than listing every shift in a long scroll. Each person gets two totals: Completed, hours and an estimated dollar figure for work already done, and Scheduled, the same for what's still coming up. The estimate uses whatever rate that participant has set as their usual one, not the time-of-day classification an actual invoice works out, so treat it as a guide, not a figure to invoice from. Tap a calendar day instead to see that day's individual shifts."
      ],
      [
        "Scheduled, completed, cancelled",
        "A shift set in the future starts as Scheduled; one dated today or earlier starts as Completed, so you rarely touch the field. Only completed shifts, once their finish time has actually passed, are ready to bill on Money → Invoices, so booking next Tuesday never prompts you to bill for it. If a past shift is still marked scheduled, the calendar asks whether it went ahead and a single tap confirms it."
      ],
      [
        "Cancelled shifts",
        "Mark the shift cancelled and record the date they told you. The app immediately says whether it is claimable, under seven days notice it is, seven or more it is not. A claimable one is billable the same as completed work, on Money → Invoices, even though the participant summary on Work → Shifts leaves cancellations out of its totals."
      ],
      [
        "How the time-of-day rules work",
        "Weekday daytime starts at or after 6am and finishes by 8pm. Evening starts at or after 8pm. Night starts before 6am or runs past midnight. Saturday, Sunday and public holiday go by the day the support was delivered. A sleepover crosses midnight, runs eight hours or more, and lets you sleep when not needed."
      ],
      [
        "Shifts that cross 8pm",
        "The higher evening rate applies to the whole shift, not just the part after 8pm, as long as the same worker does all of it. The app does this for you and reminds you that the rules require discussing that arrangement with the participant, so it belongs in your service agreement."
      ],
      [
        "Logging travel",
        "Work → Travel. Pick the participant and enter the distance, typed directly as kilometres or worked out from an odometer start and finish. Tick billable if it should go on their invoice. Those same kilometres do two jobs: billed to the participant, and counted as a tax deduction. You enter them once."
      ],
      [
        "Shift notes",
        "Work → Notes. Write a note against a participant and mark it private or shareable. That mark is about how you have written it, plain and factual for someone else to read, or your own private observations. Ticking it does not send anything."
      ],
      [
        "Sending a note",
        "A shareable note gets a Send button. On a phone you get your usual share sheet: WhatsApp, Telegram, Messages, email, whatever you have installed. You can also email it straight to the participant or their plan manager using the addresses on their records, or copy the text. On a computer the share sheet usually is not available, so email and copy are what you will see. Nothing goes until you press send in whichever app opens."
      ],
      [
        "What gets sent, and to whom",
        "There is a tick box for whether to include their full name and NDIS number. Leave it on when emailing a plan manager, who needs both to match the note to the right person. Turn it off when sending through a messaging app and the note goes out with a first name only. Either way this is personal information about someone else, so send it only to people entitled to see it, and check the participant is comfortable with how you are sending it, some plan managers require email or their own portal. Once sent, the note records the date, and who it went to when the app knows."
      ]
    ]
  },
  {
    "t": "Invoicing",
    "d": "Money → Invoices: turn finished shifts and travel into invoices, and bill private clients.",
    "q": [
      [
        "Creating an invoice",
        "Invoices are built by ticking finished work, not typed up separately, and all of that happens on Money → Invoices, in a “Ready to bill” panel. Work → Shifts is purely a record, dates, times, status, nothing about billing lives there. Tick the shifts you want on Money → Invoices, a running total appears for that participant, and Raise invoice creates it already filled in, one line per shift, each with its own date, time and support item code."
      ],
      [
        "Adding your shifts automatically",
        "Ticking happens on Money → Invoices, in the “Ready to bill” panel, not on Work → Shifts. Only finished shifts not yet billed can be ticked, and ticking someone else's shift while another participant's are already ticked swaps the selection, a running total only means something for one person at a time. Each ticked shift becomes its own line on the invoice, its date, start and finish time, and the correct support item code, nothing is merged or summarised."
      ],
      [
        "Adding your travel automatically",
        "The same pattern on Work → Travel. Billable trips not yet on an invoice show a checkbox, ticking builds a running kilometre and dollar total for one participant, and Raise invoice creates it. Kilometres can be entered directly or from an odometer start and finish reading, whichever a trip was logged with is how it is shown."
      ],
      [
        "Why billed work locks",
        "Anything attached to an invoice disappears from every other invoice's list, and its row turns green with the invoice number. You cannot edit or delete it until you remove it from that invoice. This is deliberate, it is what stops the same work being billed twice."
      ],
      [
        "Charging a cancelled shift",
        "Mark the shift cancelled on Work → Shifts and record when it was booked and when they cancelled, the app tells you straight away whether it is claimable. If it is, it shows up on Money → Invoices with a checkbox alongside completed work, tick it and it goes on an invoice the same way, labelled clearly as a short notice cancellation rather than a delivered shift."
      ],
      [
        "Travel time versus kilometres",
        "They are different claims, both logged on Work → Travel rather than the invoice. Kilometres are the non-labour travel item. Travel time is an optional field that appears once a trip is marked billable, claimed against the support item itself at the same hourly rate, capped at 30 minutes each way in metro and regional centres, 60 in regional areas, uncapped in remote, the cap depends on where the participant is, not where you live."
      ],
      [
        "Sending it",
        "Preview PDF opens the real, finished document so you can check it before anyone else sees it. Share invoice sends the same PDF straight through Gmail, Outlook, Messages or whatever is installed on your device. Sending marks the invoice Sent, shown as a blue tag on the invoice list. If it passes its due date still unpaid, that tag turns red and reads Overdue instead, no extra step needed. When the money lands, open it and set the status to Paid, the tax figure only counts invoices marked paid."
      ],
      [
        "Private clients (not NDIS)",
        "Not everyone you support is NDIS funded. On their record in People → Participants, tick “Not an NDIS participant, private client”. Their NDIS number becomes optional, and in place of an NDIS support item you enter a description (for example “Support work, hourly”) and your own hourly rate. Shifts then bill at that description and rate, not an NDIS item code, and a short-notice cancellation is worded the same way. Travel kilometres bill at the rate in Settings → Vehicle, without NDIS travel wording. Provider travel time is an NDIS-only claim, so it is not added for a private client; add that line yourself if your arrangement includes it. Notes, agreements, tax and income totals work as normal. You can tick or untick the box later; invoices already sent do not change, only new ones. If an invoice shows an NDIS code instead of their description, check the box is actually ticked on their record."
      ]
    ]
  },
  {
    "t": "Overdue invoice payment tracker and notifications",
    "d": "Money → Overdue invoice payment tracker: the optional add-on that chases unpaid invoices.",
    "q": [
      [
        "What the overdue invoice payment tracker costs",
        "Overdue payment reminders are part of Full (A$99 once). On the free version, Money, then Overdue invoice payment tracker, shows a lock and how to unlock them. With Full, the page opens on the invoices that need action and shows whether reminders are On or Off. SMS alerts are not included."
      ],
      [
        "How you are alerted",
        "When a reminder goes out, you are told in two free ways. Push notifications go to every device where you turned them on. If you leave Also email me ticked in Overdue invoice payment tracker → Settings, you also get a short email at the address you entered there. The payer is never emailed this alert. SupportFlow does not send text messages."
      ],
      [
        "Turn on push notifications",
        "Turn them on on each device separately: Overdue invoice payment tracker → Settings → Turn on phone notifications, then Allow. Android: install from Chrome's menu (Install app), open from the icon, sign in, then turn on. Windows or Mac: install from the Chrome or Edge address bar install icon, open the app, sign in, then turn on. iPhone/iPad (iOS 16.4 or later): in Safari tap Share → Add to Home Screen, open SupportFlow from the Home Screen icon, sign in again, then turn on and Allow."
      ],
      [
        "Notifications not arriving",
        "Check the system settings: Android Settings → Apps → Notifications; Windows Settings → System → Notifications plus the browser's site settings; Mac System Settings → Notifications; iPhone Settings → Notifications → SupportFlow. Check Do Not Disturb or Focus, then tap Turn on phone notifications again. Delivery isn't guaranteed. Notifications don't work in a normal iPhone Safari tab, only in the Home Screen app."
      ]
    ]
  },
  {
    "t": "Expenses, tax and GST",
    "d": "Money → Expenses, Tax and BAS: what you spend, what to put aside and what to lodge.",
    "q": [
      [
        "Logging an expense",
        "Money → Expenses → Add an expense. Enter the date, category, what it was and the amount. If you are registered for GST, two more fields appear: the GST shown on the receipt, and the business-use percentage (100 unless part of it was private, such as a phone bill). The app shows the potential GST credit as an estimate; not every business purchase is creditable. Not sure whether something counts as a deduction? Type what it was and tap Can I claim this? (see The deduction checker)."
      ],
      [
        "The set-aside figure",
        "Money → Tax shows what to put aside. It uses the current tax rates and the Medicare levy, on your income less your expenses and vehicle deduction, counting only invoices marked Paid, you do not owe tax on money you have not received. The screen also shows what is left for you after expenses and tax, with your expenses taken off first. Open a second bank account and move it across as you are paid."
      ],
      [
        "Why it looks small in July",
        "The first $18,200 you earn in a year is not taxed, and the figure is year-to-date. Early in the financial year there is genuinely little to set aside. It grows as the year goes on."
      ],
      [
        "Your vehicle",
        "Every trip you log counts automatically at the ATO's cents-per-kilometre rate, up to 5,000 km a year. That rate already includes fuel, servicing, registration, insurance and the car losing value, so do not also claim those as separate expenses. Owning, leasing or hire-purchasing makes no difference under this method."
      ],
      [
        "Past 5,000 kilometres",
        "The app tells you when this method stops counting. The logbook method has no cap and would probably be worth more, but it needs a twelve-week logbook and receipts for running costs. That is a conversation with an accountant, before year end."
      ],
      [
        "Starting point for this year",
        "If you switched to SupportFlow partway through the financial year, Settings has a Starting point panel. Add a rough total for what you had already earned, spent and driven before you started, three numbers, not individual invoices. It joins your tax set-aside figure for the current year only, so the number covers the whole year rather than just the part tracked here. It never shows up as an invoice, an expense or a participant record, and it does not carry into next financial year on its own."
      ],
      [
        "Accountant pack",
        "Money → Tax → Accountant pack. Choose the financial year (it opens on the current Australian year, 1 July to 30 June) and download a PDF, or print that same PDF. It lists your business name and ABN, income from invoices marked paid, expenses by category with the date and amount, vehicle kilometres and the cents-per-kilometre deduction, and the tax set-aside. GST and BAS figures are included when the app already calculates them. It excludes participant and client personal information: no names, NDIS numbers, notes, incident details, addresses, contact details, plan manager or payer names, or support descriptions. Expense descriptions are left out as well, because they can name a person. This is not the incident register. Printing uses the pack PDF only, not the rest of the app. Check the figures before you rely on them. It is a record of what you entered, not a tax return."
      ],
      [
        "The deduction checker",
        "New checks are capped at 15 a day on each device. Anything you have asked before opens instantly and does not count. Money → Tax → Claim check: type anything, steel cap boots, phone bill, travel between clients, and it reads the ATO site and answers with a verdict, the reason in plain English, how to split work and private use, and what evidence to keep. It searches nowhere else: no blogs, no forums, no accounting firms. The links shown underneath are the ATO pages it actually opened, so a reference cannot be invented. If nothing on the ATO site answers your question it says so plainly, rather than guessing. Anything asked before opens instantly."
      ],
      [
        "The trap",
        "Most NDIS supports are GST-free, so you do not add 10%. But GST-free income still counts toward the $75,000 registration threshold. Being GST-free does not keep you under it. The app tracks your turnover over a rolling twelve months and warns you at 80%, then tells you once you are over, registration is required within 21 days."
      ],
      [
        "Registering does not mean charging GST",
        "Qualifying NDIS supports stay GST-free and your invoice shows GST as $0.00. What changes is that you lodge a BAS each quarter, and you can claim back the GST you paid on fuel, phone and equipment, which often means money coming back to you."
      ],
      [
        "Setting your status",
        "Settings → GST. Invoices change to match: headed “Tax invoice” with a GST-free statement when you are registered, plain “Invoice” when you are not."
      ],
      [
        "Lodging your BAS",
        "Once registered, the Money shortcut page adds BAS: a quarterly summary of what you have invoiced and spent, built from records already entered, nothing typed twice. Income is counted in the quarter an invoice was paid, not the quarter it was issued. It opens on whichever quarter actually has activity in it rather than always the current one. It is a worksheet to lodge from, not a lodgement itself, the app does not submit anything to the ATO."
      ]
    ]
  },
  {
    "t": "People",
    "d": "Participants, plan managers, service agreements and incidents. This is the People tab.",
    "q": [
      [
        "Participants and plan managers",
        "People → Participants lists everyone you support; Add participant opens the same form used in setup, and tapping a person opens their record to edit. People → Plan managers is the same for plan management companies, including their payment terms, which set the due date on every invoice. Tap a plan manager to edit the company, accounts email, phone or payment terms. The list shows how many participants are linked to each one. Emails and phone numbers are checked as you type."
      ],
      [
        "The due date is blank",
        "The payer has no payment terms recorded. Open Participants, then the participant or plan manager, and add the number of days."
      ],
      [
        "An invoice says no billing email",
        "The plan manager or participant has no email on file. Add it to their record and it will flow through to every future invoice."
      ],
      [
        "Why service agreements matter",
        "A written agreement is one of four conditions that keep your supports GST-free. Miss one and a support may become taxable, meaning you could owe 10% you never charged. It is the condition sole traders most often skip."
      ],
      [
        "Letting the app write one",
        "People → Agreements lists everyone with their agreement status. Each agreement starts with the participant and the sole trader, and you can add other signing parties such as a nominee, plan manager, support coordinator or witness. Each person signs on screen with a finger, mouse or trackpad, or uploads a PNG or JPG of a signature they already have. Download writes the PDF from what you have already entered, including those signatures with the signer's name and the date signed, plus ABN, NDIS number, plan management, rates, travel, payment terms, and clauses on cancellations, responsibilities, ending the agreement, GST and complaints. It is a starting point, not legal advice, so have it looked over before the first one is signed."
      ],
      [
        "Reading the agreement in full",
        "On People → Agreements, Read in full shows the whole agreement on screen before you download it: the parties, the supports and rates, and every numbered clause. The clauses cover when the agreement applies, rates and invoicing, travel, changes and cancellations (7 days notice, and a 15 minute wait before a no-show), ending the agreement (14 days notice, a final invoice within 7 days, records kept for 7 years), and concerns and complaints, with the NDIS Commission and NDIA phone numbers."
      ],
      [
        "Filling in the agreement details",
        "Under Agreement details, enter the agreement and NDIS plan start and end dates, what each visit includes. For Days, tick each day you work with this person, Mon to Sun. A start and finish time then appears under each ticked day, and + Add another time adds a second block on the same day (for example 10:30am to 2:30pm and 4:30pm to 8:30pm). Once one day has times, Use that day's times for every day copies them to the rest. The agreement lists each day with its times, for example Monday 9am to 1pm, and hours per week is worked out for you. Anything you leave empty stays a blank line to write on."
      ],
      [
        "Rates for other days and times",
        "Tick Include the Saturday, Sunday, after 8pm and public holiday rates in the agreement, on the Agreements page or when you add or edit a participant. For each time, leave Standard ticked to charge the NDIS price limit, or untick it and type a lower rate. It can never go above the limit, and Tick all as standard puts them all back. If the agreement is already signed, sign a fresh copy after changing a rate."
      ],
      [
        "Turning agreed days into shifts",
        "Once an agreement has days and times filled in, Work → Shifts shows a Shifts from service agreements card. Choose shifts lists every agreed date for the next 1, 2 or 4 weeks, all ticked. Untick any you do not want, type activities under any date if you like, and press Add. Dates already added show Added, dates that overlap an existing shift cannot be ticked, and nothing is listed outside the agreement's start and end dates. The shifts are added as Scheduled, the same as adding them one at a time."
      ],
      [
        "Recording and reviewing",
        "On People → Agreements, tap a participant to open their agreement (each starts closed), press Mark as signed, then fill in the Signed copy section: the date signed, a review date, and where the signed copy is kept. Participant records only hold the participant's details; the agreement lives on its own screen and fills in those details for you. A participant whose review falls within 30 days shows amber and appears by name on the Summary checklist."
      ],
      [
        "Recording an incident",
        "People → Incidents → New incident. Record the affected person, incident date and time, when you became aware, location, what happened, any harm, immediate actions, people involved or witnesses, participant support, follow-up and corrective action. Keep it factual. Incident records stay with the rest of your local SupportFlow records and are included in your encrypted backup."
      ],
      [
        "Registered provider setting",
        "Settings → Business & invoice details asks whether you are a registered NDIS provider. Choose Yes only if you are registered with the NDIS Commission, then enter your registration number (digits only). It is printed on your invoices. This setting also decides your price limits from 1 January 2027: providers who are not registered have 6% lower limits for assistance with daily living and 20% lower for individual social, economic and civic participation supports (therapy, nursing, SIL, home and yard maintenance and group supports are not affected). If you are not registered, SupportFlow bills your shifts on or after 1 January 2027 at the lower limit automatically, and never raises a rate you have set lower. Settings → Support item rates shows the lower limits. The official January schedule was not published when this was written, so check it against that table. The setting also changes the incident-reporting prompts. It does not decide whether you are required to register."
      ],
      [
        "Reportable incident prompts",
        "For a registered provider, SupportFlow flags the common NDIS Commission reportable-incident categories. Most are shown as a 24-hour notification timeframe from when the provider became aware. An unauthorised restrictive practice is shown as five business days, with a stronger 24-hour warning when harm is recorded. These are prompts, not a legal determination — check the current Commission guidance and submit through the official portal. If you have made that notification, record it on the incident and keep the Commission reference. SupportFlow does not send the report."
      ],
      [
        "SupportFlow does not report for you",
        "SupportFlow never automatically sends an incident to the NDIS Commission, police, emergency services, a participant, plan manager or anyone else. If anyone is in immediate danger call 000. If an incident may be reportable, use the Commission guidance link in the incident screen and make the required notification yourself."
      ],
      [
        "Incident register PDF",
        "People → Incidents → Export register PDF creates a local PDF summary from the incident records on this device. It can help with review or audit preparation, but you should check the exported information before relying on it."
      ]
    ]
  },
  {
    "t": "Your data and security",
    "d": "Backups, the app lock, your licence and privacy.",
    "q": [
      [
        "Your records live on this device only",
        "There is no account and no cloud sync. Clear your browser data, lose the phone or delete the app, and the records go with it. Settings → Backup handles this."
      ],
      [
        "Every backup is encrypted",
        "During required onboarding, you create one backup password. New backups use that password until you change it in Settings → Backup. The file is locked with it before it leaves the app, so wherever it ends up (your Drive, an email, a chat) it is unreadable without that password. Nobody at SupportFlow ever sees it or stores it, so nobody can reset it. Write it down somewhere separate from the device, or keep it in a password manager, and do not reuse a password from somewhere else."
      ],
      [
        "Your recovery code",
        "When you set the backup password you are also given a recovery code that looks like ABCD-EFGH-JKLM-NPQR-STUV. It opens your backups instead of the password, so if you forget the password you are not locked out. It is shown once and SupportFlow does not keep a copy, so use Copy or Save as file and store it in a password manager or write it down, away from this device and away from where your backups are kept. Anyone with the code and a backup file can open that backup. You must tick that you have saved it before setup continues. It works on backups made after the code was created; an older backup still needs the password that made it. If you set your password before recovery codes existed, Settings → Backup shows Recovery code: Not set up with a Create recovery code button. New recovery code replaces it. Changing your backup password gives you a new recovery code too. If you lose both the password and the recovery code, nobody can recover those backups."
      ],
      [
        "Restoring a backup",
        "Choose Restore, pick the file, and enter the backup password it was made with, or the recovery code you saved when you set the password up (the recovery code works on backups made after it was created). Get it right and it shows you exactly what is in the file, how many participants, invoices and so on, and how many of your current records would be overwritten, before anything changes. Nothing is replaced until you confirm."
      ],
      [
        "Moving to a new phone or PC",
        "Before switching devices, open Settings → Backup → Back up now and wait until the upload confirms. That backup must complete successfully — it is the only copy of your records. On the new device, open supportflow.work/app in Chrome, install it, and complete onboarding. When asked to restore, choose the file from your Google Drive and enter your backup password (or your recovery code). Your participants, shifts, invoices, incidents, expenses and settings will appear exactly as they were. Once you have confirmed the new device has everything, stop using the old installation — do not keep working on it, or the two copies will diverge."
      ],
      [
        "What transfers and what does not",
        "Everything in your encrypted backup transfers: participants, shifts, invoices, service agreements, plan managers, incidents, expenses, trips and settings. Your lifetime licence is linked to your purchase email. After restoring your backup on the new device, if the Lifetime badge doesn't appear, open the profile menu (top right), tap Restore licence, and enter the email you used at checkout. What does not transfer automatically: your backup passphrase (you must know it — nobody can recover it), your Google Drive connection (reconnect it during onboarding on the new device), and any unsaved draft open at the time of the last backup."
      ],
      [
        "Automatic Google Drive backups",
        "A Google Drive or OneDrive account is connected during required onboarding and the first encrypted backup must succeed before setup continues. After meaningful changes, SupportFlow waits about five minutes and uploads one encrypted backup while the app is active. If you are offline, the backup remains pending and retries when SupportFlow is next opened online. A PWA cannot reliably run while completely closed."
      ],
      [
        "Back up now, change account or disconnect",
        "Settings → Backup shows the connected Google Drive or OneDrive, last successful backup and status. Back up now starts an immediate encrypted backup; while it is running the button changes to Backing up and additional manual or automatic backup attempts are blocked. Change Google account connects a different Drive account. Disconnect Google Drive stops automatic backups on this device but does not delete backups already stored in Drive."
      ],
      [
        "Setting a PIN and fingerprint unlock",
        "Settings → Lock the app (you also set it during guided setup). Choose 4 or 6 digits and enter the PIN twice. It is scrambled before it is stored; the app never keeps a plain copy. If your phone and browser support it, Add fingerprint or face appears once a PIN is set, as a shortcut with the PIN as the fallback. This is a screen lock, not encryption: your phone’s own screen lock is still your first line of defence, and your encrypted backup is what actually protects the data."
      ],
      [
        "When the app locks again",
        "It asks for the PIN again once SupportFlow has been in the background for more than 10 minutes. Switching to your mail app and straight back will not trigger it. It does not lock while the app stays open on screen. To lock it yourself, tap your avatar (top right) and choose Lock now; that option appears once a PIN is set."
      ],
      [
        "If you forget your PIN",
        "There is no reset. Nothing was sent anywhere that could check who you are. The way back in is Forgotten your PIN? on the lock screen, which clears the app and lets you restore from your backup, so anything since your last backup is gone. That is why a backup comes before everything else in setup."
      ],
      [
        "Your licence: plans, upgrades and restoring",
        "Full is A$99 once. It includes unlimited participants, plan managers and invoices, two devices, overdue payment reminders, encrypted backups, tax and expense reports, and NDIS compliance notes. People who already paid keep full access. There is no subscription. Settings, then Licence and devices, shows your plan. On a new device, tap Already have a licence on another device? and enter your checkout email, so you are never asked to pay twice. Your records are never part of the licence: they stay on your device."
      ],
      [
        "Where things are in Settings",
        "Tap the avatar (top right) and choose Settings. Each panel is collapsed to its heading and only one stays open at a time: Lock the app, Business & invoice details (name, ABN, GST status, registered-provider setting), Bank details, Starting point, Backup, Vehicle, Support item rates, Records (run setup again, clear all records) and Manual & help. Privacy & security is also reachable from Settings."
      ],
      [
        "Privacy and security",
        "Settings → Privacy & security explains where your records are stored, how encrypted Google Drive backups work, and what limited information is shared when you deliberately use services such as Claimable or SupportFlow Assistant. The Legal documents section links to the full public Privacy Policy and Terms of Use."
      ]
    ]
  },
  {
    "t": "Help and troubleshooting",
    "d": "When something looks wrong, and where the numbers come from.",
    "q": [
      [
        "A figure looks wrong",
        "Check the invoice is marked Paid, because unpaid invoices do not count toward tax. Then check the date falls inside the current financial year, 1 July to 30 June."
      ],
      [
        "A shift or trip will not delete",
        "It is attached to an invoice. Remove it from that invoice first. This is deliberate, so you cannot delete work you have already billed."
      ],
      [
        "Getting support",
        "Manual & help has a Support tab. Describe what happened, then Email support opens your mail app addressed to us with the subject already set to “Support NDIS” and your message filled in. Nothing sends until you press send there. A few harmless details, app version, device, and how many records you have, are included automatically so we can help faster. Nothing about a participant is ever included."
      ],
      [
        "Daily limit on checks",
        "The checker allows 15 questions a day, and the note tidier 30. That is far more than a normal day of work and exists to stop the cost running away, each check reads live pages from the ATO, which is not free. Anything you have already asked opens instantly and does not count against the limit, and it resets the next day."
      ],
      [
        "Checking things yourself",
        "Manual & help has an Official sources tab: the NDIS pricing updates page, the NDIA newsletters you can subscribe to, the NDIS Commission for worker screening and complaints, the ATO occupation guide for support workers, and the Australian Business Register. This app is a convenience, not an authority, when something matters, check the source."
      ],
      [
        "When the rates go out of date",
        "Prices change every 1 July, and sometimes mid-year. The app records when its figures were last checked against the published schedule, and once that is more than a year old it says so on the Summary screen and in Settings rather than quietly looking current. Subscribing to the NDIA provider newsletter is the simplest way to hear about a change when it happens."
      ],
      [
        "Where the numbers come from",
        "Support item codes and prices come from the NDIS Pricing Schedule 2026-27, National column, effective 1 December 2026. The billing rules, time of day, cancellations, travel, come from the Pricing Arrangements and Price Limits 2025-26, the most recent published rules. Prices change every 1 July, so check ndis.gov.au if the year has turned over."
      ]
    ]
  }
];


/* ---------------- feedback ---------------- */
// No server, so feedback leaves as a message the user sends. Everything is
// pre-formatted; nothing about a participant ever goes in it.
const FEEDBACK_TO = "support@supportflow.work";


/* ---------------- privacy ---------------- */
// The full policy, rendered straight through rather than behind accordion
// taps, because a privacy policy that has to be clicked open several times
// to read in full is not meaningfully visible.
const PRIVACY_SECTIONS = [
  ["The short version",
   "Your SupportFlow working records stay on your device by default. There is no central SupportFlow participant database. Encrypted backups go to the Google Drive account you connect. Information leaves your device only when a feature needs it or you deliberately share, back up or submit something."],
  ["Who this policy covers",
   "This covers SupportFlow™, provided by its developer, contactable at support@supportflow.work, on a phone, tablet or desktop, on a production release or a testing build. As the support worker entering information, you remain responsible for being authorised to collect, store, use and disclose it, under whatever consent or service agreement you hold. This policy explains how the app handles information; it doesn't establish or replace your own authority to collect it. Because SupportFlow may record sensitive and health-related information, it's designed with the standards of the Australian Privacy Principles in mind, though the obligations that apply to any individual support worker depend on their own circumstances."],
  ["What you may store",
   "About you: name, ABN, contact and bank details, GST and business settings. About participants: name, NDIS number, plan management type, contact details, support information, shift notes and service agreement information, which may include health-related detail. About plan managers: organisation, contact and billing details. Records of your work: shifts, timesheets, travel, invoices, expenses, agreements and notes."],
  ["Where records are stored",
   "Locally on your device, using the app's local data storage. There's no SupportFlow account, no central participant database, and no routine upload of your records to the developer. Under normal use the developer cannot view your locally stored records. If an optional account or cloud-sync feature is ever introduced, this policy will be updated first, and that feature will be optional."],
  ["Hosting and Netlify",
   "SupportFlow is hosted on Netlify. Delivering the app to your device involves Netlify processing ordinary technical request information, such as IP address, browser and device details, and which pages or resources were requested. That's separate from the records you store inside the app. SupportFlow does not intentionally send participant names, NDIS numbers, shift notes or other stored records to Netlify simply because the app is hosted there."],
  ["The deduction checker (Claim check)",
   "When you type a claim-check question, that question is sent to the service used to process the request and check relevant ATO material. Do not include participant names, NDIS numbers, health information or other participant details. Claim check is for general tax guidance and is not a participant-record feature."],
  ["Backups",
   "Encrypted on your device with AES-256 and a passphrase you choose, before the file goes anywhere you decide, your own cloud storage, an email, or a local download. The developer never receives a copy and cannot decrypt it. You are also given a recovery code when you set the passphrase; it is generated on your device, shown once, and not stored by the developer. If you lose both the passphrase and the recovery code, nobody can recover the backup, including the developer."],
  ["Shift notes and records you choose to share",
   "Sent using your own device's mail app or share sheet. You choose the recipient and, where offered, whether to include the participant's full name and NDIS number or less identifying detail, choosing the minimum reasonably necessary. The developer doesn't receive a copy."],
  ["Feedback and support",
   "Opened in your own email app; nothing sends until you press send. These may include basic technical information such as app version or device type to help with troubleshooting. Don't include participant names, NDIS numbers or health information in a support message. These are kept only as long as reasonably needed to respond."],
  ["What SupportFlow doesn't do",
   "SupportFlow does not sell participant records, operate a central participant database, automatically send your work records to the developer, or submit information to the NDIS Commission, ATO or another authority on your behalf. Features that deliberately share or process information tell you before that information leaves the device."],
  ["Security: access versus encryption",
   "The PIN or biometric lock controls access to the app, hashed with PBKDF2 and never stored or recoverable in plain form. It does not encrypt your records. Locally stored records are not independently encrypted at rest in the current version, so SupportFlow also relies on your device's own security. Only backup files are encrypted, with AES-256 and your own passphrase. There's no central database to breach, because none exists."],
  ["Lost or stolen devices, and data breaches",
   "The developer cannot detect whether your device has been lost, stolen or accessed without permission. If that happens, secure or remotely lock the device where possible, consider remote erasure, assess what may have been exposed, and work out whether you have your own notification obligations. The Notifiable Data Breaches scheme creates obligations where an entity bound by the Act has a breach likely to cause serious harm; whether that applies depends on the circumstances. Where the developer is subject to that obligation over information the developer actually holds, such as support correspondence, the developer will notify the OAIC and affected individuals as required."],
  ["Access, correction and deletion",
   "You can view, correct and delete the records stored locally in SupportFlow using the app's own controls. Because the developer does not hold the central participant record set, requests about locally stored records must be handled on the device that holds them. For information the developer actually holds, such as support correspondence, contact support@supportflow.work."],
  ["Overseas processing",
   "SupportFlow uses online hosting and optional processing services that may operate infrastructure outside Australia. Ordinary technical hosting data, and information you deliberately submit to an online feature, may therefore be processed outside Australia. Participant working records remain local unless you choose a feature that sends or shares specific information."],
  ["Children and participants under 18",
   "SupportFlow is built for adult support workers and isn't directed at children as users. A support worker may provide services to, and enter information about, a participant under 18; that information should be handled with the same care and under the same consent and NDIS obligations as any other participant's."],
  ["How long information is kept",
   "Retention is under your control, since records live on your device; SupportFlow doesn't automatically delete anything. The ATO generally expects business records kept for five years, though other periods can apply. Support or feedback correspondence the developer actually receives is kept only as long as reasonably necessary."],
  ["Complaints",
   "Contact the developer first at support@supportflow.work, subject \"Privacy complaint\". Depending on the circumstances you may also complain to the OAIC at oaic.gov.au or 1300 363 992. NDIS-related concerns may also involve the NDIS Quality and Safeguards Commission."],
  ["Changes to this policy",
   "If a future change materially affects how information is handled, this policy will be updated with a revised date, and a notice shown in the app where appropriate."],
];


/* ---------------- legal accordions ---------------- */
function LegalAccordion({ sections }) {
  const [openIndex, setOpenIndex] = useState(null);
  return (
    <>
      {sections.map(([t, body], i) => {
        const open = openIndex === i;
        return (
          <div className="band" key={t} style={{ paddingTop: 0, paddingBottom: 0 }}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenIndex(open ? null : i)}
              style={{
                width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: 12, padding: "17px 0", border: 0, background: "transparent", color: "inherit",
                textAlign: "left", cursor: "pointer"
              }}
            >
              <span className="eyebrow">{t}</span>
              <span aria-hidden="true" style={{ fontSize: 20, lineHeight: 1, color: "var(--tx-3)", transform: open ? "rotate(45deg)" : "none", transition: "transform .16s ease" }}>+</span>
            </button>
            {open && (
              <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.8, maxWidth: "62ch", paddingBottom: 18 }}>{body}</div>
            )}
          </div>
        );
      })}
    </>
  );
}

/* ---------------- data & security ---------------- */
const DATASEC_SECTIONS = [
  ["Your records stay on your device",
   "SupportFlow uses a local-first approach. Participants, shifts, notes, invoices, expenses and other operational records are stored locally using the app's local data storage. There is no central developer-operated database, and under normal operation the developer cannot view your locally stored records."],
  ["App protection versus encryption",
   "The optional PIN lock, and biometric authentication where supported, protect access to SupportFlow. Your PIN is hashed with PBKDF2 before storage and never kept in plain text. These features do not independently encrypt the records stored locally by the app."],
  ["Local data isn't encrypted at rest",
   "In the current version, SupportFlow's locally stored operational records are not independently encrypted at rest. The app therefore also relies on the security your phone, tablet or computer itself provides. Use a strong device lock, keep the operating system updated, don't share your PIN, don't leave an unlocked device unattended, enable remote locking or wiping where available, and back up regularly."],
  ["Encrypted backups",
   "When you create a protected backup, the file is encrypted on your device with AES-256 before export, using the backup password you create during onboarding. The readable password is not stored by SupportFlow and cannot be recovered by the developer. You are also given a recovery code, generated on your device and shown once, which opens backups made after it was created. If you lose both the password and the recovery code, the backup cannot be recovered by the developer. Keep it somewhere secure, separate from the device holding your records."],
  ["No central participant database",
   "The developer does not maintain a central database of all users' participant records, which reduces the sensitive information held centrally. It doesn't remove the need to secure your own device."],
  ["Hosting",
   "SupportFlow is hosted on Netlify. Your device communicates with Netlify to load and run the app, and Netlify may process normal technical web-hosting information as part of that. Your locally stored participant records are not intentionally uploaded to Netlify simply because the app is hosted there."],
  ["When information can leave your device",
   "When you choose to export, back up, email or share it, or when you intentionally submit a question through Claim check. Once information leaves your device to another person or service, its security also depends on that recipient. Always check who you're sending to, and share only what's reasonably necessary."],
  ["If your device is lost or stolen",
   "Lock or remotely secure it if possible, consider remote erasure where appropriate, change relevant passwords, consider what participant information may have been accessible, and assess whether you have notification or reporting obligations."],
  ["Reporting a security concern",
   "support@supportflow.work. Please don't include participant names, NDIS numbers, health information or other unnecessary participant information when reporting a technical problem."],
];

function DataSecurity() {
  return (
    <>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 8 }}>Data &amp; security</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", fontWeight: 500 }}>Last updated 18 August 2026</div>
      </div>
      <LegalAccordion sections={DATASEC_SECTIONS} />
    </>
  );
}

/* ---------------- privacy, security & about ---------------- */
const PRIVSEC_SECTIONS = [
  ["Your data", <>
    <p>SupportFlow keeps your participant and work records on this device. SupportFlow does not operate a central database containing your participant records.</p>
    <p>If the app or browser data is cleared, those local records can be lost, which is why encrypted backup is part of setup.</p>
  </>],
  ["Backups & Google Drive", <>
    <p>Your SupportFlow backup is encrypted on this device before it is uploaded to your connected Google Drive. The encrypted backup is stored in your own Drive, not in a central SupportFlow participant database.</p>
    <p>SupportFlow uses the Google Drive permission needed for backup files it creates or uses. Your backup password is not sent with the backup and is required when restoring on another device.</p>
    <p>Backup controls, status and the time of the last successful backup are available in Settings → Backup.</p>
  </>],
  ["Information shared with other services", <>
    <p><strong>SupportFlow Assistant:</strong> sends the question you type and generic app/help context needed to answer it. It is designed not to send participant or business records.</p>
  </>],
  ["Your privacy", <>
    <p>The full Privacy Policy explains what SupportFlow handles, where information is stored, third-party services and your privacy choices.</p>
  </>],
];

function PrivacySecurity() {
  return (
    <>
      <LegalAccordion sections={PRIVSEC_SECTIONS} />
      <div className="band" style={{ marginTop: 18 }}>
        <div className="bandhead"><div className="eyebrow">Legal documents</div></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a className="btn ghost tiny" href="/privacy" target="_blank" rel="noreferrer">Privacy Policy ↗</a>
          <a className="btn ghost tiny" href="/terms" target="_blank" rel="noreferrer">Terms of Use ↗</a>
        </div>
      </div>
    </>
  );
}

function About() {
  return (
    <>
      <div className="callout" style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 11, letterSpacing: ".04em", textTransform: "uppercase", color: "var(--tx-3)", marginBottom: 6 }}>Our mission</div>
        <div style={{ fontSize: 13.5, lineHeight: 1.75 }}>SupportFlow brings everyday support-work administration together so independent support workers can spend less time managing paperwork and more time doing the work that matters.</div>
      </div>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 8 }}>About SupportFlow</div>
        <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.8, maxWidth: "62ch" }}>Built for independent Australian support workers and sole traders. SupportFlow brings shifts, participant records, invoices, travel, expenses and everyday business records together in one place.</div>
      </div>
      <div className="band">
        <div className="bandhead"><div className="eyebrow">Independent from the NDIS</div></div>
        <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.8, maxWidth: "62ch" }}>SupportFlow is an independent product. It is not affiliated with, endorsed by or operated by the NDIA, the NDIS Quality and Safeguards Commission, the ATO or the Australian Government.</div>
      </div>
      <div className="band">
        <div className="bandhead"><div className="eyebrow">Legal &amp; privacy</div></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <a className="btn ghost tiny" href="/privacy" target="_blank" rel="noreferrer">Privacy Policy ↗</a>
          <a className="btn ghost tiny" href="/terms" target="_blank" rel="noreferrer">Terms of Use ↗</a>
        </div>
      </div>
      <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 8, marginBottom: 20 }}>App version {APP_VERSION}</div>
    </>
  );
}

function Support({ data }) {
  const [what, setWhat] = useState("");
  const [sent, setSent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const deviceRef = (() => {
    try { return localStorage.getItem("ndis:deviceRef") || ""; } catch (e) { return ""; }
  })();

  const recordCounts = `${data.participants.length} participants, ${data.managers.length} managers, ` +
    `${data.shifts.length} shifts, ${data.trips.length} trips, ${data.invoices.length} invoices, ` +
    `${data.expenses.length} expenses, ${data.notes.length} notes`;

  const context = () => [
    `From: ${(data.profile.name || "(name not set)")}${data.profile.email ? ` <${data.profile.email}>` : " (no email on file)"}`,
    data.profile.phone ? `Phone: ${data.profile.phone}` : null,
    deviceRef ? `Device ref: ${deviceRef}` : null,
    `App version: ${APP_VERSION}`,
    `Screen: ${window.innerWidth}x${window.innerHeight}`,
    `Browser: ${navigator.userAgent}`,
    `Records: ${recordCounts}`,
  ].filter(Boolean).join("\n");

  const body = () => [
    what.trim() || "(describe the problem here)",
    "",
    context(),
  ].join("\n");

  const submit = async () => {
    setSubmitting(true);
    setSent("");
    try {
      const res = await fetch("/.netlify/functions/feedback-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: what.trim(),
          name: data.profile.name || "",
          email: data.profile.email || "",
          phone: data.profile.phone || "",
          deviceRef,
          appVersion: APP_VERSION,
          screen: `${window.innerWidth}x${window.innerHeight}`,
          browser: navigator.userAgent,
          recordCounts,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) throw new Error("failed");
      setWhat("");
      setSent("Sent, thanks — we'll get back to you if it needs a reply.");
    } catch (e) {
      setSent("Couldn't send that. Try Email or Copy below instead.");
    } finally {
      setSubmitting(false);
    }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(body()); setSent("Copied, paste it into an email or message."); }
    catch (e) { setSent("Couldn't copy. Select the text below instead."); }
  };

  return (
    <>
      <div className="panel">
        <div className="eyebrow" style={{ marginBottom: 10 }}>Having a problem?</div>
        <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65 }}>
          Tell us what happened and we'll get back to you if it needs a reply.
        </div>
      </div>

      <div className="panel">
        <label className="f" style={{ marginBottom: 0 }}><span>What went wrong?</span>
          <textarea style={{ minHeight: 130 }} value={what} onChange={(e) => setWhat(e.target.value)}
            placeholder="What you were doing, what you expected, and what happened instead" />
        </label>
        <div style={{ fontSize: 11.5, color: "var(--warn)", marginTop: 8, lineHeight: 1.6 }}>
          Describe it without using a participant's name or NDIS number, e.g. "the participant I logged
          a shift for" rather than who they actually are.
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn" onClick={submit} disabled={!what.trim() || submitting}>
          {submitting ? "Sending…" : "Send feedback"}
        </button>
        <button className="btn ghost" onClick={copy} disabled={!what.trim()}>Copy</button>
      </div>
      <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 10, lineHeight: 1.6 }}>
        A few harmless details, app version, device, and how many records you have, are included
        automatically so we can help faster. Nothing about a participant is ever included.
      </div>

      {sent && <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--good)" }}>{sent}</div>}
    </>
  );
}

// Help-and-navigation only, deliberately: it can explain where a feature
// lives and how it works, and it can send someone to a screen, but it
// never creates, edits, deletes or sends anything itself, and it never
// gives a definitive tax, legal, clinical or compliance answer -- see the
// system prompt in netlify/functions/supportflow-assistant.mjs, which is
// where those boundaries are actually enforced, not just stated here.
const ASSISTANT_QUICK_STARTS = ["Create an invoice", "Log kilometres", "Add a participant", "Restore a backup"];
const ASSISTANT_WELCOME = { role: "assistant",
  text: "Hi, I'm the SupportFlow Assistant. Ask me how to use SupportFlow, and I'll help you find your way." };

function SupportFlowAssistant({ onClose, go, currentScreen, openHelp }) {
  const [messages, setMessages] = useState(() => {
    try {
      const raw = localStorage.getItem("ndis:assistantChat");
      const saved = raw ? JSON.parse(raw) : null;
      return Array.isArray(saved) && saved.length ? saved : [ASSISTANT_WELCOME];
    } catch (e) { return [ASSISTANT_WELCOME]; }
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [warn, setWarn] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    try { localStorage.setItem("ndis:assistantChat", JSON.stringify(messages)); } catch (e) { }
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const clearChat = () => {
    setMessages([ASSISTANT_WELCOME]);
    try { localStorage.removeItem("ndis:assistantChat"); } catch (e) { }
  };

  const send = async (rawText) => {
    const text = (rawText != null ? rawText : input).trim();
    if (!text || busy) return;
    if (looksLikeSensitiveInfo(text)) { setWarn(true); return; }
    setWarn(false);
    setUnavailable(false);
    const history = messages.filter((m) => m !== ASSISTANT_WELCOME).slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));
    const next = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    if (aiLeft("assistant") <= 0) {
      setMessages([...next, { role: "assistant", text: `That's today's ${AI_CAPS.assistant} questions. The Help section still works normally.` }]);
      setBusy(false);
      return;
    }
    try {
      aiBump("assistant");
      const res = await fetch("/.netlify/functions/supportflow-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...licenceHeaders() },
        body: JSON.stringify({ question: text, screen: currentScreen || "",
          manualContext: pickManualContext(text), history }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.text) throw new Error("failed");
      const m = d.text.match(/\[\[OPEN:([a-z]+)\]\]\s*$/i);
      const clean = m ? d.text.slice(0, m.index).trim() : d.text;
      setMessages((cur) => [...cur, { role: "assistant", text: clean, openKey: m ? m[1].toLowerCase() : null }]);
    } catch (e) {
      setUnavailable(true);
      setMessages((cur) => cur.slice(0, -1));   // the question that couldn't be answered isn't kept as a dead end in the transcript
      setInput(text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 60, background: "var(--bg)", display: "flex", flexDirection: "column" }}
      role="dialog" aria-label="SupportFlow Assistant">
      <div className="topin" style={{ borderBottom: "1px solid var(--line)", flex: "0 0 auto" }}>
        <div>
          <div className="disp" style={{ fontSize: 19 }}>SupportFlow Assistant</div>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)" }}>Help using SupportFlow</div>
        </div>
        <button className="iconbtn" onClick={onClose} aria-label="Close assistant">✕</button>
      </div>

      <div style={{ padding: "10px 22px", borderBottom: "1px solid var(--line-2)", fontSize: 11, color: "var(--tx-3)", lineHeight: 1.6 }}>
        SupportFlow Assistant provides help using the app. It does not provide legal, tax, accounting,
        clinical or NDIS advice.
      </div>

      <div ref={listRef} style={{ flex: "1 1 auto", overflowY: "auto", padding: "16px 22px" }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 12 }}>
            <div style={{ maxWidth: "80%", padding: "10px 14px", borderRadius: 12, fontSize: 13.5, lineHeight: 1.55,
              background: m.role === "user" ? "var(--brass)" : "var(--bg-2)",
              color: m.role === "user" ? "#14150F" : "var(--tx)",
              border: m.role === "user" ? "none" : "1px solid var(--line)" }}>
              {m.text}
              {m.openKey && (
                <div style={{ marginTop: 8 }}>
                  <button className="btn tiny" onClick={() => { openAssistantTarget(m.openKey, go); onClose(); }}>
                    Open {m.openKey.charAt(0).toUpperCase() + m.openKey.slice(1)}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <div aria-live="polite" style={{ fontSize: 12.5, color: "var(--tx-3)" }}>Thinking…</div>}
        {unavailable && (
          <div className="panel" style={{ marginTop: 8 }}>
            <div style={{ fontSize: 13, marginBottom: 10 }}>SupportFlow Assistant is unavailable right now. You can still use the Help section.</div>
            <button className="btn ghost tiny" onClick={() => { openHelp(); onClose(); }}>Open Help</button>
          </div>
        )}
        {messages.length <= 1 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
            {ASSISTANT_QUICK_STARTS.map((q) => (
              <button key={q} className="btn ghost tiny" onClick={() => send(q)}>{q}</button>
            ))}
          </div>
        )}
      </div>

      <div style={{ padding: "12px 22px", borderTop: "1px solid var(--line)", flex: "0 0 auto" }}>
        {warn && (
          <div style={{ fontSize: 12, color: "var(--warn)", marginBottom: 8, lineHeight: 1.6 }}>
            This message may contain personal information. Remove participant-identifying details before sending.
          </div>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <input aria-label="Ask SupportFlow a question" value={input}
            onChange={(e) => { setInput(e.target.value); setWarn(false); }}
            onKeyDown={(e) => { if (e.key === "Enter") send(); }}
            placeholder="Ask a question…" style={{ flex: 1 }} />
          <button className="btn" onClick={() => send()} disabled={busy || !input.trim()} aria-label="Send">Send</button>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <div style={{ fontSize: 10.5, color: "var(--tx-3)" }}>
            Don't include participant names, NDIS numbers or other personal information.
          </div>
          <button className="btn ghost tiny" onClick={clearChat}>Clear conversation</button>
        </div>
      </div>
    </div>
  );
}

function Help({ data, initialView = "manual" }) {
  const [open, setOpen] = useState(null);
  const [view, setView] = useState(initialView);
  // Navigation supplies the intended Help destination directly. This avoids
  // the old event-timing race where Feedback could open the previously used tab.
  useEffect(() => {
    setView(initialView);
    setOpen(null);
  }, [initialView]);
  const [query, setQuery] = useState("");
  const [pendingScroll, setPendingScroll] = useState(null);
  const set = view === "manual" ? MANUAL : FAQ;

  useEffect(() => {
    if (!pendingScroll) return;
    let tries = 0;
    let timer;
    const go = () => {
      const el = document.getElementById(pendingScroll);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        setPendingScroll(null);
        return;
      }
      if (tries++ < 10) timer = setTimeout(go, 40);
    };
    go();
    return () => clearTimeout(timer);
  }, [pendingScroll, open, view, query]);

  const openTopic = (topic) => {
    setQuery("");
    setView("manual");
    setOpen("section:" + topic.section + ":" + topic.q);
    setPendingScroll(manualDomId(topic.section, topic.q));
  };

  const searchResults = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2) return null;
    const hits = [];
    [...MANUAL, ...FAQ].forEach((sec) => {
      sec.q.forEach(([q, a]) => {
        if (q.toLowerCase().includes(term) || a.toLowerCase().includes(term) ||
            (sec.t || "").toLowerCase().includes(term)) {
          hits.push({ sectionTitle: sec.t, q, a });
        }
      });
    });
    return hits;
  }, [query]);

  return (
    <>
      <div style={{ marginTop: 10, marginBottom: 14 }}>
        <input aria-label="Search help" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search help — GST, invoices, backup, kilometres…"
          style={{ width: "100%" }} />
      </div>

      {searchResults !== null ? (
        <>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", margin: "14px 0 4px" }}>
            {searchResults.length === 0 ? "Nothing found" : `${searchResults.length} result${searchResults.length === 1 ? "" : "s"}`}
          </div>
          {searchResults.length === 0 ? (
            <div className="panel" style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65 }}>
              Nothing matched that. Try a shorter word, or the Support tab if it should be covered
              and isn't.
            </div>
          ) : searchResults.map((r, i) => {
            const id = "search" + i;
            const on = open === id;
            return (
              <div className="band" key={id}>
                <div style={{ borderBottom: "1px solid var(--line-2)" }}>
                  <button
                    onClick={() => setOpen(on ? null : id)}
                    style={{ width: "100%", textAlign: "left", background: "none", border: 0, padding: "12px 0",
                             cursor: "pointer", fontFamily: "inherit" }}>
                    <div style={{ fontSize: 10.5, color: "var(--tx-3)", marginBottom: 4 }}>{r.sectionTitle}</div>
                    <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                      <span style={{ flex: 1, fontSize: 13.5, fontWeight: 600, color: on ? "var(--brass)" : "var(--tx)" }}>{r.q}</span>
                      <span style={{ color: "var(--tx-3)", fontSize: 15 }}>{on ? "−" : "+"}</span>
                    </div>
                  </button>
                  {on && (
                    <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.8, paddingBottom: 16, maxWidth: "62ch" }}>
                      {r.a}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </>
      ) : (
      <>
      <div className="tabnav" style={{ marginTop: 6 }}>
        {[["manual", "How it works"], ["faq", "Questions"], ["sources", "Sources"], ["support", "Support"]].map(([k, l]) => (
          <button key={k} data-on={view === k ? 1 : 0} onClick={() => { setView(k); setOpen(null); }}>{l}</button>
        ))}
      </div>

      {view === "manual" ? (
        <div style={{ margin: "18px 0 8px" }}>
          <div className="disp" style={{ fontSize: 20, marginBottom: 5 }}>User manual</div>
          <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.55 }}>
            Everything you need to set up and use SupportFlow. Where a part of the manual has a video, that part has one watch link, or you can read it here.
          </div>
        </div>
      ) : view !== "support" ? (
        <div className="panel">
          <div className="eyebrow" style={{ marginBottom: 10 }}>
            {view === "faq" ? "Plain-English guide" : view === "sources" ? "Straight from the source" : ""}
          </div>
          <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65 }}>
            {view === "faq"
              ? <>Written for people new to working for themselves in Australia. General information
                 only, it is not advice about your own situation, and a registered tax agent is worth
                 the money in your first year.</>
              : view === "sources"
                ? <>This app is a convenience, not an authority. These are the places the figures and
                   rules actually come from, check them yourself whenever something matters.</>
                : null}
          </div>
        </div>
      ) : null}

      {view === "support" ? <Support data={data} /> : view === "sources" ? (
        <>
          {SOURCES.map((x) => (
            <a className="row tap" key={x.u} href={x.u} target="_blank" rel="noreferrer"
              style={{ textDecoration: "none", color: "inherit", display: "flex" }}>
              <span className="dot" style={{ background: "var(--brass)" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{x.t} ↗</div>
                <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 3, lineHeight: 1.5 }}>{x.d}</div>
              </div>
            </a>
          ))}
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.7, marginTop: 16 }}>
            Prices change every 1 July, and sometimes mid-year. Subscribing to the NDIA provider
            newsletter is the simplest way to hear about it when it happens.
          </div>
        </>
      ) : set.map((sec) => {
        const sectionId = "section:" + (sec.g || sec.t);
        const sectionOn = view !== "manual" || open === sectionId || (open || "").startsWith(sectionId + ":");
        return (
        <div className="band" key={sec.g || sec.t}>
          {view === "manual" ? (
            <button onClick={() => setOpen(sectionOn ? null : sectionId)}
              style={{ width: "100%", textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", fontFamily: "inherit" }}>
              <div className="bandhead" style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div className="eyebrow" style={{ color: sectionOn ? "var(--brass)" : "var(--tx)", fontWeight: 700 }}>{sec.t}</div>
                  {sec.d && <div style={{ fontSize: 12, color: "var(--tx-2)", fontWeight: 500, marginTop: 5, lineHeight: 1.55 }}>{sec.d}</div>}
                </div>
                <span style={{ color: "var(--tx-3)", fontSize: 18 }}>{sectionOn ? "−" : "+"}</span>
              </div>
            </button>
          ) : (
            <div className="bandhead" style={{ display: "block" }}>
              <div className="eyebrow" style={{ color: "var(--tx)", fontWeight: 700 }}>{sec.g || sec.t}</div>
              {sec.d && <div style={{ fontSize: 12, color: "var(--tx-2)", fontWeight: 500, marginTop: 5, lineHeight: 1.55 }}>{sec.d}</div>}
            </div>
          )}
          {view === "manual" && TUTORIALS.filter((v) => v.section === sec.t).map((v) => (
            <TutorialCard key={v.n} video={v} onOpenTopic={openTopic} />
          ))}
          {sectionOn && sec.q.map(([q, a]) => {
            const id = view === "manual" ? sectionId + ":" + q : (sec.g || sec.t) + q;
            const on = open === id;
            return (
              <div key={q} id={view === "manual" ? manualDomId(sec.t, q) : undefined} className={view === "manual" ? "manualq" : undefined} style={{ borderBottom: "1px solid var(--line-2)" }}>
                <button
                  onClick={() => setOpen(on ? (view === "manual" ? sectionId : null) : id)}
                  style={{ width: "100%", textAlign: "left", background: "none", border: 0, padding: "14px 0",
                           cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: 600,
                           color: on ? "var(--brass)" : "var(--tx)", display: "flex", gap: 12, alignItems: "baseline" }}>
                  <span style={{ flex: 1 }}>{q}</span>
                  <span style={{ color: "var(--tx-3)", fontSize: 15 }}>{on ? "−" : "+"}</span>
                </button>
                {on && (
                  <div style={{ fontSize: 13.5, color: "var(--tx-2)", lineHeight: 1.8, paddingBottom: 16, maxWidth: "62ch" }}>
                    {a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        );
      })}
      </>)}
    </>
  );
}

/* ---------------- backup ---------------- */
// Everything lives in this browser's storage, so a real file is the only thing
// standing between the user and losing a year of records. The file is
// encrypted with a passphrase the user sets — we never see it, never store it,
// and cannot recover it. That is the trade: real security, and real
// responsibility on whoever holds the passphrase.
const BACKUP_FORMAT = 3;
const PBKDF2_ITERATIONS = 250000;   // slow on purpose, resists guessing if the file leaks

function backupPayload(data) {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    app: "SupportFlow™",
    exported: new Date().toISOString(),
    counts: {
      participants: data.participants.length, managers: data.managers.length,
      invoices: data.invoices.length, expenses: data.expenses.length,
      trips: data.trips.length, notes: data.notes.length,
    },
    data,
    security: {
      // PIN is stored as a one-way hash + salt and is protected again by the
      // encrypted backup. WebAuthn/biometric credentials are device-specific.
      lock: (() => {
        const l = readLock();
        if (!l) return null;
        const { credentialId, ...portableLock } = l;
        return portableLock;
      })()
    },
  }, null, 2);
}

// AES-256-GCM via the browser's own Web Crypto — no library, nothing sent
// anywhere. The passphrase itself never leaves the device and is never part
// of the encrypted file.
async function encryptBackup(text, passphrase) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt"]
  );
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(text));
  const b64 = (buf) => bytesToB64(buf);
  return JSON.stringify({
    encrypted: true, format: BACKUP_FORMAT, kdf: "PBKDF2-SHA256", iterations: PBKDF2_ITERATIONS,
    salt: b64(salt), iv: b64(iv), data: b64(cipher),
  });
}

// ---- recovery code ----
// A random code the person keeps somewhere safe. It wraps the backup key, and the wrapped key
// travels inside every backup file made after the code exists, so a forgotten password no longer
// strands the backup. The code itself is never stored by SupportFlow.
const REC_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeRecoveryCode() {
  const r = crypto.getRandomValues(new Uint8Array(20));
  let s = ""; for (const b of r) s += REC_ALPHABET[b % 32];
  return s.match(/.{4}/g).join("-");
}
const normRecovery = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
async function recoveryWrapKey(code, salt, usage) {
  const m = await crypto.subtle.importKey("raw", new TextEncoder().encode(normRecovery(code)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, m, { name: "AES-GCM", length: 256 }, false, [usage]);
}
async function wrapMasterWithRecovery(keyB64, code) {
  const b64 = (buf) => bytesToB64(buf);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await recoveryWrapKey(code, salt, "encrypt");
  const raw = Uint8Array.from(atob(keyB64), (c) => c.charCodeAt(0));
  const wrapped = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, raw);
  return { v: 1, salt: b64(salt), iv: b64(iv), data: b64(wrapped) };
}
async function unwrapMasterWithRecovery(rec, code) {
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const k = await recoveryWrapKey(code, b64d(rec.salt), "decrypt");
  return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(rec.iv) }, k, b64d(rec.data)));
}

async function decryptBackup(json, passphrase) {
  const env = JSON.parse(json);
  if (!env.encrypted) return json;   // an older, unencrypted export
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const enc = new TextEncoder(), dec = new TextDecoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: b64d(env.salt), iterations: env.iterations || PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial, { name: "AES-GCM", length: 256 }, false, ["decrypt"]
  );
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(env.iv) }, key, b64d(env.data));
    return dec.decode(plain);
  } catch (e) {
    // Not the password. If this file carries a recovery block, the same box also accepts the recovery code.
    if (env.recovery) {
      try {
        const raw = await unwrapMasterWithRecovery(env.recovery, passphrase);
        const mk = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(env.iv) }, mk, b64d(env.data));
        return dec.decode(plain);
      } catch (_) { /* fall through */ }
    }
    throw new Error(env.recovery ? "wrong-passphrase" : "wrong-passphrase-norec");
  }
}

function downloadBackup(text, encrypted) {
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `supportflow-backup-${stamp}${encrypted ? "" : "-UNENCRYPTED"}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Share sheet where the browser supports it — this is the Drive / Files route
// on a phone. Falls back to a plain download. The file is already encrypted
// by the time it reaches here, so wherever it lands, it lands unreadable.
async function shareBackup(text, encrypted) {
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `supportflow-backup-${stamp}${encrypted ? "" : "-UNENCRYPTED"}.json`;
  try {
    const file = new File([text], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "SupportFlow™ backup" });
      return "shared";
    }
  } catch (e) {
    if (e && e.name === "AbortError") return "cancelled";
  }
  downloadBackup(text, encrypted);
  return "downloaded";
}

// Accepts both the wrapped export and a bare data object, so a file that's
// been through some other tool still restores.
function parseBackup(text) {
  const raw = JSON.parse(text);
  const d = raw && raw.data ? raw.data : raw;
  if (!d || typeof d !== "object") throw new Error("That doesn't look like a backup file.");
  const need = ["invoices", "participants", "expenses", "trips", "notes"];
  if (!need.some((k) => Array.isArray(d[k]))) throw new Error("No SupportFlow records found in that file.");
  return {
    data: {
      ...BLANK,
      ...d,
      profile: { ...BLANK.profile, ...(d.profile && typeof d.profile === "object" ? d.profile : {}) }
    },
    security: raw && raw.security && typeof raw.security === "object" ? raw.security : null,
    exported: raw.exported || null,
    counts: raw.counts || null,
  };
}

// A crude strength check — enough to catch the worst passphrases without
// pretending to be a real strength meter.
// A genuinely random passphrase, offered rather than forced, so someone
// typing their own guessable word still gets caught by weakPassphrase
// below, but the easier, safer path is one tap away. Real words rather
// than random characters, since four real words are both higher entropy
// than most people's own passwords and much easier to actually write down
// correctly by hand, which is the whole point once it can never be reset.
const PASSPHRASE_WORDS = [
  "amber", "anchor", "autumn", "badge", "basil", "beacon", "birch", "bramble",
  "canyon", "cedar", "cinder", "clover", "copper", "coral", "cove", "crest",
  "dune", "ember", "fern", "flint", "forge", "garnet", "glacier", "granite",
  "harbor", "hazel", "heron", "hollow", "indigo", "ivory", "jasper", "juniper",
  "kestrel", "lagoon", "lantern", "linen", "lotus", "maple", "marsh", "meadow",
  "moss", "nectar", "nimbus", "oak", "opal", "orchid", "otter", "pebble",
  "pine", "plume", "prairie", "quartz", "raven", "reed", "ridge", "river",
  "rowan", "saffron", "sage", "shale", "slate", "sparrow", "spruce", "summit",
  "swan", "tansy", "thistle", "tide", "timber", "topaz", "trellis", "tundra",
  "valley", "velvet", "violet", "walnut", "willow", "zephyr",
];
function generatePassphrase() {
  const idx = crypto.getRandomValues(new Uint32Array(4));
  const words = Array.from(idx, (n) => PASSPHRASE_WORDS[n % PASSPHRASE_WORDS.length]);
  const number = crypto.getRandomValues(new Uint32Array(1))[0] % 90 + 10; // two digits, never leading zero
  return `${words.join("-")}-${number}`;
}

function weakPassphrase(p) {
  if (!p || p.length < 10) return "At least 10 characters, longer is safer than clever.";
  const common = ["password", "passphrase", "letmein", "qwerty", "123456", "supportflow", "ndis2026", "ndis2027"];
  if (common.some((c) => p.toLowerCase().includes(c))) return "That's a guessable one. A few random words work better than a real password.";
  if (/^(.)\1+$/.test(p) || /^0123456789/.test(p) || /^abcdefgh/i.test(p)) return "That's a pattern, not a passphrase.";
  return null;
}


/* ---------------- lock settings ---------------- */

/* ---------------- prior totals ---------------- */
// A rough starting point for someone switching to SupportFlow partway
// through the current financial year. Not invoices, not expenses in the
// normal lists, just three numbers that feed the tax set-aside figure so
// it reflects the whole year, not just the part tracked in the app.
function PriorTotalsPanel({ data, save, fy, sectionOpen, onToggleSection }) {
  const existing = data.priorTotals && data.priorTotals.fy === fy ? data.priorTotals : null;
  const [open, setOpen] = useState(false);
  const [income, setIncome] = useState(existing?.income ?? "");
  const [expenses, setExpenses] = useState(existing?.expenses ?? "");
  const [km, setKm] = useState(existing?.km ?? "");

  const submit = () => {
    save({ ...data, priorTotals: { fy, income: Number(income) || 0, expenses: Number(expenses) || 0, km: Number(km) || 0 } });
    setOpen(false);
  };
  const clear = () => {
    save({ ...data, priorTotals: null });
    setIncome(""); setExpenses(""); setKm(""); setOpen(false);
  };

  return (
    <div className={"stepcard" + (existing ? " done" : "")} style={{ marginTop: 22 }}>
      <span className="stepnum">{existing ? "✓" : "–"}</span>
      <span className="stepcard-chev" data-open={sectionOpen ? 1 : 0} onClick={onToggleSection} aria-hidden="true">›</span>
      <div className="steplead stepcard-head" onClick={onToggleSection}>{existing ? "Complete" : "Optional"}</div>
      <div className="disp stepcard-head" style={{ fontSize: 17, marginBottom: 4 }} onClick={onToggleSection}>Switched partway through the year?</div>
      <div className="eyebrow stepcard-head" style={{ marginBottom: sectionOpen ? 10 : 0 }} onClick={onToggleSection}>Starting point for {fyLabel(fy)}</div>
      {sectionOpen && (
      <>
      <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 14 }}>
        If you were using another app or paper before this, add a rough total for what you'd
        already earned, spent and driven, so your tax set-aside figure covers the whole year, not
        just the part tracked here. This isn't invoices or expense records, just three numbers to
        fill the gap.
      </div>

      {!open && existing && (
        <>
          <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.9 }}>
            <div>{money0(existing.income)} income</div>
            <div>{money0(existing.expenses)} expenses</div>
            {existing.km > 0 && <div>{existing.km} km</div>}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button className="btn ghost tiny" onClick={() => setOpen(true)}>Edit</button>
            <button className="btn ghost tiny" style={{ color: "var(--warn)" }} onClick={() => confirmAndRun("this starting point", clear)}>Remove</button>
          </div>
        </>
      )}

      {!open && !existing && (
        <button className="btn" onClick={() => setOpen(true)}>Add a starting point</button>
      )}

      {open && (
        <>
          <div className="two">
            <label className="f"><span>Income before SupportFlow</span>
              <div className="affix"><i>$</i>
                <input type="number" inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="0.00" />
              </div>
            </label>
            <label className="f"><span>Expenses before SupportFlow</span>
              <div className="affix"><i>$</i>
                <input type="number" inputMode="decimal" value={expenses} onChange={(e) => setExpenses(e.target.value)} placeholder="0.00" />
              </div>
            </label>
          </div>
          <label className="f" style={{ marginBottom: 0 }}><span>Kilometres before SupportFlow</span>
            <div className="affix suffix"><i>km</i>
              <input type="number" inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} placeholder="0" />
            </div>
          </label>
          <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.6, marginTop: 10 }}>
            This is a rough total, not individual invoices or expenses, it won't appear in your
            invoice list, expense list or participant records. It only feeds this year's tax
            set-aside figure. It only ever applies to {fyLabel(fy)}, next financial year it stops
            counting automatically.
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button className="btn" onClick={submit}>Save</button>
            <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </>
      )}
      </>
      )}
    </div>
  );
}

function LockPanel({ onChange, open, onToggle }) {
  // Onboarding uses this with no onToggle at all, so it should behave
  // exactly as before there: always fully shown, no collapse. Settings
  // passes both, making this section collapsible like its siblings.
  const collapsible = typeof onToggle === "function";
  const isOpen = collapsible ? open : true;
  const [cfg, setCfg] = useState(readLock());
  const [mode, setMode] = useState(null);        // "set" | null
  const [len, setLen] = useState(4);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [bioOk, setBioOk] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => { biometricsAvailable().then(setBioOk); }, []);

  const save = async () => {
    if (pin.length !== len) { setErr(`Use ${len} digits.`); return; }
    if (pin !== pin2) { setErr("Those two don't match."); return; }
    setBusy(true); setErr("");
    try {
      const salt = bytesToB64(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await hashPin(pin, salt);
      const next = { len, salt, hash, bioId: null };
      writeLock(next); setCfg(next); setMode(null);
      setPin(""); setPin2(""); setMsg("PIN set. It'll be asked for next time you open the app.");
      onChange?.(next);
    } catch (e) { setErr("Couldn't save that. Try again."); }
    finally { setBusy(false); }
  };

  const addBio = async () => {
    setBusy(true); setErr("");
    try {
      const id = await enrolBiometric();
      const next = { ...cfg, bioId: id };
      writeLock(next); setCfg(next);
      setMsg("Added. You'll be offered it when the app opens, with the PIN as backup.");
      onChange?.(next);
    } catch (e) { setErr("Couldn't set that up on this device. Your PIN still works."); }
    finally { setBusy(false); }
  };

  const removeBio = () => { const next = { ...cfg, bioId: null }; writeLock(next); setCfg(next); setMsg("Removed."); onChange?.(next); };
  const turnOff = () => { writeLock(null); setCfg(null); setMsg("Lock turned off."); onChange?.(null); };

  return (
    <div className={"stepcard" + (cfg ? " done" : "")} style={{ marginTop: 22 }}>
      <span className="stepnum">{cfg ? "✓" : "–"}</span>
      {collapsible && <span className="stepcard-chev" data-open={isOpen ? 1 : 0} onClick={onToggle} aria-hidden="true">›</span>}
      <div className={"steplead" + (collapsible ? " stepcard-head" : "")} onClick={onToggle}>{cfg ? "On" : "Off"}</div>
      <div className={"eyebrow" + (collapsible ? " stepcard-head" : "")} style={{ marginBottom: isOpen ? 10 : 0 }} onClick={onToggle}>Lock the app</div>
      {isOpen && (
      <>
      <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 14 }}>
        Ask for a PIN before the app opens. Worth having if you use participant details on a phone
        that gets left on a bench.
      </div>

      <div style={{ fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.65, marginBottom: 16,
                    background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 9, padding: "10px 12px" }}>
        This keeps casual eyes out. It doesn't encrypt what's stored on the device, so keep your
        phone's own screen lock on as well. Your backup file is the thing that's properly encrypted.
      </div>

      {mode === "set" ? (
        <>
          <label className="f"><span>How many digits</span>
            <select value={len} onChange={(e) => { setLen(Number(e.target.value)); setPin(""); setPin2(""); }}>
              <option value={4}>4 digits</option>
              <option value={6}>6 digits</option>
            </select>
          </label>
          <div className="two">
            <label className="f"><span>PIN</span>
              <input type="password" inputMode="numeric" maxLength={len} value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            </label>
            <label className="f"><span>Again</span>
              <input type="password" inputMode="numeric" maxLength={len} value={pin2}
                onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} />
            </label>
          </div>
          <div className="callout" style={{ borderColor: "var(--req)", marginBottom: 14 }}>
            <b>Nobody can reset this for you.</b> There's no account behind it, so forgetting the PIN
            means clearing the app and restoring from a backup. Back up first.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={save} disabled={busy || !pin || !pin2}>Set PIN</button>
            <button className="btn ghost" onClick={() => { setMode(null); setPin(""); setPin2(""); setErr(""); }}>Cancel</button>
          </div>
        </>
      ) : !cfg ? (
        <button className="btn" onClick={() => setMode("set")}>Set a PIN</button>
      ) : (
        <>
          <div style={{ fontSize: 12.5, color: "var(--good)", marginBottom: 14 }}>
            On, {cfg.len} digits{cfg.bioId ? " with biometric unlock" : ""}.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn ghost tiny" onClick={() => setMode("set")}>Change PIN</button>
            {bioOk && !cfg.bioId && <button className="btn ghost tiny" onClick={addBio} disabled={busy}>
              Add fingerprint or face
            </button>}
            {cfg.bioId && <button className="btn ghost tiny" onClick={removeBio}>Remove biometric</button>}
            <button className="btn ghost tiny" style={{ color: "var(--warn)" }} onClick={turnOff}>Turn off</button>
          </div>
          {!bioOk && !cfg.bioId && (
            <div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 12, lineHeight: 1.6 }}>
              This device or browser doesn't offer fingerprint or face unlock to web apps.
            </div>
          )}
        </>
      )}

      {msg && <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--good)" }}>{msg}</div>}
      {err && <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--warn)" }}>{err}</div>}
      </>
      )}
    </div>
  );
}


const GOOGLE_DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const GOOGLE_DRIVE_AUTH_KEY = "sf_google_drive_auth_v1";
const GOOGLE_DRIVE_FOLDER_KEY = "sf_google_drive_folder_v1";
const AUTO_BACKUP_DELAY_MS = 5 * 60 * 1000;
let autoBackupTimer = null;
let googleBackupInFlight = null;
let googleTokenClient = null;
let googleClientIdCache = null;

function readGoogleDriveAuth() { try { return JSON.parse(localStorage.getItem(GOOGLE_DRIVE_AUTH_KEY) || "null"); } catch (_) { return null; } }
function googleDriveConnected() { return !!readGoogleDriveAuth(); }
function clearGoogleDriveAuth() { try { localStorage.removeItem(GOOGLE_DRIVE_AUTH_KEY); localStorage.removeItem(GOOGLE_DRIVE_FOLDER_KEY); } catch (_) {} }
async function disconnectGoogleDrive() {
  const auth = readGoogleDriveAuth();
  if (auth?.accessToken && window.google?.accounts?.oauth2?.revoke) {
    await new Promise((resolve) => { try { google.accounts.oauth2.revoke(auth.accessToken, () => resolve()); } catch (_) { resolve(); } });
  }
  clearGoogleDriveAuth();
}
async function changeGoogleDriveAccount() {
  await disconnectGoogleDrive();
  return requestGoogleDriveToken("consent select_account");
}
async function googleClientId() {
  if (googleClientIdCache) return googleClientIdCache;
  const r = await fetch("/.netlify/functions/google-drive-config", { cache: "no-store" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.clientId) throw new Error("google-drive-not-configured");
  googleClientIdCache = d.clientId; return d.clientId;
}
async function waitForGoogleIdentity() {
  for (let i=0;i<40;i++) { if (window.google?.accounts?.oauth2) return; await new Promise(r=>setTimeout(r,100)); }
  throw new Error("google-identity-unavailable");
}
let googleDriveInteractive = false;
// Warm up so a later tap can open Google's sign-in straight away. Browsers
// block the sign-in popup unless it opens directly from the tap.
function prefetchGoogleDrive() { googleClientId().catch(() => {}); }
function googleDriveTokenExpired() { const a = readGoogleDriveAuth(); return !!a && !(Number(a.expiresAt) > Date.now()); }
async function requestGoogleDriveToken(prompt="consent") {
  if (!(googleClientIdCache && window.google?.accounts?.oauth2)) {
    await waitForGoogleIdentity();
    await googleClientId();
  }
  const clientId = googleClientIdCache;
  return await new Promise((resolve,reject) => {
    googleTokenClient = google.accounts.oauth2.initTokenClient({ client_id: clientId, scope: GOOGLE_DRIVE_SCOPE,
      error_callback: (err) => reject(new Error(err?.type || "google-auth-failed")),
      callback: (resp) => {
        if (!resp || resp.error || !resp.access_token) return reject(new Error(resp?.error || "google-auth-failed"));
        const expiresAt = Date.now() + Math.max(60, Number(resp.expires_in || 3600) - 60) * 1000;
        const auth = { accessToken: resp.access_token, expiresAt, connectedAt: new Date().toISOString() };
        localStorage.setItem(GOOGLE_DRIVE_AUTH_KEY, JSON.stringify(auth)); resolve(auth.accessToken);
      }
    });
    googleTokenClient.requestAccessToken({ prompt });
  });
}
async function validGoogleDriveToken(interactive=false) {
  const a = readGoogleDriveAuth();
  if (a?.accessToken && Number(a.expiresAt) > Date.now()) return a.accessToken;
  if (!a && !interactive) throw new Error("google-drive-not-connected");
  // Automatic backups can't open Google's sign-in, so they stop here and
  // the next manual Back up now signs in again.
  if (!interactive && !googleDriveInteractive) throw new Error("google-auth-expired");
  return requestGoogleDriveToken(a ? "" : "consent");
}
async function driveFetch(url, opts={}) {
  let token = await validGoogleDriveToken(false);
  const run = (t) => fetch(url, { ...opts, headers: { ...(opts.headers||{}), Authorization: `Bearer ${t}` } });
  let r = await run(token);
  if (r.status === 401) { const a=readGoogleDriveAuth(); if(a){a.expiresAt=0;localStorage.setItem(GOOGLE_DRIVE_AUTH_KEY,JSON.stringify(a));} token = await validGoogleDriveToken(false); r = await run(token); }
  if (r.status === 401) throw new Error("google-auth-expired");
  return r;
}
async function ensureSupportFlowDriveFolder() {
  let id = null; try { id = localStorage.getItem(GOOGLE_DRIVE_FOLDER_KEY); } catch (_) {}
  if (id) return id;
  const q = encodeURIComponent("name='SupportFlow Backups' and mimeType='application/vnd.google-apps.folder' and trashed=false");
  const r = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&spaces=drive`);
  if (!r.ok) throw new Error("drive-folder-list-failed");
  const d = await r.json(); id = d.files?.[0]?.id;
  if (!id) {
    const cr = await driveFetch("https://www.googleapis.com/drive/v3/files?fields=id", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({name:"SupportFlow Backups",mimeType:"application/vnd.google-apps.folder"}) });
    if (!cr.ok) throw new Error("drive-folder-create-failed"); id = (await cr.json()).id;
  }
  localStorage.setItem(GOOGLE_DRIVE_FOLDER_KEY,id); return id;
}
// Newest encrypted backups in the SupportFlow Backups folder, for Restore from Drive.
async function listDriveBackups() {
  if (backupProvider() === "onedrive") return listOneDriveBackups();
  try {
    const folderId = await ensureSupportFlowDriveFolder();
    const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
    const r = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=10&fields=files(id,name,createdTime)&spaces=drive`);
    if (!r.ok) return [];
    const d = await r.json();
    return d.files || [];
  } catch (_) { return []; }
}
async function fetchDriveFile(fileId) {
  if (backupProvider() === "onedrive") return fetchOneDriveFile(fileId);
  const r = await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`);
  if (!r.ok) throw new Error("drive-download-failed");
  return r.text();
}
// "supportflow-backup-2026-11-02T10-15-30-123Z.json" -> "2 Nov 2026, 8:45 pm" (local time)
function driveBackupLabel(f) {
  const m = /(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})(?:-(\d+))?Z/.exec(f.name || "");
  const d = m ? new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4]}Z`) : new Date(f.createdTime);
  if (isNaN(d.getTime())) return f.name || "Backup";
  return d.toLocaleString("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}
async function uploadEncryptedBackupToDrive(encrypted) {
  if (backupProvider() === "onedrive") return uploadEncryptedBackupToOneDrive(encrypted);
  const folderId = await ensureSupportFlowDriveFolder();
  const stamp = new Date().toISOString().replace(/[:.]/g,"-");
  const boundary = "sf_" + crypto.getRandomValues(new Uint32Array(2)).join("");
  const meta = JSON.stringify({ name:`supportflow-backup-${stamp}.json`, parents:[folderId], description:"Encrypted SupportFlow™ backup" });
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${encrypted}\r\n--${boundary}--`;
  let r = await driveFetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime", { method:"POST", headers:{"Content-Type":`multipart/related; boundary=${boundary}`}, body });
  if (r.status === 404 || r.status === 403) {
    // The saved folder was deleted, or belongs to a different Google account.
    try { localStorage.removeItem(GOOGLE_DRIVE_FOLDER_KEY); } catch (_) {}
    const fresh = await ensureSupportFlowDriveFolder();
    const meta2 = JSON.stringify({ name:`supportflow-backup-${stamp}.json`, parents:[fresh], description:"Encrypted SupportFlow™ backup" });
    const body2 = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta2}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${encrypted}\r\n--${boundary}--`;
    r = await driveFetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime", { method:"POST", headers:{"Content-Type":`multipart/related; boundary=${boundary}`}, body: body2 });
    if (r.ok) { await pruneDriveBackups(fresh); return await r.json(); }
  }
  if (!r.ok) throw new Error("drive-upload-failed-" + r.status);
  await pruneDriveBackups(folderId); return await r.json();
}
async function pruneDriveBackups(folderId) {
  const q=encodeURIComponent(`'${folderId}' in parents and trashed=false`);
  const r=await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=100&fields=files(id,name,createdTime)`);
  if(!r.ok)return; const d=await r.json(); const old=(d.files||[]).filter(f=>f.name?.startsWith("supportflow-backup-")).slice(7);
  for(const f of old) await driveFetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(f.id)}`,{method:"DELETE"}).catch(()=>{});
}
async function runSingleGoogleDriveBackup(data) {
  if (googleBackupInFlight) return googleBackupInFlight;
  googleBackupInFlight = (async () => {
    const encrypted = await encryptBackupWithMaster(backupPayload(data));
    return uploadEncryptedBackupToDrive(encrypted);
  })();
  try { return await googleBackupInFlight; }
  finally { googleBackupInFlight = null; }
}
async function performGoogleAutoBackup(data, saveFn=null) {
  if (!hasBackupMasterKey() || !cloudBackupConnected() || !navigator.onLine) return false;
  await runSingleGoogleDriveBackup(data);
  const profile={...data.profile,backedUp:today(),backedUpCount:countRecords(data),backupHow:cloudBackupLabel(),remindedOn:today(),backupPending:false,lastBackupAt:new Date().toISOString()};
  if(saveFn) await saveFn({...data,profile}, true); else { try { const next={...data,profile}; await storage.set("ndis:data",JSON.stringify(next)); } catch(_){} }
  return true;
}
function scheduleGoogleAutoBackup(data) {
  if (!hasBackupMasterKey() || !cloudBackupConnected()) return;
  clearTimeout(autoBackupTimer);
  try { localStorage.setItem("sf_backup_pending_v1","1"); } catch(_){}
  autoBackupTimer=setTimeout(async()=>{ try { await performGoogleAutoBackup(data); localStorage.removeItem("sf_backup_pending_v1"); } catch(e) { console.warn("Automatic backup pending",e); } },AUTO_BACKUP_DELAY_MS);
}

/* ---------------- OneDrive backup (Microsoft Graph, app folder only) ---------------- */
const OD_AUTH_KEY = "sf_onedrive_auth_v1";
const BACKUP_PROVIDER_KEY = "sf_backup_provider_v1";
const OD_SCOPE = "Files.ReadWrite.AppFolder offline_access";
const OD_AUTHORITY = "https://login.microsoftonline.com/common/oauth2/v2.0";
const OD_GRAPH = "https://graph.microsoft.com/v1.0";
let oneDriveClientIdCache = null;
function readOneDriveAuth() { try { return JSON.parse(localStorage.getItem(OD_AUTH_KEY) || "null"); } catch (_) { return null; } }
function oneDriveConnected() { return !!readOneDriveAuth(); }
function setPref(v) { try { localStorage.setItem(BACKUP_PROVIDER_KEY, v); } catch (_) {} }
function backupProvider() {
  let pref = null; try { pref = localStorage.getItem(BACKUP_PROVIDER_KEY); } catch (_) {}
  if (pref === "onedrive" && oneDriveConnected()) return "onedrive";
  if (pref === "google" && googleDriveConnected()) return "google";
  if (googleDriveConnected()) return "google";
  if (oneDriveConnected()) return "onedrive";
  return null;
}
function cloudBackupConnected() { return googleDriveConnected() || oneDriveConnected(); }
function cloudBackupLabel() { return backupProvider() === "onedrive" ? "OneDrive" : "Google Drive"; }
function disconnectOneDrive() {
  try { localStorage.removeItem(OD_AUTH_KEY); if (localStorage.getItem(BACKUP_PROVIDER_KEY) === "onedrive") localStorage.removeItem(BACKUP_PROVIDER_KEY); } catch (_) {}
}
async function oneDriveClientId() {
  if (oneDriveClientIdCache) return oneDriveClientIdCache;
  const r = await fetch("/.netlify/functions/onedrive-config", { cache: "no-store" });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.clientId) throw new Error("onedrive-not-configured");
  oneDriveClientIdCache = d.clientId; return d.clientId;
}
const b64url = (buf) => bytesToB64(buf).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function oneDriveTokenRequest(params) {
  const r = await fetch(OD_AUTHORITY + "/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(params) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error("onedrive-token-failed");
  const auth = { accessToken: d.access_token, refreshToken: d.refresh_token || (readOneDriveAuth() || {}).refreshToken, expiresAt: Date.now() + (d.expires_in || 3600) * 1000 };
  localStorage.setItem(OD_AUTH_KEY, JSON.stringify(auth));
  return auth;
}
async function connectOneDrive() {
  const clientId = await oneDriveClientId();
  const redirect = location.origin + "/onedrive-callback.html";
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
  const url = OD_AUTHORITY + "/authorize?" + new URLSearchParams({ client_id: clientId, response_type: "code", redirect_uri: redirect, response_mode: "query", scope: OD_SCOPE, state, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account" });
  const w = window.open(url, "sf_onedrive", "width=520,height=680");
  if (!w) throw new Error("onedrive-popup-blocked");
  const code = await new Promise((resolve, reject) => {
    const done = (fn, v) => { window.removeEventListener("message", on); clearInterval(timer); fn(v); };
    const on = (ev) => {
      if (ev.origin !== location.origin || !ev.data || !ev.data.sfOneDrive) return;
      if (ev.data.state !== state || ev.data.error || !ev.data.code) return done(reject, new Error("onedrive-auth-failed"));
      done(resolve, ev.data.code);
    };
    window.addEventListener("message", on);
    const timer = setInterval(() => { if (w.closed) done(reject, new Error("onedrive-auth-cancelled")); }, 600);
  });
  await oneDriveTokenRequest({ client_id: clientId, grant_type: "authorization_code", code, redirect_uri: redirect, code_verifier: verifier, scope: OD_SCOPE });
  setPref("onedrive");
}
async function validOneDriveToken() {
  const a = readOneDriveAuth();
  if (!a) throw new Error("onedrive-not-connected");
  if (a.expiresAt > Date.now() + 60000) return a.accessToken;
  if (!a.refreshToken) throw new Error("onedrive-reconnect");
  try {
    const clientId = await oneDriveClientId();
    return (await oneDriveTokenRequest({ client_id: clientId, grant_type: "refresh_token", refresh_token: a.refreshToken, scope: OD_SCOPE })).accessToken;
  } catch (_) { throw new Error("onedrive-reconnect"); }
}
async function oneDriveFetch(path, opts = {}) {
  const token = await validOneDriveToken();
  return fetch(OD_GRAPH + path, { ...opts, headers: { ...(opts.headers || {}), Authorization: "Bearer " + token } });
}
async function uploadEncryptedBackupToOneDrive(encrypted) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const name = `supportflow-backup-${stamp}.json`;
  const r = await oneDriveFetch(`/me/drive/special/approot:/${name}:/content`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: encrypted });
  if (!r.ok) throw new Error("onedrive-upload-failed");
  const item = await r.json();
  pruneOneDriveBackups().catch(() => {});
  return { id: item.id, name: item.name, createdTime: item.createdDateTime };
}
async function listOneDriveBackupsRaw(top) {
  const r = await oneDriveFetch(`/me/drive/special/approot/children?$orderby=lastModifiedDateTime desc&$top=${top}&$select=id,name,createdDateTime`);
  if (!r.ok) return [];
  const d = await r.json();
  return (d.value || []).filter((f) => (f.name || "").startsWith("supportflow-backup-")).map((f) => ({ id: f.id, name: f.name, createdTime: f.createdDateTime }));
}
async function listOneDriveBackups() { try { return (await listOneDriveBackupsRaw(30)).slice(0, 10); } catch (_) { return []; } }
async function pruneOneDriveBackups() {
  const old = (await listOneDriveBackupsRaw(100)).slice(7);
  for (const f of old) await oneDriveFetch(`/me/drive/items/${encodeURIComponent(f.id)}`, { method: "DELETE" }).catch(() => {});
}
async function fetchOneDriveFile(id) {
  const r = await oneDriveFetch(`/me/drive/items/${encodeURIComponent(id)}/content`);
  if (!r.ok) throw new Error("onedrive-download-failed");
  return r.text();
}

function GoogleDriveSetup({ onConnected }) {
  const fm = React.useContext(FreemiumContext);
  const [busy,setBusy]=useState(""), [msg,setMsg]=useState(""), [err,setErr]=useState("");
  const [odReady,setOdReady]=useState(false);
  const connected=cloudBackupConnected();
  useEffect(()=>{ let gone=false; oneDriveClientId().then(()=>{ if(!gone) setOdReady(true); }).catch(()=>{}); return()=>{gone=true;}; },[]);
  const connectGoogle=async()=>{ if (fm && fm.full === false) { fm.ask("encryptedBackups"); return; } setBusy("google");setErr("");setMsg("");try{await requestGoogleDriveToken("consent");setPref("google");setMsg("Google Drive connected ✓");onConnected&&onConnected();}catch(e){setErr(e.message==="google-drive-not-configured"?"Google Drive is not configured for this SupportFlow deployment yet.":"Couldn't connect Google Drive. Try again.");}finally{setBusy("");}};
  const connectOd=async()=>{ if (fm && fm.full === false) { fm.ask("encryptedBackups"); return; } setBusy("onedrive");setErr("");setMsg("");try{await connectOneDrive();setMsg("OneDrive connected ✓");onConnected&&onConnected();}catch(e){setErr(e.message==="onedrive-popup-blocked"?"Your browser blocked the sign-in window. Allow pop-ups for SupportFlow and try again.":"Couldn't connect OneDrive. Try again.");}finally{setBusy("");}};
  return <div style={{background:"var(--bg)",border:"1px solid var(--line)",borderRadius:10,padding:"15px 16px",marginBottom:12}}>
    <div className="eyebrow" style={{marginBottom:8}}>Backup location</div>
    <div style={{fontSize:12.5,color:"var(--tx-2)",lineHeight:1.6,marginBottom:12}}>Choose where your encrypted backups are kept. SupportFlow only uploads encrypted backup files that it creates. It does not get broad access to your cloud storage.</div>
    {connected?<div style={{color:"var(--good)",fontSize:12.5,fontWeight:600}}>{cloudBackupLabel()} connected ✓</div>:<div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
      <button className="btn" onClick={connectGoogle} disabled={!!busy}>{busy==="google"?"Connecting…":"Connect Google Drive"}</button>
      {odReady&&<button className="btn" onClick={connectOd} disabled={!!busy}>{busy==="onedrive"?"Connecting…":"Connect OneDrive"}</button>}
    </div>}
    {msg&&<div style={{fontSize:12,color:"var(--good)",marginTop:8}}>{msg}</div>}{err&&<div style={{fontSize:12,color:"var(--warn)",marginTop:8}}>{err}</div>}
  </div>;
}

const BACKUP_KEY_STORAGE = "sf_backup_master_v1";
function hasBackupMasterKey() { try { return !!localStorage.getItem(BACKUP_KEY_STORAGE); } catch (_) { return false; } }
function getBackupMaster() { try { return JSON.parse(localStorage.getItem(BACKUP_KEY_STORAGE) || "null"); } catch (_) { return null; } }
function clearBackupMaster() { try { localStorage.removeItem(BACKUP_KEY_STORAGE); } catch (_) {} }
async function setBackupMaster(passphrase) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name:"PBKDF2", salt, iterations:PBKDF2_ITERATIONS, hash:"SHA-256" }, material, 256);
  const b64 = (buf) => bytesToB64(buf);
  const code = makeRecoveryCode();
  const recovery = await wrapMasterWithRecovery(b64(bits), code);
  localStorage.setItem(BACKUP_KEY_STORAGE, JSON.stringify({ salt:b64(salt), key:b64(bits), iterations:PBKDF2_ITERATIONS, recovery, recoveryAck:false }));
  return code;   // shown once; never stored
}
// For a password that was set before recovery codes existed: wrap the stored key now.
async function createRecoveryForExistingMaster() {
  const m = getBackupMaster(); if (!m) throw new Error("backup-password-not-set");
  const code = makeRecoveryCode();
  m.recovery = await wrapMasterWithRecovery(m.key, code); m.recoveryAck = false;
  localStorage.setItem(BACKUP_KEY_STORAGE, JSON.stringify(m));
  return code;
}
function backupRecoveryState() { const m = getBackupMaster(); return !m ? "none" : !m.recovery ? "missing" : m.recoveryAck ? "ok" : "unconfirmed"; }
function ackBackupRecovery() { const m = getBackupMaster(); if (!m) return; m.recoveryAck = true; try { localStorage.setItem(BACKUP_KEY_STORAGE, JSON.stringify(m)); } catch (_) {} }
function RecoveryCodeCard({ code, onDone }) {
  const [saved, setSaved] = useState(false); const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (_) {} };
  const download = () => {
    const blob = new Blob(["SupportFlow backup recovery code\n\n" + code + "\n\nKeep this somewhere safe, away from the device and away from where your backups are stored. It opens backups made after this code was created if you forget your backup password. SupportFlow cannot recreate it.\n"], { type: "text/plain" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "supportflow-recovery-code.txt"; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "15px 16px" }}>
    <div className="eyebrow" style={{ marginBottom: 10 }}>Your recovery code</div>
    <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 12 }}>If you ever forget your backup password, this code opens your backups instead. It is shown once and SupportFlow does not keep a copy.</div>
    <div className="num" style={{ fontFamily: "ui-monospace,Menlo,Consolas,monospace", fontSize: 17, letterSpacing: ".04em", textAlign: "center", padding: "14px 10px", border: "1px dashed var(--brass)", borderRadius: 9, marginBottom: 12, wordBreak: "break-all", userSelect: "all" }}>{code}</div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
      <button className="btn ghost" type="button" onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button>
      <button className="btn ghost" type="button" onClick={download}>Save as file</button>
    </div>
    <div style={{ border: "1px solid var(--req)", background: "var(--req-soft)", borderRadius: 9, padding: "11px 13px", marginBottom: 14, fontSize: 12, lineHeight: 1.6 }}>Keep it in a password manager or written down, <b>away from this device and away from where your backups are stored</b>. Anyone with the code and a backup file can open it.</div>
    <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13, lineHeight: 1.5, marginBottom: 14 }}>
      <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} style={{ width: "auto", flex: "0 0 auto", margin: "3px 0 0" }} />
      <span>I've saved my recovery code somewhere safe</span>
    </label>
    <button className="btn" disabled={!saved} onClick={() => { ackBackupRecovery(); onDone && onDone(); }}>Continue</button>
  </div>;
}
async function encryptBackupWithMaster(text) {
  const master = getBackupMaster();
  if (!master) throw new Error("backup-password-not-set");
  const b64d = (x) => Uint8Array.from(atob(x), c => c.charCodeAt(0));
  const b64 = (buf) => bytesToB64(buf);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey("raw", b64d(master.key), {name:"AES-GCM"}, false, ["encrypt"]);
  const cipher = await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, new TextEncoder().encode(text));
  return JSON.stringify({ encrypted:true, format:BACKUP_FORMAT, kdf:"PBKDF2-SHA256", iterations:master.iterations, salt:master.salt, iv:b64(iv), data:b64(cipher), ...(master.recovery ? { recovery: master.recovery } : {}) });
}
function BackupPasswordSetup({ data, save, onReady }) {
  const [pass,setPass]=useState(""); const [pass2,setPass2]=useState(""); const [show,setShow]=useState(false); const [busy,setBusy]=useState(false); const [err,setErr]=useState("");
  const [recCode,setRecCode]=useState(""); const [, bump]=useState(0);
  const weak=weakPassphrase(pass);
  if (recCode) return <RecoveryCodeCard code={recCode} onDone={()=>{setRecCode(""); onReady&&onReady(); bump(n=>n+1);}} />;
  if (hasBackupMasterKey() && backupRecoveryState()!=="ok") return <div className="callout"><b>{backupRecoveryState()==="missing"?"One more step: recovery code":"Save your recovery code"}</b><div style={{marginTop:6,fontSize:12.5,lineHeight:1.6}}>A recovery code lets you open your backups if you ever forget your backup password.</div><button className="btn" style={{marginTop:10}} onClick={async()=>{try{setRecCode(await createRecoveryForExistingMaster());}catch(e){setErr("Couldn't create a recovery code.");}}}>{backupRecoveryState()==="missing"?"Create recovery code":"Show a new recovery code"}</button>{err&&<div style={{fontSize:12,color:"var(--warn)",marginTop:8}}>{err}</div>}</div>;
  if (hasBackupMasterKey()) return <div className="callout"><b>Backup password set ✓</b><div style={{marginTop:6,fontSize:12.5}}>This password will protect all new backups until you change it in Settings → Backup.</div></div>;
  const create=async()=>{ if(weak||!pass||pass!==pass2)return; setBusy(true);setErr(""); try{const code=await setBackupMaster(pass); save({...data,profile:{...data.profile,backupPasswordSet:true,backupEvery:"daily"}}); setPass("");setPass2("");setRecCode(code);}catch(e){setErr("Couldn't set the backup password on this device.");}finally{setBusy(false);} };
  return <div style={{background:"var(--bg)",border:"1px solid var(--line)",borderRadius:10,padding:"15px 16px"}}>
    <div className="eyebrow" style={{marginBottom:10}}>Create your backup password</div>
    <label className="f"><span>Backup password</span><input type={show?"text":"password"} value={pass} onChange={e=>setPass(e.target.value)} placeholder="A few random words work well" /></label>
    {weak&&pass&&<div style={{fontSize:11.5,color:"var(--warn)",marginTop:-10,marginBottom:14}}>{weak}</div>}
    <label className="f"><span>Confirm backup password</span><input type={show?"text":"password"} value={pass2} onChange={e=>setPass2(e.target.value)} /></label>
    <div style={{border:"1px solid var(--req)",background:"var(--req-soft)",borderRadius:9,padding:"12px 13px",marginBottom:14,fontSize:12,lineHeight:1.6}}><b>SupportFlow cannot recover this password.</b> Keep it in a password manager or somewhere safe away from this device. You will need it to restore a backup on another device.</div>
    {err&&<div style={{fontSize:12,color:"var(--warn)",marginBottom:10}}>{err}</div>}
    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button className="btn" onClick={create} disabled={busy||!!weak||!pass||pass!==pass2}>{busy?"Securing…":"Set backup password"}</button><button className="btn ghost" type="button" onClick={()=>setShow(!show)}>{show?"Hide":"Show"}</button></div>
  </div>;
}

function BackupPanel({ data, save, open, onToggle }) {
  const fm = React.useContext(FreemiumContext);
  // Same pattern as LockPanel: no onToggle means "always fully shown,
  // not collapsible" -- that's how Onboarding uses this, right after the
  // PIN gate, before Settings' collapsible version exists at all.
  const collapsible = typeof onToggle === "function";
  const isOpen = collapsible ? open : true;
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [pending, setPending] = useState(null);     // decrypted file awaiting confirmation
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(null);            // "setpass" | "unlock" | null
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [unlockPass, setUnlockPass] = useState("");
  const [unlockFile, setUnlockFile] = useState(null);
  const [recCode, setRecCode] = useState("");
  const [, bumpRec] = useState(0);
  const [showPass, setShowPass] = useState(false);
  const [driveConnected, setDriveConnected] = useState(() => cloudBackupConnected());
  const [backupFailed, setBackupFailed] = useState(false);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveFiles, setDriveFiles] = useState(null);
  const [driveFileBusy, setDriveFileBusy] = useState(false);
  const [showDrivePicker, setShowDrivePicker] = useState(false);
  const [driveFetchingId, setDriveFetchingId] = useState(null);
  const openDrivePicker = async () => {
    setErr(""); setMsg(""); setDriveFileBusy(true);
    const files = await listDriveBackups();
    setDriveFiles(files); setShowDrivePicker(true); setDriveFileBusy(false);
  };
  const useDriveFile = async (f) => {
    setErr(""); setDriveFetchingId(f.id);
    try {
      const text = await fetchDriveFile(f.id);
      setUnlockFile(text); setUnlockPass(""); setMode("unlock"); setShowDrivePicker(false);
    } catch (_) {
      setErr("Couldn't download that backup from " + cloudBackupLabel() + ". Check your connection and try again.");
    } finally { setDriveFetchingId(null); }
  };
  const backupLockRef = useRef(false);
  useEffect(() => { if (googleDriveConnected()) prefetchGoogleDrive(); }, []);
  const fileRef = useRef(null);

  const total = countRecords(data);
  const weak = mode === "setpass" ? weakPassphrase(pass) : null;

  const stampSaved = (how) => save({ ...data, profile: { ...data.profile,
    backedUp: today(), backedUpCount: countRecords(data), backupHow: how, remindedOn: today(), lastBackupAt: new Date().toISOString() } });

  // ---- creating a backup: always encrypted with the saved backup master key ----
  const startBackup = async () => {
    if (fm && fm.full === false) { fm.ask("encryptedBackups"); return; }
    if (backupLockRef.current) return;
    setErr(""); setMsg(""); setBackupFailed(false);
    if (!hasBackupMasterKey()) { setMode("setpass"); return; }
    backupLockRef.current = true;
    setBusy(true);
    googleDriveInteractive = true;
    try {
      // Sign back in to Google first, straight from the tap, if the hour-long
      // Google access has run out. Otherwise the browser blocks the popup.
      if (backupProvider() !== "onedrive" && googleDriveTokenExpired()) await requestGoogleDriveToken("");
      await runSingleGoogleDriveBackup(data);
      stampSaved(cloudBackupLabel()); setBackupFailed(false); setMsg("Encrypted backup saved to " + cloudBackupLabel() + ".");
    } catch (e) {
      console.error("Backup failed", e);
      const m = String(e?.message || "");
      setBackupFailed(true);
      setErr(/popup_failed_to_open/.test(m) ? "Your browser blocked Google's sign-in window. Allow pop-ups for supportflow.work, then tap Back up now again."
        : /popup_closed|access_denied|google-auth/.test(m) ? "Google needs you to sign in again. Tap Back up now and choose your Google account when asked."
        : /google-drive-not-connected/.test(m) ? "Google Drive isn't connected on this device. Connect it below, then try again."
        : !navigator.onLine ? "You're offline. Connect to the internet and tap Back up now again."
        : /drive-upload-failed-403/.test(m) ? "Google Drive refused the backup. Your Drive may be full, or access was removed. Check your Google storage, or use Change account and try again."
        : "Backup couldn't be completed. Tap Back up now to try again. (Code: " + (m || "unknown").slice(0, 60) + ")");
    } finally { googleDriveInteractive = false; backupLockRef.current = false; setBusy(false); }
  };

  const runBackup = async (via) => {
    if (weak) return;
    if (pass !== pass2) { setErr("Those two don't match."); return; }
    setBusy(true); setErr("");
    try {
      const newCode = await setBackupMaster(pass);
      setRecCode(newCode);
      const encrypted = await encryptBackupWithMaster(backupPayload(data));
      const how = via === "share" ? await shareBackup(encrypted, true) : (downloadBackup(encrypted, true), "downloaded");
      if (how !== "cancelled") {
        stampSaved(how);
        setMsg(how === "shared" ? "Backup shared, encrypted, so it's safe wherever it lands."
          : "Backup downloaded, encrypted, so it's safe wherever you save it.");
      }
    } catch (e) { setErr("Couldn't create the backup file."); }
    finally { setBusy(false); setMode(null); setPass(""); setPass2(""); }
  };

  // ---- restoring: pick a file, then unlock it ----
  const pick = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setErr(""); setMsg("");
    const r = new FileReader();
    r.onload = () => { setUnlockFile(String(r.result)); setUnlockPass(""); setMode("unlock"); };
    r.onerror = () => setErr("Couldn't read that file.");
    r.readAsText(file);
  };

  const unlock = async () => {
    setBusy(true); setErr("");
    try {
      const plain = await decryptBackup(unlockFile, unlockPass);
      setPending(parseBackup(plain));
      setMode(null); setUnlockFile(null); setUnlockPass("");
    } catch (e) {
      setErr(e.message === "wrong-passphrase"
        ? "That doesn't open this file. Check your backup password or recovery code and try again."
        : e.message === "wrong-passphrase-norec"
        ? "That passphrase doesn't open this file. This backup was made before recovery codes existed, so only its original backup password will open it."
        : (e.message || "Couldn't read that file."));
    } finally { setBusy(false); }
  };

  const restore = async () => {
    const restored = {
      ...BLANK,
      ...pending.data,
      profile: { ...BLANK.profile, ...(pending.data?.profile || {}) }
    };
    await save(restored, true);
    if (pending.security && Object.prototype.hasOwnProperty.call(pending.security, "lock")) {
      const l = pending.security.lock;
      if (l && l.hash && l.salt) {
        writeLock({ ...l, credentialId: null, biometric: false });
        try { localStorage.removeItem(LOCK_HIDDEN_AT_KEY); } catch (_) {}
      } else if (l === null) {
        writeLock(null);
      }
    }
    setPending(null);
    setMsg(pending.security?.lock
      ? "Full restore complete — business, bank details, records and PIN restored. Re-enable biometrics on this device if wanted."
      : "Restore complete. This older backup did not contain PIN security data, so set a new PIN if required.");
  };
  const c = pending && pending.data;

  return (
    <div className={"stepcard" + (data.profile.backedUp ? " done" : "")} style={{ marginTop: 22 }}>
      <span className="stepnum">{data.profile.backedUp ? "✓" : "!"}</span>
      {collapsible && <span className="stepcard-chev" data-open={isOpen ? 1 : 0} onClick={onToggle} aria-hidden="true">›</span>}
      <div className={"steplead" + (collapsible ? " stepcard-head" : "")} onClick={onToggle}>{data.profile.backedUp ? "Backed up" : "Never backed up"}</div>
      <div className={"eyebrow" + (collapsible ? " stepcard-head" : "")} style={{ marginBottom: isOpen ? 10 : 0 }} onClick={onToggle}>Backup</div>
      {isOpen && (
      <>
      <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 16 }}>
        {data.profile.backedUp && driveConnected && hasBackupMasterKey() ? (
          <>
            <div style={{ fontWeight: 700, color: "var(--good)", marginBottom: 6 }}>Your data is protected</div>
            SupportFlow keeps your records on this device and automatically backs them up securely to your connected {cloudBackupLabel()}.
            <div style={{ marginTop: 8 }}>Your backups are <b>encrypted before they leave your device</b> and can only be restored using your backup password.</div>
          </>
        ) : (
          <>
            <div style={{ fontWeight: 700, color: "var(--warn)", marginBottom: 6 }}>Backup not set up</div>
            SupportFlow keeps your records on this device only. Set up encrypted backup to protect your data.
            <div style={{ marginTop: 8 }}>
              {!hasBackupMasterKey() && <div>⚠ <b>Backup password</b> — not set. Required before you can back up.</div>}
              {!driveConnected && <div>⚠ <b>Cloud backup</b> — not connected.</div>}
              {!data.profile.backedUp && <div>⚠ <b>Last backup</b> — never backed up.</div>}
            </div>
          </>
        )}
      </div>

      {recCode ? (
        <RecoveryCodeCard code={recCode} onDone={() => { setRecCode(""); bumpRec((n) => n + 1); }} />
      ) : pending ? (
        <div className="callout" style={{ borderColor: "var(--req)", marginBottom: 0 }}>
          <b>Ready to restore this backup?</b>
          <div style={{ marginTop: 9, fontSize: 12.5, lineHeight: 1.8 }}>
            Restoring will replace your current SupportFlow records with the records saved in this backup. Review the details below before continuing.<br />
            {pending.exported && <>Backup taken {fmtDate(pending.exported.slice(0, 10))}.<br /></>}
            Restoring {c.participants.length} participants, {c.managers.length} plan managers,{" "}
            {c.invoices.length} invoices, {c.expenses.length} expenses, {c.trips.length} trips,{" "}
            {c.notes.length} notes.
            {total > 0 && <><br /><span style={{ color: "var(--req)" }}>Your current {total} records will be overwritten.</span></>}
          </div>
          <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn tiny" onClick={restore}>Restore</button>
            <button className="btn ghost tiny" onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>

      ) : mode === "setpass" ? (
        <div style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "15px 16px" }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>Set your backup password</div>

          <button className="btn" type="button" style={{ marginBottom: 14 }}
            onClick={() => { const g = generatePassphrase(); setPass(g); setPass2(g); setShowPass(true); }}>
            Generate a strong one for me
          </button>

          <label className="f"><span>Passphrase</span>
            <div style={{ display: "flex", gap: 8 }}>
              <input style={{ flex: 1 }} type={showPass ? "text" : "password"} value={pass}
                onChange={(e) => setPass(e.target.value)} placeholder="A few random words work well" />
              <button className="btn ghost tiny" type="button" onClick={() => setShowPass(!showPass)}>{showPass ? "Hide" : "Show"}</button>
            </div>
          </label>
          {weak && <div style={{ fontSize: 11.5, color: "var(--warn)", marginTop: -10, marginBottom: 14 }}>{weak}</div>}

          <label className="f" style={{ marginBottom: 16 }}><span>Type it again</span>
            <input type={showPass ? "text" : "password"} value={pass2} onChange={(e) => setPass2(e.target.value)} />
          </label>

          {/* ---- layered warning #2: the moment it matters most, bold and red ---- */}
          <div style={{ border: "1px solid var(--req)", background: "var(--req-soft)", borderRadius: 9,
                        padding: "12px 13px", marginBottom: 16 }}>
            <div style={{ color: "var(--req)", fontWeight: 700, fontSize: 12.5, lineHeight: 1.6 }}>
              If you lose this passphrase and the recovery code you're about to get, your backups cannot be opened, not by us, not by anyone.
            </div>
            <div style={{ color: "var(--req)", fontSize: 11.5, lineHeight: 1.6, marginTop: 6, fontWeight: 600 }}>
              Don't reuse a password from somewhere else, and don't save it in a note on this phone.
            </div>
            <div style={{ fontSize: 11.5, color: "var(--tx-2)", lineHeight: 1.6, marginTop: 8 }}>
              Write it down somewhere separate from the device, or use a password manager. That's the
              trade for real security, nothing about this backup can be reset or unlocked without it.
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={() => runBackup("share")} disabled={busy || !!weak || !pass || pass !== pass2}>
              {busy ? "Encrypting…" : "Back up"}
            </button>
            <button className="btn ghost" onClick={() => runBackup("download")} disabled={busy || !!weak || !pass || pass !== pass2}>
              Download file
            </button>
            <button className="btn ghost" onClick={() => { setMode(null); setPass(""); setPass2(""); }}>Cancel</button>
          </div>
        </div>

      ) : mode === "unlock" ? (
        <div style={{ background: "var(--bg)", border: "1px solid var(--line)", borderRadius: 10, padding: "15px 16px" }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>Unlock this backup</div>
          <label className="f" style={{ marginBottom: 14 }}><span>Backup password or recovery code</span>
            <input type={showPass ? "text" : "password"} value={unlockPass} autoFocus
              onChange={(e) => setUnlockPass(e.target.value)} onKeyDown={(e) => e.key === "Enter" && unlock()} />
          </label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={unlock} disabled={busy || !unlockPass}>{busy ? "Checking…" : "Unlock"}</button>
            <button className="btn ghost" onClick={() => setShowPass(!showPass)}>{showPass ? "Hide" : "Show"}</button>
            <button className="btn ghost" onClick={() => { setMode(null); setUnlockFile(null); setUnlockPass(""); }}>Cancel</button>
          </div>
        </div>

      ) : (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn" onClick={startBackup} disabled={total === 0 || busy}>{busy ? "Backing up…" : "Back up now"}</button>
            <button className="btn ghost" onClick={() => fileRef.current && fileRef.current.click()}>Restore</button>
            {driveConnected && <button className="btn ghost" onClick={openDrivePicker} disabled={driveFileBusy}>{driveFileBusy ? "Loading..." : "Restore from Drive"}</button>}
          </div>
          {showDrivePicker && (
            <div style={{ marginTop: 12, background: "var(--bg-2)", border: "1px solid var(--line)", borderRadius: 12, padding: 12 }}>
              <div className="eyebrow" style={{ marginBottom: 8, color: "var(--brass)" }}>Backups in Google Drive</div>
              {driveFiles && driveFiles.length === 0 ? (
                <div style={{ fontSize: 12.5, color: "var(--tx-3)", padding: "6px 0" }}>No backups found in this Google Drive account.</div>
              ) : (driveFiles || []).map((f, i) => (
                <div key={f.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 0", borderTop: i ? "1px solid var(--line)" : "none" }}>
                  <div style={{ fontSize: 13, minWidth: 0 }}>
                    {driveBackupLabel(f)}{i === 0 && <span style={{ marginLeft: 8, fontSize: 10.5, fontWeight: 700, color: "var(--brass)" }}>LATEST</span>}
                  </div>
                  <button className="btn ghost tiny" style={{ flex: "0 0 auto", borderColor: "var(--brass)", color: "var(--brass-lift)" }} onClick={() => useDriveFile(f)} disabled={!!driveFetchingId}>
                    {driveFetchingId === f.id ? "Fetching..." : "Use this file"}
                  </button>
                </div>
              ))}
              <button className="btn ghost tiny" style={{ marginTop: 10 }} onClick={() => setShowDrivePicker(false)} disabled={!!driveFetchingId}>Cancel</button>
            </div>
          )}
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={pick} style={{ display: "none" }} />
          <div style={{marginTop:10,fontSize:11.5,color:"var(--tx-3)"}}>Backup password: {hasBackupMasterKey() ? "Set ✓" : "Not set — required for new encrypted backups"}</div>
          {hasBackupMasterKey() && <div style={{marginTop:4,fontSize:11.5,color:backupRecoveryState()==="ok"?"var(--tx-3)":"var(--warn)"}}>Recovery code: {backupRecoveryState()==="ok" ? "Saved ✓ — opens backups if you forget the password" : "Not set up — backups can't be opened if the password is forgotten"}</div>}
          {hasBackupMasterKey() && backupRecoveryState()!=="ok" && <button className="btn tiny" style={{marginTop:8}} onClick={async()=>{try{setRecCode(await createRecoveryForExistingMaster());}catch(_){setErr("Couldn't create a recovery code.");}}}>Create recovery code</button>}
          {hasBackupMasterKey() && backupRecoveryState()==="ok" && <button className="btn ghost tiny" style={{marginTop:8,marginRight:8}} onClick={()=>{if(confirm("Make a new recovery code? The old one stops working for backups made from now on."))createRecoveryForExistingMaster().then(setRecCode).catch(()=>setErr("Couldn't create a recovery code."));}}>New recovery code</button>}
          {hasBackupMasterKey() && <button className="btn ghost tiny" style={{marginTop:8}} onClick={() => { if (confirm("Change the backup password? Existing backup files will still need the password that created them.")) { clearBackupMaster(); setMode("setpass"); } }}>Change backup password</button>}

          <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
            <div className="eyebrow" style={{marginBottom:8}}>Automatic backup</div>
            <div style={{fontSize:12.5,color:driveConnected?"var(--good)":"var(--warn)",fontWeight:600,marginBottom:6}}>{driveConnected?cloudBackupLabel():"Cloud backup"}: {driveConnected?"Connected ✓":"Not connected"}</div>
            <div style={{fontSize:11.5,color:"var(--tx-3)",lineHeight:1.65}}>SupportFlow automatically creates a new backup after important changes to your records. If you're offline, the backup will be completed the next time you open SupportFlow with an internet connection.</div>
            {driveConnected ? (
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}>
                {backupProvider()==="onedrive" ? <>
                <button className="btn ghost tiny" disabled={driveBusy} onClick={async()=>{setDriveBusy(true);setErr("");setMsg("");try{await connectOneDrive();setDriveConnected(true);setBackupFailed(false);setMsg("OneDrive reconnected. Use Back up now to create a backup.");}catch(e){setDriveConnected(cloudBackupConnected());setErr("Couldn't reconnect OneDrive. Try again.");}finally{setDriveBusy(false);}}}>{driveBusy?"Connecting…":"Reconnect OneDrive"}</button>
                <button className="btn ghost tiny" disabled={driveBusy} onClick={()=>{if(!confirm("Disconnect OneDrive? Automatic backups will stop on this device. Existing backups in OneDrive will not be deleted."))return;disconnectOneDrive();setDriveConnected(cloudBackupConnected());setBackupFailed(false);setMsg("OneDrive disconnected. Existing backups were not deleted.");}}>Disconnect OneDrive</button>
                </> : <>
                <button className="btn ghost tiny" disabled={driveBusy} onClick={async()=>{setDriveBusy(true);setErr("");setMsg("");try{await changeGoogleDriveAccount();setDriveConnected(true);setBackupFailed(false);setMsg("Google account changed. Use Back up now to create a backup in this Drive.");}catch(e){setDriveConnected(googleDriveConnected());setErr("Couldn't change Google account. Try again.");}finally{setDriveBusy(false);}}}>{driveBusy?"Connecting…":"Change Google account"}</button>
                <button className="btn ghost tiny" disabled={driveBusy} onClick={async()=>{if(!confirm("Disconnect Google Drive? Automatic backups will stop on this device. Existing backups in Google Drive will not be deleted."))return;setDriveBusy(true);setErr("");setMsg("");try{await disconnectGoogleDrive();setDriveConnected(false);setBackupFailed(false);setMsg("Google Drive disconnected. Existing backups were not deleted.");}finally{setDriveBusy(false);}}}>Disconnect Google Drive</button>
                </>}
              </div>
            ) : <div style={{marginTop:10}}><GoogleDriveSetup onConnected={() => { setDriveConnected(true); setBackupFailed(false); }} /></div>}

            <div style={{ marginTop: 12, fontSize: 11.5, color: "var(--tx-3)", lineHeight: 1.75 }}>
              <div><b>Last successful backup:</b> {data.profile.backedUp ? (data.profile.lastBackupAt ? new Date(data.profile.lastBackupAt).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }) : fmtDate(data.profile.backedUp)) : "Not yet backed up"}</div>
              <div><b>Records backed up:</b> {data.profile.backedUp ? (data.profile.backedUpCount || total) : 0}</div>
              <div><b>Stored in:</b> {driveConnected ? "Google Drive" : "Google Drive not connected"}</div>
              <div><b>Status:</b> {backupFailed ? <span style={{color:"var(--warn)"}}>Backup failed</span> : driveConnected && data.profile.backedUp && total === (data.profile.backedUpCount || total) ? <span style={{color:"var(--good)"}}>Up to date ✓</span> : total === 0 ? "Nothing to back up yet" : <span style={{color:"var(--warn)"}}>Backup pending</span>}</div>
            </div>
          </div>
        </>
      )}

      {msg && <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--good)" }}>{msg}</div>}
      {err && <div style={{ marginTop: 12, fontSize: 12.5, color: "var(--warn)" }}>{err}</div>}
      </>
      )}
    </div>
  );
}

/* ---------------- Settings ---------------- */


/* ---------------- business details ---------------- */
// The one form for name, ABN, GST, contact and payment details, shared by
// Onboarding and Settings so there is exactly one place these fields, their
// validation and their formatting can be defined. Onboarding gets the
// required/step chrome and defers GST to a plain save-with-everything-else
// field, since there is no turnover history yet to show against the GST
// threshold. Settings gets the permanent complete/review chrome and keeps
// GST as its own immediate-save control, since a stale GST status would
// mean invoices printing "Tax invoice" against a registration that no
// longer matches reality.
function BusinessDetailsFields({ p, setP, variant, data, save, turnover }) {
  const isSettings = variant === "settings";

  const onGstChange = (e) => {
    const next = { ...p, gstRegistered: e.target.value === "yes" };
    setP(next);
    if (isSettings) save({ ...data, profile: next });
  };

  return (
    <>
      <div className="two">
        <label className="f req">
          <span style={{ color: (p.name || "").trim() ? undefined : "var(--req)" }}>Full name</span>
          <input value={p.name || ""} onChange={(e) => setP({ ...p, name: e.target.value })}
            onBlur={() => setP({ ...p, name: toProperName(p.name) })}
            style={(p.name || "").trim() ? {} : { borderColor: "var(--req)" }} placeholder="Your full name" />
        </label>
        <label className="f">
          <span style={{ color: !p.abn || isValidAbn(p.abn) ? undefined : "var(--req)" }}>ABN</span>
          <input value={p.abn || ""} onChange={(e) => setP({ ...p, abn: e.target.value })}
            onBlur={() => setP({ ...p, abn: formatAbn(p.abn) })}
            style={!p.abn || isValidAbn(p.abn) ? {} : { borderColor: "var(--req)" }} placeholder="11 digits" />
          {p.abn && !isValidAbn(p.abn) && (
            <em style={{ fontSize: 11.5, color: "var(--warn)", fontStyle: "normal", marginTop: 5, display: "block" }}>
              Doesn't check out as a valid ABN, worth a second look.
            </em>
          )}
          <AbnValidateButton value={p.abn} />
        </label>
      </div>

      <label className="f"><span>Trading name, if different</span>
        <input value={p.tradingName || ""} onChange={(e) => setP({ ...p, tradingName: e.target.value })}
          onBlur={() => setP({ ...p, tradingName: toProperName(p.tradingName) })} placeholder="Optional, prints under your name on invoices" />
      </label>

      {isSettings && (
        <>
          <div style={{ fontSize: 13, color: "var(--tx-2)", lineHeight: 1.65, marginBottom: 14 }}>
            Turnover in the last 12 months: <b style={{ color: "var(--tx)" }}>{money0(turnover)}</b> of the {money0(GST_THRESHOLD)} threshold.
            NDIS supports being GST-free does <b>not</b> keep you under it, GST-free sales still count.
          </div>
          <div className="bar" style={{ marginBottom: 16 }}>
            <i style={{ width: Math.min(100, (turnover / GST_THRESHOLD) * 100) + "%", background: turnover >= GST_THRESHOLD ? "var(--req)" : undefined }} />
          </div>
        </>
      )}

      {p.gstLookupConflict && (
        <div className="callout" style={{ borderColor: "var(--warn)", marginBottom: 14 }}>
          <b>GST status needs review.</b> A lookup on your ABN came back {p.gstLookupConflict.looked_up === "yes" ? "registered for GST" : "not registered for GST"},
          which doesn't match what's saved here. This hasn't been changed automatically, confirm which is
          correct and update the setting below if needed.
        </div>
      )}

      <label className="f"><span>Are you registered for GST?</span>
        <select value={p.gstRegistered ? "yes" : "no"} onChange={onGstChange}>
          <option value="no">Not registered</option>
          <option value="yes">Registered for GST</option>
        </select>
        {isSettings ? (
          <em style={{ fontSize: 11.5, color: "var(--good)", fontStyle: "normal", marginTop: 6, display: "block" }}>
            Saved immediately, this one applies to every invoice you generate from now on.
          </em>
        ) : (
          <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 6, display: "block", lineHeight: 1.6 }}>
            Most sole traders start as No. NDIS supports are usually GST-free either way, so this
            mainly changes what your invoices say. You can change it any time in Settings.
          </em>
        )}
      </label>


      <label className="f"><span>Are you a registered NDIS provider?</span>
        <select value={p.registeredProvider ? "yes" : "no"} onChange={(e) => {
          const next = { ...p, registeredProvider: e.target.value === "yes" };
          setP(next);
          if (isSettings) save({ ...data, profile: next });
        }}>
          <option value="no">No / unregistered</option>
          <option value="yes">Yes, registered provider</option>
        </select>
        <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 6, display: "block", lineHeight: 1.6 }}>
          This controls registered-provider incident reporting prompts, your registration number on invoices, and which NDIS price limits apply to you from 1 January 2027 (providers who are not registered have lower limits for some supports). It does not decide whether you are required to register.
        </em>
      </label>
      {p.registeredProvider && (
        <label className="f"><span>NDIS provider registration number</span>
          <input inputMode="numeric" placeholder="e.g. 4050012345" value={p.registrationNumber || ""}
            onChange={(e) => { const next = { ...p, registrationNumber: e.target.value.replace(/[^\d]/g, "").slice(0, 12) }; setP(next); }}
            onBlur={() => { if (isSettings) save({ ...data, profile: p }); }} />
          <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 6, display: "block", lineHeight: 1.6 }}>
            Digits only, as shown on your NDIS Commission registration. It is printed on your invoices.
          </em>
        </label>
      )}

      <div className="two" style={{ marginBottom: isSettings ? 0 : 16 }}>
        <label className="f" style={{ marginBottom: isSettings ? 0 : undefined }}><span>Email</span><input {...F(p, setP)("email")} /></label>
        <label className="f" style={{ marginBottom: isSettings ? 0 : undefined }}><span>Phone</span><input {...F(p, setP)("phone")} /></label>
      </div>
    </>
  );
}

function PaymentDetailsFields({ p, setP }) {
  return (
    <div className="three">
      <label className="f"><span>Bank</span><input {...F(p, setP)("bankName")} /></label>
      <label className="f"><span>BSB</span><input {...F(p, setP)("bsb")} /></label>
      <label className="f"><span>Account</span><input {...F(p, setP)("account")} /></label>
    </div>
  );
}

function Settings({ data, save, wipeAll, rerun, startPane, helpInitialView }) {
  const [pane, setPane] = useState(startPane || "settings");
  const licence = React.useContext(LicenceContext);
  // The menu can ask for a different pane while Settings is already open.
  // useState's initial value is only read once on mount, so without this the
  // profile menu's Settings/Manual & help shortcuts would do nothing the
  // second time.
  useEffect(() => { setPane(startPane || "settings"); }, [startPane]);
  const [p, setP] = useState(data.profile);
  const [confirm, setConfirm] = useState(null);

  // Same collapse-to-summary pattern as "Switched partway through the
  // year?" below: closed and showing a summary + Edit once there's
  // something real saved, open showing the full form otherwise. Saving
  // closes it, Edit reopens it, there's no separate faded-button state to
  // keep in sync with what's actually on screen.
  const [openBiz, setOpenBiz] = useState(!(!!(p.name || "").trim() && isValidAbn(p.abn)));
  const [openBank, setOpenBank] = useState(!(p.bankName && p.bsb && p.account));
  const [openVehicle, setOpenVehicle] = useState(!data.profile.carMethod);
  const [openRate, setOpenRate] = useState(data.profile.kmRate == null);
  // Accordion: which top-level section is expanded, if any. Everything
  // else on this screen already had its own separate "collapsed to a
  // summary + Edit" state per field group (openBiz etc, above) -- this is
  // the same idea one level up, so the whole screen doesn't load with
  // nine sections' full text and forms all open and stacked at once.
  const [openSection, setOpenSection] = useState(null);
  const toggleSection = (key) => setOpenSection((cur) => (cur === key ? null : key));

  // Same rule onboarding uses for its own "Required" step, so a name and
  // ABN entered later here goes through the identical red-to-green change
  // someone already saw during setup, rather than a different treatment
  // appearing the second time they see the same requirement.
  const profileOK = !!(p.name || "").trim() && isValidAbn(p.abn);

  const turnover = gstTurnover(data);
  const hasReal = data.invoices.length > 0 || data.participants.length > 0 || data.expenses.length > 0;
  const wipe = () => { setConfirm(null); wipeAll(); };

  // One clear in-app privacy/security overview. Formal legal documents
  // live at their public URLs so the app does not duplicate legal copy.
  if (pane === "legal") {
    return (
      <>
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div>
            <div className="disp" style={{ fontSize: 27 }}>Legal &amp; privacy</div>
            <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 3 }}>Privacy, security and product information</div>
          </div>
          <button className="btn ghost tiny" onClick={() => setPane("settings")}>Settings</button>
        </div>
        <div className="panel">
          <div className="row tap" onClick={() => setPane("privacy-security")}>
            <div style={{ flex: 1 }}><div style={{ fontSize: 13.5, fontWeight: 600 }}>Privacy &amp; security</div><div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 3 }}>How SupportFlow protects and handles your data</div></div><span style={{ color: "var(--tx-3)", fontSize: 16 }}>›</span>
          </div>
          <a className="row tap" href="/privacy" target="_blank" rel="noreferrer" style={{ textDecoration: "none", color: "inherit" }}><div style={{ flex: 1 }}><div style={{ fontSize: 13.5, fontWeight: 600 }}>Privacy Policy ↗</div><div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 3 }}>Full public privacy policy</div></div></a>
          <a className="row tap" href="/terms" target="_blank" rel="noreferrer" style={{ textDecoration: "none", color: "inherit" }}><div style={{ flex: 1 }}><div style={{ fontSize: 13.5, fontWeight: 600 }}>Terms of Use ↗</div><div style={{ fontSize: 11.5, color: "var(--tx-3)", marginTop: 3 }}>Terms that apply when using SupportFlow</div></div></a>
          <div className="row tap" onClick={() => setPane("about")}><div style={{ flex: 1 }}><div style={{ fontSize: 13.5, fontWeight: 600 }}>About SupportFlow</div></div><span style={{ color: "var(--tx-3)", fontSize: 16 }}>›</span></div>
        </div>
      </>
    );
  }

  if (["privacy-security", "about"].includes(pane)) {
    const isPrivacy = pane === "privacy-security";
    const heading = isPrivacy ? "Privacy & security" : "About";
    const sub = isPrivacy ? "Understand where your data is stored and how SupportFlow protects it." : "What SupportFlow is, and isn't";
    const Body = isPrivacy ? PrivacySecurity : About;
    return (
      <div className="legalcopy">
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div><div className="disp" style={{ fontSize: 27 }}>{heading}</div><div style={{ fontSize: 12.5, color: "var(--tx-3)", fontWeight: 500, marginTop: 3 }}>{sub}</div></div>
          {!isPrivacy && <button className="btn ghost tiny" onClick={() => setPane("legal")}>Legal &amp; Privacy</button>}
        </div>
        <Body />
      </div>
    );
  }

  if (pane === "help") {
    return (
      <>
        <div className="bandhead" style={{ marginBottom: 16 }}>
          <div>
            <div className="disp" style={{ fontSize: 27 }}>Help</div>
            <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 3 }}>Find answers and learn how to use SupportFlow.</div>
          </div>
        </div>
        <div style={{ paddingBottom: 52 }}>
          <Help data={data} initialView={helpInitialView} />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="bandhead" style={{ marginBottom: 16 }}>
        <div>
          <div className="disp" style={{ fontSize: 27 }}>Settings</div>
          <div style={{ fontSize: 12.5, color: "var(--tx-3)", marginTop: 3 }}>These print on every invoice you issue</div>
        </div>
      </div>

      <LockPanel open={openSection === "lock"} onToggle={() => toggleSection("lock")} />

      {licence && licence.phase === "ok" && (
        <LicencePanel licence={licence} open={openSection === "licence"} onToggle={() => toggleSection("licence")} />
      )}

      <div className={"stepcard" + (profileOK ? " done" : "")}>
        <span className="stepnum">{profileOK ? "✓" : "1"}</span>
        <div className="steplead">{profileOK ? "Complete" : "Required"}</div>
        <div className="disp" style={{ fontSize: 19, marginBottom: 3 }}>Business & invoice details</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 14 }}>
          {profileOK ? "These print on every invoice you issue." : "Finish these to create valid invoices."}
        </div>

        {!openBiz && profileOK ? (
          <>
            <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.9 }}>
              <div>{p.name}</div>
              <div className="mono">ABN {p.abn}</div>
              <div>{p.gstRegistered ? "Registered for GST" : "Not registered for GST"}</div>
              <div>{p.registeredProvider ? "Registered NDIS provider" + (p.registrationNumber ? " " + p.registrationNumber : "") : "Unregistered NDIS provider"}</div>
              <div>Next invoice: #{String(p.nextInv || 1).padStart(4, "0")}</div>
            </div>
            <div style={{ marginTop: 12 }}>
              <button className="btn ghost tiny" onClick={() => setOpenBiz(true)}>Edit</button>
            </div>
          </>
        ) : (
          <>
            <BusinessDetailsFields p={p} setP={setP} variant="settings" data={data} save={save} turnover={turnover} />

            <div style={{ marginTop: 4, marginBottom: 14 }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>Next invoice number</div>
              <label className="f" style={{ maxWidth: 200, marginBottom: 0 }}><span>Next invoice no.</span>
                <input type="number" value={p.nextInv || 1} onChange={(e) => setP({ ...p, nextInv: Number(e.target.value) })} /></label>
            </div>

            {p.gstRegistered ? (
              <div className="callout" style={{ marginTop: 14, marginBottom: 0 }}>
                Invoices will state that your supports are GST-free with GST shown as $0.00. You'll need to lodge a BAS
                each quarter even when the GST is nil, and you can claim back GST on business purchases like fuel,
                phone and equipment, which often puts you in refund.
              </div>
            ) : turnover >= GST_THRESHOLD ? (
              <div className="callout" style={{ marginTop: 14, marginBottom: 0, borderColor: "var(--req)" }}>
                Your turnover is over the threshold. Registration is required within 21 days of crossing it.
              </div>
            ) : null}

            <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center" }}>
              <button className="btn" disabled={!profileOK}
                onClick={() => { save({ ...data, profile: p }); setOpenBiz(false); }}>Save details</button>
              {profileOK && <button className="btn ghost" onClick={() => setOpenBiz(false)}>Cancel</button>}
            </div>
          </>
        )}
      </div>

      <div className={"stepcard" + (p.bankName && p.bsb && p.account ? " done" : "")}>
        <span className="stepnum">{p.bankName && p.bsb && p.account ? "✓" : ""}</span>
        <div className="steplead">{p.bankName && p.bsb && p.account ? "Complete" : "Required"}</div>
        <div className="disp" style={{ fontSize: 19, marginBottom: 3 }}>Bank details</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 14 }}>
          Printed on every invoice so the payer knows where to send the money.
        </div>

        {!openBank && p.bankName && p.bsb && p.account ? (
          <>
            <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.9 }}>
              <div>{p.bankName}</div>
              <div className="mono">BSB {p.bsb} · Acc {p.account}</div>
            </div>
            <div style={{ marginTop: 12 }}>
              <button className="btn ghost tiny" onClick={() => setOpenBank(true)}>Edit</button>
            </div>
          </>
        ) : (
          <>
            <PaymentDetailsFields p={p} setP={setP} />
            <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center" }}>
              <button className="btn"
                onClick={() => { save({ ...data, profile: p }); setOpenBank(false); }}
                disabled={!p.bankName || !p.bsb || !p.account}>Save bank details</button>
              {p.bankName && p.bsb && p.account && <button className="btn ghost" onClick={() => setOpenBank(false)}>Cancel</button>}
            </div>
          </>
        )}
      </div>

      <PriorTotalsPanel data={data} save={save} fy={fyOf(today())}
        sectionOpen={openSection === "prior"} onToggleSection={() => toggleSection("prior")} />

      <BackupPanel data={data} save={save} open={openSection === "backup"} onToggle={() => toggleSection("backup")} />

      <div className={"stepcard" + (data.profile.carMethod ? " done" : "")} style={{ marginTop: 22 }}>
        <span className="stepnum">{data.profile.carMethod ? "✓" : "–"}</span>
        <div className="steplead">{data.profile.carMethod ? "Set" : "Optional"}</div>
        <div className="disp" style={{ fontSize: 19, marginBottom: 3 }}>Vehicle</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 14 }}>
          Every trip you log becomes a tax deduction at the ATO's cents-per-kilometre rate,
          separately from any travel you bill to a participant.
        </div>

        {!openVehicle && data.profile.carMethod ? (
          <>
            <div style={{ fontSize: 12.5, color: "var(--tx-2)", lineHeight: 1.9 }}>
              <div>{p.carMethod === "off" ? "Not calculated" : p.carMethod === "logbook" ? "Logbook method" : "Cents per kilometre"}</div>
              {p.carMethod !== "off" && <div className="mono">{money(Number(p.carRate ?? CAR.rate))}/km{p.carMethod === "logbook" && p.logbookPct ? ` · ${p.logbookPct}% business use` : ""}</div>}
            </div>
            <div style={{ marginTop: 12 }}>
              <button className="btn ghost tiny" onClick={() => setOpenVehicle(true)}>Edit</button>
            </div>
          </>
        ) : (
          <>
            <label className="f"><span>How you hold the vehicle</span>
              <select value={p.carOwn || "own"} onChange={(e) => setP({ ...p, carOwn: e.target.value })}>
                <option value="own">I own it</option>
                <option value="lease">Leased</option>
                <option value="hp">Hire purchase or rent-to-buy</option>
                <option value="other">Something else</option>
              </select>
              <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                {p.carOwn === "other"
                  ? "Cents per km only covers cars, under one tonne and fewer than nine seats. Utes, vans and motorbikes need the actual-cost method instead, which this app doesn't calculate."
                  : "Cents per km works the same whether you own, lease or hire-purchase, so this doesn't change the figure. It matters only if you later switch to the logbook method."}
              </em>
            </label>

            <div className="two">
              <label className="f" style={{ marginBottom: 0 }}><span>Method</span>
                <select value={p.carMethod || "cents"} onChange={(e) => setP({ ...p, carMethod: e.target.value })}>
                  <option value="cents">Cents per kilometre</option>
                  <option value="logbook">Logbook</option>
                  <option value="off">Don't calculate it</option>
                </select>
              </label>
              <label className="f" style={{ marginBottom: 0 }}><span>Rate per km</span>
                <input type="number" step="0.01" value={p.carRate ?? CAR.rate}
                  onChange={(e) => setP({ ...p, carRate: e.target.value })} />
              </label>
            </div>
            <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 10, display: "block", lineHeight: 1.6 }}>
              {CAR.rate * 100}c is the {CAR.year} rate, capped at {CAR.cap.toLocaleString()} km per car.
            </em>

            {p.carMethod === "logbook" && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
                <label className="f" style={{ marginBottom: 0 }}>
                  <span>Business-use percentage, from your own 12-week logbook</span>
                  <input type="number" min="0" max="100" step="1" value={p.logbookPct || ""}
                    onChange={(e) => setP({ ...p, logbookPct: e.target.value })} placeholder="e.g. 68" />
                </label>
                <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 6, display: "block", lineHeight: 1.6 }}>
                  This app doesn't keep the logbook itself, a genuine 12-week record and receipts for
                  running costs are required by the ATO. Once you have the percentage, enter it here and
                  the app applies it to your logged vehicle expenses (Vehicle running costs and Fuel, in
                  Expenses) to estimate the deduction. It has no kilometre cap, unlike cents per km.
                </em>
              </div>
            )}
            <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center" }}>
              <button className="btn" onClick={() => {
                const vehicleProfile = {
                  ...p,
                  carOwn: p.carOwn || "own",
                  carMethod: p.carMethod || "cents",
                  carRate: p.carRate ?? CAR.rate
                };
                setP(vehicleProfile);
                save({ ...data, profile: vehicleProfile });
                setOpenVehicle(false);
              }}>Save vehicle settings</button>
              {data.profile.carMethod && <button className="btn ghost" onClick={() => setOpenVehicle(false)}>Cancel</button>}
            </div>
          </>
        )}
      </div>

      <div className={"stepcard" + (data.profile.kmRate != null ? " done" : "")} style={{ marginTop: 22 }}>
        <span className="stepnum">{data.profile.kmRate != null ? "✓" : "–"}</span>
        <div className="steplead">{data.profile.kmRate != null ? "Set" : "Optional"}</div>
        <div className="disp" style={{ fontSize: 19, marginBottom: 3 }}>Support item rates</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.65, marginBottom: 12 }}>
          Codes and rates come from the <b>{PRICE_SOURCE.doc}</b> ({PRICE_SOURCE.version}), Schedule 1,
          {" "}{PRICE_SOURCE.column} column, effective {PRICE_SOURCE.effective}. Remote and Very Remote
          loadings are not applied, if you work in a remote area, edit the rate on the invoice line.
        </div>
        {data.profile.registeredProvider ? (
          <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.65, marginBottom: 12 }}>
            You are set as a registered provider, so the current price limits continue from 1 January 2027.
          </div>
        ) : (
          <div style={{ fontSize: 12, color: "var(--tx-3)", lineHeight: 1.65, marginBottom: 12 }}>
            <b>Not registered: lower limits from 1 January 2027.</b> The NDIS has announced that providers not registered with the NDIS Commission must charge 6% less for assistance with daily living and 20% less for individual social, economic and civic participation supports. Therapy, nursing, SIL, home and yard maintenance and group supports are not affected. Below is what your limits work out to. From 1 January 2027 the app bills your shifts at these lower limits automatically (a rate you set lower stays lower), and uses them in the invoice lines. Once the official January schedule is published, check it against this table.
            <details style={{ marginTop: 8 }}>
              <summary style={{ cursor: "pointer", color: "var(--tx-2)", fontWeight: 600 }}>Indicative limits from 1 January 2027</summary>
              <table style={{ width: "100%", fontSize: 11.5, marginTop: 8, borderCollapse: "collapse" }}>
                <thead><tr style={{ textAlign: "left", color: "var(--tx-3)" }}><th style={{ padding: "3px 0" }}>Support</th><th>Now</th><th>From 1 Jan</th></tr></thead>
                <tbody>
                  {SUPPORT_ITEMS.filter((x) => x.unit === "hr" && UNREG_JAN_2027_CUT(x) > 0).map((x) => (
                    <tr key={x.code}><td style={{ padding: "3px 6px 3px 0" }}>{x.name} ({Math.round(UNREG_JAN_2027_CUT(x) * 100)}% lower)</td>
                      <td className="mono">{money(x.rate)}</td><td className="mono">{money(Math.round(x.rate * (1 - UNREG_JAN_2027_CUT(x)) * 100) / 100)}</td></tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
        )}
        <div style={{ fontSize: 12.5, color: ratesStale() ? "var(--warn)" : "var(--tx-3)", lineHeight: 1.65, marginBottom: 12 }}>
          {ratesStale()
            ? <><b>These rates are more than a year old.</b> A newer schedule has almost certainly been
               published, check before you invoice, and update the app.</>
            : <>Last checked against the source on {fmtDate(PRICE_SOURCE.verified)}.</>}
        </div>
        <a className="btn ghost tiny" href={PRICE_SOURCE.url} target="_blank" rel="noreferrer">Check the current schedule ↗</a>

        {!openRate && data.profile.kmRate != null ? (
          <>
            <div style={{ fontSize: 12.5, color: "var(--tx-2)", marginTop: 16 }}>
              Travel rate: <span className="mono">{money(Number(p.kmRate))}/km</span>
            </div>
            <div style={{ marginTop: 12 }}>
              <button className="btn ghost tiny" onClick={() => setOpenRate(true)}>Edit</button>
            </div>
          </>
        ) : (
          <>
            <label className="f" style={{ marginTop: 16, marginBottom: 0 }}><span>Travel rate per km</span>
              <div className="affix"><i>$</i>
                <input type="number" step="0.01" value={p.kmRate ?? TRAVEL_ITEM.rate}
                  onChange={(e) => setP({ ...p, kmRate: e.target.value })} />
              </div>
              <em style={{ fontSize: 11.5, color: "var(--tx-3)", fontStyle: "normal", marginTop: 5, display: "block" }}>
                Provider travel is claimed as actual non-labour cost. The per-km figure sits in the PAPL rules, not the price tables, confirm yours.
              </em>
            </label>
            <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center" }}>
              <button className="btn" onClick={() => { save({ ...data, profile: p }); setOpenRate(false); }}>Save rate</button>
              {data.profile.kmRate != null && <button className="btn ghost" onClick={() => setOpenRate(false)}>Cancel</button>}
            </div>
          </>
        )}
      </div>

      <div className="stepcard done" style={{ marginTop: 22 }} onClick={() => setPane("legal")}>
        <span className="stepnum">✓</span>
        <span className="stepcard-chev" aria-hidden="true">›</span>
        <div className="steplead">Information</div>
        <div className="disp" style={{ fontSize: 19, marginBottom: 3 }}>Legal &amp; privacy</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)" }}>Privacy &amp; security, Privacy Policy, Terms of Use and About SupportFlow.</div>
      </div>

      <div className={"stepcard" + (hasReal ? " done" : "")} style={{ marginTop: 22 }}>
        <span className="stepnum">{hasReal ? "✓" : "–"}</span>
        <div className="steplead">{hasReal ? "In use" : "Empty"}</div>
        <div className="disp" style={{ fontSize: 19, marginBottom: 3 }}>Records</div>
        <div style={{ fontSize: 12, color: "var(--tx-3)", marginBottom: 14 }}>
          {hasReal
            ? "Back your records up before clearing anything, there is no undo."
            : "Nothing recorded yet. Start by adding a participant."}
        </div>

        {confirm === "wipe" ? (
          <div className="callout" style={{ marginBottom: 0 }}>
            Clears every record: participants, plan managers, shifts, invoices, expenses, trips and notes. Your own details and settings stay.
            <div style={{ marginTop: 11, display: "flex", gap: 8 }}>
              <button className="btn tiny" style={{ color: "var(--warn)" }} onClick={wipe}>Yes, clear it</button>
              <button className="btn ghost tiny" onClick={() => setConfirm(null)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="btn ghost tiny" onClick={rerun}>Run setup again</button>
            <button className="btn ghost tiny" onClick={() => setConfirm("wipe")}>Clear all records</button>
          </div>
        )}
      </div>

      <div className="band" style={{ marginTop: 22 }}>
        <div className="callout">
          Income tax only. The BAS worksheet on Money summarises your quarterly GST figures (G1, 1A, 1B) from your paid invoices and expenses, but it is a worksheet, not a lodgement — you or your accountant still lodge the actual BAS through myGov or a tax agent portal.
        </div>
      </div>
    </>
  );
}


/* ---------------- error boundary ---------------- */
// Without this, any error thrown while rendering unmounts the whole tree and
// leaves a genuinely blank screen with nothing written anywhere, which is
// almost impossible to report or diagnose. The startup wrapper in app.html
// only catches errors thrown before the app mounts, so anything that breaks
// later, opening Settings, tapping a tab, was previously silent. This turns
// that into a readable message with the actual error, so a crash can be
// reported instead of guessed at. Written without JSX since it's a class
// component sitting outside the normal component tree.
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    try { console.error("SupportFlow crashed:", error, info); } catch (e) { }
  }
  render() {
    if (!this.state.error) return this.props.children;
    const e = this.state.error;
    const detail = (e && (e.stack || e.message)) ? String(e.stack || e.message) : String(e);
    return React.createElement("div", { className: "sl", "data-theme": "dark", style: { padding: 24, minHeight: "100vh" } },
      React.createElement("div", { className: "disp", style: { fontSize: 22, marginBottom: 8 } }, "Something broke on this screen"),
      React.createElement("div", { style: { fontSize: 13, color: "var(--tx-2)", lineHeight: 1.6, marginBottom: 16 } },
        "Your saved records are safe, nothing has been deleted. Reload the app to carry on. If it keeps happening, the detail below is what's needed to fix it."),
      React.createElement("button", {
        className: "btn",
        style: { marginBottom: 18 },
        onClick: function () { window.location.reload(); },
      }, "Reload the app"),
      React.createElement("pre", {
        style: {
          fontSize: 10.5, lineHeight: 1.5, color: "var(--tx-3)", background: "var(--bg-2)",
          border: "1px solid var(--line)", borderRadius: 10, padding: 12,
          whiteSpace: "pre-wrap", wordBreak: "break-word", overflowX: "auto",
        },
      }, "v" + APP_VERSION + "\n\n" + detail)
    );
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  React.createElement(ErrorBoundary, null, React.createElement(App))
);
