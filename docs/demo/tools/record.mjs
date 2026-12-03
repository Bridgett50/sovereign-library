// Screencast recorder: node record.mjs <url> <outdir> <stepsJson>
// Captions are drawn as an overlay element injected for the recording only.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [url, out, stepsFile] = process.argv.slice(2);
// Optional size (phone recordings): REC_W, REC_H, REC_DPR. Defaults to 1920x1080.
const W = +(process.env.REC_W || 1920), H = +(process.env.REC_H || 1080), DPR = +(process.env.REC_DPR || 1), MOBILE = W < 600;
const steps = JSON.parse(fs.readFileSync(stepsFile, 'utf8'));
fs.mkdirSync(out, { recursive: true });
const port = 9800 + Math.floor(Math.random() * 100);
const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--window-size=${W},${H}`, '--user-data-dir=/tmp/rec-' + port, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 80; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.find(t => t.type === 'page')) break; } catch {} await sleep(200); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const frames = [];
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (m) => { const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === 'Page.screencastFrame') { const n = frames.length; const f = `${out}/f${String(n).padStart(5, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(d.params.data, 'base64')); frames.push({ f, t: Date.now() }); send('Page.screencastFrameAck', { sessionId: d.params.sessionId }); }
};
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: MOBILE });
const capJs = (txt) => `(()=>{let c=document.getElementById('__cap');if(!c){c=document.createElement('div');c.id='__cap';c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:99999;max-width:1500px;padding:14px 26px;border-radius:14px;background:rgba(42,28,13,.9);border:1px solid rgba(201,162,74,.75);color:#f3e7c9;font:600 30px/1.3 Georgia,serif;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.5);pointer-events:none';document.body.appendChild(c);}c.textContent=${JSON.stringify(txt)};c.style.display=${JSON.stringify(txt ? 'block' : 'none')};})()`;
const ringJs = (sel, hold = 700) => `(()=>{let r;if(${JSON.stringify(sel)}[0]==='@'){const q=${JSON.stringify(sel)}.slice(1).split(',').map(Number);r={left:q[0],top:q[1],width:q[2],height:q[3]}}else{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return 'missing';r=e.getBoundingClientRect();}const d=document.createElement('div');d.style.cssText='position:fixed;z-index:99998;pointer-events:none;border:4px solid #c9a24a;border-radius:12px;box-shadow:0 0 24px #c9a24a;transition:opacity .6s';d.style.left=(r.left-6)+'px';d.style.top=(r.top-6)+'px';d.style.width=(r.width+12)+'px';d.style.height=(r.height+12)+'px';document.body.appendChild(d);setTimeout(()=>d.style.opacity='0',${hold});setTimeout(()=>d.remove(),${hold}+700);return 'ok'})()`;
await send('Page.navigate', { url }); await sleep(+(process.env.REC_PRELOAD || 2800)); // let the app load so the first frame already shows it
await send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: W * DPR, maxHeight: H * DPR, everyNthFrame: 1 });
const t0 = Date.now();
for (const s of steps) {
  if (s.cap !== undefined) await send('Runtime.evaluate', { expression: capJs(s.cap) });
  if (s.ring) { const r = await send('Runtime.evaluate', { expression: ringJs(s.ring, s.hold), returnByValue: true }); await sleep(450); if (r.result?.result?.value === 'missing') console.log('missing', s.ring); }
  if (s.js) { const r = await send('Runtime.evaluate', { expression: s.js, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) console.log('ERR', s.js.slice(0, 80), r.result.exceptionDetails.exception?.description?.slice(0, 200)); }
  if (s.scroll) await send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(s.scroll)})?.scrollIntoView({behavior:'smooth',block:${JSON.stringify(s.block || 'start')}})` });
  await sleep(s.wait ?? 2000);
}
await send('Page.stopScreencast'); await sleep(300);
const list = frames.map((fr, i) => `file '${fr.f}'\nduration ${(((frames[i + 1]?.t ?? (fr.t + 500)) - fr.t) / 1000).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f}'\n`;
fs.writeFileSync(`${out}/list.txt`, list);
console.log('frames', frames.length, 'seconds', ((Date.now() - t0) / 1000).toFixed(1));
ws.close(); ch.kill();
