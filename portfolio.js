'use strict';

// The canvases use the same articulated model and lighting as the intro.
// Retain each scale's depth buffer and offscreen surface between frames.
const figureLayers = new Map();
function paintExperience(canvas, t = 0) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const dark = document.documentElement.dataset.theme === 'dark';
  const baseline = canvas.dataset.pose === 'books' ? 149 : 168;
  const ink = dark ? '#edf0ff' : '#202440';
  const accent = dark ? '#bcc9ff' : '#46588e';
  const active = ease(t,0,.18) - ease(t,.79,1);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  function line(points) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p[0],p[1]);
    ctx.stroke();
  }
  function shape(fill, ...points) {
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p[0],p[1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  }
  function box(x,y,width,height,radius,fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x,y,width,height,radius);
    ctx.fill();
  }
  function person(x, scale, pose, flipped=false) {
    if (!figureLayers.has(scale)) {
      const layer = document.createElement('canvas');
      const model = createFigure(layer);
      model.resize(scale,1);
      figureLayers.set(scale,{layer,model});
    }
    const {layer,model} = figureLayers.get(scale);
    model.draw(pose,0,0,scale);
    ctx.save();
    ctx.translate(x,baseline);
    if (flipped) ctx.scale(-1,1);
    ctx.drawImage(layer,-1.2*scale,-1.8*scale,2.3*scale,2.12*scale);
    ctx.restore();
  }
  // Pin a hand to a prop, compensating for the model's raised camera.
  function arm(shoulder, x, scale, point, depth, length) {
    const hand = [(point[0]-x)/scale, ((baseline-point[1])/scale+depth*.109)/.994, depth];
    return [hinge(shoulder,hand,length,-.92,depth*.6),hand];
  }

  if (canvas.dataset.pose === 'books') {
    const pages = dark ? '#c8d1ea' : '#fafbff';
    const bindings = dark ? ['#737fbe','#8999df','#54639e'] : ['#818fc6','#a6b5ec','#5b6ba9'];
    ctx.fillStyle = dark ? '#00000033' : '#27295416';
    ctx.beginPath();
    ctx.ellipse(177,231,145,10,0,0,Math.PI*2);
    ctx.fill();
    for (const [i,x] of [33,56,42].entries()) {
      const y = 199 - 33*i;
      box(x,y,254,34,9,bindings[i]);
      box(x+38,y+5,216,24,4,pages);
      box(x+77,y+15,177,2,1,'#50558438');
    }
    // The fore-edges open up and left toward the reader. The exposed
    // underside of the near cover hides the leaf as it settles.
    const turn = ease(t,.2,.71);
    const curl = Math.sin(Math.PI*turn);
    const reach = ease(t,.04,.26)-ease(t,.63,.88);
    const tilt = .54 - .16*active + .06*curl;
    const bx = 194 + 2*active, by = 99 - 7*active;
    const bookPoint = (u,v) => [bx+u*Math.cos(tilt)-v*Math.sin(tilt),
                                by+u*Math.sin(tilt)+v*Math.cos(tilt)];
    const leafX = -27 - 16*curl + 6*turn;
    const leafY = -12 + 29*turn - 6*curl;
    const grip = bookPoint(-19,14);
    const fingers = between(grip,bookPoint(leafX,leafY-10),reach);
    const shoulder = [.012+.043*active,.726-.024*active,0];
    const swing = .22*active*Math.sin(tau*(1.3*t-.06));
    const knee = [.27,.19,.1];
    const ankle = [knee[0]+.407*Math.sin(swing-.1),knee[1]-.407*Math.cos(swing-.1),.1];
    const legs = [[[.42,.19,-.08],[.61,-.19,-.08],[.72,-.19,-.08]],
                  [knee,ankle,[ankle[0]+.11,ankle[1]+.018*swing,.1]]];
    if (dark) {
      // Keep the silver legs distinct from the pale page edges.
      ctx.save();
      ctx.strokeStyle = '#303961';
      ctx.lineWidth = 8;
      for (const leg of legs) {
        line(leg.map(([x,y,z]) => [130+x*95,baseline-(y*.994-z*.109)*95]));
      }
      ctx.restore();
    }
    person(130,95,{
      head:[.118+.097*active-.06*curl,1.136-.093*active+.058*curl,0],
      shoulder, hip:[-.105,.19,0],
      arms:[arm(shoulder,130,95,bookPoint(-9,-4),-.11,.33),
            arm(shoulder,130,95,fingers,.13,.306)],
      legs
    });
    ctx.save();
    ctx.translate(bx,by);
    ctx.rotate(tilt);
    ctx.lineWidth = 3.8;
    shape('#91a2e2',[0,0],[-29,-14],[-29,-64],[0,-50]);
    ctx.strokeStyle = '#475683';
    ctx.lineWidth = 1.8;
    shape('#fbfcff',[0,-3],[-26,-15],[-26,-61],[0,-49]);
    ctx.strokeStyle = '#8593bc';
    for (const y of [-50,-43,-36]) line([[-21,y],[-6,y+7]]);
    // One flexible sheet pivots about the spine, following the fingertips.
    if (turn > 0 && turn < 1) {
      ctx.strokeStyle = dark ? '#bac7f7' : '#445381';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0,-49);
      ctx.quadraticCurveTo(-18,-49+leafY/2-12*curl,leafX,leafY-47);
      ctx.lineTo(leafX,leafY);
      ctx.quadraticCurveTo(-17,leafY/2-9*curl,0,-2);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = '#445381';
    ctx.lineWidth = 2;
    shape('#eef1ff',[-1,-49],[-24,-36],[-24,13],[-1,0]);
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = ink;
    shape(dark ? '#687bbb' : '#8c9fe0',[0,0],[-21,18],[-21,-32],[0,-50]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = dark ? '#bac7ef' : '#54669e';
    line([[-5,-41],[-5,-2]]);
    ctx.restore();
    box(fingers[0]-3,fingers[1]-3,6,6,3,ink);
  } else if (canvas.dataset.pose === 'agent') {
    box(43,157,250,17,9,'#20244012');
    box(43,74,12,63,6,'#8b9cd7');
    box(50,121,76,12,6,'#8b9cd7');
    line([[62,134],[57,167]]);
    line([[115,134],[120,167]]);
    line([[164,89],[164,167]]);
    line([[274,89],[274,167]]);
    const key = (side) => active*(.5+.5*Math.cos(tau*5*t+side*Math.PI));
    const lean = active*(.85+.15*Math.cos(tau*2*t));
    const shoulder = [.034+.087*lean,.89-.032*lean,0];
    const left = [151+10*lean,79-14*key(0)];
    const right = [158+14*lean,80-16*key(1)];
    person(84,103,{
      head:[.146+.185*lean,1.29-.091*lean-.018*key(0),.1],shoulder,hip:[-.02,.49,0],
      arms:[arm(shoulder,84,103,left,-.1,.36),arm(shoulder,84,103,right,.12,.392)],
      legs:[[[.4,.49,-.07],[.46,.032,-.07],[.555,.032,-.07]],
            [[.36,.49,.09],[.27,.035,.09],[.364,.035+.049*key(0),.09]]]
    });
    box(137,87,154,9,4,ink);
    line([[148,82],[210,82],[228,35]]);
    line([[207,81],[225,35]]);
    if (active > 0) {
      ctx.save();
      ctx.lineWidth = 4;
      ctx.strokeStyle = accent;
      for (let i=0;i<3;i++) {
        ctx.globalAlpha = active*key(i);
        const x = 161 + i*13;
        line([[x,53],[x+(i-1)*4,44-5*key(i)]]);
      }
      ctx.restore();
    }
  } else if (canvas.dataset.pose === 'campus') {
    const call = active*(.65-.35*Math.cos(tau*2.6*t));
    const speaker = greeting(4);
    speaker.shoulder = [-.065+.098*active,.91+.022*call,0];
    speaker.head = [-.074+.138*active,1.32+.018*call,0];
    const mouthX = 107+13*active, mouthY = 54-3*call;
    const angle = -.06-.105*call;
    const handle = [mouthX + 18*Math.cos(angle)-17*Math.sin(angle),
                    mouthY + 18*Math.sin(angle)+17*Math.cos(angle)];
    speaker.arms = [arm(speaker.shoulder,94,96,handle,-.06,.32),
      [[-.34+.056*active,.69,.02],[-.097,.514,.04]]];
    person(94,96,speaker);
    ctx.save();
    ctx.translate(mouthX,mouthY);
    ctx.rotate(angle);
    line([[15,2],[21,24]]);
    box(0,-8,21,16,6,ink);
    shape(dark ? '#7081bf' : '#fbfcff',[19,-7],[71,-33],[71,33],[19,7]);
    for (const i of [-1,0,1]) {
      line([[86+call*6,i*(12+call*2)],[105+call*19-Math.abs(i)*6,i*(22+call*7)]]);
    }
    ctx.restore();
    for (const [i,x] of [255,319].entries()) {
      const listener = greeting(i ? 2.95 : 3.2);
      const wave = ease(t,.13+.12*i,.36+.12*i)-ease(t,.76+.06*i,1);
      const a = .41+.64*Math.sin(tau*(2.55*t-.24*i));
      const elbow = between(listener.arms[1][0],[-.393,1.038,.04],wave);
      const palm = [elbow[0]-.34*Math.sin(a),elbow[1]+.34*Math.cos(a),.09];
      listener.arms[1] = [elbow,between(listener.arms[1][1],palm,wave)];
      listener.head[1] += .052*wave*Math.sin(tau*(2.55*t-.24*i));
      person(x,i ? 49 : 57,listener,true);
    }
  } else {
    const sweep = ease(t,.24,.6)-ease(t,.72,1);
    const tap = ease(t,0,.16)-ease(t,.19,.35);
    const presenter = greeting(4);
    presenter.head = [-.098+.16*active,1.319-.055*tap+.019*sweep,0];
    presenter.shoulder = [-.071+.129*active,.912-.03*tap,0];
    const hand = [110-16*tap+18*sweep,70+17*tap-8*sweep];
    presenter.arms = [arm(presenter.shoulder,66,95,hand,-.08,.347),
      [[-.34+.075*active,.696,0],[-.068,.51,0]]];
    person(66,95,presenter);
    box(144,21,176,108,11,'#f2f4ff');
    line([[215,131],[200,165]]);
    line([[251,131],[265,165]]);
    for (const [i,h] of [32,51,73].entries()) {
      const beat = Math.sin(Math.PI*ease(t,.04+.21*i,.5+.21*i));
      const height = h+11*beat;
      box(172+i*47,109-height,26,height,3,['#96a5dc','#6171a7','#343d6b'][i]);
    }
    const theta = -.33+.21*tap+.29*sweep;
    const tip = [hand[0]+99*Math.cos(theta),hand[1]+99*Math.sin(theta)];
    ctx.lineWidth = 3.7;
    // A dark pointer stays legible against the white chart in either theme.
    line([hand,tip]);
    ctx.strokeStyle = '#202440';
    const split = (144-hand[0])/(tip[0]-hand[0]);
    line([between(hand,tip,split),tip]);
    box(tip[0]-4,tip[1]-4,8,8,4,'#202440');
  }
}

