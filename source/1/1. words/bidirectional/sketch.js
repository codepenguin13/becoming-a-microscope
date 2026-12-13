let rec;

const CW = 900;
const CH = 1200;

let items = [];
let library = [];
let stamp = null;
let selected = null;
let dragged = null;
let hovered = null;
let bgColor = null;

let overlayEl = null;
let overlayCtx = null;

const mouse = { x: -99999, y: -99999, inside: false };

function setup() {
  const c = createCanvas(CW, CH);
  c.parent(document.getElementById('stage'));
  rec = svgkit.record();
  noLoop();

  overlayEl = document.getElementById('overlay');
  overlayEl.width = CW;
  overlayEl.height = CH;
  overlayCtx = overlayEl.getContext('2d');

  bindCanvasEvents();
  bindToolbar();
  autoLoadManifest();

  redraw();
}

function draw() {
  rec.clear();
  if (bgColor) background(bgColor);
  else clear();

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    image(it.img, it.x, it.y, it.w, it.h);
  }

  drawOverlay();
}

function drawOverlay() {
  const ctx = overlayCtx;
  if (!ctx) return;
  ctx.clearRect(0, 0, CW, CH);

  if (hovered != null && hovered !== selected) {
    const it = items[hovered];
    ctx.strokeStyle = 'rgba(26,86,219,0.5)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1;
    ctx.strokeRect(it.x + 0.5, it.y + 0.5, it.w - 1, it.h - 1);
    ctx.setLineDash([]);
  }

  if (selected != null) {
    const it = items[selected];
    ctx.strokeStyle = '#1a56db';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(it.x + 0.75, it.y + 0.75, it.w - 1.5, it.h - 1.5);
    const h = 8;
    [[it.x, it.y], [it.x + it.w, it.y], [it.x, it.y + it.h], [it.x + it.w, it.y + it.h]].forEach(p => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(p[0] - h / 2, p[1] - h / 2, h, h);
      ctx.strokeStyle = '#1a56db';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p[0] - h / 2, p[1] - h / 2, h, h);
    });
  }

  if (stamp && mouse.inside) {
    const src = stamp.img.canvas || stamp.img;
    ctx.globalAlpha = 0.45;
    ctx.drawImage(src, mouse.x - stamp.w / 2, mouse.y - stamp.h / 2, stamp.w, stamp.h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#1a56db';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(mouse.x - stamp.w / 2, mouse.y - stamp.h / 2, stamp.w, stamp.h);
    ctx.setLineDash([]);
  }
}

function canvasPoint(e) {
  const r = overlayEl.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function insideCanvas(p) {
  return p.x >= 0 && p.y >= 0 && p.x <= CW && p.y <= CH;
}

function hitTest(p) {
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (p.x >= it.x && p.x <= it.x + it.w && p.y >= it.y && p.y <= it.y + it.h) return i;
  }
  return null;
}

function onDown(e) {
  const p = canvasPoint(e);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = insideCanvas(p);

  const i = hitTest(p);
  if (i != null && !(stamp && e.shiftKey)) {
    selected = i;
    dragged = { idx: i, dx: p.x - items[i].x, dy: p.y - items[i].y };
  } else if (stamp && mouse.inside) {
    placeStamp(p.x, p.y);
  } else {
    selected = null;
  }
  updateStampCaption();
  redraw();
}

function onMove(e) {
  const p = canvasPoint(e);
  mouse.x = p.x;
  mouse.y = p.y;
  mouse.inside = insideCanvas(p);

  if (dragged) {
    const it = items[dragged.idx];
    it.x = p.x - dragged.dx;
    it.y = p.y - dragged.dy;
    redraw();
  } else {
    hovered = mouse.inside ? hitTest(p) : null;
    overlayEl.style.cursor = hovered != null ? 'move' : (stamp && mouse.inside ? 'copy' : 'default');
    drawOverlay();
  }
}

function onUp() {
  dragged = null;
}

function onLeave() {
  mouse.inside = false;
  hovered = null;
  overlayEl.style.cursor = 'default';
  drawOverlay();
}

function onWheel(e) {
  const p = canvasPoint(e);
  const i = hovered != null ? hovered : hitTest(p);
  if (i == null) return;
  e.preventDefault();

  const it = items[i];
  const k = Math.exp(-e.deltaY * 0.0012);
  const nw = clamp(it.w * k, 12, 4000);
  const nh = clamp(it.h * k, 12, 4000);
  it.x -= (nw - it.w) / 2;
  it.y -= (nh - it.h) / 2;
  it.w = nw;
  it.h = nh;
  selected = i;
  updateStampCaption();
  redraw();
}

