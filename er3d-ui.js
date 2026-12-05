/* Escape Room 3D Builder – interfaccia (versione per Gemini Canvas) */
var __SELF__ = null;
(function () {
  var st = document.createElement('style'); st.textContent = "\n/* VOICE: un gioco d'avventura per la classe, chiaro e invitante\n   IDEA: la stanza 3D è il tavolo da gioco; l'interfaccia è un visore in vetro scuro\n   PICTURE: la stanza a tutto schermo, con marcatori luminosi numerati\n   COLOUR and TYPE: vetro ardesia, accento dalla palette della stanza; Inter 600–900, Caveat per gesso e biglietti\n   LAYOUT: titolo e lettere in alto, strumenti e navigazione in basso, modali centrate */\n:root{color-scheme:dark;--ink:#f1f5f9;--muted:#a5b4c8;--glass:rgba(12,18,32,.78);--line:rgba(255,255,255,.16)}\n*{box-sizing:border-box;min-width:0}\nhtml,body{margin:0;height:100%;overflow:hidden;background:#050816;color:var(--ink);font:15px/1.5 Inter,system-ui,-apple-system,sans-serif;-webkit-user-select:none;user-select:none}\n#stage{position:fixed;inset:0;touch-action:none}\n#gl{width:100%;height:100%;display:block;outline:none}\n#markers{position:absolute;inset:0;pointer-events:none;overflow:hidden}\n.hs-node.revealed{animation:hsRev 1.6s ease-in-out infinite;z-index:3}@keyframes hsRev{0%,100%{box-shadow:0 0 0 0 rgba(253,224,71,.85)}50%{box-shadow:0 0 0 12px rgba(253,224,71,0)}}\n.hs-node{position:absolute;left:0;top:0;pointer-events:auto;width:44px;height:44px;border-radius:50%;border:2.5px solid #fff;background:var(--c);color:#fff;font:900 15px Inter,sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 0 0 6px color-mix(in srgb,var(--c) 30%,transparent),0 8px 20px rgba(0,0,0,.55);animation:pulse 2.2s ease-in-out infinite;will-change:transform}\n.hs-node.small{width:34px;height:34px;font-size:13px}\n.hs-node:focus-visible{outline:3px solid #fde047;outline-offset:3px}\n@keyframes pulse{50%{box-shadow:0 0 0 12px color-mix(in srgb,var(--c) 12%,transparent),0 8px 20px rgba(0,0,0,.55)}}\n.kbd-label{position:absolute;left:0;top:0;padding:4px 10px;border-radius:999px;background:#fde047;color:#111;font-weight:800;font-size:13px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.5)}\n.glass{background:var(--glass);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid var(--line);box-shadow:0 10px 28px rgba(0,0,0,.45)}\n#hudTop{position:fixed;top:12px;left:12px;right:12px;z-index:40;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none}\n.titlebox{pointer-events:auto;border-radius:16px;padding:8px 14px;display:flex;flex-wrap:wrap;align-items:center;gap:12px}\n.sub{font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);font-weight:800}\n.ttl{font-size:16px;font-weight:900;line-height:1.15}\n.letters{display:flex;gap:5px}.letters.big .slot{width:36px;height:42px;font-size:18px}\n.slot{width:28px;height:32px;border-radius:8px;border:1.5px solid rgba(255,255,255,.28);background:rgba(2,6,23,.75);display:flex;align-items:center;justify-content:center;font-weight:900;color:#94a3b8}\n.slot.done{border-color:#22c55e;background:rgba(20,83,45,.9);color:#86efac}\n.chip{font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid var(--line)}\n.chip.sel{background:#fde047;color:#111;border-color:#fde047}\n.chip.warn{background:rgba(245,158,11,.2);border-color:rgba(251,191,36,.6);color:#fde68a}\n.tbtns{display:flex;flex-wrap:wrap;gap:8px;pointer-events:auto}\n.btn{color:#fff;border-radius:14px;padding:10px 14px;font:800 13px Inter,sans-serif;cursor:pointer;min-height:44px}\n.btn.on{background:rgba(6,78,59,.88);color:#86efac}\n#hudBottom{position:fixed;left:12px;right:12px;bottom:12px;z-index:40;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}\n.bar{pointer-events:auto;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;border-radius:22px;padding:6px 8px;max-width:100%}\n.bar.nav{border-radius:999px}\n.pill{border:0;border-radius:999px;padding:8px 13px;min-height:38px;font:700 12.5px Inter,sans-serif;color:var(--ink);background:rgba(255,255,255,.09);cursor:pointer;white-space:nowrap}\n.pill:hover{background:rgba(255,255,255,.18)}\n.pill.on{background:#e2e8f0;color:#0f172a}\n.pill.cur{background:var(--c);color:#fff;box-shadow:0 0 0 2px #fff inset}\n.pill.lock{opacity:.6}\n.pill.accent{color:#fff;font-weight:900}\n.sep{width:1px;height:22px;background:var(--line);margin:0 2px}\nbutton:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #fde047;outline-offset:2px}\n#joy{position:fixed;left:22px;bottom:150px;width:112px;height:112px;border-radius:50%;background:rgba(15,23,42,.45);border:2px solid rgba(255,255,255,.28);z-index:45;touch-action:none}\n#joyKnob{position:absolute;left:50%;top:50%;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.85);transform:translate(-50%,-50%);will-change:transform;box-shadow:0 2px 10px rgba(0,0,0,.35);pointer-events:none}#joyKnob.rel{transition:transform .16s ease-out}#joy{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#joy::before,#joy::after{content:'';position:absolute;left:50%;top:50%;border-radius:50%;pointer-events:none}#joy::before{width:30%;height:30%;transform:translate(-50%,-50%);border:1px dashed rgba(255,255,255,.25)}\n#toast{position:fixed;left:50%;bottom:132px;transform:translateX(-50%);z-index:46;padding:9px 16px;border-radius:999px;background:rgba(2,6,23,.92);border:1px solid rgba(253,224,71,.5);color:#fef9c3;font-weight:700;font-size:13.5px;max-width:min(92vw,560px);text-align:center;pointer-events:none}\n.backdrop{position:fixed;inset:0;z-index:60;background:rgba(2,6,23,.6);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px}\n.card{width:100%;max-width:560px;max-height:88vh;overflow-y:auto;background:rgba(15,23,42,.96);border:1px solid rgba(255,255,255,.2);border-radius:22px;padding:20px;display:flex;flex-direction:column;gap:12px;box-shadow:0 24px 60px rgba(0,0,0,.7);-webkit-user-select:text;user-select:text}\n.card.wide{max-width:680px}\n.card h2{margin:0;font-size:22px;line-height:1.15}\n.card p{margin:0}\n.chead{display:flex;justify-content:space-between;align-items:center;gap:8px}\n.badge{padding:5px 11px;border-radius:9px;font-size:12px;font-weight:900;color:#fff}\n.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}\n.icon{width:40px;height:40px;border-radius:12px;border:0;background:rgba(255,255,255,.1);color:#fff;font-size:15px;cursor:pointer}\n.muted{color:var(--muted);font-size:13.5px}\n.q{font-size:16.5px;font-weight:600}\n.note{background:rgba(2,6,23,.65);border:1px solid rgba(56,189,248,.3);padding:12px;border-radius:12px}\n.field{flex:1;min-width:180px;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(2,6,23,.85);color:#fff;font:16px Inter,sans-serif}\n.field.upper{text-transform:uppercase;letter-spacing:.25em;font-weight:900}\n.main{padding:12px 16px;border-radius:12px;border:0;color:#fff;font:800 14px Inter,sans-serif;cursor:pointer;min-height:44px}\n.main.ghost{background:rgba(255,255,255,.12);flex:1}.row .main{flex:none}.stats+.row .main{flex:1}\n.main:disabled,.opt:disabled{opacity:.5;cursor:default}\n.opts{display:flex;flex-direction:column;gap:8px}\n.opt{text-align:left;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.08);color:#fff;font:700 14.5px Inter,sans-serif;cursor:pointer}\n.opt:hover:not(:disabled){background:rgba(255,255,255,.18)}\ndetails{border-radius:12px;padding:9px 12px;font-size:13.5px}\ndetails summary{cursor:pointer;font-weight:800}\ndetails p{margin-top:6px!important}\n.hint{background:rgba(120,53,15,.35);border:1px solid rgba(245,158,11,.35);color:#fde68a}\n.rule{background:rgba(12,74,110,.35);border:1px solid rgba(56,189,248,.35);color:#bae6fd}\n.fb{font-weight:800;font-size:14px}.fb.ok{color:#6ee7b7}.fb.ko{color:#fda4af}\n.center{text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}\n.bigletter{width:56px;height:56px;border-radius:16px;background:rgba(16,185,129,.2);border:2px solid #34d399;color:#6ee7b7;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center}\n.okc{color:#6ee7b7}\n.pass{background:rgba(6,78,59,.45);border:1px solid rgba(52,211,153,.45);border-radius:14px;padding:12px}\n.pw{font-size:26px;font-weight:900;letter-spacing:.3em}\n.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}\n.stats div{background:rgba(2,6,23,.7);border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;display:flex;flex-direction:column}\n.stats span{font-size:11px;color:var(--muted);font-weight:800;text-transform:uppercase}.stats b{font-size:18px}\n.sol{border-top:1px solid var(--line);padding-top:8px;font-size:13.5px}.sol ul{margin:4px 0 0;padding-left:18px}\niframe.ext{width:100%;height:300px;border:0;border-radius:14px;background:#fff}\n.link{color:#7dd3fc;font-size:13px}\nlabel{font-size:13px;font-weight:700;color:#fde68a}\n#inspect{position:fixed;inset:0;z-index:70;background:rgba(2,6,23,.72);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:16px}\n#inspect[hidden],#loader[hidden],#toast[hidden],#joy[hidden],.kbd-label[hidden]{display:none}\n.insp-card{width:min(640px,100%);background:rgba(15,23,42,.96);border:1px solid rgba(255,255,255,.2);border-radius:22px;padding:16px;display:flex;flex-direction:column;gap:10px}\n#inspView{position:relative;height:min(56vh,420px);border-radius:16px;background:radial-gradient(circle at 50% 40%,#334155,#0b1120);overflow:hidden}\n#inspCanvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}\n.keycode{margin:6px auto 4px;padding:10px 22px;border-radius:14px;border:2px dashed #f59e0b;background:rgba(245,158,11,.12);color:#fde68a;font:900 30px Inter,sans-serif;letter-spacing:.18em;text-align:center;width:fit-content}\n.bsaved summary{cursor:pointer;font-weight:800}.bsaved ul{list-style:none;padding:0;margin:10px 0 0;display:flex;flex-direction:column;gap:6px}.bsaved li{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #e5e7eb;border-radius:10px}.bsaved li span{flex:1;display:flex;flex-direction:column}.bsaved li small{color:#6b7280}\n.bluoghi h3 small{font-weight:500;color:#6b7280}.bthumbs{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.bthumbs figure{position:relative;margin:0}.bthumbs img{width:96px;height:72px;object-fit:cover;border-radius:8px;display:block}.bthumbs .bx{position:absolute;top:2px;right:2px}.blist{list-style:none;padding:0;margin:8px 0 0;display:flex;flex-direction:column;gap:4px}.blist li{display:flex;align-items:center;gap:8px}\n#inspAsk{background:rgba(124,58,237,.18);border:1px solid rgba(167,139,250,.6);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px}#inspAsk p{margin:0;color:#ede9fe;font-weight:600}#inspAsk[hidden]{display:none}#inspAskBtn{background:#7c3aed;color:#fff}\n#inspClue{background:rgba(120,53,15,.4);border:1px solid rgba(245,158,11,.5);color:#fde68a;border-radius:12px;padding:10px 12px;margin:0}\n#loader{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:#050816;flex-direction:column;gap:14px;font-weight:800;color:var(--muted)}\n.spin{width:44px;height:44px;border-radius:50%;border:4px solid rgba(255,255,255,.15);border-top-color:#a78bfa;animation:sp 0.9s linear infinite}\n@keyframes sp{to{transform:rotate(360deg)}}\n#brand{position:fixed;right:12px;bottom:12px;z-index:41;font-size:11px;font-weight:700;color:#cbd5e1;text-decoration:none;padding:5px 10px;border-radius:999px;background:rgba(15,23,42,.8);border:1px solid var(--line)}\n.sr,.obj-btn{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;padding:0}\n.obj-btn:focus{clip:auto;width:auto;height:auto;position:fixed;left:12px;top:96px;z-index:47;padding:8px 12px;border-radius:12px;background:#fde047;color:#111;font:800 13px Inter,sans-serif}\n.hs-node.ed{animation:none;border-style:dashed}.hs-node.sel{box-shadow:0 0 0 4px #fde047}\n#edPanel{position:fixed;top:84px;right:12px;bottom:118px;width:330px;z-index:42;background:rgba(12,18,32,.92);backdrop-filter:blur(12px);border:1px solid var(--line);border-radius:18px;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:text;user-select:text}\n#edPanel[hidden]{display:none}\n.ed-tabs{display:grid;grid-template-columns:repeat(4,1fr) 40px;gap:4px;padding:8px;border-bottom:1px solid var(--line)}\n.ed-tabs button{border:0;border-radius:10px;padding:8px 4px;font:800 12.5px Inter,sans-serif;background:rgba(255,255,255,.07);color:var(--ink);cursor:pointer;min-height:36px}\n.ed-tabs button.on{background:#7c3aed;color:#fff}\n.ed-body{overflow-y:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}\n.ed-body h3{margin:6px 0 0;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}\n.ed-f{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--ink);font-weight:600}\n.ed-f>span{display:flex;justify-content:space-between}.ed-f output{color:#c4b5fd;font-weight:800}\n.ed-f input[type=text],.ed-f textarea,.ed-f select,.ed-row select{width:100%;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(2,6,23,.8);color:#fff;font:14px Inter,sans-serif}\n.ed-row{display:flex;gap:6px;align-items:center}.ed-row b{font-size:12.5px;min-width:72px}\ninput[type=color]{width:40px;height:34px;border:1px solid rgba(255,255,255,.25);border-radius:8px;background:none;padding:2px;flex:none}\ninput[type=range]{accent-color:#a78bfa;width:100%}\n.ed-card{background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px}\n.ed-card.sel{border-color:#a78bfa;background:rgba(124,58,237,.14)}\n.ed-state{color:var(--muted);font-size:12px}\n.ed-list{display:flex;flex-direction:column;gap:4px}\n.ed-item{text-align:left;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--ink);border-radius:9px;padding:7px 10px;font:700 13px Inter,sans-serif;cursor:pointer;display:flex;justify-content:space-between;gap:8px}\n.ed-item small{color:var(--muted);font-weight:600}.ed-item.on{border-color:#a78bfa;background:rgba(124,58,237,.2)}\n.ed-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}\n.ed-cat,.mini,.ed-add{border:1px solid var(--line);background:rgba(255,255,255,.07);color:var(--ink);border-radius:9px;padding:7px 8px;font:700 12px Inter,sans-serif;cursor:pointer;min-height:34px}\n.ed-cat:hover,.mini:hover,.ed-add:hover{background:rgba(167,139,250,.25)}\n.mini.wide{flex:1}.mini.danger{color:#fda4af}.mini.on{background:#ca8a04;color:#111}\n.ed-add{border-style:dashed;padding:9px}\n.ed-catgrp{border:1px solid var(--line);border-radius:10px;padding:6px 8px;color:var(--ink)}.ed-catgrp summary{font-weight:800;font-size:12.5px;cursor:pointer;padding:4px 0}.ed-catgrp .ed-grid{margin-top:6px}\n.ed-check{display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:600}\n.ed-note{font-size:12.5px;color:var(--muted);margin:0}\n.ed-keys{margin:0;padding:8px 12px;border-top:1px solid var(--line);font-size:11px;color:var(--muted)}\n.pill:disabled{opacity:.4;cursor:default}\nbody.editing #brand{display:none}\n@media (max-width:900px){#edPanel{top:auto;left:8px;right:8px;width:auto;height:42vh;bottom:120px}}\n.ed-ai{border:1px dashed rgba(167,139,250,.55);border-radius:12px;padding:10px;margin:10px 0;display:flex;flex-direction:column;gap:8px;background:rgba(124,58,237,.08)}.ed-ai h3{margin:0}.ed-aitxt{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.3);color:#fff;font:500 13px Inter,sans-serif;padding:8px;resize:vertical}\n.ed-minbtn{border:0;border-radius:10px;background:rgba(255,255,255,.07);color:var(--ink);font:900 16px Inter,sans-serif;cursor:pointer;min-height:36px}\nbody.ed-min #edPanel .ed-body,body.ed-min #edPanel .ed-keys{display:none}body.ed-min #edPanel{bottom:auto}\n@media (max-width:700px){.dir{display:none}#brand{display:none}#toast{bottom:170px}\n#hudTop{top:6px;left:6px;right:6px;gap:6px;flex-direction:column;flex-wrap:nowrap;align-items:stretch}\n.titlebox{padding:6px 10px;gap:8px;flex-wrap:nowrap;overflow-x:auto;border-radius:12px;scrollbar-width:none}\n.titlebox .sub{display:none}.titlebox>*{flex:none}.titlebox .row{flex-wrap:nowrap;gap:6px}\n.ttl{font-size:13px;white-space:nowrap;max-width:48vw;overflow:hidden;text-overflow:ellipsis}\n.slot{width:22px;height:26px;font-size:12px}.letters{gap:3px}\n.tbtns{flex-wrap:nowrap;overflow-x:auto;gap:6px;scrollbar-width:none}\n.btn{padding:6px 10px;min-height:34px;font-size:12px;white-space:nowrap;border-radius:10px;flex:none}\n#hudBottom{left:6px;right:6px;bottom:6px;gap:5px;align-items:stretch}\n.bar{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;scrollbar-width:none;padding:5px 6px;border-radius:14px}\n.bar.nav{border-radius:14px}\n.bar::-webkit-scrollbar,.tbtns::-webkit-scrollbar,.titlebox::-webkit-scrollbar{display:none}\n.pill{flex:none;max-width:64vw;overflow:hidden;text-overflow:ellipsis;min-height:34px;padding:6px 10px;font-size:12px}\n.chip{flex:none;white-space:nowrap}.sep{flex:none}\n#edPanel{left:0;right:0;bottom:0;top:auto;width:auto;height:40vh;border-radius:16px 16px 0 0}\nbody.ed-min #edPanel{height:auto;bottom:0}\nbody.ed-on #hudBottom{bottom:calc(40vh + 6px)}\nbody.ed-on.ed-min #hudBottom{bottom:60px}\n.ed-keys{display:none}\n.ed-tabs{padding:6px}.ed-tabs button{font-size:12px;padding:6px 2px;min-height:34px}\n#joy{width:92px;height:92px;left:14px}\n.hs-node{width:38px;height:38px;font-size:13px}}\n#builder{position:fixed;inset:0;z-index:90;background:#eef1f7;color:#0f172a;overflow:auto;-webkit-user-select:text;user-select:text;font-size:15px}\n#builder[hidden]{display:none}\n.bwrap{display:grid;grid-template-columns:250px minmax(0,1fr);min-height:100%}\n.bside{background:#0f172a;color:#e2e8f0;padding:20px 14px;display:flex;flex-direction:column;gap:18px;position:sticky;top:0;height:100vh}\n.blogo{font-weight:900;font-size:17px;line-height:1.2}.blogo b{color:#a78bfa}\n.bside nav{display:flex;flex-direction:column;gap:6px}\n.bside nav button{display:flex;align-items:center;gap:10px;text-align:left;border:0;border-radius:12px;padding:11px 12px;background:transparent;color:#cbd5e1;font:700 14px Inter,sans-serif;cursor:pointer;min-height:44px}\n.bside nav button i{font-style:normal;width:26px;height:26px;border-radius:8px;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;font-weight:900}\n.bside nav button.on{background:#7c3aed;color:#fff}.bside nav button.on i{background:rgba(255,255,255,.25)}\n.bside nav button:disabled{opacity:.4;cursor:default}\n.bside-foot{margin-top:auto;display:flex;flex-direction:column;gap:8px}.bside-foot button{border:0;border-radius:12px;padding:11px;background:#16a34a;color:#fff;font:800 14px Inter,sans-serif;cursor:pointer}\n.bside-foot small{color:#94a3b8;font-size:12px}\n.bmain{padding:28px clamp(16px,4vw,44px) 60px;max-width:1040px;width:100%;display:flex;flex-direction:column;gap:16px}\n.bmain h1{margin:0;font-size:28px;line-height:1.1}.lead{margin:0;color:#475569;max-width:70ch}.pw2{font-family:ui-monospace,monospace;letter-spacing:.25em;background:#ede9fe;color:#5b21b6;padding:2px 8px;border-radius:6px}\n.bcard{background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:12px;box-shadow:0 1px 2px rgba(15,23,42,.05)}\n.bcard h3{margin:0;font-size:16px}\n.bgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}.bgrid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}\n.bf{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:800;color:#334155;text-transform:uppercase;letter-spacing:.03em}\n.bf small{text-transform:none;font-weight:500;color:#64748b;letter-spacing:0}\n.bf input,.bf select,.bf textarea,.rhead input,.qh input,.qh select{font:500 15px Inter,sans-serif;padding:10px 12px;border:1px solid #cbd5e1;border-radius:11px;background:#fff;color:#0f172a;text-transform:none;letter-spacing:0;width:100%}\n.bf textarea{resize:vertical}.bf input.ok{border-color:#86efac;background:#f0fdf4;font-weight:700}\n.bf input:focus,.bf select:focus,.bf textarea:focus{outline:3px solid #c4b5fd;border-color:#7c3aed}\n.bfile{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.bfile small{color:#64748b}.bok{color:#15803d;font-weight:700;font-size:14px}\n.bx{border:0;background:#fee2e2;color:#b91c1c;border-radius:8px;width:32px;height:32px;cursor:pointer}\n.bnums{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}\n.bnum{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:10px 12px;font-weight:800;font-size:14px}\n.bnum div{display:flex;align-items:center;gap:8px}.bnum b{width:28px;text-align:center;font-size:18px;color:#5b21b6}\n.bnum button{width:40px;height:40px;border-radius:11px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font:900 20px Inter,sans-serif;cursor:pointer}.bnum button[data-b=inc]{background:#7c3aed;color:#fff;border-color:#7c3aed}\n.bactions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}\n.bbtn{border:0;border-radius:13px;padding:12px 18px;font:800 14.5px Inter,sans-serif;cursor:pointer;min-height:44px;display:inline-flex;align-items:center;gap:6px}\n.bbtn.primary{background:#7c3aed;color:#fff}.bbtn.primary:hover{background:#6d28d9}.bbtn.big{padding:15px 22px;font-size:16px}\n.bbtn.ghost{background:#fff;border:1px solid #cbd5e1;color:#0f172a}.bbtn.danger{background:#fee2e2;color:#b91c1c}.bbtn.sm{padding:8px 12px;min-height:38px;font-size:13px}\n.bbtn:disabled{opacity:.45;cursor:default}\n.bwarn{background:#fef3c7;border:1px solid #fcd34d;color:#78350f;border-radius:12px;padding:10px 14px;margin:0;flex-basis:100%}\n.glog{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.glog li{display:flex;gap:10px;align-items:center;font-weight:600}\n.glog li span{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;background:#e2e8f0;flex:none}\n.glog .st-ok span{background:#dcfce7;color:#15803d}.glog .st-err span{background:#fee2e2;color:#b91c1c}.glog .st-run span{background:#ede9fe}\n.mini-spin{width:12px;height:12px;border-radius:50%;border:2px solid #c4b5fd;border-top-color:#7c3aed;animation:sp .8s linear infinite;display:block}\n.bsmall{margin:0;color:#64748b;font-size:13px}.bsmall em{color:#7c3aed;font-style:normal}\n.rhead{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.rnum{width:34px;height:34px;border-radius:10px;color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;flex:none}\n.rhead .rname{flex:1;min-width:180px;font-weight:800;font-size:17px}\n.rlet{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:#5b21b6}.rlet input{width:46px;text-align:center;font-weight:900;font-size:18px;text-transform:uppercase;background:#ede9fe;border-color:#c4b5fd}\n.qgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px}\n.qcard{background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:9px}\n.qh{display:flex;gap:6px;align-items:center}.qh b{background:#7c3aed;color:#fff;border-radius:8px;padding:4px 8px;font-size:13px}.qh input{flex:1;font-weight:700}.qh select{width:auto;font-size:13px}\n.bcards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}.tile p{margin:0;color:#475569;font-size:14px}.tile small{color:#64748b}\n@media (max-width:760px){.bwrap{grid-template-columns:1fr}.bside{position:static;height:auto;flex-direction:column}.bside nav{flex-direction:row;overflow-x:auto}.bside nav button{white-space:nowrap;flex:none;padding:8px 10px;font-size:13px}.bside{padding:12px 10px;gap:10px}.bgrid2{grid-template-columns:1fr}}\n.a-set{border:1px solid var(--line);border-radius:14px;padding:10px 12px;display:flex;flex-direction:column;gap:10px;margin:0}\n.a-set legend{font-weight:800;padding:0 6px}\n.a-row{display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:600}.a-row.col{flex-direction:column;align-items:stretch;gap:6px}\n.a-row input[type=checkbox]{width:22px;height:22px;accent-color:#2563eb;flex:none}\n#modalArea,#hudTop,#hudBottom,#toast{zoom:var(--a-zoom,1)}\nbody.a-legible #modalArea,body.a-legible #hudTop,body.a-legible #hudBottom,body.a-legible #toast,body.a-legible #inspect{font-family:Verdana,Tahoma,\"Atkinson Hyperlegible\",Arial,sans-serif!important;letter-spacing:.04em;word-spacing:.14em}\nbody.a-legible .card p,body.a-legible .card .q,body.a-legible .opt{line-height:1.75}\nbody.a-legible .card *,body.a-legible .pill,body.a-legible .btn{font-family:inherit!important}\nbody.a-contrast .card,body.a-contrast .glass,body.a-contrast #edPanel{background:#000!important;border:2px solid #fde047!important;color:#fff!important;backdrop-filter:none}\nbody.a-contrast .muted,body.a-contrast .sub{color:#fff!important}\nbody.a-contrast .pill,body.a-contrast .opt,body.a-contrast .icon,body.a-contrast .field{background:#000!important;color:#fff!important;border:2px solid #fff!important}\nbody.a-contrast .pill.on,body.a-contrast .pill.cur{background:#fde047!important;color:#000!important}\nbody.a-contrast .main{border:2px solid #fff}\nbody.a-contrast .hs-node{border-width:4px;box-shadow:0 0 0 4px #000,0 0 0 8px #fde047}\nbody.a-still *{animation:none!important;transition:none!important}\nbody.a-bigmarks .hs-node{width:62px!important;height:62px!important;font-size:20px!important}\n@media (prefers-reduced-motion:reduce){.hs-node{animation:none}.spin{animation:none}}\n"; document.head.appendChild(st);
  var m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width,initial-scale=1,viewport-fit=cover'; document.head.appendChild(m);
  document.body.insertAdjacentHTML('afterbegin', "\n<div id=\"stage\"><canvas id=\"gl\" tabindex=\"-1\" aria-label=\"3D room\"></canvas><div id=\"markers\"></div></div>\n<div id=\"hudTop\"></div>\n<div id=\"hudBottom\"></div>\n<div id=\"objList\" aria-label=\"Objects\"></div>\n<div id=\"joy\" hidden aria-hidden=\"true\"><div id=\"joyKnob\"></div></div>\n<div id=\"toast\" hidden></div>\n<div id=\"modalArea\"></div>\n<aside id=\"edPanel\" hidden aria-label=\"Editor\"></aside>\n<div id=\"builder\" hidden></div>\n<div id=\"inspect\" hidden><div class=\"insp-card\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"inspTitle\"><div class=\"chead\"><b id=\"inspTitle\"></b><div class=\"row\"><button class=\"icon\" id=\"inspZoomIn\">＋</button><button class=\"icon\" id=\"inspZoomOut\">－</button><button class=\"icon\" id=\"inspClose\" aria-label=\"Close\">✕</button></div></div><div id=\"inspView\"><canvas id=\"inspCanvas\" tabindex=\"0\"></canvas></div><p class=\"muted\" id=\"inspTip\" style=\"margin:0\"></p><p id=\"inspClue\" hidden></p><div id=\"inspAsk\" hidden><p id=\"inspAskTxt\"></p><button class=\"main\" id=\"inspAskBtn\"></button></div></div></div>\n<div id=\"loader\"><div class=\"spin\"></div><div id=\"loaderText\">…</div></div>\n<a id=\"brand\" href=\"#\" target=\"_blank\" rel=\"noreferrer\"></a>\n<div id=\"live\" class=\"sr\" aria-live=\"polite\"></div>\n");
  var gd = document.createElement('script'); gd.id = 'game-data'; gd.type = 'application/json';
  gd.textContent = JSON.stringify(window.__ER3D_DATA__ || {"titolo": "", "introduzione": "", "testoFinale": "", "lingua": "Italiano", "livello": "B1", "autore": "", "pinDocente": "1234", "modalita": "docente", "stanze": [], "scenaIntro3D": {"tipo": "esterno", "larghezza": 14, "profondita": 12, "cielo": "tramonto", "terreno": {"materiale": "erba", "colore": "#4f7d3a", "rilievo": 0.4}, "confine": {"tipo": "alberi", "colore": "#3f7a3a"}, "illuminazione": "tramonto", "nebbia": 0.1, "particelle": "nessuna", "arredi": [], "decorazioni": []}}); document.body.appendChild(gd);
})();
const LINGUE_GOOGLE = [
  { code: 'Italiano', langTag: 'it-IT', label: 'Italiano' },
  { code: 'Inglese', langTag: 'en-US', label: 'Inglese (English)' },
  { code: 'Spagnolo', langTag: 'es-ES', label: 'Spagnolo (Español)' },
  { code: 'Francese', langTag: 'fr-FR', label: 'Francese (Français)' },
  { code: 'Tedesco', langTag: 'de-DE', label: 'Tedesco (Deutsch)' },
  { code: 'Portoghese', langTag: 'pt-PT', label: 'Portoghese (Português)' },
  { code: 'Latino', langTag: 'la', label: 'Latino (Latina)' },
  { code: 'Greco', langTag: 'el-GR', label: 'Greco (Ελληνικά)' },
  { code: 'Russo', langTag: 'ru-RU', label: 'Russo (Русский)' },
  { code: 'Arabo', langTag: 'ar-SA', label: 'Arabo (العربية)' },
  { code: 'Cinese', langTag: 'zh-CN', label: 'Cinese (中文)' },
  { code: 'Giapponese', langTag: 'ja-JP', label: 'Giapponese (日本語)' },
  { code: 'Olandese', langTag: 'nl-NL', label: 'Olandese (Nederlands)' },
  { code: 'Polacco', langTag: 'pl-PL', label: 'Polacco (Polski)' },
  { code: 'Rumeno', langTag: 'ro-RO', label: 'Rumeno (Română)' }
];

