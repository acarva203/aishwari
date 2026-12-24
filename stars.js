'use strict';

// The canvas only needs repainting on arrival, resize or theme change.
// A seeded layout gives the same visitor the same mark on every reload.
function visitorPile(width, height, count) {
  let seed = 712;
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const diameter = Math.min(width < 640 ? 21 : 29, Math.sqrt(width*height/count));
  const columns = Array.from({length:Math.ceil(width/diameter)},() => []);
  let peak = 0;
  const stars = Array.from({length:count}, (_,i) => {
    const size = diameter * (i ? .50+.50*random() : 1);
    const start = i ? size/2 + random()*(width-size) : width/2;
    const angle = (i%2 ? 45 : 0) + (random()-.5)*16;
    // Roll into a nearby hollow. Treat the marks as disks and only check
    // the three columns where another disk could be touching this one.
    let x, y, best = Infinity;
    for (let k=-5; k<=5; k++) {
      const candidate = start+k*size*.19;
      if (candidate < size/2 || candidate > width-size/2) continue;
      const col = Math.floor(candidate/diameter);
      let base = 2+size/2;
      for (let j=Math.max(0,col-1); j<=Math.min(columns.length-1,col+1); j++) {
        for (const other of columns[j]) {
          const dy2 = (.45*(size+other.size))**2-(candidate-other.x)**2;
          if (dy2>0) base = Math.max(base,other.y+Math.sqrt(dy2));
        }
      }
      const score = base+.23*Math.abs(candidate-start);
      if (score<best) { best=score; x=candidate; y=base; }
    }
    const star = {x,y,size,angle,alpha:.53+.45*random()};
    columns[Math.floor(x/diameter)].push(star);
    peak = Math.max(peak,y+size/2);
    return star;
  });
  const fit = Math.min(1,(height-2)/peak);
  for (const star of stars) {
    star.y = height-star.y*fit;
    star.size *= fit;
  }
  return stars;
}

function createVisitorSky(canvas) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const note = document.getElementById('star-note');
  const fallback = note.textContent;
  let countryCount = 0;
  const ink = canvas.getContext('2d');
  const sky = document.createElement('div');
  sky.className = 'star-fall';
  sky.setAttribute('aria-hidden','true');
  document.body.append(sky);
  let stars = [], pending = 0, visible = false, landing = false;
  let width = 0, height = 0, sequence = 0;

  function paint() {
    const color = getComputedStyle(canvas).getPropertyValue('--accent');
    ink.clearRect(0,0,width,height);
    ink.strokeStyle = color;
    ink.lineCap = 'round';
    for (let i=0; i<stars.length-pending; i++) {
      const {x,y,size,angle,alpha} = stars[i];
      const r = size*.41;
      ink.save();
      ink.translate(x,y);
      ink.rotate(angle*Math.PI/180);
      ink.globalAlpha = alpha;
      ink.lineWidth = size*.18;
      ink.beginPath();
      ink.moveTo(-r,0); ink.lineTo(r,0);
      ink.moveTo(0,-r); ink.lineTo(0,r);
      ink.stroke();
      ink.restore();
    }
  }

  function settle() {
    sequence++;
    sky.replaceChildren();
    pending = 0;
    landing = false;
    paint();
  }

  // Pass through the open margins first. Finish the fall when the visitor
  // reaches the footer so they can actually see the stars join the pile.
  function fall(atFooter) {
    const run = ++sequence;
    sky.replaceChildren();
    landing = atFooter;
    const top = canvas.offsetTop;
    const travel = Math.min(500,innerHeight*.62);
    const flights = stars.slice(-pending).map(({x,y,size,angle,alpha},i) => {
      const mark = document.createElement('i');
      const side = i%2 ? -1 : 1;
      const gutter = width*(.026+.006*i);
      mark.style.fontSize = size+'px';
      mark.style.color = 'var(--accent)';
      sky.append(mark);
      const frames = [];
      for (let k=0; k<=48; k++) {
        const t = k/48;
        const u = atFooter ? Math.min(1,t/.75) : t;
        const progress = u*(.32+.68*u);
        const drift = Math.sin(u*Math.PI*2)*Math.min(26,width*.024);
        const px = atFooter ? x+side*(1-u)*(drift*2+18)
          : (side>0 ? gutter : width-gutter)+drift;
        let py = atFooter ? top+y-travel*(1-progress) : -size+(innerHeight+2*size)*progress;
        // A small parabolic bounce loses height on the second contact.
        if (atFooter && k>36) {
          const bounce = k<=44 ? (k-36)/8 : (k-44)/4;
          py -= (k<=44 ? .95 : .22)*size*4*bounce*(1-bounce);
        }
        const spin = angle+side*230*(1-u);
        frames.push({
          transform:'translate3d('+(px-size/2)+'px,'+(py-size/2)+'px,0) rotate('+spin+'deg)',
          opacity:atFooter ? alpha*Math.min(1,t*6)*(.36+.64*progress**3) : alpha*.46
        });
      }
      return mark.animate(frames,{duration:atFooter ? 1740 : 3100, delay:i*180, fill:'both'}).finished;
    });
    Promise.all(flights).then(() => {
      if (run !== sequence) return;
      if (atFooter) settle();
      else sky.replaceChildren();
    }).catch(() => { if (run === sequence) settle(); });
  }

  function layout(count, arrivals, countries = countryCount) {
    if (countries !== countryCount) {
      countryCount = countries;
      if (countries) {
        const label = document.createElement('strong');
        label.textContent = countries === 1 ? '1 country' : countries+' countries';
        note.replaceChildren(label, countries === 1 ? ' has left a star.' : ' have left a star.');
      } else {
        note.textContent = fallback;
      }
    }
    canvas.hidden = note.hidden = !count;
    if (!count || !canvas.clientWidth || !canvas.clientHeight) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio,3);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ink.setTransform(scale,0,0,scale,0,0);
    stars = visitorPile(width,height,count);
    pending = Math.min(count,arrivals);
    if (motion.matches || document.hidden || !pending) return settle();
    paint();
    visible = canvas.getBoundingClientRect().top < innerHeight;
    fall(visible);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (pending && visible && !landing) fall(true);
    else if (landing && !visible) settle();
  }).observe(canvas);
  new ResizeObserver(() => {
    if (stars.length && (canvas.clientWidth !== width || canvas.clientHeight !== height))
      layout(stars.length,0);
  }).observe(canvas);
  new MutationObserver(paint).observe(document.documentElement,
    {attributes:true,attributeFilter:['data-theme']});
  motion.addEventListener('change',settle);
  document.addEventListener('visibilitychange',() => { if (document.hidden) settle(); });
  return {layout, get count() { return stars.length; }, get countries() { return countryCount; },
          get visible() { return visible; }};
}