function onKey(e) {
  const t = e.target.tagName;
  if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
  if (selected == null && e.key !== 'Escape') return;

  const it = selected != null ? items[selected] : null;
  const step = e.shiftKey ? 24 : 6;

  switch (e.key) {
    case 'ArrowLeft': it.x -= step; break;
    case 'ArrowRight': it.x += step; break;
    case 'ArrowUp': it.y -= step; break;
    case 'ArrowDown': it.y += step; break;
    case 'Delete':
    case 'Backspace': removeSelected(); return;
    case 'Escape': selected = null; break;
    default: return;
  }
  e.preventDefault();
  updateStampCaption();
  redraw();
}

function removeSelected() {
  if (selected == null) return;
  items.splice(selected, 1);
  selected = null;
  hovered = null;
  updateStampCaption();
  redraw();
}

function placeStamp(px, py) {
  if (!stamp) return;
  const item = {
    img: stamp.img,
    name: stamp.name,
    x: px - stamp.w / 2,
    y: py - stamp.h / 2,
    w: stamp.w,
    h: stamp.h
  };
  items.push(item);
  selected = items.length - 1;
}

function bindCanvasEvents() {
  overlayEl.addEventListener('mousedown', onDown);
  overlayEl.addEventListener('mouseleave', onLeave);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  overlayEl.addEventListener('wheel', onWheel, { passive: false });
  document.addEventListener('keydown', onKey);

  const stage = document.getElementById('stage');
  ['dragover', 'dragenter'].forEach(evName => stage.addEventListener(evName, ev => ev.preventDefault()));
  stage.addEventListener('drop', ev => {
    ev.preventDefault();
    handleFiles(ev.dataTransfer.files);
  });
}

function addSvgFromText(name, text) {
  const norm = normalizeSvg(text);
  if (!norm) {
    warn('Could not load "' + name + '" (missing viewBox or width/height).');
    return;
  }
  const blob = new Blob([norm.text], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  loadImage(url)
    .then(img => {
      try {
        rec.registerSvgImage(img, norm.text);
      } catch (err) {
        warn('Vector registration failed for "' + name + '": ' + err.message);
      }
      addToLibrary(name, img, url);
    })
    .catch(err => {
      URL.revokeObjectURL(url);
      warn('Could not render "' + name + '": ' + err.message);
    });
}

function addRaster(name, dataUrl) {
  loadImage(dataUrl)
    .then(img => addToLibrary(name, img, dataUrl))
    .catch(err => warn('Could not load "' + name + '": ' + err.message));
}

function normalizeSvg(text) {
  let vbMatch = text.match(/viewBox="([\s\-.,\deE+]+)"/);
  let vb = null;

  if (vbMatch) {
    const nums = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (nums.length === 4) vb = nums;
  }
  if (!vb) {
    const wm = text.match(/width="([\d.]+)"/);
    const hm = text.match(/height="([\d.]+)"/);
    if (wm && hm && +wm[1] > 0 && +hm[1] > 0) vb = [0, 0, +wm[1], +hm[1]];
  }
  if (!vb || !(vb[2] > 0 && vb[3] > 0)) return null;

  let out = text;
  out = setSvgAttr(out, 'width', String(vb[2]));
  out = setSvgAttr(out, 'height', String(vb[3]));
  if (!vbMatch) out = setSvgAttr(out, 'viewBox', vb.join(' '));
  return { text: out };
}

function setSvgAttr(text, attr, val) {
  const re = new RegExp('\\s' + attr + '="[^"]*"');
  if (re.test(text)) return text.replace(re, ' ' + attr + '="' + val + '"');
  return text.replace('<svg', '<svg ' + attr + '="' + val + '"');
}

function addToLibrary(name, img, thumbUrl) {
  const target = Math.min(240, CH * 0.3);
  const s = Math.min(1, target / Math.max(img.width, img.height));

  let index = library.findIndex(en => en.name === name);
  if (index >= 0) {
    library[index].img = img;
    library[index].thumb = thumbUrl;
    library[index].w = clamp(img.width * s, 12, 1600);
    library[index].h = clamp(img.height * s, 12, 1600);
  } else {
    library.push({
      name,
      img,
      thumb: thumbUrl,
      w: clamp(img.width * s, 12, 1600),
      h: clamp(img.height * s, 12, 1600)
    });
  }

  stamp = index >= 0 ? library[index] : library[library.length - 1];
  renderLibrary();
  updateStampCaption();
  redraw();
}

function renderLibrary() {
  const box = document.getElementById('libList');
  document.getElementById('libCount').textContent = library.length;
  box.innerHTML = '';

  if (!library.length) {
    const empty = document.createElement('div');
    empty.className = 'lib-empty';
    empty.innerHTML = 'No assets loaded yet.<br>Click "+ Add SVGs" and pick files from this folder, or drop them onto the canvas.';
    box.appendChild(empty);
    return;
  }

  library.forEach((entry, i) => {
    const row = document.createElement('div');
    row.className = 'lib-item' + (stamp === entry ? ' active' : '');

    const img = document.createElement('img');
    img.src = entry.thumb;
    img.alt = entry.name;

    const name = document.createElement('span');
    name.textContent = entry.name;
    name.title = entry.name;

    const del = document.createElement('button');
    del.className = 'lib-del';
    del.type = 'button';
    del.textContent = '\u00d7';
    del.title = 'remove from library';
    del.addEventListener('click', ev => {
      ev.stopPropagation();
      removeFromLibrary(i);
    });

    row.appendChild(img);
    row.appendChild(name);
    row.appendChild(del);
    row.addEventListener('click', () => {
      stamp = entry;
      renderLibrary();
      updateStampCaption();
      overlayEl.style.cursor = 'copy';
      redraw();
    });

    box.appendChild(row);
  });
}

function removeFromLibrary(i) {
  const entry = library[i];
  if (entry && /^blob:/.test(entry.thumb)) URL.revokeObjectURL(entry.thumb);
  if (stamp === entry) stamp = null;
  library.splice(i, 1);
  renderLibrary();
  updateStampCaption();
  redraw();
}

function updateStampCaption() {
  const cap = document.getElementById('stampCaption');
  cap.textContent = stamp ? 'stamp: ' + stamp.name : 'no stamp';
}

async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  for (const f of files) {
    const lower = f.name.toLowerCase();
    if (lower.endsWith('.svg')) {
      try {
        const text = await f.text();
        addSvgFromText(f.name, text);
      } catch (err) {
        warn('Could not read "' + f.name + '": ' + err.message);
      }
    } else if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.gif')) {
      try {
        const dataUrl = await readFileAsDataURL(f);
        addRaster(f.name, dataUrl);
      } catch (err) {
        warn('Could not read "' + f.name + '": ' + err.message);
      }
    } else {
      warn('Skipped unsupported file: ' + f.name);
    }
  }
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(file);
  });
}

