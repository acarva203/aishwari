'use strict';


const main = document.querySelector('.stage');
const word = document.querySelector('#word');
const statement = document.querySelector('#message');
const sign = document.querySelector('#internship-sign');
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
  const signWidth = sign.offsetWidth, signHeight = sign.offsetHeight;
  // Include the high corner at peak lift and leave room below for Replay.
  const maxUnit = (h - signHeight - signWidth*.06 - 42)/1.6;
  const unit = Math.min(w*.66/(stacked ? 5.14 : 8.21), h*.66/(stacked ? 3.34 : 1.88), maxUnit);
  const font = unit/.66;
  word.style.transform = 'none';
  word.style.fontSize = font+'px';
  word.innerHTML = '<span><i id="anchor"></i>Aishwari' +
    (stacked ? '</span><span>Sirur' : ' Sirur') + '</span>';
  const width = word.getBoundingClientRect().width;
  const x = (w-width+.77*unit)/2;
  const y = h*.5 + unit*(stacked ? -.125 : .608);
  const offsetY = document.querySelector('#anchor').getBoundingClientRect().top - main.getBoundingClientRect().top;
  // Reserve space for the full, slightly tilted sign, even at phone widths.
  const margin = Math.min(.059*w,110);
  const actorEnd = Math.min(w*.875, w/2 + width*.5 - .05*unit,
                            w - margin - signWidth/2);
  const endY = Math.min(h-30, Math.max(h*.5 + unit*.77 + signHeight*.42,
                                       unit*1.6 + signHeight + signWidth*.06 + 10));
  const distance = (actorEnd-x)/unit-1.13;
  actor.resize(unit,window.devicePixelRatio);
  const lines = w < 440
    ? ['Product manager','seeking to bridge','the gap between','AI agents and','the people they','can help.']
    : stacked
    ? ['Product manager','seeking to bridge','the gap between','AI agents and the','people they can help.']
    : ['Product manager seeking to','bridge the gap between AI agents','and the people they can help.'];
  statement.replaceChildren(...lines.map((line,i) => {
    const row = document.createElement('span');
    row.textContent = line + (i+1 === lines.length ? '' : ' ');
    return row;
  }));
  statement.style.width = 'max-content';
  statement.style.fontSize = '100px';
  const textX = stacked ? margin : Math.max(margin, w/2 - width*.54);
  const available = actorEnd - signWidth/2 - Math.max(.04*w,23) - textX;
  const bounds = statement.getBoundingClientRect();
  const size = Math.min(available/bounds.width*100, h*.68/bounds.height*100, 104);
  statement.style.fontSize = size + 'px';
  statement.style.left = textX + 'px';
  const messageHeight = statement.getBoundingClientRect().height;
  statement.style.top = (h*.5-messageHeight/2)+'px';
  layout = {w,x,y,unit,distance,offsetY,endY,signWidth,signHeight};
}

function drawSign(pose, pitch, location, floor, seconds) {
  const showing = seconds > GRIP;
  sign.classList.toggle('raised',showing);
  if (sign.inert !== (seconds < RAISED)) sign.inert = seconds < RAISED;
  if (!showing) return;

  // The renderer and the sign share one camera. The projected hands determine
  // the midpoint and angle of the board's lower edge, including the rebound.
  const {unit,signWidth,signHeight} = layout;
  const [right,left] = pose.arms.map(([,palm]) => actor.project(palm,location,floor,unit));
  const roll = Math.atan2(right[1]-left[1],right[0]-left[0]);
  const x = (right[0]+left[0]-signWidth)/2;
  const y = (right[1]+left[1])/2 - signHeight + .012*unit;
  const rotation = pitch ? ' rotateX('+pitch+'deg)' : '';
  sign.style.transform = 'translate('+x+'px,'+y+'px) rotate('+roll+'rad)'+rotation;
}

function draw(seconds) {
  const {w,x,y,unit,distance,offsetY,endY} = layout;
  const {pose,name,character,reveal,signPitch} = choreography(seconds,distance);
  const nameX = x+unit*name;
  word.style.visibility = nameX > w || seconds >= END ? 'hidden' : 'visible';
  word.style.transform = 'translate3d('+nameX+'px,'+(y-offsetY)+'px,0)';
  const floor = mix(y,endY,ease(seconds,2.32,2.7));
  const location = x+character*unit;
  actor.draw(pose,location,floor,unit);
  drawSign(pose,signPitch,location,floor,seconds);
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
  if (!inView || document.hidden || reduced.matches || document.activeElement === sign) return;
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
  sign.addEventListener('blur',replayWhenVisible);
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
  sign.inert = false;
  sign.style.transform = '';
  statement.textContent = intro;
});