function getLocaleStrings(lingua) {
  const map = {
    Inglese: {
      startMission: 'Start Escape Room',
      introTitle: 'Mission Briefing',
      roomLabel: 'Room',
      hotspotLocked: 'Hotspot #{num} is locked: solve Hotspot #{prev} first!',
      hotspotSolvedBadge: 'Solved',
      verifyBtn: 'Check Answer',
      nextHotspotBtn: 'Go to Next Hotspot',
      correctMsg: 'Correct! Next step unlocked.',
      wrongMsg: 'Not quite right. Check the hint and try again!',
      hintLabel: 'Hint',
      ruleLabel: 'Language & Study Focus',
      externalIntro: 'Complete the external activity below. At the end of the game you will receive a secret password to unlock the next hotspot!',
      openExternalNewTab: 'Open activity in a new tab',
      externalDoneBtn: 'I completed the activity → Continue',
      unlockNextTitle: 'Unlock Hotspot #{num}',
      unlockNextDesc: 'Enter the password you obtained at the end of the previous external game:',
      unlockBtn: 'Unlock',
      wrongPassMsg: 'Incorrect password! Complete the previous game to get the exact code.',
      keyModalTitle: 'Secret Lock Discovered!',
      keyModalDesc: 'Enter the password found by solving the room riddles:',
      keyUnlockedMsg: 'Lock opened! Room letter revealed:',
      finalBtn: 'Final Password',
      finalTitle: 'Unlock the Final Exit!',
      finalDesc: 'Combine the secret letters collected across all rooms to escape:',
      victoryTitle: 'Congratulations! You Escaped!',
      victoryDesc: 'You solved every riddle and completed the 360° Escape Room!',
      replayBtn: 'Play Again',
      listenBtn: 'Listen (TTS)',
      dragTip: 'Drag around to look 360° • Move objects to uncover hidden riddles, clues & keys',
      north: 'North',
      east: 'East',
      south: 'South',
      west: 'West',
      teacherPinBtn: 'Teacher',
      teacherTitle: 'Teacher Control Panel',
      teacherPinPrompt: 'Enter Teacher PIN (default: 1234):',
      solutionsTitle: 'Room Solutions & Passwords',
      objectDefault: 'Mysterious Object',
      keyDefault: 'Secret Lock',
      questionDefault: 'Riddle',
      allRiddlesKeyReward: 'All riddles solved! Secret Key Code obtained: {codes}. Move the objects in the room to uncover the hidden lock (🔑) and enter this code!',
      allRiddlesLetterReward: 'All riddles solved! Room letter unlocked: {letter}',
      earnedCodeBadge: 'Key Code',
      collectedLettersLabel: 'Collected room letters',
      lockedModalTitle: 'Riddle Locked!',
      lockedFirstMsg: 'You must first find and solve Riddle #1! Look carefully around the room and drag the objects to uncover where it is hidden.',
      lockedPrevMsg: 'You must first find and solve Riddle #{prev} (starting from #1)! Drag the objects in the room to uncover hidden riddles.',
      solvedSearchNextMsg: 'Correct! Now search the room for Riddle #{next}: it may be hidden under one of the objects!',
      exploreRoomBtn: 'Explore the Room',
      roomCompletedTitle: 'Room Completed!',
      roomCompletedDesc: 'You unlocked the secret letter "{letter}"! Moving to the next room...',
      movingToFinalDesc: 'You unlocked the final letter "{letter}"! Entering the Final Exit Scene...',
      continueNextSceneBtn: 'Continue Now →',
      clueModalTitle: 'Hidden Clue Discovered!',
      gotItBtn: 'Got it',
      introSceneBadge: 'Introductory Scene 360°',
      finalSceneBadge: 'Final Exit Scene 360°',
      recapTitle: 'Mission Accomplished — Final Summary',
      recapSubtitle: 'Here is the complete dossier of everything you discovered and solved:',
      recapPasswordLabel: 'Unlocked Final Password',
      recapStatsTime: 'Time',
      recapStatsRooms: 'Rooms',
      recapStatsRiddles: 'Riddles Solved',
      recapStatsClues: 'Clues & Keys Found',
      recapRoomRiddles: 'Solved Riddles & Answers',
      recapRoomDiscoveries: 'Uncovered Clues & Keys',
      recapNoDiscoveries: 'No hidden items in this room',
      viewRecapBtn: 'View Final Summary',
      iframeCodeLabel: 'Enter the secret code obtained at the end of the game to unlock the next question:',
      iframeCodePlaceholder: 'Enter code from the game...',
      iframeVerifyBtn: 'Verify Code & Unlock Next',
      roomLockedTitle: 'Room Locked!',
      roomLockedMsg: 'Room #{num} is locked with a padlock! You must complete all riddles in Room #{prev} before you can enter and explore it.',
      finalLockedMsg: 'The Final Exit Scene is locked with a padlock! Complete all rooms first to unlock the final portal.',
      gyroBtn: 'Gyroscope',
      gyroActiveToast: 'Move your phone around to explore in 360°!',
      gyroVirtualToast: 'Virtual Gyroscope active: move your pointer to look around in 360°!',
      gyroUnavailableMsg: 'Motion sensor permission denied or HTTPS required on iOS.',
      gyroLocalFileMsg: 'Mobile browsers block gyroscope sensors on local files (file://). Upload the HTML to an HTTPS host (e.g. Netlify Drop, GitHub Pages) or drag with your finger.',
      videoAudioOn: 'Audio On',
      videoAudioOff: 'Muted',
      openSceneCardBtn: 'Open Panel',
      teacherModeBadge: 'Teacher Mode: All Rooms Open',
      studentSimBtn: 'Student Lock View',
      visitRoomBtn: 'Visit Room',
      musicBtn: 'Music'
    },
    Spagnolo: {
      startMission: 'Comenzar Escape Room',
      introTitle: 'Misión Inicial',
      roomLabel: 'Sala',
      hotspotLocked: 'Punto #{num} bloqueado: ¡resuelve primero el Punto #{prev}!',
      hotspotSolvedBadge: 'Resuelto',
      verifyBtn: 'Comprobar respuesta',
      nextHotspotBtn: 'Ir al siguiente punto',
      correctMsg: '¡Correcto! Siguiente paso desbloqueado.',
      wrongMsg: 'Respuesta incorrecta. ¡Mira la pista e inténtalo de nuevo!',
      hintLabel: 'Pista',
      ruleLabel: 'Regla y contenido',
      externalIntro: 'Completa el juego externo. ¡Al finalizar obtendrás una contraseña para abrir el siguiente punto!',
      openExternalNewTab: 'Abrir juego en una pestaña nueva',
      externalDoneBtn: 'He completado el juego → Continuar',
      unlockNextTitle: 'Desbloquear Punto #{num}',
      unlockNextDesc: 'Introduce la contraseña obtenida al final del juego externo anterior:',
      unlockBtn: 'Desbloquear',
      wrongPassMsg: '¡Contraseña incorrecta!',
      keyModalTitle: '¡Cerradura secreta descubierta!',
      keyModalDesc: 'Introduce la contraseña obtenida en los enigmas:',
      keyUnlockedMsg: '¡Cerradura abierta! Letra desbloqueada:',
      finalBtn: 'Contraseña Final',
      finalTitle: '¡Abre la salida final!',
      finalDesc: 'Une las letras recogidas en cada sala para escapar:',
      victoryTitle: '¡Felicidades! ¡Has escapado!',
      victoryDesc: 'Has resuelto todos los enigmas de la Escape Room 360°.',
      replayBtn: 'Jugar de nuevo',
      listenBtn: 'Escuchar (TTS)',
      dragTip: 'Arrastra para mirar en 360° • Mueve los objetos para descubrir enigmas, pistas y llaves',
      north: 'Norte',
      east: 'Este',
      south: 'Sur',
      west: 'Oeste',
      teacherPinBtn: 'Docente',
      teacherTitle: 'Panel del Docente',
      teacherPinPrompt: 'Introduce el PIN docente (1234):',
      solutionsTitle: 'Soluciones y Contraseñas',
      objectDefault: 'Objeto Misterioso',
      keyDefault: 'Cerradura Secreta',
      questionDefault: 'Enigma',
      allRiddlesKeyReward: '¡Todos los enigmas resueltos! Código de llave obtenido: {codes}. ¡Mueve los objetos para encontrar la cerradura oculta (🔑) e introduce este código!',
      allRiddlesLetterReward: '¡Todos los enigmas resueltos! Letra desbloqueada: {letter}',
      earnedCodeBadge: 'Código Llave',
      collectedLettersLabel: 'Letras recogidas',
      lockedModalTitle: '¡Enigma bloqueado!',
      lockedFirstMsg: '¡Primero debes buscar y resolver el Enigma #1! Explora la sala y mueve los objetos para descubrir dónde se esconde.',
      lockedPrevMsg: '¡Primero debes buscar y resolver el Enigma #{prev} (empezando por el #1)! Mueve los objetos para descubrir los enigmas ocultos.',
      solvedSearchNextMsg: '¡Correcto! Ahora busca el Enigma #{next} en la sala: ¡puede estar escondido debajo de algún objeto!',
      exploreRoomBtn: 'Explorar la sala',
      roomCompletedTitle: '¡Sala completada!',
      roomCompletedDesc: '¡Has desbloqueado la letra secreta "{letter}"! Pasando a la siguiente sala...',
      movingToFinalDesc: '¡Has desbloqueado la última letra "{letter}"! Entrando en la Escena Final...',
      continueNextSceneBtn: 'Continuar ahora →',
      clueModalTitle: '¡Pista oculta descubierta!',
      gotItBtn: 'Entendido',
      introSceneBadge: 'Escena Introductoria 360°',
      finalSceneBadge: 'Scena Final 360°',
      recapTitle: '¡Misión Cumplida! — Resumen Final',
      recapSubtitle: 'Aquí tienes todos los datos, pistas y respuestas que has recogido:',
      recapPasswordLabel: 'Contraseña Final Desbloqueada',
      recapStatsTime: 'Tiempo',
      recapStatsRooms: 'Salas',
      recapStatsRiddles: 'Enigmas Resueltos',
      recapStatsClues: 'Pistas y Llaves',
      recapRoomRiddles: 'Enigmas y Respuestas',
      recapRoomDiscoveries: 'Pistas y Llaves Descubiertas',
      recapNoDiscoveries: 'Sin elementos ocultos en esta sala',
      viewRecapBtn: 'Ver Resumen Final',
      iframeCodeLabel: 'Introduce el código secreto obtenido al final del juego para desbloquear la siguiente pregunta:',
      iframeCodePlaceholder: 'Código obtenido en el juego...',
      iframeVerifyBtn: 'Verificar Código y Continuar',
      roomLockedTitle: '¡Sala Bloqueada!',
      roomLockedMsg: '¡La Sala #{num} está cerrada con candado! Debes completar todos los enigmas de la Sala #{prev} antes de poder explorarla.',
      finalLockedMsg: '¡La Escena Final está cerrada con candado! Completa primero todas las salas para desbloquear la salida.',
      gyroBtn: 'Giroscopio',
      gyroActiveToast: '¡Mueve el móvil para explorar en 360°!',
      gyroVirtualToast: 'Giroscopio virtual activo: ¡mueve el puntero para mirar en 360°!',
      gyroUnavailableMsg: 'Permiso de movimiento denegado o se requiere HTTPS en iOS.',
      gyroLocalFileMsg: 'Los navegadores móviles bloquean el giroscopio en archivos locales (file://). Súbelo a un enlace HTTPS o arrastra con el dedo.',
      videoAudioOn: 'Audio activado',
      videoAudioOff: 'Silenciado',
      openSceneCardBtn: 'Abrir panel',
      teacherModeBadge: 'Modo Docente: Salas Abiertas',
      studentSimBtn: 'Vista Estudiante',
      visitRoomBtn: 'Visitar Sala',
      musicBtn: 'Música'
    },
    Francese: {
      startMission: 'Commencer l’Escape Game',
      introTitle: 'Briefing de Mission',
      roomLabel: 'Salle',
      hotspotLocked: 'Point #{num} verrouillé : résous d’abord le Point #{prev} !',
      hotspotSolvedBadge: 'Résolu',
      verifyBtn: 'Vérifier la réponse',
      nextHotspotBtn: 'Point suivant',
      correctMsg: 'Bravo ! Étape suivante débloquée.',
      wrongMsg: 'Ce n’est pas tout à fait ça. Regarde l’indice et réessaie !',
      hintLabel: 'Indice',
      ruleLabel: 'Règle et notions',
      externalIntro: 'Termine l’activité externe ci-dessous. Tu obtiendras un mot de passe à la fin pour débloquer le point suivant !',
      openExternalNewTab: 'Ouvrir l’activité dans un nouvel onglet',
      externalDoneBtn: 'J’ai terminé l’activité → Continuer',
      unlockNextTitle: 'Débloquer le Point #{num}',
      unlockNextDesc: 'Saisis le mot de passe obtenu à la fin du jeu externe précédent :',
      unlockBtn: 'Débloquer',
      wrongPassMsg: 'Mot de passe incorrect !',
      keyModalTitle: 'Serrure secrète découverte !',
      keyModalDesc: 'Saisis le mot de passe trouvé grâce aux énigmes :',
      keyUnlockedMsg: 'Serrure ouverte ! Lettre révélée :',
      finalBtn: 'Mot de passe final',
      finalTitle: 'Ouvre la sortie finale !',
      finalDesc: 'Assemble les lettres collectées dans chaque salle pour t’échapper :',
      victoryTitle: 'Félicitations ! Tu t’es échappé !',
      victoryDesc: 'Tu as résolu toutes les énigmes de l’Escape Room 360°.',
      replayBtn: 'Rejouer',
      listenBtn: 'Écouter (TTS)',
      dragTip: 'Fais glisser pour regarder à 360° • Déplace les objets pour révéler énigmes, indices et clés',
      north: 'Nord',
      east: 'Est',
      south: 'Sud',
      west: 'Ouest',
      teacherPinBtn: 'Enseignant',
      teacherTitle: 'Espace Enseignant',
      teacherPinPrompt: 'Code PIN enseignant (1234) :',
      solutionsTitle: 'Solutions et Mots de passe',
      objectDefault: 'Objet Mystérieux',
      keyDefault: 'Serrure Secrète',
      questionDefault: 'Énigme',
      allRiddlesKeyReward: 'Toutes les énigmes sont résolues ! Code de la clé obtenu : {codes}. Déplace les objets pour trouver la serrure cachée (🔑) et saisis ce code !',
      allRiddlesLetterReward: 'Toutes les énigmes sont résolues ! Lettre débloquée : {letter}',
      earnedCodeBadge: 'Code Clé',
      collectedLettersLabel: 'Lettres collectées',
      lockedModalTitle: 'Énigme verrouillée !',
      lockedFirstMsg: 'Tu dois d’abord chercher et résoudre l’Énigme #1 ! Explore la pièce et déplace les objets pour découvrir où elle est cachée.',
      lockedPrevMsg: 'Tu dois d’abord chercher et résoudre l’Énigme #{prev} (en commençant par la #1) ! Déplace les objets pour révéler les énigmes cachées.',
      solvedSearchNextMsg: 'Bravo ! Va maintenant chercher l’Énigme #{next} dans la salle : elle est peut-être cachée sous un objet !',
      exploreRoomBtn: 'Explorer la salle',
      roomCompletedTitle: 'Salle terminée !',
      roomCompletedDesc: 'Tu as débloqué la lettre secrète « {letter} » ! Passage automatique à la salle suivante...',
      movingToFinalDesc: 'Tu as débloqué la dernière lettre « {letter} » ! Accès à la Scène Finale...',
      continueNextSceneBtn: 'Continuer maintenant →',
      clueModalTitle: 'Indice caché découvert !',
      gotItBtn: 'Compris',
      introSceneBadge: 'Scène d’introduction 360°',
      finalSceneBadge: 'Scène finale 360°',
      recapTitle: 'Mission Accomplie — Bilan Final',
      recapSubtitle: 'Voici le récapitulatif complet de toutes les données collectées :',
      recapPasswordLabel: 'Mot de passe final débloqué',
      recapStatsTime: 'Temps',
      recapStatsRooms: 'Salles',
      recapStatsRiddles: 'Énigmes résolues',
      recapStatsClues: 'Indices et clés',
      recapRoomRiddles: 'Énigmes et réponses',
      recapRoomDiscoveries: 'Indices et clés découverts',
      recapNoDiscoveries: 'Aucun élément caché dans cette salle',
      viewRecapBtn: 'Voir le bilan final',
      iframeCodeLabel: 'Saisis le code secret obtenu à la fin du jeu pour débloquer la question suivante :',
      iframeCodePlaceholder: 'Code obtenu dans le jeu...',
      iframeVerifyBtn: 'Vérifier le code et continuer',
      roomLockedTitle: 'Salle Verrouillée !',
      roomLockedMsg: 'La Salle #{num} est fermée par un cadenas ! Tu dois d’abord terminer toutes les énigmes de la Salle #{prev} pour pouvoir l’explorer.',
      finalLockedMsg: 'La Scène Finale est fermée par un cadenas ! Termine d’abord toutes les salles pour débloquer la sortie.',
      gyroBtn: 'Gyroscope',
      gyroActiveToast: 'Bouge ton téléphone pour explorer à 360° !',
      gyroVirtualToast: 'Gyroscope virtuel actif : déplace le curseur pour regarder à 360° !',
      gyroUnavailableMsg: 'Autorisation de mouvement refusée ou HTTPS requis sur iOS.',
      gyroLocalFileMsg: 'Les navigateurs mobiles bloquent le gyroscope sur les fichiers locaux (file://). Héberge le fichier en HTTPS ou fais glisser avec le doigt.',
      videoAudioOn: 'Son activé',
      videoAudioOff: 'Muet',
      openSceneCardBtn: 'Ouvrir le panneau',
      teacherModeBadge: 'Mode Enseignant : Salles Ouvertes',
      studentSimBtn: 'Vue Élève',
      visitRoomBtn: 'Visiter la salle',
      musicBtn: 'Musique'
    },
    Tedesco: {
      startMission: 'Escape Room starten',
      introTitle: 'Missions-Briefing',
      roomLabel: 'Raum',
      hotspotLocked: 'Punkt #{num} ist gesperrt: Löse zuerst Punkt #{prev}!',
      hotspotSolvedBadge: 'Gelöst',
      verifyBtn: 'Antwort prüfen',
      nextHotspotBtn: 'Zum nächsten Punkt',
      correctMsg: 'Richtig! Nächster Schritt freigeschaltet.',
      wrongMsg: 'Leider falsch. Schau dir den Hinweis an und versuche es erneut!',
      hintLabel: 'Hinweis',
      ruleLabel: 'Regel & Lerninhalt',
      externalIntro: 'Schließe das externe Spiel ab. Am Ende erhältst du ein Passwort für den nächsten Punkt!',
      openExternalNewTab: 'Spiel in neuem Tab öffnen',
      externalDoneBtn: 'Spiel abgeschlossen → Weiter',
      unlockNextTitle: 'Punkt #{num} freischalten',
      unlockNextDesc: 'Gib das Passwort ein, das du am Ende des vorherigen Spiels erhalten hast:',
      unlockBtn: 'Freischalten',
      wrongPassMsg: 'Falsches Passwort!',
      keyModalTitle: 'Geheimes Schloss entdeckt!',
      keyModalDesc: 'Gib das Passwort aus den Rätseln ein:',
      keyUnlockedMsg: 'Schloss geöffnet! Buchstabe freigeschaltet:',
      finalBtn: 'Endpasswort',
      finalTitle: 'Öffne den Ausgang!',
      finalDesc: 'Kombiniere alle gesammelten Buchstaben, um zu entkommen:',
      victoryTitle: 'Glückwunsch! Du bist entkommen!',
      victoryDesc: 'Du hast alle Rätsel im 360° Escape Room gelöst!',
      replayBtn: 'Nochmal spielen',
      listenBtn: 'Anhören (TTS)',
      dragTip: 'Ziehen für 360°-Rundumsicht • Objekte verschieben, um Rätsel, Hinweise & Schlüssel zu finden',
      north: 'Norden',
      east: 'Osten',
      south: 'Süden',
      west: 'Westen',
      teacherPinBtn: 'Lehrkraft',
      teacherTitle: 'Lehrerbereich',
      teacherPinPrompt: 'Lehrer-PIN eingeben (1234):',
      solutionsTitle: 'Lösungen & Passwörter',
      objectDefault: 'Geheimnisvolles Objekt',
      keyDefault: 'Geheimschloss',
      questionDefault: 'Rätsel',
      allRiddlesKeyReward: 'Alle Rätsel gelöst! Schlüsselcode erhalten: {codes}. Verschiebe die Objekte im Raum, finde das versteckte Schloss (🔑) und gib diesen Code ein!',
      allRiddlesLetterReward: 'Alle Rätsel gelöst! Raumbuchstabe freigeschaltet: {letter}',
      earnedCodeBadge: 'Schlüsselcode',
      collectedLettersLabel: 'Gesammelte Buchstaben',
      lockedModalTitle: 'Rätsel gesperrt!',
      lockedFirstMsg: 'Du musst zuerst Rätsel #1 suchen und lösen! Sieh dich im Raum um und verschiebe die Objekte, um es zu finden.',
      lockedPrevMsg: 'Du musst zuerst Rätsel #{prev} (beginnend mit #1) suchen und lösen! Verschiebe die Objekte im Raum.',
      solvedSearchNextMsg: 'Richtig! Suche jetzt Rätsel #{next} im Raum: Es könnte unter einem Objekt versteckt sein!',
      exploreRoomBtn: 'Raum erkunden',
      roomCompletedTitle: 'Raum abgeschlossen!',
      roomCompletedDesc: 'Du hast den geheimen Buchstaben „{letter}“ freigeschaltet! Weiter zum nächsten Raum...',
      movingToFinalDesc: 'Du hast den letzten Buchstaben „{letter}“ freigeschaltet! Weiter zur Schlussszene...',
      continueNextSceneBtn: 'Jetzt weiter →',
      clueModalTitle: 'Versteckter Hinweis entdeckt!',
      gotItBtn: 'Verstanden',
      introSceneBadge: 'Einführungsszene 360°',
      finalSceneBadge: 'Schlussszene 360°',
      recapTitle: 'Mission erfüllt — Gesamtauswertung',
      recapSubtitle: 'Hier sind alle gesammelten Daten, Hinweise und Lösungen im Überblick:',
      recapPasswordLabel: 'Freigeschaltetes Endpasswort',
      recapStatsTime: 'Zeit',
      recapStatsRooms: 'Räume',
      recapStatsRiddles: 'Gelöste Rätsel',
      recapStatsClues: 'Hinweise & Schlüssel',
      recapRoomRiddles: 'Gelöste Rätsel & Antworten',
      recapRoomDiscoveries: 'Entdeckte Hinweise & Schlüssel',
      recapNoDiscoveries: 'Keine versteckten Objekte in diesem Raum',
      viewRecapBtn: 'Auswertung ansehen',
      iframeCodeLabel: 'Gib den Geheimcode ein, den du am Ende des Spiels erhalten hast, um die nächste Frage freizuschalten:',
      iframeCodePlaceholder: 'Code aus dem Spiel...',
      iframeVerifyBtn: 'Code prüfen & weiter',
      roomLockedTitle: 'Raum Gesperrt!',
      roomLockedMsg: 'Raum #{num} ist mit einem Schloss gesperrt! Schließe zuerst alle Rätsel in Raum #{prev} ab, bevor du ihn erkunden kannst.',
      finalLockedMsg: 'Die Schlussszene ist mit einem Schloss gesperrt! Schließe zuerst alle Räume ab, um den Ausgang freizuschalten.',
      gyroBtn: 'Gyroskop',
      gyroActiveToast: 'Bewege dein Handy, um dich in 360° umzusehen!',
      gyroVirtualToast: 'Virtuelles Gyroskop aktiv: Bewege den Mauszeiger für 360°-Rundumsicht!',
      gyroUnavailableMsg: 'Bewegungsberechtigung verweigert oder HTTPS unter iOS erforderlich.',
      gyroLocalFileMsg: 'Mobile Browser blockieren das Gyroskop bei lokalen Dateien (file://). Öffne die Datei über HTTPS oder ziehe mit dem Finger.',
      videoAudioOn: 'Ton an',
      videoAudioOff: 'Stumm',
      openSceneCardBtn: 'Fenster öffnen',
      teacherModeBadge: 'Lehrmodus: Alle Räume offen',
      studentSimBtn: 'Schüleransicht',
      visitRoomBtn: 'Raum besuchen',
      musicBtn: 'Musik'
    },
    Italiano: {
      startMission: 'Inizia l’Escape Room',
      introTitle: 'Scena Introduttiva',
      roomLabel: 'Stanza',
      hotspotLocked: 'Hotspot #{num} bloccato: risolvi prima l’Hotspot #{prev}!',
      hotspotSolvedBadge: 'Risolto',
      verifyBtn: 'Verifica Risposta',
      nextHotspotBtn: 'Vai all’Hotspot successivo',
      correctMsg: 'Esatto! Passaggio successivo sbloccato.',
      wrongMsg: 'Risposta non corretta. Leggi il suggerimento e riprova!',
      hintLabel: 'Suggerimento',
      ruleLabel: 'Regola e Approfondimento',
      externalIntro: 'Completa il gioco esterno qui sotto. Al termine riceverai una password segreta da inserire nell’hotspot successivo!',
      openExternalNewTab: 'Apri gioco in una nuova scheda',
      externalDoneBtn: 'Ho completato il gioco → Continua',
      unlockNextTitle: 'Sblocca Hotspot #{num}',
      unlockNextDesc: 'Inserisci la password ottenuta al termine del gioco esterno precedente:',
      unlockBtn: 'Sblocca',
      wrongPassMsg: 'Password errata! Completa il gioco precedente per ottenere il codice esatto.',
      keyModalTitle: 'Serratura Segreta Scoperta!',
      keyModalDesc: 'Inserisci la password ricavata risolvendo gli enigmi:',
      keyUnlockedMsg: 'Serratura aperta! Lettera della stanza sbloccata:',
      finalBtn: 'Password Finale',
      finalTitle: 'Scena Finale — Sblocca l’Uscita!',
      finalDesc: 'Unisci le lettere segrete raccolte in ogni stanza per aprire il portale finale:',
      victoryTitle: 'Complimenti! Sei uscito!',
      victoryDesc: 'Hai risolto tutti gli enigmi e completato l’Escape Room a 360°!',
      replayBtn: 'Gioca di nuovo',
      listenBtn: 'Ascolta (TTS)',
      dragTip: 'Trascina per esplorare a 360° • Sposta gli oggetti per scoprire enigmi, indizi e chiavi',
      north: 'Nord',
      east: 'Est',
      south: 'Sud',
      west: 'Ovest',
      teacherPinBtn: 'Docente',
      teacherTitle: 'Area Docente',
      teacherPinPrompt: 'Inserisci il PIN Docente (default: 1234):',
      solutionsTitle: 'Soluzioni e Password',
      objectDefault: 'Oggetto Misterioso',
      keyDefault: 'Serratura Segreta',
      questionDefault: 'Enigma',
      allRiddlesKeyReward: 'Tutti i quesiti risolti! Codice chiave ottenuto: {codes}. Sposta gli oggetti nella stanza per trovare la serratura nascosta (🔑) e inserisci questo codice!',
      allRiddlesLetterReward: 'Tutti i quesiti risolti! Lettera della stanza sbloccata: {letter}',
      earnedCodeBadge: 'Codice Chiave',
      collectedLettersLabel: 'Lettere raccolte',
      lockedModalTitle: 'Enigma Bloccato!',
      lockedFirstMsg: 'Devi prima cercare e risolvere l’enigma #1! Guardati intorno nella stanza e sposta gli oggetti per scoprire dove si nasconde.',
      lockedPrevMsg: 'Devi prima cercare e risolvere l’enigma #{prev} (partendo dal #1)! Sposta gli oggetti nella stanza per scoprire gli enigmi nascosti.',
      solvedSearchNextMsg: 'Esatto! Ora vai a cercare l’enigma #{next}: potrebbe essere nascosto sotto qualche oggetto nella stanza!',
      exploreRoomBtn: 'Esplora la stanza',
      roomCompletedTitle: 'Stanza Completata!',
      roomCompletedDesc: 'Hai sbloccato la lettera segreta "{letter}"! Passaggio automatico alla stanza successiva...',
      movingToFinalDesc: 'Hai sbloccato l’ultima lettera "{letter}"! Ingresso automatico nella Scena Finale...',
      continueNextSceneBtn: 'Prosegui subito →',
      clueModalTitle: 'Indizio Nascosto Scoperto!',
      gotItBtn: 'Ho capito',
      introSceneBadge: 'Scena Introduttiva 360°',
      finalSceneBadge: 'Scena Finale 360°',
      recapTitle: 'Missione Compiuta — Riepilogo Finale',
      recapSubtitle: 'Ecco il dossier completo con tutti i dati, le lettere, gli enigmi e gli indizi raccolti:',
      recapPasswordLabel: 'Password Finale Sbloccata',
      recapStatsTime: 'Tempo',
      recapStatsRooms: 'Stanze',
      recapStatsRiddles: 'Enigmi Risolti',
      recapStatsClues: 'Indizi e Chiavi',
      recapRoomRiddles: 'Enigmi Risolti e Risposte',
      recapRoomDiscoveries: 'Indizi e Chiavi Raccolti',
      recapNoDiscoveries: 'Nessun elemento nascosto in questa stanza',
      viewRecapBtn: 'Vedi Riepilogo Finale',
      iframeCodeLabel: 'Inserisci il codice segreto ottenuto risolvendo il gioco per sbloccare la domanda successiva:',
      iframeCodePlaceholder: 'Inserisci il codice ottenuto...',
      iframeVerifyBtn: 'Verifica Codice e Sblocca',
      roomLockedTitle: 'Stanza Chiusa con Lucchetto!',
      roomLockedMsg: 'La Stanza #{num} è chiusa con il lucchetto e non è ancora esplorabile! Devi prima completare tutti gli enigmi della Stanza #{prev}.',
      finalLockedMsg: 'La Scena Finale è chiusa con il lucchetto! Completa prima tutte le stanze per poter accedere al portale finale.',
      gyroBtn: 'Giroscopio',
      gyroActiveToast: 'Muovi il cellulare intorno a te per esplorare la scena a 360°!',
      gyroVirtualToast: 'Giroscopio virtuale attivo: muovi il puntatore per esplorare a 360°!',
      gyroUnavailableMsg: 'Permesso sensori negato o connessione HTTPS richiesta su iOS.',
      gyroLocalFileMsg: 'Su smartphone i browser bloccano il giroscopio nei file aperti in locale (file://). Carica l’HTML su un host HTTPS (es. Netlify Drop, GitHub Pages) oppure esplora trascinando con il dito.',
      videoAudioOn: 'Audio attivo',
      videoAudioOff: 'Audio muto',
      openSceneCardBtn: 'Apri scheda',
      teacherModeBadge: 'Modalità Docente: Stanze Aperte',
      studentSimBtn: 'Simula Studente',
      visitRoomBtn: 'Visita Stanza',
      musicBtn: 'Musica'
    }
  };
  return map[lingua] || map.Inglese;
}