function autoLoadManifest() {
  fetch('manifest.json')
    .then(r => { if (!r.ok) throw new Error('no manifest'); return r.json(); })
    .then(json => {
      const list = (json && json.svgs) || [];
      list.forEach(path => {
        fetch(path)
          .then(r => { if (!r.ok) throw new Error('fetch ' + path); return r.text(); })
          .then(text => addSvgFromText(path.split('/').pop(), text))
          .catch(() => {});
      });
    })
    .catch(() => {});
}

function bindToolbar() {
  document.getElementById('btnAdd').addEventListener('click', () => {
    document.getElementById('fileInput').click();
  });
  document.getElementById('fileInput').addEventListener('change', e => {
    handleFiles(e.target.files).then(() => { e.target.value = ''; });
  });

  document.getElementById('bg').addEventListener('input', e => {
    bgColor = e.target.value;
    redraw();
  });
  document.getElementById('btnBgNone').addEventListener('click', () => {
    bgColor = null;
    redraw();
  });

  document.getElementById('btnClear').addEventListener('click', () => {
    if (!items.length) return;
    if (!confirm('Remove all placed items from the canvas?')) return;
    items = [];
    selected = null;
    hovered = null;
    updateStampCaption();
    redraw();
  });

  document.getElementById('btnExportSVG').addEventListener('click', exportSVG);
  document.getElementById('btnExportPNG').addEventListener('click', exportPNG);
  document.getElementById('btnExportBoth').addEventListener('click', exportBoth);
}

function exportSVG() {
  redraw();
  rec.exportSVG('artwork.svg');
}

function exportPNG() {
  redraw();
  rec.exportPNG('artwork.png');
}

function exportBoth() {
  redraw();
  rec.export('artwork');
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function warn(msg) {
  console.warn('[editor]', msg);
  const to = document.getElementById('toast');
  const el = document.createElement('div');
  el.className = 't';
  el.textContent = msg;
  to.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, 3200);
}