// Each gesture returns to its starting pose on its own. A quick pointer
// exit or a click immediately after entering never cuts it off or stacks it.
const illustrations = Array.from(document.querySelectorAll('canvas[data-pose]'),canvas => {
  const button = canvas.parentElement;
  const panel = button.closest('details');
  const duration = {books:1580,agent:1490,campus:1820,study:1620}[canvas.dataset.pose];
  let frame = 0, progress = 0;
  function paint() { paintExperience(canvas,progress); }
  function rest() {
    cancelAnimationFrame(frame);
    frame = 0;
    progress = 0;
    paint();
  }
  function trigger() {
    if (frame || reduced.matches || document.hidden || (panel && !panel.open)) return;
    const start = performance.now();
    function advance(now) {
      progress = clamp((now-start)/duration);
      if (progress === 1) return rest();
      paint();
      frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
  }
  function updateMotion() {
    button.disabled = reduced.matches;
    if (reduced.matches && frame) rest();
  }
  button.addEventListener('pointerenter',event => {
    if (event.pointerType !== 'touch') trigger();
  });
  button.addEventListener('click',trigger);
  reduced.addEventListener('change',updateMotion);
  updateMotion();
  panel?.addEventListener('toggle',() => { if (!panel.open && frame) rest(); });
  document.addEventListener('visibilitychange',() => { if (document.hidden && frame) rest(); });
  return {paint};
});

const themeButton = document.querySelector('#theme');
function applyTheme() {
  const mode = chosenTheme || (systemTheme.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = mode;
  const label = mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  themeButton.setAttribute('aria-label',label);
  themeButton.title = label;
  if (layout) draw(time);
  for (const illustration of illustrations) illustration.paint();
}
themeButton.addEventListener('click',() => {
  chosenTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('aishwari-theme',chosenTheme); } catch {}
  applyTheme();
});
systemTheme.addEventListener('change',() => { if (!chosenTheme) applyTheme(); });
applyTheme();

// Keep the selected part of the poster in view when switching to reading size.
{
  const preview = document.querySelector('#poster-preview');
  const dialog = document.querySelector('#poster');
  const view = dialog.querySelector('.poster-view');
  const image = view.querySelector('img');
  const zoom = dialog.querySelector('#poster-zoom');
  const more = dialog.querySelector('#poster-more');
  const compact = matchMedia('(max-width: 48rem), (pointer: coarse) and (max-width: 64rem)');
  let dragged = false, position;

  function rememberPosition() {
    position = {
      width: view.clientWidth,
      x: (view.scrollLeft + view.clientWidth / 2) / image.clientWidth,
      y: (view.scrollTop + view.clientHeight / 2) / image.clientHeight
    };
  }

  function centerOn(x, y) {
    view.scrollLeft = dialog.classList.contains('columns') ? Math.floor(x * 3) * view.clientWidth
                                                         : x * image.clientWidth - view.clientWidth / 2;
    view.scrollTop = y * image.clientHeight - view.clientHeight / 2;
    rememberPosition();
  }

  // On rotation preserve the reading position as a fraction of the poster.
  view.addEventListener('scroll', () => {
    if (position && position.width === view.clientWidth) rememberPosition();
  });
  window.addEventListener('resize', () => {
    if (position && dialog.open && position.width !== view.clientWidth) centerOn(position.x, position.y);
  });

  function setZoom(enlarged, x = 0, y = 0, detail = false) {
    const columns = enlarged && compact.matches && !detail;
    dialog.classList.toggle('zoomed', enlarged);
    dialog.classList.toggle('columns', columns);
    more.hidden = !columns;
    zoom.title = enlarged ? 'Zoom out' : 'Zoom in';
    zoom.setAttribute('aria-label', zoom.title);
    if (enlarged) {
      centerOn(x, y);
      view.focus({preventScroll: true});
    } else {
      position = null;
    }
  }

  preview.addEventListener('click', () => {
    // Show the thumbnail while the full-size JPEG loads.
    image.style.backgroundImage = 'url("' + preview.querySelector('img').src + '")';
    dialog.showModal();
  });
  dialog.querySelector('#poster-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    setZoom(false);
    preview.focus({preventScroll: true});
  });
  zoom.addEventListener('click', () => setZoom(!dialog.classList.contains('zoomed')));
  more.addEventListener('click', () => setZoom(true, position.x, position.y, true));
  image.addEventListener('click', event => {
    if (dragged) return;
    setZoom(!dialog.classList.contains('zoomed'),
      event.offsetX / image.clientWidth, event.offsetY / image.clientHeight);
  });

  // Touch and trackpad users can scroll naturally. Allow mouse dragging too.
  image.addEventListener('pointerdown', event => {
    dragged = false;
    if (dialog.classList.contains('zoomed') && event.pointerType === 'mouse' && event.button === 0) {
      image.setPointerCapture(event.pointerId);
    }
  });
  image.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !image.hasPointerCapture(event.pointerId)) return;
    dragged = true;
    view.scrollBy(-event.movementX, -event.movementY);
  });
}