const SCENE_MUSIC_MOODS = [
  { id: 'mistero', label: 'Mistero & Indagine', bpm: 76, wave: 'triangle', scale: [293.66, 329.63, 349.23, 392.00, 440.00, 523.25, 587.33], chords: [[146.83, 174.61, 220.00], [130.81, 164.81, 196.00], [116.54, 146.83, 174.61], [130.81, 164.81, 220.00]] },
  { id: 'avventura', label: 'Avventura Epica', bpm: 96, wave: 'triangle', scale: [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33], chords: [[130.81, 164.81, 196.00], [196.00, 246.94, 293.66], [220.00, 261.63, 329.63], [174.61, 220.00, 261.63]] },
  { id: 'storico', label: 'Storico / Rinascimentale', bpm: 84, wave: 'sine', scale: [220.00, 246.94, 261.63, 329.63, 349.23, 440.00, 493.88], chords: [[110.00, 130.81, 164.81], [146.83, 174.61, 220.00], [164.81, 196.00, 246.94], [110.00, 130.81, 164.81]] },
  { id: 'scifi', label: 'Sci-Fi & Spazio', bpm: 68, wave: 'sine', scale: [349.23, 392.00, 440.00, 493.88, 523.25, 659.25, 783.99], chords: [[174.61, 220.00, 261.63], [196.00, 246.94, 293.66], [164.81, 196.00, 246.94], [146.83, 174.61, 220.00]] },
  { id: 'natura', label: 'Natura & Magia', bpm: 74, wave: 'sine', scale: [329.63, 369.99, 415.30, 493.88, 554.37, 659.25, 739.99], chords: [[164.81, 207.65, 246.94], [220.00, 277.18, 329.63], [185.00, 220.00, 277.18], [246.94, 311.13, 369.99]] },
  { id: 'tensione', label: 'Suspense & Enigmi', bpm: 88, wave: 'triangle', scale: [261.63, 277.18, 311.13, 349.23, 392.00, 415.30, 523.25], chords: [[130.81, 155.56, 196.00], [138.59, 174.61, 207.65], [155.56, 196.00, 233.08], [130.81, 155.56, 196.00]] },
  { id: 'vittoria', label: 'Trionfo & Scoperta', bpm: 104, wave: 'triangle', scale: [293.66, 329.63, 369.99, 440.00, 493.88, 587.33, 659.25], chords: [[146.83, 185.00, 220.00], [196.00, 246.94, 293.66], [220.00, 277.18, 329.63], [146.83, 185.00, 220.00]] },
  { id: 'rilassante', label: 'Studio & Concentrazione', bpm: 70, wave: 'sine', scale: [349.23, 392.00, 440.00, 523.25, 587.33, 698.46], chords: [[174.61, 220.00, 261.63], [146.83, 174.61, 220.00], [196.00, 233.08, 293.66], [130.81, 164.81, 233.08]] }
];