// A read-write transaction serializes two tabs arriving for the first time.
// Both can safely retry the same pending receipt. After confirmation keep
// only a boolean in this browser, so later reads don't send an identifier.
function visitorReceipt(confirmed = false) {
  return new Promise((resolve,reject) => {
    const open = indexedDB.open('aishwari-stars',1);
    open.onupgradeneeded = () => open.result.createObjectStore('state');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('state','readwrite');
      const state = tx.objectStore('state');
      const read = state.get('supabase-visit');
      let value;
      read.onsuccess = () => {
        value = confirmed || read.result || crypto.randomUUID();
        if (value !== read.result) state.put(value,'supabase-visit');
      };
      tx.oncomplete = () => { db.close(); resolve(value); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

async function startVisitorStars(canvas) {
  // Standalone exports and the sample pile have no API and never register.
  const api = canvas.dataset.api;
  if (!api || !['http:','https:'].includes(location.protocol)) return;
  const sky = createVisitorSky(canvas);
  let loading = false;
  async function sync() {
    if (loading || document.hidden) return;
    loading = true;
    try {
      // If durable browser storage is blocked, read the pile without adding to it.
      const receipt = await visitorReceipt().catch(() => true);
      const response = await fetch(api,receipt === true ? {} : {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({receipt})
      });
      if (!response.ok) return;
      const {count,countries} = await response.json();
      if (!Number.isSafeInteger(count) || count<1 || !Number.isInteger(countries) ||
          countries<0 || countries>Math.min(count,249)) return;
      if (receipt !== true) await visitorReceipt(true).catch(() => {});
      if (count > sky.count || (count === sky.count && countries > sky.countries)) {
        sky.layout(count,Math.min(6,count-sky.count),countries);
      }
    } catch {
      // A failed write leaves the same receipt in place for the next attempt.
    } finally {
      loading = false;
    }
  }
  sync();
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('online',sync);
  setInterval(() => { if (sky.visible) sync(); },10000);
}

startVisitorStars(document.getElementById('visitor-stars'));
