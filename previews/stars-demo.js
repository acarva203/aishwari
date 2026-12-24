// The sample is isolated from /api/stars. Reload to reset the 64 visitors.
(async function(){
  document.title = 'Star preview · Aishwari Sirur';
  document.querySelector('footer').insertAdjacentHTML('beforebegin',`
  <style>
    #demo {display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.4rem 1rem;margin-bottom:1.7rem;color:var(--tint);font-size:.93rem}
    #demo button {padding:.5rem .8rem;min-height:44px;color:var(--accent);font-weight:600;border:1px solid var(--page-rule);border-radius:10px;background:transparent}
    #demo button:hover {background:var(--page-rule)}
    #demo button:disabled {opacity:.5;cursor:default}
    @media(max-width:48rem){
      #demo {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-width:22rem;gap:.5rem}
      #demo output{grid-column:1/-1;text-align:center}
    }
  </style>
  <div class="wrap" id="demo">
    <output></output>
    <button id="drop-one" type="button">Add visitor</button>
    <button id="new-country" type="button">New country</button>
    <button id="show-again" type="button">Replay fall</button>
    <button id="demo-theme" type="button">Dark mode</button>
  </div>
`);
  const canvas=document.getElementById('visitor-stars');
  const demo=createVisitorSky(canvas);
  const switcher=document.getElementById('demo-theme');
  const again=document.getElementById('show-again');
  const newCountry=document.getElementById('new-country');
  const output=document.querySelector('#demo output');
  const updateTheme=()=>switcher.textContent=document.documentElement.dataset.theme==='dark'?'Light mode':'Dark mode';
  switcher.onclick=()=>themeButton.click();
  updateTheme();
  document.getElementById('theme').addEventListener('click',updateTheme);
  await document.fonts.ready;
  let countries=14;
  function show(total,arrivals) {
    output.textContent='Local preview · '+total+' sample visitors · '+countries+' countries';
    newCountry.disabled=countries>=249;
    demo.layout(total,arrivals);
  }
  show(64,0);
  window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
  document.getElementById('drop-one').onclick=()=>show(demo.count+1,1);
  newCountry.onclick=()=>{ countries++; show(demo.count+1,1); };
  again.onclick=()=>show(demo.count,8);
  const updateMotion=()=>again.hidden=reduced.matches;
  updateMotion();
  reduced.addEventListener('change',updateMotion);
  requestAnimationFrame(()=>show(demo.count,8));
})();