function setupProjectCarousel() {
  const section = document.querySelector('#case-studies');
  const track = section.querySelector('#project-list');
  const cards = Array.from(track.children);
  if (cards.length < 2) return;

  const controls = section.querySelector('.project-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const status = controls.querySelector('[role="status"]');
  let first = 0, visible, step, settle;

  function select(index) {
    first = Math.max(0, Math.min(index, cards.length - visible));
    const end = first + visible;
    previous.setAttribute('aria-disabled', first === 0);
    next.setAttribute('aria-disabled', end === cards.length);
    cards.forEach((card, i) => { card.inert = i < first || i >= end; });
    const range = visible === 1 ? first + 1 : `${first + 1}–${end}`;
    const message = `${range} of ${cards.length}`;
    if (status.textContent !== message) status.textContent = message;
  }

  function move(index, animate = true) {
    clearTimeout(settle);
    select(index);
    track.scrollTo({left: first * step, behavior: animate && !reduced.matches ? 'smooth' : 'instant'});
  }

  function resize() {
    visible = Number(getComputedStyle(track).getPropertyValue('--visible'));
    step = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    const focused = cards.indexOf(document.activeElement);
    move(focused >= first + visible ? focused : first, false);
  }

  previous.addEventListener('click', () => { if (first > 0) move(first - 1); });
  next.addEventListener('click', () => { if (first + visible < cards.length) move(first + 1); });
  section.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const focused = cards.indexOf(event.target);
    const current = focused < 0 ? first : focused;
    const target = {ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: cards.length - 1}[event.key];
    if (target === undefined) return;
    event.preventDefault();
    if (focused < 0) return move(target);
    if (!cards[target]) return;
    if (target < first) move(target);
    if (target >= first + visible) move(target - visible + 1);
    cards[target].focus({preventScroll: true});
  });

  // Swipes and trackpad scrolling use native snapping. Wait for the final
  // position so a fast sequence of button presses keeps its intended target.
  track.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      const index = Math.round(track.scrollLeft / step);
      if (index !== first) select(index);
    }, 100);
  });
  section.setAttribute('aria-roledescription', 'carousel');
  track.classList.add('carousel');
  controls.hidden = false;
  resize();
  new ResizeObserver(resize).observe(track);
}
setupProjectCarousel();

