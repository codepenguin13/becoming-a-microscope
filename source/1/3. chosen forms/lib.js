(function (root) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashSeed() {
    let h = 2166136261;
    for (let k = 0; k < arguments.length; k++) {
      h ^= arguments[k] + 0x9e3779b9;
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function tokenizePathD(d) {
    const toks = [];
    let i = 0;
    while (i < d.length) {
      const ch = d[i];
      if (/[A-Za-z]/.test(ch)) {
        toks.push(ch);
        i++;
        continue;
      }
      if (ch === ' ' || ch === ',' || ch === '\n' || ch === '\r' || ch === '\t') {
        i++;
        continue;
      }
      let j = i;
      if (d[j] === '+' || d[j] === '-') j++;
      while (j < d.length && d[j] >= '0' && d[j] <= '9') j++;
      if (d[j] === '.') {
        j++;
        while (j < d.length && d[j] >= '0' && d[j] <= '9') j++;
      }
      if (j === i + 1 && (d[i] === '+' || d[i] === '-')) {
        if (d[j] === '.') {
          j++;
          while (j < d.length && d[j] >= '0' && d[j] <= '9') j++;
        }
      }
      if ((d[j] === 'e' || d[j] === 'E') && j > i) {
        let k = j + 1;
        if (d[k] === '+' || d[k] === '-') k++;
        if (d[k] >= '0' && d[k] <= '9') {
          while (k < d.length && d[k] >= '0' && d[k] <= '9') k++;
          j = k;
        }
      }
      if (j === i) {
        i++;
        continue;
      }
      toks.push(d.slice(i, j));
      i = j;
    }
    return toks;
  }

  function samplePathD(d, step, minStep) {
    step = step || 18;
    minStep = minStep || 0;
    const toks = tokenizePathD(d);
    const subs = [];
    let cur = [];
    let cx = 0, cy = 0, sx = 0, sy = 0;
    let pcx = null, pcy = null, qcx = null, qcy = null, prev = '';

    function push(x, y) {
      if (minStep > 0 && cur.length) {
        const l = cur[cur.length - 1];
        const dx = x - l.x, dy = y - l.y;
        if (dx * dx + dy * dy < minStep * minStep) return;
      }
      cur.push({ x: x, y: y });
    }

    function endSub() {
      if (cur.length > 1) subs.push(cur);
      cur = [];
    }

    function isNum(tk) {
      return tk !== undefined && !/^[A-Za-z]$/.test(tk);
    }

    let i = 0;
    while (i < toks.length) {
      const tk = toks[i];
      if (!/^[A-Za-z]$/.test(tk)) {
        i++;
        continue;
      }
      const c = tk;
      const rel = c === c.toLowerCase();
      const C = c.toUpperCase();
      i++;
      if (C === 'Z') {
        if (cur.length) {
          const l = cur[cur.length - 1];
          if (Math.abs(l.x - sx) > 1e-6 || Math.abs(l.y - sy) > 1e-6) push(sx, sy);
        }
        endSub();
        cx = sx;
        cy = sy;
        pcx = pcy = qcx = qcy = null;
        prev = 'Z';
        continue;
      }
      let guard = 0;
      while (i < toks.length && !/^[A-Za-z]$/.test(toks[i]) && guard++ < 10000) {
        if (C === 'M') {
          let x = parseFloat(toks[i++]);
          let y = parseFloat(toks[i++]);
          if (isNaN(x) || isNaN(y)) break;
          if (rel) { x += cx; y += cy; }
          endSub();
          sx = x; sy = y; cx = x; cy = y;
          pcx = pcy = qcx = qcy = null;
          prev = 'L';
        } else if (C === 'L') {
          let x = parseFloat(toks[i++]);
          let y = parseFloat(toks[i++]);
          if (isNaN(x) || isNaN(y)) break;
          if (rel) { x += cx; y += cy; }
          push(x, y);
          cx = x; cy = y;
          pcx = pcy = qcx = qcy = null;
          prev = 'L';
        } else if (C === 'H') {
          let x = parseFloat(toks[i++]);
          if (isNaN(x)) break;
          if (rel) x += cx;
          push(x, cy);
          cx = x;
          pcx = pcy = qcx = qcy = null;
          prev = 'L';
        } else if (C === 'V') {
          let y = parseFloat(toks[i++]);
          if (isNaN(y)) break;
          if (rel) y += cy;
          push(cx, y);
          cy = y;
          pcx = pcy = qcx = qcy = null;
          prev = 'L';
        } else if (C === 'C') {
          const x1 = parseFloat(toks[i++]);
          const y1 = parseFloat(toks[i++]);
          const x2 = parseFloat(toks[i++]);
          const y2 = parseFloat(toks[i++]);
          const x = parseFloat(toks[i++]);
          const y = parseFloat(toks[i++]);
          if ([x1, y1, x2, y2, x, y].some(isNaN)) break;
          const a1x = rel ? cx + x1 : x1, a1y = rel ? cy + y1 : y1;
          const a2x = rel ? cx + x2 : x2, a2y = rel ? cy + y2 : y2;
          const ax = rel ? cx + x : x, ay = rel ? cy + y : y;
          for (let k = 1; k <= step; k++) {
            const t = k / step, u = 1 - t;
            push(
              u * u * u * cx + 3 * u * u * t * a1x + 3 * u * t * t * a2x + t * t * t * ax,
              u * u * u * cy + 3 * u * u * t * a1y + 3 * u * t * t * a2y + t * t * t * ay
            );
          }
          cx = ax; cy = ay;
          pcx = a2x; pcy = a2y;
          qcx = qcy = null;
          prev = 'C';
        } else if (C === 'S') {
          const x2 = parseFloat(toks[i++]);
          const y2 = parseFloat(toks[i++]);
          const x = parseFloat(toks[i++]);
          const y = parseFloat(toks[i++]);
          if ([x2, y2, x, y].some(isNaN)) break;
          let x1, y1;
          if (prev === 'C' || prev === 'S') { x1 = 2 * cx - pcx; y1 = 2 * cy - pcy; }
          else { x1 = cx; y1 = cy; }
          const a2x = rel ? cx + x2 : x2, a2y = rel ? cy + y2 : y2;
          const ax = rel ? cx + x : x, ay = rel ? cy + y : y;
          for (let k = 1; k <= step; k++) {
            const t = k / step, u = 1 - t;
            push(
              u * u * u * cx + 3 * u * u * t * x1 + 3 * u * t * t * a2x + t * t * t * ax,
              u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * a2y + t * t * t * ay
            );
          }
          cx = ax; cy = ay;
          pcx = a2x; pcy = a2y;
          prev = 'S';
        } else if (C === 'Q') {
          const qx = parseFloat(toks[i++]);
          const qy = parseFloat(toks[i++]);
          const x = parseFloat(toks[i++]);
          const y = parseFloat(toks[i++]);
          if ([qx, qy, x, y].some(isNaN)) break;
          const aqx = rel ? cx + qx : qx, aqy = rel ? cy + qy : qy;
          const ax = rel ? cx + x : x, ay = rel ? cy + y : y;
          for (let k = 1; k <= step; k++) {
            const t = k / step, u = 1 - t;
            push(
              u * u * cx + 2 * u * t * aqx + t * t * ax,
              u * u * cy + 3 * 0 * t + u * u * 0 + 2 * u * t * aqy - 2 * u * t * 0 + t * t * ay
            );
          }
          cx = ax; cy = ay;
          qcx = aqx; qcy = aqy;
          pcx = pcy = null;
          prev = 'Q';
        } else if (C === 'T') {
          const x = parseFloat(toks[i++]);
          const y = parseFloat(toks[i++]);
          if (isNaN(x) || isNaN(y)) break;
          let qx, qy;
          if (prev === 'Q' || prev === 'T') { qx = 2 * cx - qcx; qy = 2 * cy - qcy; }
          else { qx = cx; qy = cy; }
          const ax = rel ? cx + x : x, ay = rel ? cy + y : y;
          for (let k = 1; k <= step; k++) {
            const t = k / step, u = 1 - t;
            push(
              u * u * cx + 2 * u * t * qx + t * t * ax,
              u * u * cy + 2 * u * t * qy + t * t * ay
            );
          }
          cx = ax; cy = ay;
          qcx = qx; qcy = qy;
          prev = 'T';
        } else if (C === 'A') {
          const rx = parseFloat(toks[i++]);
          const ry = parseFloat(toks[i++]);
          const rot = parseFloat(toks[i++]);
          const laf = parseFloat(toks[i++]);
          const sf = parseFloat(toks[i++]);
          let x = parseFloat(toks[i++]);
          let y = parseFloat(toks[i++]);
          if ([rx, ry, rot, laf, sf, x, y].some(isNaN)) break;
          if (rel) { x += cx; y += cy; }
          const pts = sampleArc(cx, cy, rx, ry, rot, laf, sf, x, y);
          for (const p of pts) push(p.x, p.y);
          cx = x; cy = y;
          pcx = pcy = qcx = qcy = null;
          prev = 'A';
        } else {
          break;
        }
      }
    }
    endSub();
    return subs;
  }

  function sampleArc(x1, y1, rx, ry, phiDeg, laf, sf, x2, y2) {
    rx = Math.abs(rx);
    ry = Math.abs(ry);
    if (!rx || !ry) return [{ x: x2, y: y2 }];
    const rad = (phiDeg * Math.PI) / 180;
    const cosr = Math.cos(rad), sinr = Math.sin(rad);
    const dx2 = (x1 - x2) / 2, dy2 = (y1 - y2) / 2;
    const X1 = cosr * dx2 + sinr * dy2;
    const Y1 = -sinr * dx2 + cosr * dy2;
    const lam = (X1 * X1) / (rx * rx) + (Y1 * Y1) / (ry * ry);
    if (lam > 1) {
      const s = Math.sqrt(lam);
      rx *= s;
      ry *= s;
    }
    const sign = laf !== sf ? 1 : -1;
    const num = rx * rx * ry * ry - rx * rx * Y1 * Y1 - ry * ry * X1 * X1;
    const den = rx * rx * Y1 * Y1 + ry * ry * X1 * X1;
    const co = Math.sqrt(Math.max(0, (sign * num) / (den || 1e-12)));
    const CXp = (co * rx * Y1) / ry;
    const CYp = (-co * ry * X1) / rx;
    const CX = cosr * CXp - sinr * CYp + (x1 + x2) / 2;
    const CY = sinr * CXp + cosr * CYp + (y1 + y2) / 2;
    const th1 = Math.atan2((Y1 - CYp) / ry, (X1 - CXp) / rx);
    let th2 = Math.atan2((-Y1 - CYp) / ry, (-X1 - CXp) / rx);
    let dth = th2 - th1;
    if (!sf && dth > 0) dth -= 2 * Math.PI;
    if (sf && dth < 0) dth += 2 * Math.PI;
    const n = Math.max(2, Math.ceil(Math.abs(dth) / (Math.PI / 10)));
    const pts = [];
    for (let k = 1; k <= n; k++) {
      const t = th1 + (dth * k) / n;
      pts.push({
        x: CX + rx * Math.cos(t) * cosr - ry * Math.sin(t) * sinr,
        y: CY + rx * Math.cos(t) * sinr + ry * Math.sin(t) * cosr
      });
    }
    return pts;
  }

  function parseTransformStr(str) {
    let m = [1, 0, 0, 1, 0, 0];
    const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
    let hit;
    while ((hit = re.exec(str))) {
      const args = hit[2].trim().split(/[\s,]+/).map(Number);
      let t;
      switch (hit[1]) {
        case 'matrix':
          t = args.slice(0, 6);
          break;
        case 'translate':
          t = [1, 0, 0, 1, args[0] || 0, args[1] || 0];
          break;
        case 'scale':
          t = [args[0], 0, 0, args.length > 1 ? args[1] : args[0], 0, 0];
          break;
        case 'rotate': {
          const a = ((args[0] || 0) * Math.PI) / 180;
          const cs = Math.cos(a), sn = Math.sin(a);
          if (args.length >= 3) {
            const cx = args[2], cy = args[3];
            t = [cs, sn, -sn, cs, cx - cs * cx + sn * cy, cy - sn * cx - cs * cy];
          } else {
            t = [cs, sn, -sn, cs, 0, 0];
          }
          break;
        }
        case 'skewX':
          t = [1, 0, Math.tan(((args[0] || 0) * Math.PI) / 180), 1, 0, 0];
          break;
        case 'skewY':
          t = [1, Math.tan(((args[0] || 0) * Math.PI) / 180), 0, 1, 0, 0];
          break;
      }
      m = matMul(t, m);
    }
    return m;
  }

  function matMul(a, b) {
    return [
      a[0] * b[0] + a[2] * b[1],
      a[1] * b[0] + a[3] * b[1],
      a[0] * b[2] + a[2] * b[3],
      a[1] * b[2] + a[3] * b[3],
      a[0] * b[4] + a[2] * b[5] + a[4],
      a[1] * b[4] + a[3] * b[5] + a[5]
    ];
  }

  function applyMat(m, p) {
    return { x: m[0] * p.x + m[2] * p.y + m[4], y: m[1] * p.x + m[3] * p.y + m[5] };
  }

  function bboxOf(polys) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const poly of polys) {
      for (const p of poly) {
        if (p.x < x0) x0 = p.x;
        if (p.y < y0) y0 = p.y;
        if (p.x > x1) x1 = p.x;
        if (p.y > y1) y1 = p.y;
      }
    }
    if (x0 === Infinity) return { x0: 0, y0: 0, x1: 1, y1: 1, w: 1, h: 1 };
    return { x0: x0, y0: y0, x1: x1, y1: y1, w: x1 - x0, h: y1 - y0 };
  }

  function normalizePolys(polys, target) {
    target = target || 1;
    const bb = bboxOf(polys);
    const s = target / Math.max(bb.w, bb.h, 1e-9);
    const ox = (target - bb.w * s) / 2;
    const oy = (target - bb.h * s) / 2;
    return polys.map(function (poly) {
      return poly.map(function (p) {
        return { x: (p.x - bb.x0) * s + ox, y: (p.y - bb.y0) * s + oy };
      });
    });
  }

  function flattenGroups(groups) {
    const out = [];
    for (const g of groups) for (const poly of g) out.push(poly);
    return out;
  }

  function mapGroups(groups, f) {
    return groups.map(function (g) {
      return g.map(function (poly) {
        return poly.map(f);
      });
    });
  }

  function normalizeGroups(groups, target) {
    target = target || 1;
    const bb = bboxOf(flattenGroups(groups));
    const s = target / Math.max(bb.w, bb.h, 1e-9);
    const ox = (target - bb.w * s) / 2;
    const oy = (target - bb.h * s) / 2;
    return mapGroups(groups, function (p) {
      return { x: (p.x - bb.x0) * s + ox, y: (p.y - bb.y0) * s + oy };
    });
  }

  function buildUnits(groups, bySub) {
    const units = [];
    if (bySub) {
      for (const g of groups) for (const poly of g) units.push([poly]);
    } else {
      for (const g of groups) units.push(g);
    }
    return units;
  }

  function unitCenter(unit) {
    const bb = bboxOf(unit);
    return { x: bb.x0 + bb.w / 2, y: bb.y0 + bb.h / 2 };
  }

  function unitWeight(unit) {
    let w = 0;
    for (const poly of unit) w += poly.length;
    return w;
  }

  function placeUnit(unit, cx, cy, size, rot, mir) {
    const cs = Math.cos(rot) * size, sn = Math.sin(rot) * size;
    return unit.map(function (poly) {
      return poly.map(function (p) {
        let x = p.x - 0.5, y = p.y - 0.5;
        if (mir) x = -x;
        return { x: cx + x * cs - y * sn, y: cy + x * sn + y * cs };
      });
    });
  }

  function stretchVerb(groups, rng, env) {
    const bySub = rng() < 0.5;
    const units = buildUnits(groups, bySub);
    const out = [];
    let kept = 0, mid = 0, max = 0;
    for (const unit of units) {
      const r = rng();
      if (r < 0.4) {
        kept++;
        out.push(unit);
        continue;
      }
      const own = principalAngle(unit);
      let k, kp, shift;
      if (r < 0.7) {
        k = 1.5 + rng();
        kp = 0.9 + rng() * 0.1;
        shift = (rng() - 0.5) * 0.02;
        mid++;
      } else {
        k = 4 + rng() * 2;
        kp = 0.75 + rng() * 0.25;
        shift = (rng() - 0.5) * 0.05;
        max++;
      }
      const ang = own.ang + (rng() - 0.5) * 0.2;
      const cs = Math.cos(ang), sn = Math.sin(ang);
      out.push(unit.map(function (poly) {
        return poly.map(function (p) {
          const ox = p.x - own.cx, oy = p.y - own.cy;
          const u = (cs * ox + sn * oy) * k;
          const v = (-sn * ox + cs * oy) * kp;
          return {
            x: own.cx + u * cs - v * sn + cs * shift,
            y: own.cy + u * sn + v * cs + sn * shift
          };
        });
      }));
    }
    return {
      polys: flattenGroups(normalizeGroups(out, 1)),
      note: kept + ' still · ' + mid + ' mid · ' + max + ' max'
    };
  }

  function principalAngle(polys) {
    let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (const poly of polys) {
      for (const p of poly) {
        n++;
        sx += p.x;
        sy += p.y;
        sxx += p.x * p.x;
        syy += p.y * p.y;
        sxy += p.x * p.y;
      }
    }
    const mx = sx / n, my = sy / n;
    const vxx = sxx / n - mx * mx, vyy = syy / n - my * my, vxy = sxy / n - mx * my;
    return {
      ang: 0.5 * Math.atan2(2 * vxy, vxx - vyy),
      cx: mx,
      cy: my
    };
  }

  function bendVerb(groups, rng, env) {
    const bySub = rng() < 0.5;
    const units = buildUnits(groups, bySub);
    const out = units.map(function (unit) {
      const own = principalAngle(unit);
      const base = (rng() < 0.8 ? own.ang : rng() * Math.PI * 2) + (rng() - 0.5) * 0.2;
      const thA = (rng() - 0.5) * (Math.PI / 2);
      const thB = (rng() - 0.5) * (Math.PI / 2);
      const arcK = (0.03 + rng() * 0.06) * (rng() < 0.5 ? -1 : 1);
      const cs = Math.cos(base), sn = Math.sin(base);
      let umin = Infinity, umax = -Infinity;
      for (const poly of unit) {
        for (const p of poly) {
          const u = cs * (p.x - own.cx) + sn * (p.y - own.cy);
          if (u < umin) umin = u;
          if (u > umax) umax = u;
        }
      }
      const L = umax - umin || 1;
      return unit.map(function (poly) {
        return poly.map(function (p) {
          const rx = p.x - own.cx, ry = p.y - own.cy;
          let u = cs * rx + sn * ry;
          let v = -sn * rx + cs * ry;
          const t = (u - umin) / L;
          const th = thA + (thB - thA) * t;
          const cth = Math.cos(th), sth = Math.sin(th);
          const ur = u * cth - v * sth;
          const vr = u * sth + v * cth;
          const v2 = vr + arcK * Math.pow(2 * t - 1, 2);
          return { x: own.cx + ur * cs - v2 * sn, y: own.cy + ur * sn + v2 * cs };
        });
      });
    });
    return {
      polys: flattenGroups(normalizeGroups(out, 1)),
      note: units.length + ' parts arc ±45°'
    };
  }

  function splitVerb(groups, rng, env) {
    const bySub = rng() < 0.45;
    const units = [];
    for (const g of groups) {
      if (bySub) {
        for (const poly of g) units.push([poly]);
      } else {
        units.push(g);
      }
    }
    const out = units.map(function (unit) {
      const bb = bboxOf(flattenGroups([unit]));
      const cx = bb.x0 + bb.w / 2;
      const cy = bb.y0 + bb.h / 2;
      const explode = rng() < 0.72;
      const dir = explode
        ? Math.atan2(cy - 0.5, cx - 0.5) + (rng() - 0.5) * 1.4
        : rng() * Math.PI * 2;
      const far = rng() < 0.12;
      const mag = (0.04 + rng() * rng() * 0.5) * (far ? 2.4 : 1);
      const rot = (rng() - 0.5) * (0.15 + rng() * 0.85);
      const sc = (0.82 + rng() * 0.36) * (far ? 0.8 : 1);
      const drift = (rng() - 0.5) * 0.1;
      const dx = Math.cos(dir) * mag + Math.cos(dir + Math.PI / 2) * drift;
      const dy = Math.sin(dir) * mag + Math.sin(dir + Math.PI / 2) * drift;
      const cs = Math.cos(rot) * sc, sn = Math.sin(rot) * sc;
      return mapGroups([unit], function (p) {
        const ox = p.x - cx, oy = p.y - cy;
        return {
          x: cx + ox * cs - oy * sn + dx,
          y: cy + ox * sn + oy * cs + dy
        };
      })[0];
    });
    return {
      polys: flattenGroups(normalizeGroups(out, 1)),
      note: units.length + ' parts ' + (bySub ? 'subpaths' : 'paths')
    };
  }

  function systemizeVerb(groups, rng, env) {
    const bySub = rng() < 0.35;
    const units = buildUnits(groups, bySub);
    const N = units.length;
    const cellAspect = env && env.aspect ? env.aspect : 1.6;
    let best = null;
    for (let c = 1; c <= 16; c++) {
      for (let r = 1; r <= 12; r++) {
        if (c * r < N || c * r > N * 1.5) continue;
        const score = Math.abs(c / r / cellAspect - 1) + (c * r - N) * 0.02;
        if (!best || score < best.score) best = { c: c, r: r, score: score };
      }
    }
    const cols = best.c, rows = best.r;
    const rotStyle = ['mod90', 'free', 'cadence'][Math.floor(rng() * 3)];
    const step = 3 + Math.floor(rng() * 5);
    const order = units.map(function (u, i) {
      return { unit: u, w: unitWeight(u) };
    });
    if (rng() < 0.6) order.sort(function (a, b) { return b.w - a.w; });
    const out = [];
    for (let i = 0; i < N; i++) {
      const info = order[i];
      const col = i % cols;
      const row = Math.floor(i / cols) % rows;
      const cw = 1 / cols, ch = 1 / rows;
      let rot = 0;
      if (rotStyle === 'mod90') rot = ((i % 4) * Math.PI) / 2;
      else if (rotStyle === 'free') rot = (rng() - 0.5) * (Math.PI / 2);
      else rot = (((i * step) % 4) * Math.PI) / 2;
      const mir = rng() < 0.3;
      const fill = Math.min(1, 0.35 + 0.65 * (1 - i / N) * (0.7 + rng() * 0.6));
      const size = Math.min(cw, ch) * fill;
      const cx = (col + 0.5) * cw + (rng() - 0.5) * cw * 0.18;
      const cy = (row + 0.5) * ch + (rng() - 0.5) * ch * 0.18;
      out.push(placeUnit(normalizePolys(info.unit, 1), cx, cy, size, rot, mir));
    }
    return {
      polys: flattenGroups(normalizeGroups(out, 1)),
      note: cols + 'x' + rows + ' ' + rotStyle
    };
  }

  const verbs = [
    { id: 'stretch', label: 'STRETCH', fn: stretchVerb },
    { id: 'bend', label: 'BEND', fn: bendVerb },
    { id: 'split', label: 'SPLIT', fn: splitVerb },
    { id: 'systemize', label: 'SYSTEMIZE', fn: systemizeVerb }
  ];

  const api = {
    mulberry32: mulberry32,
    hashSeed: hashSeed,
    tokenizePathD: tokenizePathD,
    samplePathD: samplePathD,
    sampleArc: sampleArc,
    parseTransformStr: parseTransformStr,
    matMul: matMul,
    bboxOf: bboxOf,
    normalizePolys: normalizePolys,
    flattenGroups: flattenGroups,
    normalizeGroups: normalizeGroups,
    stretchVerb: stretchVerb,
    bendVerb: bendVerb,
    splitVerb: splitVerb,
    systemizeVerb: systemizeVerb,
    verbs: verbs
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FORMKIT = api;
})(typeof window !== 'undefined' ? window : globalThis);
