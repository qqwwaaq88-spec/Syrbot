// Dashboard look: animations use only transform and opacity, so they stay smooth on phones.
export const STYLE = `
:root{--bg:#07060d;--line:#ffffff17;--text:#f3f1fb;--muted:#9d98b3;--a:#7c3aed;--b:#ec4899;--c:#22d3ee;--green:#22c55e}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:var(--bg);color:var(--text);overflow-x:hidden}
a{color:inherit;text-decoration:none}[hidden]{display:none!important}
.bg{position:fixed;inset:0;z-index:-1;overflow:hidden}
.bg i{position:absolute;width:90vmax;height:90vmax;border-radius:50%;animation:float 18s ease-in-out infinite alternate}
.bg i:nth-child(1){background:radial-gradient(circle,#7c3aed40,transparent 60%);top:-40vmax;left:-30vmax}
.bg i:nth-child(2){background:radial-gradient(circle,#ec489926,transparent 60%);bottom:-45vmax;right:-35vmax;animation-delay:-6s}
.bg i:nth-child(3){background:radial-gradient(circle,#22d3ee1c,transparent 60%);top:25vh;right:-55vmax;animation-delay:-11s}
@keyframes float{to{transform:translate(14vmax,9vmax) scale(1.15)}}
.brand{font-weight:900;letter-spacing:2px;background:linear-gradient(90deg,var(--a),var(--b),var(--c),var(--a));background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 5s linear infinite}
@keyframes shine{to{background-position:300% 0}}
.top{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:10px;padding:12px 16px;background:#09080ff2;border-bottom:1px solid var(--line)}
.top b{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.chip{padding:8px 12px;border-radius:20px;border:1px solid var(--line);font-size:13px}
.burger{width:42px;height:42px;flex:none;display:grid;place-items:center;border-radius:14px;background:linear-gradient(135deg,var(--a),var(--b));font-size:20px;cursor:pointer;margin:0;color:#fff}
#menu{position:absolute;opacity:0}
nav{position:fixed;z-index:2;top:67px;bottom:0;inset-inline-start:0;width:280px;overflow-y:auto;padding:12px;background:#0d0b17fa;border-inline-end:1px solid var(--line);transform:translateX(-105%);transition:transform .35s cubic-bezier(.2,.8,.2,1)}
[dir=rtl] nav{transform:translateX(105%)}#menu:checked~nav{transform:none}
nav small{display:block;margin:16px 8px 8px;color:var(--muted)}
nav a{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;margin-bottom:4px;transition:background .2s,transform .2s}
nav a:hover{background:#ffffff0d;transform:scale(1.02)}
nav a.active{background:linear-gradient(90deg,var(--a),#a21caf);box-shadow:0 6px 24px #7c3aed55}
nav span.name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.owner{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:18px;background:#ffffff08}.owner p{margin:0;font-size:13px}
main{max-width:720px;margin:auto;padding:16px}
@media(min-width:900px){nav,[dir=rtl] nav{transform:none}.burger{display:none}main{margin-inline-start:300px}}
h1{margin:12px 0}h3{margin:28px 0 8px;font-size:16px}
.card{display:block;background:linear-gradient(160deg,#1b1830d9,#12101ed9);border:1px solid var(--line);border-radius:20px;padding:18px;margin:12px 0;animation:up .55s cubic-bezier(.2,.8,.2,1) backwards;transition:transform .2s,border-color .2s,box-shadow .2s}
a.card:hover{transform:translateY(-3px);border-color:#7c3aed99;box-shadow:0 12px 30px #7c3aed33}a.card:active{transform:scale(.98)}
.card:nth-of-type(2){animation-delay:.07s}.card:nth-of-type(3){animation-delay:.14s}.card:nth-of-type(4){animation-delay:.21s}.card:nth-of-type(n+5){animation-delay:.28s}
@keyframes up{from{opacity:0;transform:translateY(22px)}}
.row{display:flex;gap:14px;align-items:flex-start}.row>div{flex:1;min-width:0}
.center{text-align:center}.center .logo{margin:auto}
.logo{width:56px;height:56px;flex:none;display:grid;place-items:center;border-radius:18px;font-size:28px;font-weight:900;background:linear-gradient(135deg,var(--a),var(--b));box-shadow:0 8px 26px #7c3aed77;animation:bob 3.5s ease-in-out infinite}
@keyframes bob{50%{transform:translateY(-6px) rotate(4deg)}}
.icon{width:50px;height:50px;flex:none;display:grid;place-items:center;border-radius:16px;background:#0b0914;border:1px solid var(--line);font-size:23px;transition:transform .3s}
a.card:hover .icon{transform:rotate(-10deg) scale(1.12)}
.dot{width:12px;height:12px;border-radius:50%;background:#3b3849;flex:none}.dot.on,.live{background:var(--green);animation:pulse 1.8s infinite}
.live{display:inline-block;width:9px;height:9px;border-radius:50%}
@keyframes pulse{0%{box-shadow:0 0 0 0 #22c55e88}100%{box-shadow:0 0 0 9px #22c55e00}}
p{margin:6px 0;color:var(--muted);line-height:1.6;overflow-wrap:anywhere}
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.stats .card{margin:0}
.big{font-size:32px;font-weight:800;display:block;margin-top:4px}
svg{display:block;width:100%;height:80px;margin-top:8px}
.draw{stroke-dasharray:1;animation:draw 1.6s ease-out backwards .25s}@keyframes draw{from{stroke-dashoffset:1}}
.hero{display:flex;gap:14px;align-items:center;background:linear-gradient(120deg,#4c1d95,#831843,#1e1b4b,#4c1d95);background-size:300% 100%;animation:up .55s backwards,shine 12s linear infinite}.hero p{color:#e9e5ff}
.avatar{width:60px;height:60px;border-radius:20px;object-fit:cover}
.mini{width:28px;height:28px;border-radius:9px;object-fit:cover;flex:none}
.letter{display:grid;place-items:center;background:#241c3d;font-weight:700}
label{display:block;margin:16px 0 6px;color:var(--muted)}
select,input[type=text],input[type=file],textarea,button{width:100%;padding:13px;border-radius:14px;border:1px solid var(--line);background:#0b0914;color:var(--text);font:inherit;transition:border-color .2s,box-shadow .2s}
select:focus,input:focus,textarea:focus{outline:none;border-color:var(--a);box-shadow:0 0 0 4px #7c3aed33}
input[type=color]{width:100%;height:46px;border:0;background:none;padding:0}
.check{display:flex;gap:10px;align-items:center}.check input{width:20px;height:20px;accent-color:var(--a)}
button,.login{background:linear-gradient(90deg,var(--a),var(--b),var(--a));background-size:200% 100%;border:0;margin-top:18px;font-weight:800;cursor:pointer;animation:shine 4s linear infinite}
button:active{transform:scale(.97)}button.ghost{background:#ffffff10;animation:none;margin-top:0}
.login{display:block;text-align:center;padding:14px;border-radius:14px}
.embed{background:#2b2d31;border-inline-start:4px solid;border-radius:8px;padding:12px;margin-top:6px;white-space:pre-wrap;overflow-wrap:anywhere}
.embed b{display:block}.embed img{display:block;max-width:100%;border-radius:8px;margin-top:10px}.embed small{display:block;margin-top:8px;color:var(--muted)}
.notice{padding:14px 16px;border-radius:14px;border:1px solid var(--a);background:#7c3aed26;animation:up .4s}
code{color:#c4b5fd}footer{text-align:center;color:var(--muted);padding:28px 0 12px}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;

/** Count-up numbers and the live message preview. Uses textContent only. */
export const SCRIPT = `
for (const el of document.querySelectorAll('span[data-count]')) {
  const end = +el.dataset.count, start = performance.now();
  const step = (now) => { const p = Math.min(1, (now - start) / 900);
    el.textContent = Math.round(end * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
for (const editor of document.querySelectorAll('.editor')) {
  const show = (name) => editor.querySelector('[data-show="' + name + '"]');
  const sample = { user: '@JAMIL', username: 'JAMIL', server: editor.dataset.server, count: editor.dataset.count, created: '2024-01-01' };
  const update = () => {
    for (const input of editor.querySelectorAll('[data-bind]')) {
      const name = input.dataset.bind;
      if (name === 'color') { editor.querySelector('.embed').style.borderColor = input.value; continue; }
      show(name).textContent = input.value.replace(/\\{(\\w+)\\}/g, (m, k) => sample[k] ?? m) || show(name).dataset.empty || '';
    }
  };
  editor.addEventListener('input', update);
  editor.querySelector('input[type=file]').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) { show('image').src = URL.createObjectURL(file); show('image').hidden = false; }
  });
  update();
}`;
