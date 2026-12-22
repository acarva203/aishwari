'use strict';


const main = document.querySelector('.stage');
const word = document.querySelector('#word');
const statement = document.querySelector('#message');
const controls = document.querySelector('.actions');
const button = document.querySelector('#control');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const actor = createFigure(document.querySelector('#actor'));
const intro = statement.textContent;
let layout, time = 0, playing = false, frameId = 0, startAt = 0;
const replayInterval = 3 * 60 * 1000;
let replayTimer, due = false, resumeOnReturn = false;
let inView = true;

function layoutStage() {
  const w = main.clientWidth, h = main.clientHeight;
  const stacked = w < 640;
  const font = Math.min(w / (stacked ? 5.14 : 8.21), h / (stacked ? 3.34 : 1.88), 300);
  const unit = font*.66;
  word.style.transform = 'none';
  word.style.fontSize = font+'px';
  word.innerHTML = '<span><i id="anchor"></i>Aishwari' +
    (stacked ? '</span><span>Sirur' : ' Sirur') + '</span>';
  const width = word.getBoundingClientRect().width;
  const x = (w-width+.77*unit)/2;
  const y = h*.5 + unit*(stacked ? -.125 : .608);
  const offsetY = document.querySelector('#anchor').getBoundingClientRect().top - main.getBoundingClientRect().top;
  const actorEnd = Math.min(w*.875, w/2 + width*.5 - .05*unit);
  const distance = (actorEnd-x)/unit-1.13;
  actor.resize(unit,window.devicePixelRatio);
  const lines = stacked
    ? ['Product manager','seeking to bridge','the gap between','AI agents and the','people they can help.']
    : ['Product manager seeking to','bridge the gap between AI agents','and the people they can help.'];
  statement.replaceChildren(...lines.map((line,i) => {
    const row = document.createElement('span');
    row.textContent = line + (i+1 === lines.length ? '' : ' ');
    return row;
  }));
  statement.style.width = 'max-content';
  statement.style.fontSize = '100px';
  const textX = Math.max(.075*w, w/2 - width*.54);
  const available = actorEnd - unit*.86 - textX;
  const bounds = statement.getBoundingClientRect();
  const size = Math.min(available/bounds.width*100, h*.68/bounds.height*100, 104);
  statement.style.fontSize = size + 'px';
  statement.style.left = textX + 'px';
  const messageHeight = statement.getBoundingClientRect().height;
  statement.style.top = (h*.5-messageHeight/2)+'px';
  layout = {w,h,x,y,unit,distance,offsetY,stacked};
}

function draw(seconds) {
  const {w,h,x,y,unit,distance,offsetY,stacked} = layout;
  const {pose,name,character,reveal} = choreography(seconds,distance);
  const nameX = x+unit*name;
  word.style.visibility = nameX > w || seconds >= END ? 'hidden' : 'visible';
  word.style.transform = 'translate3d('+nameX+'px,'+(y-offsetY)+'px,0)';
  const endY = h*.5 + unit*.77;
  const floor = stacked ? mix(y,endY,ease(seconds,2.32,2.7)) : y;
  actor.draw(pose,x+character*unit,floor,unit);
  statement.style.opacity = reveal;
}

function showControl() {
  const action = playing ? 'Pause' : time >= END ? 'Replay' : 'Resume';
  button.setAttribute('aria-label',action + ' animation');
  button.querySelector('span').textContent = action;
  for (const icon of button.querySelectorAll('g')) {
    icon.toggleAttribute('hidden', icon.id !== action.toLowerCase());
  }
}

function tick(now) {
  if (!playing) return;
  time = Math.min(END,Math.max(0,(now-startAt)/1000));
  draw(time);
  if (time < END) frameId = requestAnimationFrame(tick);
  else {
    playing = false;
    showControl();
  }
}

function replayWhenVisible() {
  if (!inView || document.hidden || reduced.matches) return;
  if (due || resumeOnReturn) play();
}

function play() {
  if (time >= END || due) time = 0;
  due = false;
  resumeOnReturn = false;
  clearTimeout(replayTimer);
  // Count three minutes from the start, including the animation itself.
  replayTimer = setTimeout(() => {
    due = true;
    replayWhenVisible();
  }, replayInterval - time*1000);
  playing = true;
  startAt = performance.now()-time*1000;
  showControl();
  draw(time);
  frameId = requestAnimationFrame(tick);
}

function pause() {
  playing = false;
  clearTimeout(replayTimer);
  due = false;
  resumeOnReturn = false;
  cancelAnimationFrame(frameId);
  showControl();
}

function preferMotion() {
  pause();
  if (reduced.matches) {
    time = END;
    draw(time);
    controls.hidden = true;
  } else {
    controls.hidden = false;
    time = 0;
    play();
  }
}

function init() {
  main.classList.add('ready');
  layoutStage();
  button.addEventListener('click',() => playing ? pause() : play());
  reduced.addEventListener('change',preferMotion);
  window.addEventListener('resize',() => { layoutStage(); draw(time); });
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .35;
    replayWhenVisible();
  }, {threshold: .35});
  observer.observe(main);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && playing) {
      pause();
      resumeOnReturn = true;
    } else {
      replayWhenVisible();
    }
  });
  preferMotion();
}

document.fonts.load('700 80px Philosopher').then(init).catch(() => {
  main.classList.remove('ready');
  controls.hidden = true;
  statement.textContent = intro;
});