const feedStatus = document.querySelector('#last-sync');
const refreshButton = document.querySelector('#refresh');
const refreshEvery = 180000;
let nextCheck = 0, checkTimer, lastSuccess;

function syncTime() {
  return lastSuccess.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
}

function scheduleRefresh() {
  clearTimeout(checkTimer);
  if (!document.hidden && navigator.onLine) {
    checkTimer = setTimeout(refreshRepositories, Math.max(0,nextCheck-Date.now()));
  }
}

// Keep the last good list on screen across network failures and API limits.
async function refreshRepositories() {
  const list = document.getElementById('repo-list');
  if (refreshButton.disabled || document.hidden) return;
  clearTimeout(checkTimer);
  nextCheck = Date.now()+refreshEvery;
  refreshButton.disabled = true;
  feedStatus.textContent = 'Checking…';
  try {
    const response = await fetch('https://api.github.com/users/acarva203/repos?type=owner&sort=pushed&direction=desc&per_page=20',
      {credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(8000)});
    if (!response.ok) {
      if (response.headers.get('X-RateLimit-Remaining') === '0') {
        const reset = Number(response.headers.get('X-RateLimit-Reset'))*1000;
        if (reset > Date.now()) nextCheck = reset + 2000;
      }
      throw new Error('GitHub unavailable');
    }
    const repositories = await response.json();
    const recent = repositories.filter(repo =>
      repo.private === false && !repo.fork && !repo.archived && repo.owner?.login === 'acarva203' &&
      /^[a-zA-Z0-9_.-]+$/.test(repo.name) && !['acarva203','.github'].includes(repo.name)
    ).slice(0,3);
    const links = recent.map(repo => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const name = document.createElement('span');
      const language = document.createElement('span');
      name.textContent = repo.name;
      language.textContent = repo.language || '';
      link.href = 'https://github.com/acarva203/' + encodeURIComponent(repo.name);
      link.append(name,language);
      row.append(link);
      return row;
    });
    if (links.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = 'No public repositories to show.';
      links.push(empty);
    }
    if (!list.contains(document.activeElement)) list.replaceChildren(...links);
    lastSuccess = new Date();
    feedStatus.textContent = 'Checked ' + syncTime();
  } catch {
    feedStatus.textContent = lastSuccess ? 'Last synced ' + syncTime() : 'Showing saved links';
  } finally {
    refreshButton.disabled = false;
    scheduleRefresh();
  }
}