function inferMoodFromSceneText(text, fallbackMood) {
  const s = String(text || '').toLowerCase();
  if (/spazi|marte|futur|cyber|sci-fi|laborator|robot|stella|astronav/.test(s)) return 'scifi';
  if (/castell|stori|rinascim|antic|roma|grec|medioev|museo|imper|re\b/.test(s)) return 'storico';
  if (/mister|segret|enigm|ombra|notte|detective|indag|cript/.test(s)) return 'mistero';
  if (/foresta|natur|magi|bosco|giardin|mare|oceano|fiab/.test(s)) return 'natura';
  if (/fuga|pericol|corsa|allarm|tensi|trappol/.test(s)) return 'tensione';
  if (/vittori|trionf|uscita|portale|final|tesoro/.test(s)) return 'vittoria';
  return fallbackMood || 'avventura';
}

function createSceneMusicController() {
  let ctx = null;
  let timerId = null;
  let htmlAudio = null;
  let activeSig = '';
  let stepIdx = 0;
  let master = null;
  function ensureCtx() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) {
      ctx = new AudioCtx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4;
      master = ctx.createGain(); master.gain.value = 3.2;
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    return ctx;
  }
  // da chiamare dentro un gesto dell'utente (necessario su iPhone/Android)
  function unlock() {
    const c = ensureCtx(); if (!c) return;
    try { const b = c.createBuffer(1, 1, 22050); const src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0); } catch (e) {}
  }

  function stop() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (htmlAudio) {
      try { htmlAudio.pause(); htmlAudio.src = ''; } catch (e) {}
      htmlAudio = null;
    }
    activeSig = '';
  }

  function play(audioSpec, muted) {
    if (!audioSpec || muted) {
      stop();
      return;
    }
    const vol = Math.max(0.05, Math.min(1, audioSpec.volume !== undefined ? audioSpec.volume : 0.4));
    const sig = audioSpec.type === 'file'
      ? 'file:' + (audioSpec.url || '') + ':' + vol
      : 'gen:' + (audioSpec.mood || 'mistero') + ':' + (audioSpec.seed || 1) + ':' + vol;

    if (activeSig === sig) {
      if (htmlAudio && htmlAudio.paused) htmlAudio.play().catch(function () {});
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
      return;
    }

    stop();
    activeSig = sig;

    if (audioSpec.type === 'file' && audioSpec.url) {
      const a = new Audio(audioSpec.url);
      a.loop = true;
      a.volume = vol;
      htmlAudio = a;
      a.play().catch(function () { activeSig = ''; });
      return;
    }

    if (!ensureCtx()) return;

    const preset = SCENE_MUSIC_MOODS.find(m => m.id === audioSpec.mood) || SCENE_MUSIC_MOODS[0];
    let seedVal = (Number(audioSpec.seed) || 1234) >>> 0;
    const nextRand = () => {
      seedVal = (seedVal + 0x6D2B79F5) >>> 0;
      let t = Math.imul(seedVal ^ (seedVal >>> 15), 1 | seedVal);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const motif = Array.from({ length: 16 }, (_, i) => {
      if (i % 4 === 3 && nextRand() < 0.35) return -1;
      return Math.floor(nextRand() * preset.scale.length);
    });

    stepIdx = 0;
    const stepMs = Math.round((60 / preset.bpm / 2) * 1000);

    const triggerStep = () => {
      if (!ctx || activeSig !== sig) return;
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      const now = ctx.currentTime;
      const bar = Math.floor(stepIdx / 8) % preset.chords.length;
      const beatInBar = stepIdx % 8;

      if (beatInBar === 0) {
        const chord = preset.chords[bar];
        chord.forEach((freq, ci) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(900, now);
          const dur = (stepMs * 8) / 1000;
          const peak = vol * (ci === 0 ? 0.14 : 0.085);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(peak, now + 0.35);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.3);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(master);
          osc.start(now);
          osc.stop(now + dur + 0.35);
        });
      }

      const noteSlot = motif[stepIdx % motif.length];
      if (noteSlot >= 0) {
        const freq = preset.scale[noteSlot];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = preset.wave;
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1750, now);
        const noteDur = (stepMs * 1.9) / 1000;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol * 0.13, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + noteDur);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        osc.start(now);
        osc.stop(now + noteDur + 0.05);
      }

      stepIdx = (stepIdx + 1) % 64;
    };

    triggerStep();
    timerId = setInterval(triggerStep, stepMs);
  }

  function state() { return ctx ? ctx.state : 'none'; }
  function beep() { const c = ensureCtx(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.25, c.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.5); o.connect(g); g.connect(master); o.start(); o.stop(c.currentTime + 0.55); }
  return { play, stop, unlock, state, beep };
}

