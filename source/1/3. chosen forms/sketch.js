const FK = window.FORMKIT;
const mulberry32 = FK.mulberry32;
const hashSeed = FK.hashSeed;

const FORMS = [
  { file: 'd2.svg', display: '+d2' },
  { file: 'h1.svg', display: '+h1' },
  { file: 'final-a.svg', display: 'Final A' },
  { file: 'final-best.svg', display: 'final best' },
  { file: 'final.svg', display: 'final' }
];

const W = 1920;
const H = 1080;
const M = { left: 56, right: 56, top: 96, bottom: 46, labelW: 40, gut: 16, cellPad: 16 };

let formIdx = 0;
let baseSeed = 20260911;
let loadError = null;

function preload() {
  for (const f of FORMS) {
    loadStrings('assets/' + f.file, function (rows) {
      try {
        f.data = buildForm(rows.join('\n'), f.display);
      } catch (e) {
        loadError = e.message;
      }
    }, function () {
      loadError = 'failed to load ' + f.file;
    });
  }
}

function buildForm(text, display) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  if (doc.querySelector('parsererror')) throw new Error('parse error: ' + display);
  const svg = doc.documentElement;
  const vbAttr = (svg.getAttribute('viewBox') || '0 0 100 100').trim().split(/[\s,]+/).map(Number);
  const maxDim = Math.max(vbAttr[2] || 100, vbAttr[3] || 100);
  const groups = [];
  walkSvg(svg, [1, 0, 0, 1, 0, 0], groups, maxDim);
  if (!groups.length) throw new Error('no paths found: ' + display);
  return { display: display, groups: FK.normalizeGroups(groups, 1) };
}

function walkSvg(node, m, out, maxDim) {
  for (const el of node.childNodes) {
    if (el.nodeType !== 1) continue;
    let em = m;
    const t = el.getAttribute && el.getAttribute('transform');
    if (t) em = FK.matMul(FK.parseTransformStr(t), m);
    const tag = el.localName;
    if (tag === 'path') {
      const d = el.getAttribute('d');
      if (!d) continue;
      const subs = FK.samplePathD(d, 16, maxDim / 380);
      if (subs.length) {
        out.push(subs.map(function (sub) {
          return sub.map(function (p) { return applyMat(em, p); });
        }));
      }
    } else if (tag === 'g' || tag === 'a' || tag === 'svg') {
      walkSvg(el, em, out, maxDim);
    }
  }
}

function applyMat(m, p) {
  return { x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] };
}

function gridMetrics() {
  const x0 = M.left + M.labelW;
  const x1 = W - M.right;
  const y0 = M.top;
  const y1 = H - M.bottom;
  const colW = (x1 - x0 - (3 - 1) * M.gut) / 3;
  const rowH = (y1 - y0 - 3 * M.gut) / 4;
  return { x0: x0, y0: y0, colW: colW, rowH: rowH };
}

function setup() {
  createCanvas(W, H, SVG);
  pixelDensity(1);
  noLoop();
}

function draw() {
  background(247, 246, 242);
  textFont('Helvetica');
  if (loadError) {
    fill(180, 60, 50);
    textSize(20);
    text(loadError, 60, 100);
    return;
  }
  if (!FORMS.every(f => f.data)) {
    fill(140);
    textSize(18);
    text('loading forms…', 60, 100);
    return;
  }
  drawSheet();
}

function drawSheet() {
  const g = gridMetrics();
  const f = FORMS[formIdx];

  noStroke();
  fill(20, 19, 17);
  textSize(30);
  textStyle(BOLD);
  text(f.display.toUpperCase(), M.left, 58);
  textStyle(NORMAL);
  textSize(12);
  fill(138, 135, 127);
  text('algorithmic verb variations — stretch · bend · split · systemize', M.left, 78);
  textAlign(RIGHT, BASELINE);
  text('seed ' + baseSeed + '   ·   form ' + (formIdx + 1) + ' / ' + FORMS.length, W - M.right, 58);
  textAlign(LEFT, BASELINE);

  for (let vi = 0; vi < 4; vi++) {
    const rowY = g.y0 + vi * (g.rowH + M.gut);
    const rowCy = rowY + g.rowH / 2;

    push();
    translate(M.left + M.labelW - 14, rowCy);
    rotate(-HALF_PI);
    noStroke();
    fill(138, 135, 127);
    textSize(11);
    textAlign(CENTER, CENTER);
    text(FK.verbs[vi].label, 0, 0);
    pop();

    for (let ci = 0; ci < 3; ci++) {
      const cell = {
        x: g.x0 + ci * (g.colW + M.gut),
        y: rowY,
        w: g.colW,
        h: g.rowH
      };

      const seed = hashSeed(baseSeed, vi * 7919 + 13, ci * 104729 + 7);
      const rng = mulberry32(seed);
      const res = FK.verbs[vi].fn(f.data.groups, rng, { aspect: cell.w / cell.h });

      drawResult(res, cell);

      noStroke();
      fill(160, 156, 147);
      textSize(10);
      const num = String(vi * 3 + ci + 1).padStart(2, '0');
      text(num + '  ' + res.note, cell.x + 10, cell.y + 16);
    }
  }

  noStroke();
  fill(138, 135, 127);
  textSize(11);
  text('1–5 form   ·   ←/→ form   ·   space reseed   ·   s save svg', M.left, H - 18);
  textAlign(RIGHT, BASELINE);
  text('p5.js · svg', W - M.right, H - 18);
  textAlign(LEFT, BASELINE);
}

function drawResult(res, cell) {
  const pad = M.cellPad;
  const s = Math.min(cell.w, cell.h) - pad * 2;
  const ox = cell.x + cell.w / 2;
  const oy = cell.y + cell.h / 2;

  noFill();
  stroke(24, 23, 20);
  strokeWeight(1.1);
  strokeJoin(ROUND);
  strokeCap(ROUND);
  drawingContext.setLineDash([]);
  for (const poly of res.polys) {
    if (poly.length < 2) continue;
    beginShape();
    for (const p of poly) {
      vertex(ox + (p.x - 0.5) * s, oy + (p.y - 0.5) * s);
    }
    endShape();
  }
}

function keyPressed() {
  if (key >= '1' && key <= '5') {
    formIdx = Number(key) - 1;
    redraw();
  } else if (keyCode === LEFT_ARROW) {
    formIdx = (formIdx + FORMS.length - 1) % FORMS.length;
    redraw();
  } else if (keyCode === RIGHT_ARROW) {
    formIdx = (formIdx + 1) % FORMS.length;
    redraw();
  } else if (key === ' ') {
    baseSeed = Math.floor(Math.random() * 1e9);
    redraw();
  } else if (key === 's' || key === 'S') {
    saveSVG('forms-' + FORMS[formIdx].display + '-seed' + baseSeed + '.svg');
  }
}

function mousePressed() {
  if (FORMS.every(f => f.data)) {
    baseSeed = Math.floor(Math.random() * 1e9);
    redraw();
  }
}