refreshButton.addEventListener('click',refreshRepositories);
document.addEventListener('visibilitychange',scheduleRefresh);
window.addEventListener('online',refreshRepositories);
window.addEventListener('offline',() => {
  clearTimeout(checkTimer);
  feedStatus.textContent = 'Offline';
});

const form = document.querySelector('#message-form');
const send = form.querySelector('button');
const statusLine = form.querySelector('[role="status"]');
const message = form.elements.namedItem('message');
message.addEventListener('input',() => message.setCustomValidity(''));
form.addEventListener('submit',async event => {
  event.preventDefault();
  if (send.disabled || form.elements.namedItem('botcheck').checked) return;
  if (!message.value.trim()) {
    message.setCustomValidity('Please write a message.');
    message.reportValidity();
    return;
  }
  const fields = new FormData(form);
  const inputs = form.querySelectorAll('label input, textarea');
  send.disabled = true;
  for (const input of inputs) input.readOnly = true;
  send.textContent = 'Sending…';
  statusLine.textContent = '';
  statusLine.classList.remove('failure');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),16000);
    let result;
    try {
      const response = await fetch(form.action, {
        method: 'POST', headers: {Accept:'application/json'}, body:fields, signal:controller.signal
      });
      result = response.ok && await response.json();
    } finally {
      clearTimeout(timer);
    }
    if (!result.success) throw new Error('Delivery was not confirmed.');
    form.reset();
    statusLine.textContent = 'Thanks for getting in touch! Your message was sent.';
  } catch {
    statusLine.classList.add('failure');
    statusLine.textContent = 'Couldn’t confirm delivery. Your message is still here. Try again or reach me on LinkedIn.';
  } finally {
    for (const input of inputs) input.readOnly = false;
    send.textContent = 'Send message';
    send.disabled = false;
  }
});
refreshRepositories();