function computeGyroYawPitch(alpha, beta, gamma) {
  const deg2rad = Math.PI / 180;
  const a = (alpha || 0) * deg2rad;
  const b = (beta || 0) * deg2rad;
  const g = (gamma || 0) * deg2rad;
  const ca = Math.cos(a), sa = Math.sin(a);
  const cb = Math.cos(b), sb = Math.sin(b);
  const cg = Math.cos(g), sg = Math.sin(g);
  const east = -sg * ca - cg * sb * sa;
  const north = -sg * sa + cg * sb * ca;
  const up = -cg * cb;
  const yaw = (Math.atan2(east, north) * 180) / Math.PI;
  const pitch = Math.max(-45, Math.min(35, (Math.asin(Math.max(-1, Math.min(1, up))) * 180) / Math.PI));
  return { yaw, pitch };
}

function computeQuaternionYawPitch(q) {
  if (!q || q.length < 4) return null;
  const x = q[0], y = q[1], z = q[2], w = q[3];
  const east = -2 * (x * z + w * y);
  const north = -2 * (y * z - w * x);
  const up = -(1 - 2 * (x * x + y * y));
  const yaw = (Math.atan2(east, north) * 180) / Math.PI;
  const pitch = Math.max(-45, Math.min(35, (Math.asin(Math.max(-1, Math.min(1, up))) * 180) / Math.PI));
  return { yaw, pitch };
}

function extractIframeUrl(raw) {
  const str = String(raw || '').trim();
  if (!str) return '';
  const match = str.match(/<iframe[^>]+src=["']([^"']+)["']/i);
  if (match && match[1]) return match[1].trim();
  return str;
}

function shuffleQuestionOptions(rawOptions, rawCorrect) {
  const stripPrefix = s => String(s || '').trim().replace(/^[A-Da-d][\)\.\:]\s+/, '');
  const cleanCorrect = stripPrefix(rawCorrect);
  const list = Array.isArray(rawOptions) ? rawOptions.map(stripPrefix).filter(Boolean) : [];
  if (list.length <= 1) return { opzioni: list, rispostaCorretta: cleanCorrect };
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return { opzioni: arr, rispostaCorretta: cleanCorrect };
}