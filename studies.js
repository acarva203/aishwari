'use strict';

const switcher = document.getElementById('theme');
function applyTheme() {
  const mode = chosenTheme || (systemTheme.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = mode;
  const label = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  switcher.setAttribute('aria-label', label);
  switcher.title = label;
}
switcher.addEventListener('click', () => {
  chosenTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('aishwari-theme', chosenTheme); } catch {}
  applyTheme();
});
systemTheme.addEventListener('change', applyTheme);
applyTheme();

// The street illustration and flip demonstration each have one caption per view.
for (const group of document.querySelectorAll('.choice')) {
  const figure = group.closest('figure');
  const options = [...group.querySelectorAll('button')];
  group.hidden = false;
  options.forEach((button, index) => {
    button.addEventListener('click', () => {
      figure.dataset.view = button.dataset.view;
      for (const option of options) option.setAttribute('aria-pressed', String(option === button));
      for (const caption of figure.querySelectorAll('[data-for]')) {
        caption.hidden = caption.dataset.for !== figure.dataset.view;
      }
    });
    button.addEventListener('keydown', event => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = options[(index + step + options.length) % options.length];
      next.focus();
      next.click();
    });
  });
}

const divider = document.getElementById('divider');
if (divider) {
  const scene = document.getElementById('compare');
  divider.hidden = false;
  scene.querySelector('.seam').hidden = false;
  document.querySelector('.drag-hint').hidden = false;
  function reveal() {
    scene.style.setProperty('--pos', divider.value + '%');
    divider.setAttribute('aria-valuetext', (100 - divider.value) + '% of illustration showing masks');
  }
  divider.addEventListener('input', reveal);
  reveal();
}

if (document.getElementById('categories')) {
  // Each row exposes the original counts as well as the two bar lengths.
  const categories = Array.from(document.querySelectorAll('#categories button'));
  const description = document.getElementById('category');
  function inspectCategory(row) {
    if(row.getAttribute('aria-pressed')==='true') return;
    categories.forEach(b=>b.setAttribute('aria-pressed', String(b===row)));
    const [full,small,val] = row.dataset.counts.split('|');
    description.firstElementChild.textContent = row.dataset.name;
    description.lastElementChild.textContent = full+' in the full set · '+small+' in training · '+val+' in validation';
  }
  categories.forEach((row,index)=>{
    row.addEventListener('pointerenter', e=>{if(e.pointerType==='mouse')inspectCategory(row)});
    row.addEventListener('focus',()=>inspectCategory(row));
    row.addEventListener('click',()=>inspectCategory(row));
    row.addEventListener('keydown',e=>{
      let to = {ArrowDown:index+1,ArrowUp:index-1,End:categories.length-1,Home:0}[e.key];
      if(to===undefined)return;
      e.preventDefault();
      categories[(to+categories.length)%categories.length].focus();
    });
  });
  inspectCategory(categories.find(row=>row.dataset.id==='2'));
}

if (document.getElementById('hanger')) {
  // Reuse the portfolio’s articulated 3D figure. Its raised hand is the hanger pivot.
  const holder=document.getElementById('hanger');
  holder.hidden=false;
  const canvas=document.getElementById('figure'),ctx=canvas.getContext('2d');
  const actor=document.createElement('canvas'),person=createFigure(actor);
  const scale=193,base=276,home=87;
  person.resize(scale,1.2);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function paint(t=0) {
    const dark=document.documentElement.dataset.theme==='dark';
    const active=ease(t,0,.18)-ease(t,.62,1);
    const nod=Math.sin(t*2*Math.PI)*active;
    const handX=191+10*nod,handY=84-22*active;
    const hand=[(handX-home)/scale,((base-handY)/scale+.109*.09)/.994,.09];
    const hip=[-.015,.464+.02*active,0],shoulder=[.022+.016*nod,.817+.03*active,0];
    const pose={head:[.06+.024*active,1.068+.018*active,0],shoulder,hip,
      arms:[[[ -.22,.638,-.075],[-.075,.47,-.085]],[hinge(shoulder,hand,.282,-.94,.05),hand]],
      legs:[[[ -.106,.25,-.06],[-.182,.042,-.086],[-.112,.037,-.09]],[[.094,.26,.08],[.137,.048,.081],[.226,.045,.08]]]};
    ctx.clearRect(0,0,360,310);
    ctx.save();ctx.translate(handX,handY);
    ctx.rotate(-.085+active*(.29*Math.sin(t*Math.PI*3.2-.45)));
    ctx.lineWidth=5;ctx.strokeStyle=dark?'#edf1ff':'#202440';ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-4,4);ctx.bezierCurveTo(-4,-17,31,-18,31,2);ctx.bezierCurveTo(31,13,16,14,16,24);
    ctx.lineTo(16,29);ctx.lineTo(-56,65);ctx.lineTo(88,65);ctx.lineTo(16,29);ctx.stroke();
    const gradient=ctx.createLinearGradient(-42,50,98,137);
    gradient.addColorStop(0,dark?'#d7ddff':'#d3d9ff');gradient.addColorStop(.52,'#94a5ed');gradient.addColorStop(1,'#7689d4');
    ctx.fillStyle=gradient;ctx.lineWidth=4;ctx.strokeStyle=dark?'#e5eaff':'#282e54';
    ctx.beginPath();ctx.moveTo(-6,38);ctx.quadraticCurveTo(16,61,38,38);ctx.lineTo(66,49);ctx.lineTo(96,87);ctx.lineTo(69,106);ctx.lineTo(57,92);ctx.lineTo(57,162);ctx.quadraticCurveTo(16,166,-25,162);ctx.lineTo(-25,92);ctx.lineTo(-37,106);ctx.lineTo(-64,87);ctx.lineTo(-34,49);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.lineWidth=2.6;ctx.strokeStyle=dark?'#4a558c':'#515f9e';ctx.beginPath();ctx.moveTo(-12,43);ctx.quadraticCurveTo(16,74,44,43);ctx.moveTo(-21,152);ctx.lineTo(53,152);ctx.moveTo(-56,80);ctx.lineTo(-32,97);ctx.moveTo(88,80);ctx.lineTo(64,97);ctx.stroke();
    ctx.restore();
    person.draw(pose,0,0,scale);
    ctx.drawImage(actor,home-1.2*scale,base-1.8*scale,2.3*scale,2.12*scale);
  }
  let frame=0;
  function twirl(){
    if(frame||reduced.matches)return;
    const start=performance.now();
    function step(now) {
      const t=clamp((now-start)/1460);
      paint(t);
      frame=t<1?requestAnimationFrame(step):0;
    }
    frame=requestAnimationFrame(step);
  }
  holder.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')twirl()});
  holder.addEventListener('click',twirl);
  function motion(){
    cancelAnimationFrame(frame);frame=0;
    holder.disabled=reduced.matches;
    if (reduced.matches) holder.removeAttribute('title'); else holder.title='Give it a twirl';
    paint();
  }
  motion();reduced.addEventListener('change',motion);
  switcher.addEventListener('click', () => paint());
  systemTheme.addEventListener('change', () => paint());
}
