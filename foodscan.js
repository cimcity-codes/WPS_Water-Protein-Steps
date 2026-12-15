/* Food photo -> protein estimate.
   Runs in the visitor's browser: no account, no API key and no AI subscription needed.
   - The photo is analyzed on the device (open food-recognition model, downloaded once and cached).
   - The food name is looked up in the free USDA FoodData Central database for a second opinion. */
(function () {
  'use strict';
  const host = document.getElementById('c_protein');
  if (!host || typeof add !== 'function') return;

  // [name, protein g per 100 g (as eaten), typical serving g, optional USDA search words]
  const FOODS = [
    ['pizza', 11, 220, 'pizza cheese regular crust'], ['hamburger', 14, 200], ['cheeseburger', 15, 220],
    ['hot dog', 10, 150], ['french fries', 3.4, 120], ['fried chicken', 19, 180],
    ['grilled chicken breast', 31, 140, 'chicken breast cooked roasted'], ['chicken wings', 20, 140],
    ['chicken sandwich', 15, 200], ['chicken nuggets', 15, 100], ['steak', 26, 170, 'beef steak cooked'],
    ['pork chop', 26, 150], ['bacon', 37, 25, 'bacon cooked'], ['sausage', 15, 90], ['ribs', 20, 200, 'pork ribs cooked'],
    ['meatballs', 18, 120], ['meatloaf', 17, 150], ['roast turkey', 29, 120, 'turkey breast roasted'], ['ham', 20, 85],
    ['tacos', 12, 150], ['burrito', 9, 250], ['quesadilla', 12, 180], ['nachos', 8, 200],
    ['spaghetti with meat sauce', 6, 300, 'spaghetti with meat sauce'], ['pasta', 5.5, 200, 'pasta cooked'],
    ['macaroni and cheese', 6.5, 250], ['lasagna', 8.5, 300], ['ramen', 4, 450, 'noodle soup'],
    ['pad thai', 8, 300], ['fried rice', 5, 250], ['rice', 2.7, 200, 'white rice cooked'],
    ['sushi', 6, 200], ['sashimi', 22, 100, 'fish raw'], ['salmon', 25, 150, 'salmon cooked'],
    ['tuna', 26, 100, 'tuna canned'], ['shrimp', 24, 120, 'shrimp cooked'], ['fried fish', 18, 150],
    ['crab or lobster', 19, 120, 'crab cooked'],
    ['eggs', 13, 100, 'egg whole cooked'], ['omelette', 11, 150, 'omelet'], ['breakfast sandwich', 13, 140],
    ['pancakes', 6, 150], ['waffles', 8, 100], ['french toast', 8, 130], ['oatmeal', 2.5, 250, 'oatmeal cooked'],
    ['granola', 10, 60], ['yogurt', 4, 170, 'yogurt plain'], ['greek yogurt', 10, 170, 'greek yogurt plain'],
    ['cottage cheese', 11, 110], ['cheese', 24, 30, 'cheddar cheese'], ['milk', 3.4, 240, 'milk whole'],
    ['protein shake', 7.5, 330], ['protein bar', 33, 60], ['jerky', 33, 30, 'beef jerky'],
    ['sandwich', 13, 220], ['grilled cheese', 12, 130], ['salad with chicken', 9, 300], ['green salad', 1.5, 200, 'lettuce salad'],
    ['soup', 3, 250], ['chili', 8, 300, 'chili con carne'], ['chicken curry', 10, 300], ['stir fry', 9, 300],
    ['chicken and rice bowl', 8, 350], ['burrito bowl', 7, 400], ['gyro', 15, 250], ['dumplings', 8, 150],
    ['beans', 8, 150, 'beans cooked'], ['lentils', 9, 200, 'lentils cooked'], ['hummus', 8, 60], ['tofu', 10, 120],
    ['edamame', 11, 100], ['falafel', 13, 100], ['veggie burger', 15, 120],
    ['mashed potatoes', 2, 200], ['baked potato', 2.5, 250, 'potato baked'], ['sweet potato', 2, 200, 'sweet potato baked'],
    ['broccoli', 3, 100, 'broccoli cooked'], ['vegetables', 2, 150], ['corn', 3.4, 100, 'corn cooked'],
    ['bread', 9, 60], ['bagel', 10, 100], ['croissant', 8, 60], ['donut', 5, 60, 'doughnut'], ['muffin', 6, 110],
    ['cake', 4, 100], ['ice cream', 3.5, 100], ['cookies', 5, 40], ['brownie', 5, 60], ['pie', 3, 125],
    ['cheesecake', 6, 120], ['chocolate', 5, 45],
    ['fruit', 0.8, 150, 'apple raw'], ['avocado', 2, 150, 'avocado raw'], ['nuts', 20, 30, 'almonds'],
    ['popcorn', 11, 30], ['chips', 6.5, 30, 'potato chips'], ['smoothie', 2.5, 350]
  ];

  const el = id => document.getElementById(id);
  const getS = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const putS = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };

  // ---------- styles ----------
  const css = document.createElement('style');
  css.textContent =
    '.scan{margin-top:12px;border-top:1px solid var(--line);padding-top:12px}' +
    '.scanbtn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;border:1px solid var(--protein);background:var(--protein-soft);color:var(--ink);border-radius:10px;padding:12px;font-weight:600;min-height:44px}' +
    '.scanbtn svg{width:22px;height:22px}' +
    '.scan img{display:block;max-width:100%;max-height:190px;border-radius:12px;margin:12px auto 0}' +
    '.scan .chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}' +
    '.scan .chip{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:18px;padding:8px 12px;font-weight:600;min-height:40px}' +
    '.scan .chip.sel{background:var(--protein-soft);border-color:var(--protein)}' +
    '.scan input[type=text]{width:100%;min-width:0;font:inherit;padding:9px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink)}' +
    '.scan .scanname{font-weight:800;font-size:1.15rem;margin:12px 0 4px;text-transform:capitalize}' +
    '.scan label{margin-top:10px}' +
    '.scan .linkbtn{border:0;background:none;color:var(--ink);text-decoration:underline;font:inherit;font-size:.85rem;padding:4px 0}' +
    '.scan .custom button{white-space:nowrap}' +
    '.scan :focus-visible{outline-color:var(--protein)}';
  document.head.appendChild(css);

  // ---------- markup ----------
  const box = document.createElement('div');
  box.className = 'scan';
  box.innerHTML =
    '<button type="button" class="scanbtn" id="scanBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Estimate protein from a photo</button>' +
    '<input type="file" id="scanFile" accept="image/*" hidden>' +
    '<div id="scanPanel" hidden>' +
      '<img id="scanImg" alt="Your meal" hidden>' +
      '<div id="scanConsent" hidden>' +
        '<p class="status">The first scan downloads a food-recognition model (roughly 150 MB) and keeps it on this device, so later scans are quick. Your photo is analyzed on your device and is never uploaded. Best on Wi-Fi.</p>' +
        '<div class="custom"><button type="button" id="scanGo">Download and scan</button><button type="button" id="scanSkip">Type it instead</button></div>' +
      '</div>' +
      '<p class="status" id="scanMsg" role="status"></p>' +
      '<div class="chips" id="scanChips"></div>' +
      '<div class="custom"><input type="text" id="scanQ" placeholder="Or type what you ate" aria-label="Type what you ate" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" id="scanFind">Look up</button></div>' +
      '<div id="scanRes" hidden>' +
        '<p class="scanname" id="scanName"></p>' +
        '<label for="scanGrams">Amount you ate (grams)</label>' +
        '<input type="number" id="scanGrams" min="1" max="2000" inputmode="numeric">' +
        '<div class="chips" id="scanMult"></div>' +
        '<p class="status" id="scanSrc"></p>' +
        '<label for="scanP">Protein estimate (g) &ndash; you can edit it</label>' +
        '<div class="custom"><input type="number" id="scanP" min="1" max="500" inputmode="numeric"><button type="button" id="scanAdd">Add to protein</button></div>' +
        '<p class="status">A photo can&rsquo;t show portion size, sauces or hidden ingredients, so treat this as a rough estimate and adjust the amount.</p>' +
      '</div>' +
    '</div>';
  host.appendChild(box);

  // Optional personal USDA key, kept in the Menu
  const menu = el('menuView');
  if (menu) {
    const det = document.createElement('details');
    det.innerHTML = '<summary>Food photo lookup (optional)</summary>' +
      '<p class="status">Food lookups use a shared public key that can occasionally run out (the built-in estimate still works). For a key of your own, get one free at fdc.nal.usda.gov/api-key-signup and paste it here.</p>' +
      '<div class="goals" style="grid-template-columns:1fr"><div><label for="usdaKey">USDA key</label><input type="password" id="usdaKey" autocomplete="off" autocapitalize="off" spellcheck="false"></div></div>' +
      '<div class="custom"><button type="button" id="usdaSave">Save</button><button type="button" id="usdaClear">Remove</button></div>' +
      '<p class="status" id="usdaNote"></p>';
    menu.appendChild(det);
    el('usdaKey').value = getS('wps-usda-key') || '';
    el('usdaSave').onclick = () => {
      const v = el('usdaKey').value.trim();
      if (v) { putS('wps-usda-key', v); el('usdaNote').textContent = 'Saved.'; } else el('usdaNote').textContent = 'Paste a key first.';
    };
    el('usdaClear').onclick = () => { putS('wps-usda-key', null); el('usdaKey').value = ''; el('usdaNote').textContent = 'Removed.'; };
  }

  // ---------- state ----------
  let imgUrl = null, clf = null, busy = false, cur = null;
  const setMsg = s => { el('scanMsg').textContent = s; };

  function openPanel() { el('scanPanel').hidden = false; }
  function resetResult() { cur = null; el('scanRes').hidden = true; el('scanChips').innerHTML = ''; }

  // Shrink the photo so recognition is fast and phone photos don't use much memory
  function prep(file) {
    return new Promise((res, rej) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const s = Math.min(1, 512 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob(b => (b ? res(URL.createObjectURL(b)) : rej(new Error('blob'))), 'image/jpeg', 0.85);
      };
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('image')); };
      im.src = u;
    });
  }

  async function getClassifier() {
    if (clf) return clf;
    setMsg('Loading food recognition (first time only)…');
    const mod = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.5.4');
    mod.env.allowLocalModels = false;
    clf = await mod.pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', {
      progress_callback: p => { if (p && p.status === 'progress' && p.progress != null) setMsg('Downloading model… ' + Math.round(p.progress) + '%'); }
    });
    return clf;
  }

  async function recognize() {
    if (busy || !imgUrl) return;
    busy = true;
    el('scanConsent').hidden = true;
    try {
      const c = await getClassifier();
      setMsg('Working out what it is…');
      const out = await c(imgUrl, FOODS.map(f => f[0]));
      out.sort((a, b) => b.score - a.score);
      showChips(out.slice(0, 4));
      if (out[0].score >= 0.25) {
        setMsg('Looks like ' + out[0].label + '. Tap a different match or type it below if that’s not right.');
        choose(out[0].label);
      } else {
        setMsg('Not sure about this one. Tap the closest match, or type what you ate.');
      }
    } catch (e) {
      setMsg('Couldn’t run photo recognition here. Type what you ate below instead.');
    }
    busy = false;
  }

  function showChips(list) {
    const wrap = el('scanChips');
    wrap.innerHTML = '';
    list.forEach(r => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.name = r.label;
      b.textContent = r.label + ' ' + Math.round(r.score * 100) + '%';
      b.onclick = () => choose(r.label);
      wrap.appendChild(b);
    });
  }
  const markChip = name => el('scanChips').querySelectorAll('.chip').forEach(b => b.classList.toggle('sel', b.dataset.name === name));

  // ---------- nutrition lookup ----------
  async function usda(query) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
    try {
      const r = await fetch('https://api.nal.usda.gov/fdc/v1/foods/search?query=' + encodeURIComponent(query) +
        '&dataType=Foundation,SR%20Legacy&pageSize=5&api_key=' + encodeURIComponent(getS('wps-usda-key') || 'DEMO_KEY'), { signal: ctl.signal });
      if (!r.ok) return null;
      const j = await r.json();
      for (const f of j.foods || []) {
        const n = (f.foodNutrients || []).find(x => x.nutrientId === 1003 || /^protein$/i.test(x.nutrientName || ''));
        if (n && typeof n.value === 'number') return { desc: String(f.description || query), p: Math.round(n.value * 10) / 10 };
      }
      return null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }

  const p100 = () => (cur.use === 'usda' && cur.usda ? cur.usda.p : cur.built);
  function recalc() {
    const g = Number(el('scanGrams').value), p = cur ? p100() : null;
    el('scanP').value = g > 0 && p != null ? Math.max(1, Math.round(g * p / 100)) : '';
  }
  function source() {
    const s = el('scanSrc');
    s.textContent = '';
    const parts = [];
    if (cur.built != null) parts.push('Built-in estimate: ' + cur.built + ' g protein per 100 g.');
    if (cur.usda) parts.push('USDA FoodData Central match: “' + cur.usda.desc + '”, ' + cur.usda.p + ' g per 100 g.');
    else if (cur.looking) parts.push('Checking the USDA FoodData Central database…');
    else if (cur.built == null) parts.push('No match found online. Enter the protein by hand.');
    s.append(parts.join(' ') + ' ');
    if (cur.usda && cur.built != null) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'linkbtn';
      b.textContent = cur.use === 'usda' ? 'Use the built-in estimate' : 'Use the USDA value';
      b.onclick = () => { cur.use = cur.use === 'usda' ? 'built' : 'usda'; source(); recalc(); };
      s.append(b);
    }
  }

  async function choose(raw) {
    const name = String(raw || '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    let idx = FOODS.findIndex(f => f[0] === key);
    if (idx < 0) idx = FOODS.findIndex(f => key.includes(f[0]) || f[0].includes(key));
    const mine = cur = {
      name, built: idx >= 0 ? FOODS[idx][1] : null, serving: idx >= 0 ? FOODS[idx][2] : 150,
      usda: null, use: idx >= 0 ? 'built' : 'usda', looking: true
    };
    markChip(name);
    el('scanName').textContent = name;
    el('scanGrams').value = mine.serving;
    const m = el('scanMult');
    m.innerHTML = '';
    [['½×', 0.5], ['1×', 1], ['1½×', 1.5], ['2×', 2]].forEach(([lab, f]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.textContent = lab;
      b.onclick = () => { el('scanGrams').value = Math.round(mine.serving * f); recalc(); };
      m.appendChild(b);
    });
    el('scanRes').hidden = false;
    source(); recalc();
    const found = await usda(idx >= 0 ? (FOODS[idx][3] || FOODS[idx][0]) : name);
    if (cur !== mine) return;
    mine.looking = false;
    mine.usda = found;
    if (!found && mine.built == null) mine.use = 'none';
    source(); recalc();
  }

  // ---------- events ----------
  el('scanBtn').onclick = () => el('scanFile').click();
  el('scanFile').onchange = async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    openPanel(); resetResult();
    try {
      imgUrl = await prep(file);
      el('scanImg').src = imgUrl; el('scanImg').hidden = false;
    } catch (err) {
      imgUrl = null; el('scanImg').hidden = true;
      setMsg('Couldn’t open that photo. Try another one, or type what you ate.');
      return;
    }
    if (clf || getS('wps-scan-ok') === '1') { recognize(); }
    else { setMsg(''); el('scanConsent').hidden = false; }
  };
  el('scanGo').onclick = () => { putS('wps-scan-ok', '1'); recognize(); };
  el('scanSkip').onclick = () => { el('scanConsent').hidden = true; setMsg('Type what you ate below.'); el('scanQ').focus(); };
  const find = () => { const v = el('scanQ').value.trim(); if (v) { markChip(''); choose(v); } };
  el('scanFind').onclick = find;
  el('scanQ').addEventListener('keydown', e => { if (e.key === 'Enter') find(); });
  el('scanGrams').addEventListener('input', recalc);
  el('scanAdd').onclick = () => {
    const v = Math.round(Number(el('scanP').value));
    if (!cur || !(v >= 1 && v <= 500)) { setMsg('Enter a protein amount between 1 and 500 g.'); return; }
    const g = Math.round(Number(el('scanGrams').value));
    add('protein', v, cur.name + (g > 0 ? ', ' + g + ' g' : ''));
    setMsg('Added ' + v + ' g protein (' + cur.name + ').');
    resetResult(); el('scanQ').value = '';
    el('scanImg').hidden = true; imgUrl = null;
  };
})();
