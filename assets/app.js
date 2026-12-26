/* Kortam Steel - procedural 3D models (Three.js, no external assets) */
(function () {
  var T = THREE;

  /* ---------- canvas texture helpers ---------- */
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rx, ry, linear) {
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    t.anisotropy = 8;
    if (!linear && T.sRGBEncoding !== undefined) t.encoding = T.sRGBEncoding;
    return t;
  }

  /* chequered / diamond anti-slip plate */
  function diamondMaps(base, contrast) {
    var S = 256, c = canvas(S, S), x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    for (var i = 0; i < 900; i++) {
      x.fillStyle = 'rgba(255,255,255,' + (0.02 + Math.random() * 0.03) + ')';
      x.fillRect(Math.random() * S, Math.random() * S, 2, 1);
    }
    var b = canvas(S, S), bx = b.getContext('2d');
    bx.fillStyle = '#808080'; bx.fillRect(0, 0, S, S);
    var step = S / 4;
    function diamond(ctx, cx, cy, w, h, fill) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(-Math.PI / 4);
      ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = fill; ctx.fill();
      ctx.restore();
    }
    for (var gy = 0; gy < 4; gy++) {
      for (var gx = 0; gx < 4; gx++) {
        var cx = gx * step + step / 2, cy = gy * step + step / 2;
        diamond(x, cx - 1.2, cy - 1.2, step * 0.72, step * 0.28, 'rgba(255,255,255,' + (0.30 * contrast) + ')');
        diamond(x, cx + 1.2, cy + 1.2, step * 0.72, step * 0.28, 'rgba(0,0,0,' + (0.38 * contrast) + ')');
        diamond(x, cx, cy, step * 0.62, step * 0.22, 'rgba(255,255,255,' + (0.10 * contrast) + ')');
        diamond(bx, cx, cy, step * 0.66, step * 0.26, '#e8e8e8');
      }
    }
    return { map: c, bump: b };
  }

  /* diagonal hazard stripes */
  function hazardCanvas(c1, c2) {
    var W = 256, H = 64, c = canvas(W, H), x = c.getContext('2d');
    x.fillStyle = c2; x.fillRect(0, 0, W, H);
    x.fillStyle = c1;
    var band = 32;
    for (var i = -H; i < W + H; i += band * 2) {
      x.beginPath();
      x.moveTo(i, 0); x.lineTo(i + band, 0); x.lineTo(i + band - H, H); x.lineTo(i - H, H);
      x.closePath(); x.fill();
    }
    x.globalAlpha = 0.10;
    for (var k = 0; k < 120; k++) {
      x.fillStyle = k % 2 ? '#000' : '#fff';
      x.fillRect(Math.random() * W, Math.random() * H, 6, 2);
    }
    x.globalAlpha = 1;
    return c;
  }

  /* ---------- paint colours ---------- */
  var PALETTES = {
    blue: { key: 'blue', label: 'أزرق', body: '#0e3aa8', bodyDark: '#0a2b7d', frame: '#123a8f',
      deck: '#20242b', deckContrast: 1.0, stripe: ['#f4c518', '#141414'] },
    yellow: { key: 'yellow', label: 'أصفر ورمادي', body: '#f5c400', bodyDark: '#d9a800', frame: '#3c4550',
      deck: '#59636f', deckContrast: 1.1, stripe: ['#111111', '#f5c400'] },
    black: { key: 'black', label: 'أسود', body: '#191c21', bodyDark: '#0f1114', frame: '#262b32',
      deck: '#22262c', deckContrast: 1.25, stripe: ['#f4c518', '#15171a'] },
    grey: { key: 'grey', label: 'رمادي', body: '#8b949f', bodyDark: '#6f7883', frame: '#39424d',
      deck: '#4a545f', deckContrast: 1.0, stripe: ['#f4c518', '#1b1e23'] }
  };

  /* ---------- materials ---------- */
  function mats(p) {
    if (p._m) return p._m;
    var dm = diamondMaps(p.deck, p.deckContrast);
    var m = {};
    m.paint = new T.MeshStandardMaterial({ color: p.body, roughness: 0.4, metalness: 0.06, envMapIntensity: 0.85 });
    m.paintDark = new T.MeshStandardMaterial({ color: p.bodyDark, roughness: 0.46, metalness: 0.06, envMapIntensity: 0.8 });
    m.frame = new T.MeshStandardMaterial({ color: p.frame, roughness: 0.5, metalness: 0.18, envMapIntensity: 0.8 });
    m.steel = new T.MeshStandardMaterial({ color: '#b9c2cc', roughness: 0.3, metalness: 0.85, envMapIntensity: 0.9 });
    m.chrome = new T.MeshStandardMaterial({ color: '#d9e1e8', roughness: 0.18, metalness: 1.0 });
    m.dark = new T.MeshStandardMaterial({ color: '#2b3038', roughness: 0.52, metalness: 0.4, envMapIntensity: 0.7 });
    m.rubber = new T.MeshStandardMaterial({ color: '#17191c', roughness: 0.95, metalness: 0.0 });
    m.hose = new T.MeshStandardMaterial({ color: '#121317', roughness: 0.85, metalness: 0.05 });
    m.hazard = new T.MeshStandardMaterial({ map: tex(hazardCanvas(p.stripe[0], p.stripe[1]), 3, 1), roughness: 0.55, metalness: 0.06, envMapIntensity: 0.75 });
    m.deck = new T.MeshStandardMaterial({ color: p.deck, roughness: 0.58, metalness: 0.22, envMapIntensity: 0.55,
      bumpMap: tex(dm.bump, 1, 1, true), bumpScale: 0.014, map: tex(dm.map, 1, 1) });
    m.deckSide = new T.MeshStandardMaterial({ color: p.deck, roughness: 0.58, metalness: 0.22, envMapIntensity: 0.55 });
    p._m = m;
    return m;
  }

  /* ---------- geometry helpers ---------- */
  function box(w, h, d, mat, x, y, z, parent) {
    var g = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    g.position.set(x || 0, y || 0, z || 0);
    g.castShadow = true; g.receiveShadow = true;
    if (parent) parent.add(g);
    return g;
  }
  function cyl(rt, rb, h, mat, seg) {
    var g = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 18), mat);
    g.castShadow = true; g.receiveShadow = true;
    return g;
  }
  /* beam between two points, square section */
  function beam(a, b, th, mat, parent) {
    var dir = new T.Vector3().subVectors(b, a);
    var len = dir.length();
    var m = new T.Mesh(new T.BoxGeometry(len, th, th), mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), dir.clone().normalize());
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  /* flat bar between two points: width (along local Z) x thickness (local Y) */
  function bar(a, b, width, thick, mat, parent) {
    var dir = new T.Vector3().subVectors(b, a);
    var len = dir.length();
    var m = new T.Mesh(new T.BoxGeometry(len, thick, width), mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), dir.clone().normalize());
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  /* tube along a path (hoses) */
  function tube(points, r, mat, parent) {
    var curve = new T.CatmullRomCurve3(points);
    var g = new T.Mesh(new T.TubeGeometry(curve, 40, r, 8, false), mat);
    g.castShadow = true;
    if (parent) parent.add(g);
    return g;
  }
  /* hazard stripe strip on a flat surface */
  function stripeStrip(w, h, mat, parent, x, y, z, ry) {
    var g = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    g.position.set(x, y, z);
    if (ry) g.rotation.y = ry;
    g.receiveShadow = true;
    if (parent) parent.add(g);
    return g;
  }
  /* a wheel: rubber tyre + steel hub + axle stub */
  function wheel(r, width, m, parent, x, y, z) {
    var g = new T.Group();
    var tyre = cyl(r, r, width, m.rubber, 26);
    tyre.rotation.x = Math.PI / 2;
    g.add(tyre);
    var hub = cyl(r * 0.55, r * 0.55, width * 1.06, m.steel, 22);
    hub.rotation.x = Math.PI / 2; g.add(hub);
    var cap = cyl(r * 0.2, r * 0.2, width * 1.2, m.dark, 14);
    cap.rotation.x = Math.PI / 2; g.add(cap);
    // sidewall rings
    [-1, 1].forEach(function (s) {
      var ring = new T.Mesh(new T.TorusGeometry(r * 0.72, r * 0.09, 8, 26), m.rubber);
      ring.position.z = s * width * 0.5; ring.castShadow = true; g.add(ring);
    });
    g.position.set(x, y, z);
    if (parent) parent.add(g);
    return g;
  }
  /* manual jack with screw, foot and crank */
  function jack(top, bottom, m, parent) {
    var g = new T.Group();
    var len = top - bottom;
    var sleeve = cyl(0.055, 0.055, len * 0.62, m.paintDark, 14);
    sleeve.position.y = bottom + len * 0.31; g.add(sleeve);
    var screw = cyl(0.026, 0.026, len * 0.6, m.chrome, 12);
    screw.position.y = bottom + len * 0.62; g.add(screw);
    var nut = cyl(0.06, 0.06, 0.05, m.steel, 16);
    nut.position.y = bottom + len * 0.62; g.add(nut);
    var foot = box(0.22, 0.035, 0.22, m.dark, 0, bottom + 0.02, 0, g);
    var crankArm = cyl(0.018, 0.018, 0.16, m.steel, 10);
    crankArm.rotation.z = Math.PI / 2; crankArm.position.set(0.08, bottom + len * 0.62, 0); g.add(crankArm);
    var grip = cyl(0.02, 0.02, 0.12, m.dark, 10);
    grip.position.set(0.16, bottom + len * 0.62, 0); g.add(grip);
    if (parent) parent.add(g);
    return g;
  }
  window.K3DMODELS = { T: T, PALETTES: PALETTES, mats: mats, diamondMaps: diamondMaps, box: box, cyl: cyl, beam: beam,
    bar: bar, tube: tube, stripeStrip: stripeStrip, wheel: wheel, jack: jack, tex: tex };
})();

/* Kortam Steel - loading ramp models (procedural, built from the workshop photos) */
(function () {
  var M = window.K3DMODELS, T = M.T;
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };

  function plateMat(m, rx, ry) {
    var mt = m.deck.clone();
    if (m.deck.map) {
      mt.map = m.deck.map.clone(); mt.map.needsUpdate = true; mt.map.repeat.set(rx, ry);
    }
    if (m.deck.bumpMap) {
      mt.bumpMap = m.deck.bumpMap.clone(); mt.bumpMap.needsUpdate = true; mt.bumpMap.repeat.set(rx, ry);
    }
    return mt;
  }
  function hazMat(m, rx) {
    var mt = m.hazard.clone();
    mt.map = m.hazard.map.clone(); mt.map.needsUpdate = true; mt.map.repeat.set(rx, 1);
    return mt;
  }
  function hazardPlate(lenX, widZ, m, parent, x, y, z) {
    var mt = hazMat(m, Math.max(1, Math.round(lenX / 0.55)));
    var g = new T.Mesh(new T.BoxGeometry(lenX, 0.008, widZ), mt);
    g.position.set(x, y, z);
    g.receiveShadow = true;
    if (parent) parent.add(g);
    return g;
  }
  function hazardBand(lenX, height, m, parent, x, y, z, faceNeg) {
    var mt = hazMat(m, Math.max(1, Math.round(lenX / 0.6)));
    var g = new T.Mesh(new T.PlaneGeometry(lenX, height), mt);
    g.position.set(x, y, z);
    if (faceNeg) g.rotation.y = Math.PI;
    g.receiveShadow = true;
    if (parent) parent.add(g);
    return g;
  }
  function polyPlate(points, depth, mat) {
    var sh = new T.Shape();
    sh.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) sh.lineTo(points[i][0], points[i][1]);
    sh.closePath();
    var g = new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false, curveSegments: 4 });
    var mesh = new T.Mesh(g, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }

  /* ---------- deck: anti-slip plate, edge beams and ribs, open underneath ---------- */
  function deckSlab(len, wid, m) {
    var g = new T.Group();
    var top = plateMat(m, Math.max(1, Math.round(len / 0.5)), Math.max(1, Math.round(wid / 0.5)));
    var side = m.deckSide;
    var slab = new T.Mesh(new T.BoxGeometry(len, 0.035, wid), [side, side, top, side, side, side]);
    slab.position.set(len / 2, -0.0175, 0);
    slab.castShadow = true; slab.receiveShadow = true;
    g.add(slab);
    /* edge beams along both sides, just under the plate */
    [-1, 1].forEach(function (s) {
      M.box(len, 0.10, 0.05, m.paint, len / 2, -0.075, s * (wid / 2 - 0.025), g);
    });
    /* transverse ribs */
    var n = Math.max(2, Math.round(len / 0.52));
    for (var i = 1; i < n; i++) {
      M.box(0.05, 0.11, wid - 0.08, m.paint, len * i / n, -0.075, 0, g);
    }
    M.box(0.05, 0.12, wid - 0.06, m.paint, 0.03, -0.075, 0, g);
    M.box(0.05, 0.12, wid - 0.06, m.paint, len - 0.03, -0.075, 0, g);
    return g;
  }

  /* ---------- open truss side frame ---------- */
  function trussSide(m, parent, z, x0, x1, yBot, yTopAt, thick) {
    var g = new T.Group(); parent.add(g);
    var top = thick || 0.12;
    /* bottom chord */
    M.beam(V(x0, yBot, z), V(x1, yBot, z), 0.105, m.paint, g);
    /* top chord follows the deck */
    M.beam(V(x0, yTopAt(x0) - 0.085, z), V(x1, yTopAt(x1) - 0.085, z), 0.125, m.paint, g);
    /* posts */
    var span = x1 - x0, n = Math.max(2, Math.round(span / 1.25));
    var xs = [];
    for (var i = 0; i <= n; i++) xs.push(x0 + span * i / n);
    xs.forEach(function (x) {
      var yt = yTopAt(x) - 0.06;
      if (yt - yBot < 0.14) return;
      M.beam(V(x, yBot, z), V(x, yt, z), 0.075, m.paint, g);
    });
    /* zig-zag bracing between the posts */
    for (var k = 0; k < xs.length - 1; k++) {
      var xa = xs[k], xb = xs[k + 1];
      var upA = yTopAt(xa) - 0.08, upB = yTopAt(xb) - 0.08;
      if (upA - yBot < 0.2 && upB - yBot < 0.2) continue;
      if (k % 2 === 0) M.beam(V(xa + 0.04, yBot + 0.035, z), V(xb - 0.04, upB, z), 0.062, m.paint, g);
      else M.beam(V(xa + 0.04, upA, z), V(xb - 0.04, yBot + 0.035, z), 0.062, m.paint, g);
    }
    return g;
  }

  /* ---------- pneumatic wheel with a bolted hub ---------- */
  function pneuWheel(m, parent, x, y, z, r, w) {
    var g = new T.Group();
    var tyre = M.cyl(r, r, w, m.rubber, 26); tyre.rotation.x = Math.PI / 2; g.add(tyre);
    var sh = M.cyl(r * 0.99, r * 0.99, w * 0.72, m.rubber, 26); sh.rotation.x = Math.PI / 2; g.add(sh);
    var rim = M.cyl(r * 0.58, r * 0.58, w * 0.80, m.dark, 22); rim.rotation.x = Math.PI / 2; g.add(rim);
    var disc = M.cyl(r * 0.40, r * 0.40, w * 0.92, m.dark, 20); disc.rotation.x = Math.PI / 2; g.add(disc);
    var hubc = M.cyl(r * 0.16, r * 0.16, w * 1.06, m.steel, 14); hubc.rotation.x = Math.PI / 2; g.add(hubc);
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      [-1, 1].forEach(function (s) {
        var b = M.cyl(r * 0.035, r * 0.035, 0.022, m.steel, 8);
        b.rotation.x = Math.PI / 2;
        b.position.set(Math.cos(a) * r * 0.30, Math.sin(a) * r * 0.30, s * w * 0.46);
        g.add(b);
      });
    }
    /* tread blocks */
    for (var t = 0; t < 24; t++) {
      var an = t * Math.PI / 12;
      var blk = M.box(r * 0.10, r * 0.055, w * 0.94, m.rubber,
        Math.cos(an) * r * 0.975, Math.sin(an) * r * 0.975, 0, g);
      blk.rotation.z = an;
    }
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  /* ---------- hydraulic cylinder between two points, with hoses ---------- */
  function cylinder(a, b, m, parent, rBarrel) {
    var g = new T.Group();
    var dir = new T.Vector3().subVectors(b, a), len = dir.length();
    var u = dir.clone().normalize();
    var barrelLen = len * 0.54;
    var barrel = M.cyl(rBarrel || 0.10, rBarrel || 0.10, barrelLen, m.dark, 20);
    barrel.position.copy(a).addScaledVector(u, barrelLen / 2);
    barrel.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u);
    g.add(barrel);
    var rod = M.cyl(0.048, 0.048, len * 0.62, m.chrome, 14);
    rod.position.copy(a).addScaledVector(u, len - len * 0.31);
    rod.quaternion.copy(barrel.quaternion);
    g.add(rod);
    var gland = M.cyl((rBarrel || 0.10) * 0.82, (rBarrel || 0.10) * 0.82, 0.06, m.steel, 18);
    gland.position.copy(a).addScaledVector(u, barrelLen);
    gland.quaternion.copy(barrel.quaternion);
    g.add(gland);
    /* eye mounts at both ends */
    [a, b].forEach(function (p) {
      var pin = M.cyl(0.032, 0.032, 0.17, m.steel, 12);
      pin.rotation.x = Math.PI / 2;
      pin.position.copy(p);
      g.add(pin);
      M.box(0.11, 0.13, 0.055, m.paint, p.x, p.y, p.z, g);
    });
    if (parent) parent.add(g);
    return g;
  }

  /* ---------- side railing that follows the slope ---------- */
  function railRun(m, parent, z, x0, x1, yAt, h) {
    var g = new T.Group(); parent.add(g);
    var n = Math.max(1, Math.round((x1 - x0) / 1.25));
    for (var i = 0; i <= n; i++) {
      var x = x0 + (x1 - x0) * i / n;
      var p = M.cyl(0.026, 0.026, h, m.paint, 10);
      p.position.set(x, yAt(x) + h / 2, z);
      g.add(p);
      M.box(0.09, 0.02, 0.09, m.paintDark, x, yAt(x) + 0.012, z, g);
    }
    [1, 0.52].forEach(function (f) {
      var a = V(x0, yAt(x0) + h * f, z), b = V(x1, yAt(x1) + h * f, z);
      var len = a.distanceTo(b);
      var r = M.cyl(f === 1 ? 0.030 : 0.024, f === 1 ? 0.030 : 0.024, len, m.paint, 12);
      r.position.copy(a).addScaledVector(new T.Vector3().subVectors(b, a).normalize(), len / 2);
      r.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3().subVectors(b, a).normalize());
      g.add(r);
    });
  }

  window.K3DBUILD = window.K3DBUILD || {};
  window.K3DBUILD.ramp = function (cfg, pal) {
    var m = M.mats(pal);
    /* the painted ramps are blue all over, deck plate included */
    if (pal.key === 'blue') {
      var bm = M.diamondMaps(pal.body, 1.75);
      m = Object.create(m);
      m.deck = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.46, metalness: 0.06, envMapIntensity: 0.34,
        map: M.tex(bm.map, 1, 1), bumpMap: M.tex(bm.bump, 1, 1, true), bumpScale: 0.018 });
      m.deckSide = new T.MeshStandardMaterial({ color: pal.bodyDark, roughness: 0.5, metalness: 0.08, envMapIntensity: 0.7 });
    }
    var root = new T.Group();
    var W = cfg.width, L = cfg.length;
    var H = cfg.height || 1.15;
    var restLen = cfg.rest ? 1.9 : 0;
    var slopeLen = L - restLen;
    var ang = Math.atan2(H, slopeLen);
    var deckLen = Math.sqrt(H * H + slopeLen * slopeLen);
    var tan = Math.tan(ang);
    var deckY = 0.13;
    var topY = deckY + H;
    var model = new T.Group();
    root.add(model);

    /* deck surface height at a horizontal distance x */
    function deckTopAt(x) { return x <= slopeLen ? deckY + x * tan : topY; }

    /* ---------- sloped deck ---------- */
    var slope = deckSlab(deckLen, W, m);
    slope.rotation.z = ang;
    slope.position.set(0, deckY, 0);
    model.add(slope);

    /* ---------- approach plate lying on the ground ---------- */
    var apLen = 1.22;
    var apPts = [[-apLen, 0.035], [0.06, deckY + 0.04], [0.06, deckY - 0.02], [-apLen, 0.0]];
    var ap = polyPlate(apPts, W, m.paint);
    ap.position.set(0, 0, -W / 2);
    model.add(ap);
    var apAng = Math.atan2(deckY, apLen);
    var apTop = M.box(Math.sqrt(apLen * apLen + deckY * deckY) - 0.02, 0.02, W - 0.04,
      plateMat(m, 3, Math.max(1, Math.round(W / 0.5))), -apLen / 2 + 0.02, deckY / 2 + 0.045, 0, model);
    apTop.rotation.z = apAng;
    /* folded nose at the tip */
    M.box(0.16, 0.02, W - 0.04, m.paintDark, -apLen + 0.03, 0.045, 0, model);

    /* ---------- top lip that rests on the truck bed ---------- */
    if (!cfg.rest) {
      var lip = new T.Group();
      lip.position.set(slopeLen - 0.02, topY - 0.02, 0);
      lip.rotation.z = -0.055;
      model.add(lip);
      M.box(0.44, 0.035, W - 0.06, m.deckSide, 0.22, 0, 0, lip);
      var lipTop = M.box(0.42, 0.02, W - 0.08, plateMat(m, 2, Math.max(1, Math.round(W / 0.5))), 0.22, 0.026, 0, lip);
      lipTop.receiveShadow = true;
      M.box(0.04, 0.075, W - 0.06, m.paint, 0.43, -0.03, 0, lip);
    }

    /* ---------- rest platform ---------- */
    if (cfg.rest) {
      var plat = deckSlab(restLen, W, m);
      plat.position.set(slopeLen, topY, 0);
      model.add(plat);
      M.box(0.05, 0.16, W - 0.06, m.paint, L - 0.03, topY - 0.11, 0, model);
    }

    /* ---------- open truss sides ---------- */
    var zs = W / 2 - 0.05;
    var tx0 = 0.30, tx1 = restLen ? L - 0.14 : slopeLen - 0.06;
    var bx0 = 0.62, bx1 = restLen ? L - 0.30 : slopeLen - 0.12;
    var yBot = 0.21;
    [-1, 1].forEach(function (s) {
      trussSide(m, model, s * zs, tx0, tx1, yBot, function (x) {
        return restLen && x > slopeLen ? topY : deckTopAt(x);
      });
    });
    /* bottom cross members tying the two sides together */
    [bx0 + 0.05, (bx0 + bx1) / 2, bx1 - 0.05].forEach(function (x) {
      M.box(0.08, 0.075, W - 0.06, m.paint, x, yBot, 0, model);
    });

    /* ---------- rear pneumatic wheels ---------- */
    var wx = restLen ? L - 0.42 : slopeLen - 0.36;
    var wy = 0.27, wr = 0.255;
    [-1, 1].forEach(function (s) {
      pneuWheel(m, model, wx, wy, s * (W / 2 + 0.075), wr, 0.15);
      /* bracket from the bottom chord down to the axle */
      M.box(0.13, wy + 0.24, 0.075, m.paint, wx, (wy + 0.24) / 2, s * (W / 2 - 0.01), model);
      M.box(0.20, 0.09, 0.10, m.paint, wx, wy + 0.10, s * (W / 2 + 0.02), model);
    });
    var axle = M.cyl(0.032, 0.032, W + 0.34, m.steel, 12);
    axle.rotation.x = Math.PI / 2; axle.position.set(wx, wy, 0); model.add(axle);

    /* ---------- side railings along the lower half ---------- */
    var rl0 = 0.62, rl1 = restLen ? L - 0.14 : slopeLen - 0.08;
    function railY(x) { return (restLen && x > slopeLen) ? topY : deckTopAt(x); }
    [-1, 1].forEach(function (s) {
      railRun(m, model, s * (W / 2 - 0.06), rl0, rl1, railY, 1.02);
    });

    /* ---------- hydraulic cylinders, outboard and visible ---------- */
    if (cfg.hydraulic) {
      var cxt = (restLen ? L - 1.55 : slopeLen - 1.35);
      var cxb = cxt - 0.62;
      [-1, 1].forEach(function (s) {
        var z = s * (W / 2 + 0.045);
        var a = V(cxb, yBot + 0.02, z), b = V(cxt, deckTopAt(cxt) - 0.16, z);
        cylinder(a, b, m, model, 0.098);
        /* base bracket welded to the bottom chord */
        M.box(0.20, 0.20, 0.13, m.paint, cxb, yBot + 0.02, s * (W / 2 - 0.02), model);
        /* hoses running back along the frame */
        M.tube([V(cxb - 0.02, yBot + 0.10, z + s * 0.02),
          V(cxb - 0.30, yBot - 0.04, z - s * 0.03),
          V(cxb - 0.70, yBot + 0.02, s * (W / 2 - 0.12)),
          V(cxb - 1.05, 0.34, s * (W / 2 - 0.30))], 0.017, m.hose, model);
      });
      /* power unit under the deck near the rear */
      var px = wx - 1.75;
      var dTop = deckTopAt(px) - 0.06;
      function cap(want, h) { return Math.min(want, dTop - h / 2); }
      M.box(0.40, 0.26, 0.44, m.dark, px, cap(0.30, 0.26), 0, model);
      M.box(0.34, 0.08, 0.36, m.frame, px, cap(0.46, 0.08), 0, model);
      var motor = M.cyl(0.098, 0.098, 0.24, m.steel, 18);
      motor.rotation.z = Math.PI / 2;
      motor.position.set(px + 0.22, cap(0.42, 0.20), 0);
      model.add(motor);
      var tank = M.cyl(0.085, 0.085, 0.28, m.paintDark, 14);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(px - 0.24, cap(0.36, 0.17), 0.11);
      model.add(tank);
      var lever = M.cyl(0.014, 0.014, 0.22, m.chrome, 8);
      lever.rotation.z = 0.35; lever.position.set(px + 0.06, cap(0.54, 0.20), 0.16);
      model.add(lever);
      M.tube([V(px, 0.44, 0.18), V(px - 0.10, 0.34, 0.28), V(px - 0.20, 0.20, 0.22)], 0.014, m.hose, model);
    }

    /* ---------- manual jacks ---------- */
    if (cfg.jacks) {
      var jackXs = cfg.jacks === 2 ? [wx - 0.85]
        : cfg.jacks === 4 ? [wx - 0.85, slopeLen * 0.55]
        : [wx - 0.85, slopeLen * 0.78, slopeLen * 0.45];
      jackXs.forEach(function (x) {
        [-1, 1].forEach(function (s) {
          var yTop = deckTopAt(x) - 0.20;
          var j = M.jack(yTop, 0, m, model);
          j.position.set(x, 0, s * (W / 2 + 0.13));
          M.box(0.12, 0.08, 0.30, m.paint, x, 0.17, s * (W / 2 + 0.04), model);
        });
      });
    }

    /* capacity plate on the frame */
    M.box(0.02, 0.11, 0.22, m.steel, tx0 + 0.32, yBot, zs + 0.062, model);

    model.position.x = -L / 2;
    root.userData.size = { x: L + apLen + 0.4, y: topY + 1.05, z: W + 0.3 };
    root.userData.center = new T.Vector3(0, topY * 0.46, 0);
    return root;
  };
})();


/* Kortam Steel - hydraulic dock leveler (v9: his real unit - checkered deck, lip on hinge tubes, two cylinders, no scissor) */
(function () {
  var M = window.K3DMODELS, T = M.T;
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };

  window.K3DBUILD = window.K3DBUILD || {};
  window.K3DBUILD.dock = function (cfg, pal) {
    var m = M.mats(pal);
    var root = new T.Group();

    /* brochure figures: 2.00 wide, 2.80 long, 0.40 lip, 1.00 lift, 8 mm plate, 10 t */
    var W = cfg.width || 2.00;
    var L = cfg.length || 2.80;
    var LIP = 0.40;
    var LIFT = 1.00;
    var DECK_T = 0.075;
    var BOX_D = 0.20;          /* depth of the deck box */
    var FRAME_H = 0.13;
    var DOWN_Y = 0.70;         /* deck top when parked, level with the floor */

    var BLUE = '#2f6fb5';
    var dm = M.diamondMaps ? M.diamondMaps(BLUE, 1.30) : null;
    var deckMat = new T.MeshStandardMaterial({
      color: BLUE, roughness: 0.52, metalness: 0.26, envMapIntensity: 0.5,
      map: dm ? M.tex(dm.map, 11, 8) : null,
      bumpMap: dm ? M.tex(dm.bump, 11, 8, true) : null, bumpScale: 0.02
    });
    var deckSide = new T.MeshStandardMaterial({ color: BLUE, roughness: 0.55, metalness: 0.28, envMapIntensity: 0.45 });
    var baseBlue = new T.MeshStandardMaterial({ color: BLUE, roughness: 0.45, metalness: 0.32, envMapIntensity: 0.55 });
    var cylBlue = new T.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.62, metalness: 0.35, envMapIntensity: 0.45 });
    var hoseMat = new T.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.85, metalness: 0.05 });
    var floorMat = new T.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.95, metalness: 0.02 });
    var pitMat = new T.MeshStandardMaterial({ color: '#3c444d', roughness: 0.96, metalness: 0.02 });

    /* triangular plate extruded across the deck, for the wedge sides */
    function prism(points, depth, mat) {
      var sh = new T.Shape();
      sh.moveTo(points[0][0], points[0][1]);
      for (var i = 1; i < points.length; i++) sh.lineTo(points[i][0], points[i][1]);
      sh.closePath();
      var g = new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false, curveSegments: 4 });
      var mesh = new T.Mesh(g, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      return mesh;
    }

    /* ================= pit floor, base frame ================= */
    var FX = 2.30, FZ = 1.85;
    var ox = L / 2 + 0.06, oz = W / 2 + 0.06;
    var fy = DOWN_Y - 0.07;
    var py = 0.09;              /* pit floor, below the deepest part of the wedge */
    var YARD = -0.55;            /* yard level in front of the dock */

    var base = new T.Group();
    base.position.y = py;
    root.add(base);
    var bw = 0.19;
    [-1, 1].forEach(function (s) {
      M.box(L - 0.36, FRAME_H, bw, baseBlue, 0, FRAME_H / 2, s * (W / 2 - 0.26), base);
      M.box(bw, FRAME_H, W - 0.36, baseBlue, s * (L / 2 - 0.24), FRAME_H / 2, 0, base);
    });
    [-0.80, 0.0, 0.80].forEach(function (x) {
      M.box(0.16, 0.16, W - 0.46, baseBlue, x, FRAME_H - 0.02, 0, base);
    });
    /* forklift slots and the data plate on the front rail */
    var slotMat = new T.MeshStandardMaterial({ color: '#10161d', roughness: 0.9, metalness: 0.1 });
    [-0.62, 0.62].forEach(function (x) {
      M.box(0.30, FRAME_H * 0.52, 0.02, slotMat, x, FRAME_H * 0.5, W / 2 - 0.26 + bw / 2 + 0.004, base);
    });
    var plateMat = new T.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.6, metalness: 0.05 });
    M.box(0.22, 0.10, 0.012, plateMat, 0, FRAME_H * 0.55, W / 2 - 0.26 + bw / 2 + 0.008, base);
    M.box(0.20, 0.008, 0.013, slotMat, 0, FRAME_H * 0.55 + 0.012, W / 2 - 0.26 + bw / 2 + 0.009, base);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      M.box(0.24, 0.02, 0.24, m.steel, c[0] * (L / 2 - 0.30), 0.01, c[1] * (W / 2 - 0.26), base);
    });

    /* a narrow concrete ring at floor level: the deck sits flush in it and the
       pit opening shows, without a yard slab that would shrink the machine in frame */
    /* no concrete collar: the deck sits flush in the pit and the rim is the floor line */
    /* pit lining and pit floor */
    /* floor with a rectangular opening; the frame sits down inside it */
    var FW = 4.2, FD = 3.3, FT = 0.05;
    M.box(FW, FT, FD / 2 - oz, floorMat, 0, -FT / 2, (oz + FD / 2) / 2, root);
    M.box(FW, FT, FD / 2 - oz, floorMat, 0, -FT / 2, -(oz + FD / 2) / 2, root);
    M.box(FW / 2 - ox, FT, 2 * oz, floorMat, (ox + FW / 2) / 2, -FT / 2, 0, root);
    M.box(FW / 2 - ox, FT, 2 * oz, floorMat, -(ox + FW / 2) / 2, -FT / 2, 0, root);
    /* the opening's inner walls, darker, and its floor */
    var wallH = py + FT;
    M.box(2 * ox, wallH, 0.05, pitMat, 0, -FT + wallH / 2, oz - 0.025, root);
    M.box(2 * ox, wallH, 0.05, pitMat, 0, -FT + wallH / 2, -(oz - 0.025), root);
    M.box(0.05, wallH, 2 * oz, pitMat, ox - 0.025, -FT + wallH / 2, 0, root);
    M.box(0.05, wallH, 2 * oz, pitMat, -(ox - 0.025), -FT + wallH / 2, 0, root);
    M.box(2 * ox, 0.03, 2 * oz, pitMat, 0, py + 0.015, 0, root);

    /* ================= deck: checkered plate on a deep box ================= */
    var deck = new T.Group();
    deck.position.set(0, DOWN_Y, 0);
    root.add(deck);

    var plate = new T.Mesh(new T.BoxGeometry(L, DECK_T, W), [deckSide, deckSide, deckMat, deckSide, deckSide, deckSide]);
    plate.position.set(0, -DECK_T / 2, 0);
    plate.castShadow = true; plate.receiveShadow = true;
    deck.add(plate);
    var SK = 0.06;
    var DEEP = 0.46, SHALLOW = 0.15;      /* the wedge: deep at the lip end, thin at the back */
    /* triangular side panels, deepest at the front edge */
    [-1, 1].forEach(function (s) {
      var side = prism([[-L / 2, -DECK_T], [L / 2, -DECK_T], [L / 2, -DECK_T - DEEP], [-L / 2, -DECK_T - SHALLOW]], SK, deckSide);
      side.position.set(0, 0, s * (W / 2 - SK) - (s > 0 ? 0 : SK));
      deck.add(side);
    });
    /* only a thin edge beam front and back, so the underside stays open */
    M.box(SK, 0.06, W - 2 * SK, deckSide, L / 2 - SK / 2, -DECK_T - 0.03, 0, deck);
    M.box(SK, 0.06, W - 2 * SK, deckSide, -L / 2 + SK / 2, -DECK_T - 0.03, 0, deck);
    /* deep ribs across the underside: the deck is a plate on fins, open between them */
    var RIB = 5;
    for (var ri = 0; ri < RIB; ri++) {
      var rx = -L / 2 + 0.22 + (L - 0.44) * ri / (RIB - 1);
      var hh = SHALLOW + (DEEP - SHALLOW) * (rx + L / 2) / L - 0.06;
      M.box(0.09, hh, W - 2 * SK, deckSide, rx, -DECK_T - hh / 2, 0, deck);
    }

    /* ================= lip on hinge tubes ================= */
    var lip = new T.Group();
    lip.position.set(L / 2, -DECK_T, 0);
    deck.add(lip);
    var lp = new T.Mesh(new T.BoxGeometry(LIP, 0.07, W - 0.02), [deckSide, deckSide, deckMat, deckSide, deckSide, deckSide]);
    lp.position.set(LIP / 2, 0, 0);
    lp.castShadow = true; lp.receiveShadow = true;
    lip.add(lp);
    M.box(LIP, 0.10, 0.05, deckSide, LIP / 2, -0.075, W / 2 - 0.045, lip);
    M.box(LIP, 0.10, 0.05, deckSide, LIP / 2, -0.075, -(W / 2 - 0.045), lip);
    [-0.80, -0.48, -0.16, 0.16, 0.48, 0.80].forEach(function (z) {
      var h = M.cyl(0.040, 0.040, 0.16, baseBlue, 12);
      h.rotation.x = Math.PI / 2;
      h.position.set(0, 0.03, z);
      lip.add(h);
    });

    /* ================= two hydraulic cylinders ================= */
    var cyls = [];
    [-1, 1].forEach(function (s) {
      var z = s * (W / 2 - 0.42);
      var barrel = M.cyl(0.145, 0.145, 0.60, cylBlue, 14);
      barrel.castShadow = true;
      root.add(barrel);
      var rod = M.cyl(0.110, 0.110, 0.50, m.steel, 12);
      root.add(rod);
      cyls.push({ z: z, barrel: barrel, rod: rod });
    });

    /* ================= hoses ================= */
    [-1, 1].forEach(function (s, i) {
      var pts = [V(-0.55 + i * 0.06, py + FRAME_H + 0.04, s * (W / 2 - 0.26)),
                 V(-0.55 + i * 0.06, py + FRAME_H + 0.10, s * (W / 2 + 0.26)),
                 V(-0.80 + i * 0.06, py + 0.06, s * (W / 2 + 0.34))];
      for (var k = 0; k < pts.length - 1; k++) {
        var a = pts[k], b = pts[k + 1];
        var dir = new T.Vector3().subVectors(b, a);
        var len = dir.length();
        var h = M.cyl(0.022, 0.022, len, hoseMat, 8);
        h.position.copy(a).addScaledVector(dir.clone().normalize(), len / 2);
        h.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
        root.add(h);
      }
    });

    /* ================= hoses that follow the deck ================= */
    var dynHose = [];
    [-1, 1].forEach(function (s3) {
      var h = M.cyl(0.024, 0.024, 0.50, hoseMat, 8);
      root.add(h);
      dynHose.push({ mesh: h, z: s3 * (W / 2 - 0.28) });
    });

    /* ================= pose: parked is lip up, deck flush ================= */
    var state = { t: 0, target: 0 };
    function apply(t) {
      deck.position.y = DOWN_Y + LIFT * t;
      lip.rotation.z = -(Math.PI / 2) * (1 - t);
      var underY = DOWN_Y + LIFT * t - DECK_T - BOX_D;
      dynHose.forEach(function (hd) {
        var a = V(-0.18, py + FRAME_H + 0.02, hd.z);
        var b = V(0.30, underY + 0.03, hd.z);
        var dv = new T.Vector3().subVectors(b, a);
        var ln = dv.length();
        var u2 = dv.clone().normalize();
        hd.mesh.scale.set(1, ln / 0.50, 1);
        hd.mesh.position.copy(a).addScaledVector(u2, ln / 2);
        hd.mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u2);
      });
      cyls.forEach(function (c) {
        var bot = V(-0.62, py + FRAME_H + 0.02, c.z);
        var top = V(0.42, Math.max(underY + 0.04, py + FRAME_H + 0.12), c.z);
        var dir = new T.Vector3().subVectors(top, bot);
        var len = Math.max(0.24, dir.length());
        var u = dir.clone().normalize();
        var bl = Math.min(0.58, len * 0.60);
        c.barrel.position.copy(bot).addScaledVector(u, bl / 2);
        c.barrel.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u);
        var rodLen = Math.max(0.10, len - bl);
        c.rod.scale.y = rodLen / 0.50;
        c.rod.position.copy(bot).addScaledVector(u, bl + rodLen / 2);
        c.rod.quaternion.copy(c.barrel.quaternion);
      });
    }
    apply(0);

    root.userData.lift = function () { return state.t; };
    root.userData.setLift = function (v, animate) {
      state.target = Math.max(0, Math.min(1, v));
      if (!animate) { state.t = state.target; apply(state.t); }
      return state.t;
    };
    root.userData.stepLift = function () {
      if (Math.abs(state.t - state.target) < 0.002) {
        if (state.t !== state.target) { state.t = state.target; apply(state.t); return true; }
        return false;
      }
      state.t += (state.target - state.t) * 0.16;
      apply(state.t);
      return true;
    };

    root.userData.views = { iso: { yaw: 0.92, pitch: 0.50 }, side: { yaw: 0.05, pitch: 0.42 }, front: { yaw: Math.PI / 2, pitch: 0.20 } };
    root.userData.size = { x: FX + 1.3, y: DOWN_Y + LIFT + 0.3, z: 2 * FZ + 1.0 };
    root.userData.center = new T.Vector3(0.2, (DOWN_Y + LIFT) * 0.35, 0);
    /* pit opening drawn as a thin rim so the deck reads as sitting in a pit */
    var rim = new T.Group();
    M.box(0.06, 0.03, 2 * oz, m.steel, -ox, fy + 0.015, 0, rim);
    M.box(2 * ox, 0.03, 0.06, m.steel, 0, fy + 0.015, oz, rim);
    M.box(2 * ox, 0.03, 0.06, m.steel, 0, fy + 0.015, -oz, rim);
    root.add(rim);
    /* ground band around the pit: reads as the floor line the deck sits into */

    /* pit: walls with real depth so the deck reads as sitting in the ground */
    var pitWalls = new T.Group();
    var pd = Math.max(0.10, fy - py);
    /* section: keep the back wall and cut the two side walls away so the depth reads */
    M.box(0.06, pd, 2 * oz, pitMat, -ox, py + pd / 2, 0, pitWalls);
    root.add(pitWalls);
    root.traverse(function (n) { if (n.isMesh && n.material === floorMat) n.userData.noDraw = true; });
    return root;
  };
})();



/* Kortam Steel - steel pallet cage (blue powder coat) */
(function () {
  var M = window.K3DMODELS, T = M.T;

  window.K3DBUILD = window.K3DBUILD || {};
  window.K3DBUILD.cage = function (cfg, pal) {
    var m = M.mats(pal);
    cfg = cfg || {};
    var W = cfg.width || 1.20, D = cfg.depth || 1.00;
    var H = cfg.height || 1.36;        // top rail height
    var postTop = H + 0.20;            // posts rise above the top frame
    var root = new T.Group();

    /* glossy powder coat for the cage */
    var gloss = new T.MeshStandardMaterial({ color: pal.body, roughness: 0.32, metalness: 0.10, envMapIntensity: 0.45 });
    var glossDark = new T.MeshStandardMaterial({ color: pal.bodyDark, roughness: 0.34, metalness: 0.10, envMapIntensity: 0.45 });

    var x = W / 2, z = D / 2, y0 = 0.14;

    /* domed feet */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      var fx = c[0] * (x - 0.055), fz = c[1] * (z - 0.055);
      var flange = M.cyl(0.085, 0.09, 0.035, glossDark, 20);
      flange.position.set(fx, 0.018, fz); root.add(flange);
      var dome = new T.Mesh(new T.SphereGeometry(0.075, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), gloss);
      dome.rotation.x = Math.PI;
      dome.position.set(fx, 0.045, fz);
      dome.castShadow = true; dome.receiveShadow = true;
      root.add(dome);
      var collar = M.cyl(0.05, 0.05, 0.09, gloss, 16);
      collar.position.set(fx, 0.09, fz); root.add(collar);
    });

    /* base frame + slats */
    [-1, 1].forEach(function (s) {
      M.box(W, 0.07, 0.06, gloss, 0, y0, s * z, root);
      M.box(0.06, 0.07, D - 0.12, gloss, s * x, y0, 0, root);
    });
    // longitudinal slats (top deck of the pallet)
    var slats = 5;
    for (var i = 0; i < slats; i++) {
      var sz = -z + 0.10 + (D - 0.20) * i / (slats - 1);
      M.box(W - 0.06, 0.035, 0.11, gloss, 0, y0 + 0.055, sz, root);
    }
    // cross members under the slats
    [-0.34, 0, 0.34].forEach(function (t) {
      M.box(0.05, 0.05, D - 0.12, glossDark, t * W, y0 - 0.015, 0, root);
    });

    /* corner posts */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      M.box(0.055, postTop - y0 + 0.02, 0.055, gloss, c[0] * x, (postTop + y0) / 2, c[1] * z, root);
    });

    /* top perimeter frame: two rails + cross bar */
    [-1, 1].forEach(function (s) {
      M.box(W, 0.055, 0.055, gloss, 0, H, s * z, root);
      M.box(0.055, 0.055, D, gloss, s * x, H, 0, root);
    });
    // top cross bar across the middle of the top opening
    M.box(0.045, 0.045, D - 0.10, gloss, 0, H, 0, root);

    /* vertical bars: back + two sides, front left open */
    var barR = 0.0125, barMat = gloss;
    function bar(px, pz) {
      var b = M.cyl(barR, barR, H - y0 - 0.04, barMat, 8);
      b.position.set(px, (H + y0) / 2, pz);
      root.add(b);
    }
    var nBars = 7;
    for (var k = 0; k < nBars; k++) {
      var t = (k + 0.5) / nBars;
      bar(-x + 0.10 + (W - 0.20) * t, -z + 0.01);          // back wall
      bar(-x + 0.01, -z + 0.10 + (D - 0.20) * t);          // left side
      bar(x - 0.01, -z + 0.10 + (D - 0.20) * t);           // right side
    }

    /* bottom rails on the three closed sides */
    [-1, 1].forEach(function (s) {
      M.box(W - 0.10, 0.045, 0.045, gloss, 0, y0 + 0.07, s * z * 0.99, root);
    });

    root.userData.size = { x: W, y: postTop, z: D };
    root.userData.center = new T.Vector3(0, postTop * 0.48, 0);
    return root;
  };
})();


/* Kortam Steel - stackable post pallet (1200 x 1000): slatted deck in a square-tube
   frame, four corner posts standing above a top rail, thin bars on three sides,
   the fourth side open, four domed pressed feet. */
(function () {
  var M = window.K3DMODELS, T = M.T;
  window.K3DBUILD = window.K3DBUILD || {};
  window.K3DBUILD.pallet = function (cfg, pal) {
    var m = M.mats(pal);
    cfg = cfg || {};
    var W = cfg.width || 1.20, D = cfg.depth || 1.00;
    var Htot = cfg.height || 1.15;       // overall height, to the top of the posts
    var root = new T.Group();

    var body = new T.MeshStandardMaterial({ color: pal.body, roughness: 0.38, metalness: 0.2, envMapIntensity: 0.5 });
    var dark = new T.MeshStandardMaterial({ color: pal.bodyDark, roughness: 0.5, metalness: 0.16, envMapIntensity: 0.35 });

    var x = W / 2, z = D / 2;
    var footH = 0.11;                    // clearance under the deck frame
    var baseS = 0.05;                    // post section
    var frameH = 0.07;                   // deck frame band
    var frameTop = footH + frameH;       // 0.18
    var railS = 0.045;
    var railTop = Htot - 0.11;           // rail sits just under the post tops
    var railY = railTop - railS / 2;
    var postTop = Htot;

    /* ---- four domed pressed feet ---- */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      var fx = c[0] * (x - 0.058), fz = c[1] * (z - 0.058);
      var lip = M.cyl(0.082, 0.092, 0.022, body, 20);
      lip.position.set(fx, 0.011, fz);
      lip.castShadow = true; lip.receiveShadow = true; root.add(lip);
      var flare = M.cyl(0.050, 0.080, 0.070, body, 20);
      flare.position.set(fx, 0.057, fz);
      flare.castShadow = true; flare.receiveShadow = true; root.add(flare);
      var dome = M.cyl(0.044, 0.050, 0.018, body, 20);
      dome.position.set(fx, 0.101, fz);
      dome.castShadow = true; dome.receiveShadow = true; root.add(dome);
    });

    /* ---- deck frame: square tube perimeter ---- */
    [-1, 1].forEach(function (s) {
      M.box(W, frameH, baseS, body, 0, footH + frameH / 2, s * (z - baseS / 2), root);
      M.box(baseS, frameH, D - baseS * 2, body, s * (x - baseS / 2), footH + frameH / 2, 0, root);
    });

    /* ---- deck: slats running the length, three bearers under them ---- */
    var slatW = 0.074, slatT = 0.024, innerD = D - baseS * 2;
    var nS = 6, pitch = innerD / nS;
    for (var i = 0; i < nS; i++) {
      var zz = -innerD / 2 + pitch * (i + 0.5);
      M.box(W - baseS * 2, slatT, slatW, body, 0, frameTop - slatT / 2 - 0.005, zz, root);
    }
    /* two bearers under the slats, flush with the frame so the gaps stay open */
    [-0.42, 0.42].forEach(function (bx) {
      M.box(0.05, 0.05, innerD, body, bx, footH + 0.045, 0, root);
    });

    /* ---- corner posts, standing above the top rail ---- */
    var posts = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    posts.forEach(function (c) {
      var px = c[0] * (x - baseS / 2), pz = c[1] * (z - baseS / 2);
      M.box(baseS, postTop - footH, baseS, body, px, (postTop + footH) / 2, pz, root);
    });

    /* ---- top rail: a frame on all four sides ---- */
    [-1, 1].forEach(function (s) {
      M.box(W - baseS, railS, railS, body, 0, railY, s * (z - baseS / 2), root);
      M.box(railS, railS, D - baseS, body, s * (x - baseS / 2), railY, 0, root);
    });

    /* ---- thin bars on three sides; the fourth side is open ---- */
    var barS = 0.016, barLo = frameTop, barHi = railTop - railS;
    var barY = (barLo + barHi) / 2, barH = barHi - barLo;
    function bars(along, span, fixed, at) {
      var n = along === 'x' ? 3 : 4, step = span / (n + 1);
      for (var k = 1; k <= n; k++) {
        var t = -span / 2 + step * k;
        if (along === 'x') M.box(barS, barH, barS, body, t, barY, at, root);
        else M.box(barS, barH, barS, body, at, barY, t, root);
      }
    }
    var innerW = W - baseS * 2, innerDd = D - baseS * 2;
    bars('x', innerW, 0, z - baseS / 2);     /* front long side  */
    bars('x', innerW, 0, -(z - baseS / 2));  /* back long side   */
    bars('z', innerDd, 0, x - baseS / 2);    /* right short side */
    bars('z', innerDd, 0, -(x - baseS / 2)); /* left short side  */

    root.userData.size = { x: W, y: Htot, z: D };
    root.userData.center = new T.Vector3(0, Htot * 0.5, 0);
    return root;
  };
})();



/* Kortam Steel - open frame trolley: four square posts, top frame with a middle
   crossbar, slatted deck of flat bars on a perimeter angle frame, four red
   poly castors on steel forks, the front pair swivelling with brake levers.
   Built to his drawing: 2.00 m high, 1.03 m wide, 1.00 m deep. */
(function () {
  var M = window.K3DMODELS, T = M.T;

  window.K3DBUILD = window.K3DBUILD || {};
  window.K3DBUILD.trolley = function (cfg, pal) {
    var m = M.mats(pal);
    cfg = cfg || {};
    var W = cfg.width || 1.03, D = cfg.depth || 1.00, H = cfg.height || 2.00;
    var DECK = cfg.deckY || 0.22;
    var root = new T.Group();

    var body = new T.MeshStandardMaterial({ color: pal.body, roughness: 0.42, metalness: 0.26, envMapIntensity: 0.5 });
    var dark = new T.MeshStandardMaterial({ color: pal.bodyDark, roughness: 0.46, metalness: 0.26, envMapIntensity: 0.45 });
    var steel = m.steel;
    var red = new T.MeshStandardMaterial({ color: '#b8412c', roughness: 0.58, metalness: 0.06, envMapIntensity: 0.35 });
    var black = new T.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.72, metalness: 0.2 });

    var TUBE = 0.05, x = W / 2 - TUBE / 2, z = D / 2 - TUBE / 2;

    /* four corner posts */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      M.box(TUBE, H - DECK, TUBE, body, c[0] * x, DECK + (H - DECK) / 2, c[1] * z, root);
    });

    /* top frame: perimeter rails plus a middle crossbar front to back */
    M.box(W, TUBE, TUBE, body, 0, H - TUBE / 2, z, root);
    M.box(W, TUBE, TUBE, body, 0, H - TUBE / 2, -z, root);
    M.box(TUBE, TUBE, D, body, x, H - TUBE / 2, 0, root);
    M.box(TUBE, TUBE, D, body, -x, H - TUBE / 2, 0, root);
    M.box(TUBE, TUBE, D - 2 * TUBE, body, 0, H - TUBE / 2, 0, root);

    /* deck: flat bars running front to back with gaps between them */
    var barW = 0.058, gap = 0.056, span = D - 2 * TUBE - 0.02;
    var n = Math.max(5, Math.round((W - 2 * TUBE + gap) / (barW + gap)));
    for (var i = 0; i < n; i++) {
      var px = -((n - 1) / 2) * (barW + gap) + i * (barW + gap);
      M.box(barW, 0.018, span, steel, px, DECK, 0, root);
    }

    /* perimeter angle frame carrying the slats */
    var AX = W - 2 * TUBE + 0.02, AZ = D - 2 * TUBE + 0.02;
    M.box(AX, 0.055, 0.045, dark, 0, DECK - 0.036, AZ / 2, root);
    M.box(AX, 0.055, 0.045, dark, 0, DECK - 0.036, -AZ / 2, root);
    M.box(0.045, 0.055, AZ, dark, AX / 2, DECK - 0.036, 0, root);
    M.box(0.045, 0.055, AZ, dark, -AX / 2, DECK - 0.036, 0, root);
    /* a shallow skirt below the angle so the deck reads as a tray */
    M.box(AX - 0.02, 0.05, 0.03, dark, 0, DECK - 0.085, AZ / 2 - 0.012, root);
    M.box(AX - 0.02, 0.05, 0.03, dark, 0, DECK - 0.085, -AZ / 2 + 0.012, root);

    /* castors: steel fork, red poly wheel; the front pair swivels with a brake */
    function castor(cx, cz, swivel, brake) {
      var g = new T.Group();
      g.position.set(cx, 0, cz);
      if (swivel) g.rotation.y = swivel;
      /* top plate bolted to the post */
      M.box(0.10, 0.012, 0.10, steel, 0, DECK - 0.10, 0, g);
      /* swivel race */
      var race = M.cyl(0.042, 0.042, 0.022, black, 14);
      race.position.set(0, DECK - 0.118, 0);
      g.add(race);
      /* fork cheeks */
      [-1, 1].forEach(function (s) {
        M.box(0.014, 0.105, 0.095, steel, s * 0.038, DECK - 0.185, 0.004, g);
      });
      M.box(0.088, 0.016, 0.055, steel, 0, DECK - 0.128, 0.030, g);
      /* wheel */
      var r = 0.072;
      var wh = M.cyl(r, r, 0.036, red, 20);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(0, r, 0);
      g.add(wh);
      var hub = M.cyl(r * 0.34, r * 0.34, 0.042, steel, 12);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(0, r, 0);
      g.add(hub);
      /* brake lever on the swivelling pair */
      if (brake) {
        M.box(0.030, 0.016, 0.075, black, 0.052, DECK - 0.150, 0.052, g);
        M.box(0.016, 0.030, 0.090, black, 0.052, DECK - 0.170, 0.020, g);
      }
      root.add(g);
      return g;
    }
    castor(-x, -z, 0.42, true);
    castor(x, -z, -0.34, true);
    castor(-x, z, 0, false);
    castor(x, z, 0, false);

    root.userData.size = { x: W, y: H, z: D };
    root.userData.center = new T.Vector3(0, H * 0.45, 0);
    return root;
  };
})();



/* Kortam Steel - mesh storage cage, built to his photo: square-tube corner posts
   with socket caps standing proud of the top rail, 5 mm mesh panels in frames on
   all four sides, a mid rail at 40 percent, a hinged door on one face, a mesh
   floor deck on a perimeter frame, tapered cone feet, blue throughout. */
(function () {
  var M = window.K3DMODELS, T = M.T;
  window.K3DBUILD = window.K3DBUILD || {};

  /* 5 mm welded mesh, drawn as a tiling wire texture */
  function wireMat(col) {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 64, 64);
    function lift(h, k) {
      h = ('' + h).replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16), r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
      r = Math.round(r + (255 - r) * k); gg = Math.round(gg + (255 - gg) * k); b = Math.round(b + (255 - b) * k);
      return 'rgb(' + r + ',' + gg + ',' + b + ')';
    }
    g.strokeStyle = lift(col, 0.18); g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 2.5); g.lineTo(64, 2.5);
    g.moveTo(2.5, 0); g.lineTo(2.5, 64);
    g.stroke();
    var t = M.tex(c, 1, 1);
    return new T.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0.1,
      transparent: true, alphaTest: 0.35, side: 2, envMapIntensity: 0.75 });
  }

  window.K3DBUILD.cage = function (cfg, pal) {
    var m = M.mats(pal);
    cfg = cfg || {};
    var W = cfg.width || 1.20, D = cfg.depth || 0.80, Htot = cfg.height || 1.00;
    var root = new T.Group();

    var body = new T.MeshStandardMaterial({ color: pal.body, roughness: 0.36, metalness: 0.2, envMapIntensity: 0.5 });
    var dark = new T.MeshStandardMaterial({ color: pal.bodyDark, roughness: 0.46, metalness: 0.2, envMapIntensity: 0.4 });
    var wire = wireMat(pal.body);

    var POST = 0.052, x = W / 2 - POST / 2, z = D / 2 - POST / 2;
    var footTop = 0.070;
    var deckY = 0.215;            /* top of the floor deck */
    var topRailY = 0.880;         /* centre of the top rail */
    var midRailY = 0.500;         /* the rail across each face */
    var postTop = Htot;

    /* ---- tapered cone feet ---- */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      var fx = c[0] * x, fz = c[1] * z;
      var base = M.cyl(0.055, 0.075, 0.012, body, 20);
      base.position.set(fx, 0.006, fz); base.castShadow = true; base.receiveShadow = true; root.add(base);
      var cone = M.cyl(0.026, 0.055, 0.058, body, 20);
      cone.position.set(fx, 0.036, fz); cone.castShadow = true; cone.receiveShadow = true; root.add(cone);
    });

    /* ---- corner posts with a socket cap on top ---- */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (c) {
      var cx = c[0] * x, cz = c[1] * z;
      M.box(POST, postTop - footTop, POST, body, cx, (postTop + footTop) / 2, cz, root);
      /* socket block standing proud, with the hole through it */
      M.box(POST + 0.010, 0.080, POST + 0.010, body, cx, postTop - 0.040, cz, root);
      M.box(POST - 0.012, 0.030, POST - 0.012, dark, cx, postTop - 0.022, cz, root);
    });

    /* ---- rails: top, mid and the bottom frame of the panels ---- */
    var botRailY = deckY + 0.020;
    function rails(y, s) {
      M.box(W - POST * 2, s, s, body, 0, y, z, root);
      M.box(W - POST * 2, s, s, body, 0, y, -z, root);
      M.box(s, s, D - POST * 2, body, x, y, 0, root);
      M.box(s, s, D - POST * 2, body, -x, y, 0, root);
    }
    rails(topRailY, 0.042);
    rails(botRailY, 0.040);
    rails(midRailY, 0.032);

    /* ---- mesh panels on all four sides, inside the rails ---- */
    var panH = topRailY - botRailY - 0.030;
    var panY = (topRailY + botRailY) / 2;
    function panel(w, h, cx, cy, cz, ry) {
      var geo = new T.PlaneGeometry(w, h);
      var uv = geo.attributes.uv, cell = 0.058;
      for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / cell, uv.getY(i) * h / cell);
      uv.needsUpdate = true;
      var q = new T.Mesh(geo, wire);
      q.position.set(cx, cy, cz);
      if (ry) q.rotation.y = ry;
      q.castShadow = false; q.receiveShadow = false;
      root.add(q);
      return q;
    }
    panel(W - POST * 2 - 0.01, panH, 0, panY, z, 0);
    panel(W - POST * 2 - 0.01, panH, 0, panY, -z, 0);
    panel(D - POST * 2 - 0.01, panH, x, panY, 0, Math.PI / 2);
    panel(D - POST * 2 - 0.01, panH, -x, panY, 0, Math.PI / 2);

    /* ---- floor: mesh deck on a perimeter frame ---- */
    var fw = W - POST * 2, fd = D - POST * 2;
    M.box(fw, 0.040, 0.035, body, 0, deckY - 0.040, fd / 2 - 0.017, root);
    M.box(fw, 0.040, 0.035, body, 0, deckY - 0.040, -(fd / 2 - 0.017), root);
    M.box(0.035, 0.040, fd - 0.07, body, fw / 2 - 0.017, deckY - 0.040, 0, root);
    M.box(0.035, 0.040, fd - 0.07, body, -(fw / 2 - 0.017), deckY - 0.040, 0, root);
    panel(fw - 0.06, fd - 0.06, 0, deckY - 0.022, 0, 0).rotation.x = -Math.PI / 2;
    [-0.28, 0, 0.28].forEach(function (bxp) {
      M.box(0.030, 0.030, fd - 0.07, body, bxp, deckY - 0.055, 0, root);
    });

    /* ---- door on the long face: proud frame, two hinges on one post, latch on the other.
       In the photo the door is the lower panel, from the bottom rail up to the mid rail. ---- */
    var dz = z + 0.024, dw = W - POST * 2 - 0.02;
    var dcy = (midRailY + botRailY) / 2, dh = midRailY - botRailY - 0.02;
    [-1, 1].forEach(function (s2) {
      M.box(0.026, dh, 0.026, body, s2 * (dw / 2), dcy, dz, root);
    });
    M.box(dw, 0.028, 0.028, body, 0, midRailY - 0.016, dz, root);
    M.box(dw, 0.026, 0.026, body, 0, botRailY + 0.018, dz, root);
    panel(dw - 0.04, dh - 0.04, 0, dcy, dz + 0.002, 0);
    /* two hinges on the left post */
    [-1, 1].forEach(function (s2) {
      var hg = M.cyl(0.020, 0.020, 0.080, dark, 12);
      hg.position.set(-(dw / 2) - 0.004, dcy + s2 * 0.16, dz);
      root.add(hg);
      M.box(0.024, 0.058, 0.048, body, -(dw / 2) + 0.010, dcy + s2 * 0.16, dz, root);
    });
    /* latch and handle on the right post */
    M.box(0.032, 0.080, 0.058, body, (dw / 2) + 0.010, midRailY - 0.030, dz + 0.006, root);
    M.box(0.120, 0.024, 0.024, dark, (dw / 2) - 0.034, midRailY - 0.030, dz + 0.034, root);

    root.userData.size = { x: W, y: Htot, z: D };
    root.userData.center = new T.Vector3(0, Htot * 0.45, 0);
    return root;
  };
})();



/* Kortam Steel - loading ramp models (procedural, built from the workshop photos) */
(function () {
  var M = window.K3DMODELS, T = M.T;
  var V = function (x, y, z) { return new T.Vector3(x, y, z); };

  function plateMat(m, rx, ry) {
    var mt = m.deck.clone();
    if (m.deck.map) {
      mt.map = m.deck.map.clone(); mt.map.needsUpdate = true; mt.map.repeat.set(rx, ry);
    }
    if (m.deck.bumpMap) {
      mt.bumpMap = m.deck.bumpMap.clone(); mt.bumpMap.needsUpdate = true; mt.bumpMap.repeat.set(rx, ry);
    }
    return mt;
  }
  function hazMat(m, rx) {
    var mt = m.hazard.clone();
    mt.map = m.hazard.map.clone(); mt.map.needsUpdate = true; mt.map.repeat.set(rx, 1);
    return mt;
  }
  function hazardPlate(lenX, widZ, m, parent, x, y, z) {
    var mt = hazMat(m, Math.max(1, Math.round(lenX / 0.55)));
    var g = new T.Mesh(new T.BoxGeometry(lenX, 0.008, widZ), mt);
    g.position.set(x, y, z);
    g.receiveShadow = true;
    if (parent) parent.add(g);
    return g;
  }
  function hazardBand(lenX, height, m, parent, x, y, z, faceNeg) {
    var mt = hazMat(m, Math.max(1, Math.round(lenX / 0.6)));
    var g = new T.Mesh(new T.PlaneGeometry(lenX, height), mt);
    g.position.set(x, y, z);
    if (faceNeg) g.rotation.y = Math.PI;
    g.receiveShadow = true;
    if (parent) parent.add(g);
    return g;
  }
  function polyPlate(points, depth, mat) {
    var sh = new T.Shape();
    sh.moveTo(points[0][0], points[0][1]);
    for (var i = 1; i < points.length; i++) sh.lineTo(points[i][0], points[i][1]);
    sh.closePath();
    var g = new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false, curveSegments: 4 });
    var mesh = new T.Mesh(g, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    return mesh;
  }

  /* ---------- deck: anti-slip plate, edge beams and ribs, open underneath ---------- */
  function deckSlab(len, wid, m) {
    var g = new T.Group();
    var top = plateMat(m, Math.max(1, Math.round(len / 0.5)), Math.max(1, Math.round(wid / 0.5)));
    var side = m.deckSide;
    var slab = new T.Mesh(new T.BoxGeometry(len, 0.035, wid), [side, side, top, side, side, side]);
    slab.position.set(len / 2, -0.0175, 0);
    slab.castShadow = true; slab.receiveShadow = true;
    g.add(slab);
    /* edge beams along both sides, just under the plate */
    [-1, 1].forEach(function (s) {
      M.box(len, 0.10, 0.05, m.paint, len / 2, -0.075, s * (wid / 2 - 0.025), g);
    });
    /* transverse ribs */
    var n = Math.max(2, Math.round(len / 0.52));
    for (var i = 1; i < n; i++) {
      M.box(0.05, 0.11, wid - 0.08, m.paint, len * i / n, -0.075, 0, g);
    }
    M.box(0.05, 0.12, wid - 0.06, m.paint, 0.03, -0.075, 0, g);
    M.box(0.05, 0.12, wid - 0.06, m.paint, len - 0.03, -0.075, 0, g);
    return g;
  }

  /* ---------- open truss side frame ---------- */
  function trussSide(m, parent, z, x0, x1, yBot, yTopAt, thick, ib) {
    var g = new T.Group(); parent.add(g);
    var top = thick || 0.12;
    /* bottom chord */
    if (ib) ibeam(V(x0, yBot, z), V(x1, yBot, z), m.paint, g, 0.16, 0.105);
    else M.beam(V(x0, yBot, z), V(x1, yBot, z), 0.105, m.paint, g);
    /* top chord follows the deck */
    M.beam(V(x0, yTopAt(x0) - 0.085, z), V(x1, yTopAt(x1) - 0.085, z), 0.125, m.paint, g);
    /* posts */
    var span = x1 - x0, n = Math.max(2, Math.round(span / 1.25));
    var xs = [];
    for (var i = 0; i <= n; i++) xs.push(x0 + span * i / n);
    xs.forEach(function (x) {
      var yt = yTopAt(x) - 0.06;
      if (yt - yBot < 0.14) return;
      M.beam(V(x, yBot, z), V(x, yt, z), 0.075, m.paint, g);
    });
    /* zig-zag bracing between the posts */
    for (var k = 0; k < xs.length - 1; k++) {
      var xa = xs[k], xb = xs[k + 1];
      var upA = yTopAt(xa) - 0.08, upB = yTopAt(xb) - 0.08;
      if (upA - yBot < 0.2 && upB - yBot < 0.2) continue;
      if (k % 2 === 0) M.beam(V(xa + 0.04, yBot + 0.035, z), V(xb - 0.04, upB, z), 0.062, m.paint, g);
      else M.beam(V(xa + 0.04, upA, z), V(xb - 0.04, yBot + 0.035, z), 0.062, m.paint, g);
    }
    return g;
  }

  /* ---------- pneumatic wheel with a bolted hub ---------- */
  function pneuWheel(m, parent, x, y, z, r, w) {
    var g = new T.Group();
    var tyre = M.cyl(r, r, w, m.rubber, 26); tyre.rotation.x = Math.PI / 2; g.add(tyre);
    var sh = M.cyl(r * 0.99, r * 0.99, w * 0.72, m.rubber, 26); sh.rotation.x = Math.PI / 2; g.add(sh);
    var rim = M.cyl(r * 0.58, r * 0.58, w * 0.80, m.dark, 22); rim.rotation.x = Math.PI / 2; g.add(rim);
    var disc = M.cyl(r * 0.40, r * 0.40, w * 0.92, m.dark, 20); disc.rotation.x = Math.PI / 2; g.add(disc);
    var hubc = M.cyl(r * 0.16, r * 0.16, w * 1.06, m.steel, 14); hubc.rotation.x = Math.PI / 2; g.add(hubc);
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4;
      [-1, 1].forEach(function (s) {
        var b = M.cyl(r * 0.035, r * 0.035, 0.022, m.steel, 8);
        b.rotation.x = Math.PI / 2;
        b.position.set(Math.cos(a) * r * 0.30, Math.sin(a) * r * 0.30, s * w * 0.46);
        g.add(b);
      });
    }
    /* tread blocks */
    for (var t = 0; t < 24; t++) {
      var an = t * Math.PI / 12;
      var blk = M.box(r * 0.10, r * 0.055, w * 0.94, m.rubber,
        Math.cos(an) * r * 0.975, Math.sin(an) * r * 0.975, 0, g);
      blk.rotation.z = an;
    }
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  /* ---------- hydraulic cylinder between two points, with hoses ---------- */
  function cylinder(a, b, m, parent, rBarrel) {
    var g = new T.Group();
    var dir = new T.Vector3().subVectors(b, a), len = dir.length();
    var u = dir.clone().normalize();
    var barrelLen = len * 0.54;
    var barrel = M.cyl(rBarrel || 0.10, rBarrel || 0.10, barrelLen, m.dark, 20);
    barrel.position.copy(a).addScaledVector(u, barrelLen / 2);
    barrel.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u);
    g.add(barrel);
    var rod = M.cyl(0.048, 0.048, len * 0.62, m.chrome, 14);
    rod.position.copy(a).addScaledVector(u, len - len * 0.31);
    rod.quaternion.copy(barrel.quaternion);
    g.add(rod);
    var gland = M.cyl((rBarrel || 0.10) * 0.82, (rBarrel || 0.10) * 0.82, 0.06, m.steel, 18);
    gland.position.copy(a).addScaledVector(u, barrelLen);
    gland.quaternion.copy(barrel.quaternion);
    g.add(gland);
    /* eye mounts at both ends */
    [a, b].forEach(function (p) {
      var pin = M.cyl(0.032, 0.032, 0.17, m.steel, 12);
      pin.rotation.x = Math.PI / 2;
      pin.position.copy(p);
      g.add(pin);
      M.box(0.11, 0.13, 0.055, m.paint, p.x, p.y, p.z, g);
    });
    if (parent) parent.add(g);
    return g;
  }

  /* ---------- side railing that follows the slope ---------- */
  function railRun(m, parent, z, x0, x1, yAt, h) {
    var g = new T.Group(); parent.add(g);
    var n = Math.max(1, Math.round((x1 - x0) / 1.25));
    for (var i = 0; i <= n; i++) {
      var x = x0 + (x1 - x0) * i / n;
      var p = M.cyl(0.026, 0.026, h, m.paint, 10);
      p.position.set(x, yAt(x) + h / 2, z);
      g.add(p);
      M.box(0.09, 0.02, 0.09, m.paintDark, x, yAt(x) + 0.012, z, g);
    }
    [1, 0.52].forEach(function (f) {
      var a = V(x0, yAt(x0) + h * f, z), b = V(x1, yAt(x1) + h * f, z);
      var len = a.distanceTo(b);
      var r = M.cyl(f === 1 ? 0.030 : 0.024, f === 1 ? 0.030 : 0.024, len, m.paint, 12);
      r.position.copy(a).addScaledVector(new T.Vector3().subVectors(b, a).normalize(), len / 2);
      r.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3().subVectors(b, a).normalize());
      g.add(r);
    });
  }


  /* ---------- IPN I-beam between two points (flange / web / flange) ---------- */
  function ibeam(a, b, mat, parent, dep, fl) {
    var dir = new T.Vector3().subVectors(b, a), len = dir.length();
    if (len < 0.02) return null;
    var g = new T.Group();
    g.position.copy(a);
    g.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), dir.clone().normalize());
    parent.add(g);
    M.box(len, 0.026, fl, mat, len / 2, dep / 2 - 0.013, 0, g);
    M.box(len, 0.026, fl, mat, len / 2, -dep / 2 + 0.013, 0, g);
    M.box(len, Math.max(0.02, dep - 0.052), 0.018, mat, len / 2, 0, 0, g);
    return g;
  }

  /* ---------- 5 mm anti-slip wire mesh, drawn as a tiling texture ---------- */
  function meshMat(m) {
    if (m._wire) return m._wire;
    var c = document.createElement('canvas'); c.width = 64; c.height = 64;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = '#c9d1da'; g.lineWidth = 11;
    g.beginPath();
    g.moveTo(0, 5.5); g.lineTo(64, 5.5);
    g.moveTo(5.5, 0); g.lineTo(5.5, 64);
    g.stroke();
    var t = M.tex(c, 1, 1);
    m._wire = new T.MeshStandardMaterial({ map: t, color: '#c9d1da', roughness: 0.5, metalness: 0.55,
      transparent: true, alphaTest: 0.4, side: 2, envMapIntensity: 0.6 });
    return m._wire;
  }
  /* guard panel filled with that mesh, following the deck line */
  function meshPanel(m, parent, z, x0, x1, yAt, h) {
    var y0 = yAt(x0), y1 = yAt(x1);
    var dx = x1 - x0, dy = y1 - y0;
    var w = Math.sqrt(dx * dx + dy * dy);
    if (w < 0.1) return null;
    var geo = new T.PlaneGeometry(w, h);
    var uv = geo.attributes.uv, cell = 0.085;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / cell, uv.getY(i) * h / cell);
    uv.needsUpdate = true;
    var q = new T.Mesh(geo, meshMat(m));
    q.position.set((x0 + x1) / 2, (y0 + y1) / 2 + h / 2, z);
    q.rotation.z = Math.atan2(dy, dx);
    q.castShadow = false; q.receiveShadow = false;
    parent.add(q);
    return q;
  }

  window.K3DBUILD = window.K3DBUILD || {};
  window.K3DBUILD.ramp = function (cfg, pal) {
    var m = M.mats(pal);
    /* the painted ramps are blue all over, deck plate included */
    if (pal.key === 'blue') {
      var bm = M.diamondMaps(pal.body, 1.75);
      m = Object.create(m);
      m.deck = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.46, metalness: 0.06, envMapIntensity: 0.34,
        map: M.tex(bm.map, 1, 1), bumpMap: M.tex(bm.bump, 1, 1, true), bumpScale: 0.018 });
      m.deckSide = new T.MeshStandardMaterial({ color: pal.bodyDark, roughness: 0.5, metalness: 0.08, envMapIntensity: 0.7 });
    }
    var root = new T.Group();
    var W = cfg.width, L = cfg.length;
    var H = cfg.height || 1.15;
    var restLen = cfg.rest ? 1.9 : 0;
    var slopeLen = L - restLen;
    var ang = Math.atan2(H, slopeLen);
    var deckLen = Math.sqrt(H * H + slopeLen * slopeLen);
    var tan = Math.tan(ang);
    var deckY = 0.13;
    var topY = deckY + H;
    var model = new T.Group();
    root.add(model);

    /* deck surface height at a horizontal distance x */
    function deckTopAt(x) { return x <= slopeLen ? deckY + x * tan : topY; }
    /* his factory ramps carry a long shallow camber: the deck sweeps up evenly and
       the rails follow it. Scaled to the slope so every ramp in the family matches. */
    var camber = 0.0075 * slopeLen;
    function deckSurfAt(x) {
      var y = deckTopAt(x);
      return (x > 0 && x < slopeLen) ? y + camber * Math.sin(Math.PI * x / slopeLen) : y;
    }

    /* ---------- sloped deck ---------- */
    if (camber > 0.004) {
      var segs = Math.max(3, Math.round(slopeLen / 0.9));
      for (var si = 0; si < segs; si++) {
        var xa = slopeLen * si / segs, xb = slopeLen * (si + 1) / segs;
        var ya = deckSurfAt(xa), yb = deckSurfAt(xb);
        var seg = deckSlab(Math.sqrt((xb - xa) * (xb - xa) + (yb - ya) * (yb - ya)) + 0.004, W, m);
        seg.rotation.z = Math.atan2(yb - ya, xb - xa);
        seg.position.set(xa, ya, 0);
        seg.name = 'k3ddeck';
        model.add(seg);
      }
    } else {
      var slope = deckSlab(deckLen, W, m);
      slope.rotation.z = ang;
      slope.position.set(0, deckY, 0);
      slope.name = 'k3ddeck';
      model.add(slope);
    }

    /* ---------- approach plate lying on the ground ---------- */
    var apLen = 1.22;
    var apPts = [[-apLen, 0.035], [0.06, deckY + 0.04], [0.06, deckY - 0.02], [-apLen, 0.0]];
    var ap = polyPlate(apPts, W, m.paint);
    ap.position.set(0, 0, -W / 2);
    model.add(ap);
    var apAng = Math.atan2(deckY, apLen);
    var apTop = M.box(Math.sqrt(apLen * apLen + deckY * deckY) - 0.02, 0.02, W - 0.04,
      plateMat(m, 3, Math.max(1, Math.round(W / 0.5))), -apLen / 2 + 0.02, deckY / 2 + 0.045, 0, model);
    apTop.rotation.z = apAng;
    /* folded nose at the tip */
    M.box(0.16, 0.02, W - 0.04, m.paintDark, -apLen + 0.03, 0.045, 0, model);

    /* ---------- top lip that rests on the truck bed ---------- */
    if (!cfg.rest) {
      var lip = new T.Group();
      lip.position.set(slopeLen - 0.02, topY - 0.02, 0);
      lip.rotation.z = -0.055;
      model.add(lip);
      M.box(0.44, 0.035, W - 0.06, m.deckSide, 0.22, 0, 0, lip);
      var lipTop = M.box(0.42, 0.02, W - 0.08, plateMat(m, 2, Math.max(1, Math.round(W / 0.5))), 0.22, 0.026, 0, lip);
      lipTop.receiveShadow = true;
      M.box(0.04, 0.075, W - 0.06, m.paint, 0.43, -0.03, 0, lip);
    }

    /* ---------- rest platform ---------- */
    if (cfg.rest) {
      var plat = deckSlab(restLen, W, m);
      plat.position.set(slopeLen, topY, 0);
      model.add(plat);
      M.box(0.05, 0.16, W - 0.06, m.paint, L - 0.03, topY - 0.11, 0, model);
    }

    /* ---------- chassis: the IPN I-beam grid his shop actually builds ----------
       two deep side girders following the deck line, two inner longitudinals, and a
       cross member every 0.55 m, welded into a grid. Deep I-beam throughout. */
    var zs = W / 2 - 0.075;
    var tx0 = 0.30, tx1 = restLen ? L - 0.14 : slopeLen - 0.06;
    var yBot = 0.21;
    function deckLine(x) { return (restLen && x > slopeLen) ? topY : deckSurfAt(x); }

    var nCross = Math.max(4, Math.round((tx1 - tx0) / 0.55));
    var stations = [];
    for (var ci = 0; ci <= nCross; ci++) stations.push(tx0 + (tx1 - tx0) * ci / nCross);
    var nSeg = Math.max(4, Math.round((tx1 - tx0) / 1.1));
    var chords = [];
    for (var gi = 0; gi <= nSeg; gi++) chords.push(tx0 + (tx1 - tx0) * gi / nSeg);

    /* side girders: top chord under the deck, bottom chord, a rib at every cross member */
    [-1, 1].forEach(function (sd) {
      var z = sd * zs;
      for (var i = 0; i < chords.length - 1; i++) {
        var xa = chords[i], xb = chords[i + 1];
        ibeam(V(xa, deckLine(xa) - 0.085, z), V(xb, deckLine(xb) - 0.085, z), m.paint, model, 0.17, 0.105);
        ibeam(V(xa, yBot, z), V(xb, yBot, z), m.paint, model, 0.17, 0.105);
      }
    });
    /* ---------- the side frame's own posts and diagonal braces ----------
       His factory ramps are braced: a vertical at every chord station and one
       diagonal per bay, alternating, welded between the two chords in the same
       plane. The frame deepens up the slope, so the triangles grow with it and
       stay readable from the side. */
    var yBotFace = yBot + 0.085;
    function yTopFace(x) { return deckLine(x) - 0.17; }
    [-1, 1].forEach(function (sd) {
      var z = sd * zs;
      chords.forEach(function (x) {
        var yt = yTopFace(x);
        if (yt - yBotFace < 0.15) return;
        M.beam(V(x, yBotFace, z), V(x, yt, z), 0.095, m.paint, model);
      });
      for (var i = 0; i < chords.length - 1; i++) {
        var xa = chords[i], xb = chords[i + 1];
        var ya = yTopFace(xa), yb2 = yTopFace(xb);
        if (Math.min(ya, yb2) - yBotFace < 0.15) continue;
        if (i % 2 === 0) M.beam(V(xa + 0.03, yBotFace, z), V(xb - 0.03, yb2, z), 0.09, m.paint, model);
        else M.beam(V(xa + 0.03, ya, z), V(xb - 0.03, yBotFace, z), 0.09, m.paint, model);
      }
    });

    /* cross members: one I-beam across the width at every station */
    stations.forEach(function (x) {
      ibeam(V(x, deckLine(x) - 0.115, -(W / 2 - 0.06)),
            V(x, deckLine(x) - 0.115, W / 2 - 0.06), m.paint, model, 0.16, 0.095);
    });

    /* ---------- rear pneumatic wheels (fixed ramps have none) ---------- */
    var wx = restLen ? L - 0.42 : slopeLen - 0.36;
    var wy = 0.27, wr = 0.255;
    if (cfg.wheels !== false) [-1, 1].forEach(function (s) {
      pneuWheel(m, model, wx, wy, s * (W / 2 + 0.075), wr, 0.15);
      /* bracket from the bottom chord down to the axle */
      M.box(0.13, wy + 0.24, 0.075, m.paint, wx, (wy + 0.24) / 2, s * (W / 2 - 0.01), model);
      M.box(0.20, 0.09, 0.10, m.paint, wx, wy + 0.10, s * (W / 2 + 0.02), model);
    });
    if (cfg.wheels !== false) {
      var axle = M.cyl(0.032, 0.032, W + 0.34, m.steel, 12);
      axle.rotation.x = Math.PI / 2; axle.position.set(wx, wy, 0); model.add(axle);
    }

    /* ---------- side railings along the lower half ---------- */
    var rl0 = 0.62, rl1 = restLen ? L - 0.14 : slopeLen - 0.08;
    function railY(x) { return (restLen && x > slopeLen) ? topY : deckSurfAt(x); }
    [-1, 1].forEach(function (s) {
      railRun(m, model, s * (W / 2 - 0.06), rl0, rl1, railY, 1.02);
      meshPanel(m, model, s * (W / 2 - 0.06), rl0, rl1, railY, 1.02);
    });

    /* ---------- hydraulic cylinders, outboard and visible ---------- */
    if (cfg.hydraulic) {
      var cxt = (restLen ? L - 1.55 : slopeLen - 1.35);
      var cxb = cxt - 0.62;
      [-1, 1].forEach(function (s) {
        var z = s * (W / 2 + 0.045);
        var a = V(cxb, yBot + 0.02, z), b = V(cxt, deckTopAt(cxt) - 0.16, z);
        cylinder(a, b, m, model, 0.098);
        /* base bracket welded to the bottom chord */
        M.box(0.20, 0.20, 0.13, m.paint, cxb, yBot + 0.02, s * (W / 2 - 0.02), model);
        /* hoses running back along the frame */
        M.tube([V(cxb - 0.02, yBot + 0.10, z + s * 0.02),
          V(cxb - 0.30, yBot - 0.04, z - s * 0.03),
          V(cxb - 0.70, yBot + 0.02, s * (W / 2 - 0.12)),
          V(cxb - 1.05, 0.34, s * (W / 2 - 0.30))], 0.017, m.hose, model);
      });
      /* power unit under the deck near the rear */
      var px = wx - 1.75;
      if (cfg.x13) {
        /* two manual hydraulic cylinders: hand pump, no electric pack */
        var phx = px - 0.10, pht = deckSurfAt(phx) - 0.10;
        M.box(0.30, 0.24, 0.34, m.paintDark, phx, Math.min(0.34, pht - 0.12), 0, model);
        M.box(0.24, 0.05, 0.28, m.frame, phx, Math.min(0.47, pht - 0.02), 0, model);
        var pumpLever = M.cyl(0.016, 0.016, 0.62, m.chrome, 8);
        pumpLever.rotation.z = 0.62;
        pumpLever.position.set(phx + 0.30, Math.min(0.56, pht + 0.06), 0.10);
        model.add(pumpLever);
        M.box(0.10, 0.05, 0.10, m.dark, phx + 0.30, Math.min(0.30, pht - 0.16), 0.10, model);
        M.tube([V(phx - 0.14, 0.30, 0.14), V(phx - 0.42, 0.24, 0.20), V(phx - 0.70, 0.20, 0.30)], 0.015, m.hose, model);
      }
      if (!cfg.x13) {
      var dTop = deckTopAt(px) - 0.06;
      function cap(want, h) { return Math.min(want, dTop - h / 2); }
      M.box(0.40, 0.26, 0.44, m.dark, px, cap(0.30, 0.26), 0, model);
      M.box(0.34, 0.08, 0.36, m.frame, px, cap(0.46, 0.08), 0, model);
      var motor = M.cyl(0.098, 0.098, 0.24, m.steel, 18);
      motor.rotation.z = Math.PI / 2;
      motor.position.set(px + 0.22, cap(0.42, 0.20), 0);
      model.add(motor);
      var tank = M.cyl(0.085, 0.085, 0.28, m.paintDark, 14);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(px - 0.24, cap(0.36, 0.17), 0.11);
      model.add(tank);
      var lever = M.cyl(0.014, 0.014, 0.22, m.chrome, 8);
      lever.rotation.z = 0.35; lever.position.set(px + 0.06, cap(0.54, 0.20), 0.16);
      model.add(lever);
      M.tube([V(px, 0.44, 0.18), V(px - 0.10, 0.34, 0.28), V(px - 0.20, 0.20, 0.22)], 0.014, m.hose, model);
      }
    }

    /* ---------- manual jacks ---------- */
    if (cfg.jacks) {
      var jackXs = cfg.jacks === 2 ? [wx - 0.85]
        : cfg.jacks === 4 ? [wx - 0.85, slopeLen * 0.55]
        : [wx - 0.85, slopeLen * 0.78, slopeLen * 0.45];
      jackXs.forEach(function (x) {
        [-1, 1].forEach(function (s) {
          var yTop = deckTopAt(x) - 0.20;
          var j = M.jack(yTop, 0, m, model);
          j.position.set(x, 0, s * (W / 2 + 0.13));
          M.box(0.12, 0.08, 0.30, m.paint, x, 0.17, s * (W / 2 + 0.04), model);
        });
      });
    }

    /* capacity plate on the frame */
    M.box(0.02, 0.11, 0.22, m.steel, tx0 + 0.32, yBot, zs + 0.062, model);

    model.position.x = -L / 2;
    root.userData.size = { x: L + apLen + 0.4, y: topY + 1.05, z: W + 0.3 };
    root.userData.center = new T.Vector3(0, topY * 0.46, 0);
    return root;
  };
})();


/* Kortam Steel - 3D viewer (orbit / pinch / wheel, studio lighting) */
(function () {
  var T = THREE;
  var M = window.K3DMODELS;
  if (T.ColorManagement) {
    if ('enabled' in T.ColorManagement) T.ColorManagement.enabled = true;
    if ('legacyMode' in T.ColorManagement) T.ColorManagement.legacyMode = false;
  }

  var MODELS = [
    { id: 'r1', label: 'رامب ثابت — مقاس حسب الطلب', short: 'ثابت حسب الطلب',
      cfg: { width: 2, length: 7, rest: false, jacks: 0, hydraulic: false, height: 1.15 }, kind: 'ramp' },
    { id: 'r2', label: 'رامب ثابت 2×7', short: 'ثابت 2×7',
      cfg: { width: 2, length: 7, rest: false, jacks: 0, hydraulic: false, height: 1.15 }, kind: 'ramp' },
    { id: 'r3', label: 'رامب متحرك 2×7 — فتيلين يدوي', short: 'متحرك 2×7',
      cfg: { width: 2, length: 7, rest: false, jacks: 2, hydraulic: false, height: 1.15 }, kind: 'ramp' },
    { id: 'r4', label: 'رامب متحرك هيدروليك 2×8', short: 'هيدروليك 2×8',
      cfg: { width: 2, length: 8, rest: false, jacks: 2, hydraulic: true, height: 1.18 }, kind: 'ramp' },
    { id: 'r5', label: 'رامب متحرك هيدروليك 2×13 — استراحة', short: 'هيدروليك 2×13',
      cfg: { width: 2, length: 13, rest: true, jacks: 6, hydraulic: true, height: 1.25, x13: true }, kind: 'ramp' },
    { id: 'r6', label: 'رامب متحرك هيدروليك 2.5×13 — 10 طن', short: 'هيدروليك 2.5×13',
      cfg: { width: 2.5, length: 13, rest: true, jacks: 6, hydraulic: true, height: 1.3, x13: true }, kind: 'ramp' },
    { id: 'dock', label: 'ميزان تحميل هيدروليك (Dock Leveler)', short: 'ميزان تحميل',
      cfg: { width: 2.0, length: 2.80 }, kind: 'dock' },
    { id: 'cage', label: 'قفص تخزين حديد (بالتة حديد)', short: 'قفص التخزين',
      cfg: { width: 1.20, depth: 0.80, height: 0.94 }, kind: 'cage' },
    { id: 'pallet', label: 'بالتة حديد', short: 'بالتة', cfg: { width: 1.20, depth: 1.00, height: 1.07 }, kind: 'pallet' },
    { id: 'trolley', label: 'ترول حديد', short: 'ترول', cfg: { width: 1.03, depth: 1.00, height: 2.00 }, kind: 'trolley' }
  ];

  var loop = { raf: 0, kickAt: 0, items: [] }, observers = [];
  function kick() {
    if (document.hidden) return;
    var now = Date.now();
    if (loop.raf && now - loop.kickAt < 250) return;   // a dropped frame must never wedge the loop
    loop.raf = requestAnimationFrame(runLoop);
    loop.kickAt = now;
  }
  function runLoop(t) {
    loop.raf = 0;
    var more = false;
    for (var i = 0; i < loop.items.length; i++) {
      var v = loop.items[i];
      if (v && v.tick(t)) more = true;
    }
    if (more && !document.hidden) loop.raf = requestAnimationFrame(runLoop);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  var scrollBusy = 0;
  var skT = 0;
  window.addEventListener('scroll', function () {
    scrollBusy = Date.now() + 220;
    kick();
    if (skT) clearTimeout(skT);
    skT = setTimeout(function () { skT = 0; kick(); }, 150);   // re-check once the scroll has settled
  }, { passive: true });

  function envTexture(renderer) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#fbfcfe'); g.addColorStop(0.4, '#e6ebf1');
    g.addColorStop(0.52, '#cfd7e0'); g.addColorStop(0.78, '#9aa4af'); g.addColorStop(1, '#5b636c');
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    // neutral studio softboxes: a big overhead panel and two side panels
    var soft = function (x0, y0, w, h, a) {
      var rg = x.createRadialGradient(x0 + w / 2, y0 + h / 2, 4, x0 + w / 2, y0 + h / 2, Math.max(w, h) * 0.62);
      rg.addColorStop(0, 'rgba(255,255,255,' + a + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = rg; x.fillRect(x0 - w, y0 - h, w * 3, h * 3);
    };
    soft(120, 10, 240, 70, 0.95); soft(20, 90, 90, 60, 0.5); soft(400, 80, 90, 60, 0.45);
    var t = new T.CanvasTexture(c);
    t.mapping = T.EquirectangularReflectionMapping;
    var pm = new T.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();
    var env = pm.fromEquirectangular(t).texture;
    pm.dispose(); t.dispose();
    return env;
  }

  function createViewer(canvas, opts) {
    opts = opts || {};
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.snapshot });
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); }, false);
    canvas.addEventListener('webglcontextrestored', function () { needFit = true; dirty = true; kick(); }, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    if ('outputEncoding' in renderer) renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;

    var scene = new T.Scene();
    scene.environment = envTexture(renderer);
    scene.fog = new T.Fog(0xe7ecf2, 22, 70);

    var camera = new T.PerspectiveCamera(30, 1, 0.05, 200);
    var target = new T.Vector3(0, 0.6, 0);
    var sph = { yaw: 0.92, pitch: 0.30, dist: 8 };

    var hemi = new T.HemisphereLight(0xffffff, 0x8e97a2, 0.45);
    scene.add(hemi);
    var key = new T.DirectionalLight(0xf8fafc, 1.3);
    key.position.set(4.5, 8, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1; key.shadow.camera.far = 40;
    key.shadow.bias = -0.0007;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    var fill = new T.DirectionalLight(0xe4ecf5, 0.3);
    fill.position.set(-6, 4, -4);
    scene.add(fill);
    var rim = new T.DirectionalLight(0xf2f7ff, 0.42);
    rim.position.set(-2.5, 3.2, -7);
    scene.add(rim);

    var ground = new T.Mesh(new T.PlaneGeometry(200, 200), new T.MeshStandardMaterial({ color: '#eef2f7', roughness: 1, metalness: 0 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    var holder = new T.Group();
    scene.add(holder);
    var current = null, currentId = null, palette = opts.palette || 'blue', zoomMul = 1;

    function disposeTree(o) {
      o.traverse(function (n) {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (mm) {
            if (mm.map && mm.map.dispose) mm.map.dispose();
            if (mm.bumpMap && mm.bumpMap.dispose) mm.bumpMap.dispose();
            mm.dispose();
          });
        }
      });
    }

    function modelCorners() {
      var list = [];
      holder.updateMatrixWorld(true);
      holder.traverse(function (n) {
        if (!n.isMesh || !n.geometry) return;
        if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
        var bb = n.geometry.boundingBox;
        for (var i = 0; i < 8; i++) {
          list.push(new T.Vector3(
            i & 1 ? bb.max.x : bb.min.x,
            i & 2 ? bb.max.y : bb.min.y,
            i & 4 ? bb.max.z : bb.min.z
          ).applyMatrix4(n.matrixWorld));
        }
      });
      return list;
    }
    function fit() {
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (cw > 0 && ch > 0) {
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
      } else { needFit = true; return; }
      needFit = false;
      var bbox = new T.Box3().setFromObject(holder);
      var size = bbox.getSize(new T.Vector3());
      var center = bbox.getCenter(new T.Vector3());
      target.copy(center);
      var radius = Math.max(0.4, size.length() * 0.5);
      var fovV = camera.fov * Math.PI / 180;
      var fovH = 2 * Math.atan(Math.tan(fovV / 2) * camera.aspect);
      sph.dist = (radius / Math.sin(Math.min(fovV, fovH) / 2)) * zoomMul;
      key.shadow.camera.left = -radius * 1.4; key.shadow.camera.right = radius * 1.4;
      key.shadow.camera.top = radius * 1.4; key.shadow.camera.bottom = -radius * 1.4;
      key.shadow.camera.near = 0.5; key.shadow.camera.far = radius * 8 + 10;
      key.shadow.camera.updateProjectionMatrix();
      key.target.position.copy(center); key.target.updateMatrixWorld(); scene.add(key.target);
      apply();
      var pts = modelCorners();
      for (var k = 0; k < 6; k++) {
        camera.updateMatrixWorld(true);
        var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
        for (var i = 0; i < pts.length; i++) {
          var pr = pts[i].clone().project(camera);
          if (pr.x < minX) minX = pr.x; if (pr.x > maxX) maxX = pr.x;
          if (pr.y < minY) minY = pr.y; if (pr.y > maxY) maxY = pr.y;
        }
        if (!isFinite(minX) || !isFinite(maxX) || !isFinite(minY) || !isFinite(maxY)) break;
        var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
        var spanX = (maxX - minX) / 2, spanY = (maxY - minY) / 2;
        var m = Math.max(spanX, spanY);
        if (m <= 0.0001) break;
        // pan the look-at point so the silhouette is centred
        var dCam = camera.position.distanceTo(target);
        var halfH = dCam * Math.tan(camera.fov * Math.PI / 360);
        var right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        var up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        target.addScaledVector(right, cx * halfH * camera.aspect);
        target.addScaledVector(up, cy * halfH);
        var f = Math.max(0.4, Math.min(2.5, m / 0.76));
        if (Math.abs(f - 1) < 0.012 && Math.abs(cx) < 0.02 && Math.abs(cy) < 0.02) { apply(); break; }
        sph.dist *= f;
        apply();
      }
    }

    function apply() {
      sph.pitch = Math.max(-0.95, Math.min(1.45, sph.pitch));
      sph.dist = Math.max(1.2, Math.min(60, sph.dist));
      camera.position.set(
        target.x + sph.dist * Math.cos(sph.pitch) * Math.sin(sph.yaw),
        target.y + sph.dist * Math.sin(sph.pitch),
        target.z + sph.dist * Math.cos(sph.pitch) * Math.cos(sph.yaw)
      );
      camera.lookAt(target);
      render();
    }

    var dirty = true, spinOn = false, spinHold = 0, spinAcc = 0, spinT = 0, needFit = true;
    function render() { dirty = true; kick(); }
    function onScreen() {
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      var h = window.innerHeight || 800;
      return r.bottom > -60 && r.top < h + 60;
    }
    function tick(t) {
      if (document.hidden) return false;
      if (!onScreen()) { dirty = true; spinT = 0; spinAcc = 0; return false; }
      var more = false;
      if (needFit && current) { fit(); dirty = true; }
      if (current && current.userData.stepLift && current.userData.stepLift()) { dirty = true; more = true; }
      if (spinOn && Date.now() > spinHold && Date.now() > scrollBusy) {
        if (!spinT) spinT = t;
        spinAcc += t - spinT; spinT = t;
        if (spinAcc >= 66) {
          var step = Math.min(60, spinAcc); spinAcc = 0;
          sph.yaw += step * 0.00016;
          apply();
        }
        more = true;
      } else { spinT = 0; spinAcc = 0; }
      if (dirty) { renderer.render(scene, camera); dirty = false; }
      return more;
    }
    var lastW = 0, lastH = 0;
    function resize(force) {
      var w = canvas.clientWidth || 600, h = canvas.clientHeight || 400;
      var changed = (w !== lastW || h !== lastH);
      lastW = w; lastH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!changed && !force) { render(); return; }
      if (current) fit(); else render();
    }
    function refitBurst() {
      var ds = [0, 60, 160, 320, 700, 1200, 2000];
      for (var i = 0; i < ds.length; i++) setTimeout(function () { resize(true); }, ds[i]);
    }

    function setModel(id) {
      var def = MODELS.filter(function (m) { return m.id === id; })[0] || MODELS[0];
      if (current) { holder.remove(current); disposeTree(current); }
      currentId = def.id;
      var build = (window.K3DBUILD[def.kind] || window.K3DBUILD.ramp);
      current = build(def.cfg, M.PALETTES[palette]);
      holder.add(current);
      fit();
      if (window.requestAnimationFrame) requestAnimationFrame(function () { fit(); });
      refitBurst();
      return def;
    }
    function setPalette(key) {
      palette = key;
      if (currentId) setModel(currentId);
    }
    var VIEWS = {
      iso: { yaw: 0.92, pitch: 0.30 }, side: { yaw: 0, pitch: 0.10 },
      front: { yaw: Math.PI / 2, pitch: 0.12 }, top: { yaw: 0.5, pitch: 1.30 },
      rear: { yaw: -0.85, pitch: 0.26 }
    };
    function setView(name) {
      var v = VIEWS[name] || VIEWS.iso;
      sph.yaw = v.yaw; sph.pitch = v.pitch;
      if (current) fit(); else apply();
    }
    function zoomBy(f) { sph.dist *= f; apply(); }
    function spin(d) { sph.yaw += d; apply(); }
    function reset() { setView('iso'); }
    function setAngles(yaw, pitch) { sph.yaw = yaw; sph.pitch = pitch; if (current) fit(); else apply(); }

    /* --- interaction: drag to orbit, pinch or wheel to zoom --- */
    var pointers = {}, lastDist = 0, mode = null;
    function pos(e) { return { x: e.clientX, y: e.clientY }; }
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', function (e) {
      canvas.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = pos(e);
      mode = Object.keys(pointers).length > 1 ? 'pinch' : 'orbit';
      if (mode === 'pinch') lastDist = pinchDist();
      if (opts.onInteract) opts.onInteract();
      e.preventDefault();
    });
    function pinchDist() {
      var k = Object.keys(pointers);
      if (k.length < 2) return 0;
      var a = pointers[k[0]], b = pointers[k[1]];
      return Math.hypot(a.x - b.x, a.y - b.y);
    }
    canvas.addEventListener('pointermove', function (e) {
      if (!pointers[e.pointerId]) return;
      var prev = pointers[e.pointerId], now = pos(e);
      pointers[e.pointerId] = now;
      if (mode === 'pinch' && Object.keys(pointers).length > 1) {
        var d = pinchDist();
        if (lastDist > 0 && d > 0) { sph.dist *= lastDist / d; apply(); }
        lastDist = d;
      } else if (mode === 'orbit') {
        sph.yaw -= (now.x - prev.x) * 0.008;
        if (opts.onLiftDrag) {
          opts.onLiftDrag(-(now.y - prev.y) * 0.006);
        } else {
          sph.pitch += (now.y - prev.y) * 0.006;
        }
        apply();
      }
      e.preventDefault();
    });
    function up(e) {
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length === 0) mode = null;
      else if (Object.keys(pointers).length === 1) { mode = 'orbit'; }
    }
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', function (e) { if (e.buttons === 0) up(e); });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      sph.dist *= Math.exp(e.deltaY * 0.0012);
      apply();
    }, { passive: false });
    canvas.addEventListener('keydown', function (e) {
      var map = { ArrowLeft: [0.14, 0], ArrowRight: [-0.14, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] };
      if (e.key === '+' || e.key === '=') { zoomBy(0.88); e.preventDefault(); }
      else if (e.key === '-') { zoomBy(1.12); e.preventDefault(); }
      else if (map[e.key]) { sph.yaw += map[e.key][0]; sph.pitch += map[e.key][1]; apply(); e.preventDefault(); }
    });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { resize(true); });
      ro.observe(canvas);
      if (canvas.parentElement) ro.observe(canvas.parentElement);
      if (canvas.parentElement && canvas.parentElement.parentElement) ro.observe(canvas.parentElement.parentElement);
    }
    window.addEventListener('resize', function () { refitBurst(); });
    window.addEventListener('orientationchange', function () { refitBurst(); });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { resize(true); });
      window.visualViewport.addEventListener('scroll', function () { resize(true); });
    }
    window.addEventListener('load', function () { refitBurst(); });
    loop.items.push({ tick: tick });

    resize();
    setModel(opts.model || 'r1');
    setView(opts.view || 'iso');

    return {
      setModel: setModel, setPalette: setPalette, setZoom: function (k) { zoomMul = k || 1; if (current) fit(); }, setView: setView, setAngles: setAngles,
      zoomBy: zoomBy, spin: spin, reset: reset, resize: resize,
      model: function () { return current; },
      setCfg: function (c) { var d = MODELS.filter(function (m) { return m.id === currentId; })[0]; if (!d) return null; if (c) { for (var k in c) d.cfg[k] = c[k]; setModel(currentId); } return d.cfg; },
      setLiftDrag: function (fn) { opts.onLiftDrag = fn; },
      redraw: function () { render(); },
      dispose: function () {
        for (var i = loop.items.length - 1; i >= 0; i--) { if (loop.items[i] && loop.items[i].tick === tick) loop.items.splice(i, 1); }
        if (current) { holder.remove(current); disposeTree(current); current = null; }
        try { renderer.dispose(); } catch (e) {}
        try { renderer.forceContextLoss(); } catch (e) {}
      },
      snap: function () {
        resize();
        renderer.render(scene, camera);
        return canvas.toDataURL('image/png');
      },
      autoSpin: function (on) { spinOn = !!on; kick(); },
      spinPause: function (ms) { spinHold = Date.now() + (ms || 6000); kick(); },
      get id() { return currentId; },
      scene: scene, holder: holder, camera: camera, key: key,
      models: MODELS
    };
  }

  window.K3D = { createViewer: createViewer, MODELS: MODELS };
})();


/* one product list for the whole page: picker, viewer, calculator, compare, order */
var P = [
  {id:'p1', photo:'/assets/p1.webp', ar:'بالتة حديد', en:'Steel pallet', shortAr:'بالتة حديد', shortEn:'Steel pallet',
   oneAr:'مقاس على حسب طلبك', oneEn:'Made to your size', sizeAr:'حسب الطلب', sizeEn:'Made to order',
   ton:0, typeAr:'بالتات', typeEn:'Pallets', price:null, m3d:'pallet', pal:'blue', view:'iso', ramp:false,
   chAr:['تصنيع على حسب طلبك','دهان فرن'], chEn:['Built to your size','Oven-baked paint'],
   specs:[['المقاس','Size','حسب الطلب','Made to order',0],['الدهان','Finish','دهان فرن','Oven-baked paint',0],
          ['الاستخدام','Use','المخازن والثلاجات','Warehouses and cold stores',0]]},

  {id:'p2', photo:'/assets/p2.webp', ar:'قفص تخزين حديد', en:'Steel storage cage', shortAr:'قفص تخزين', shortEn:'Storage cage',
   oneAr:'مقاس على حسب طلبك', oneEn:'Made to your size', sizeAr:'حسب الطلب', sizeEn:'Made to order',
   ton:0, typeAr:'أقفاص', typeEn:'Cages', price:null, m3d:'cage', pal:'blue', view:'iso', ramp:false,
   chAr:['أرضية حديد','شبك ملحوم','دهان فرن'], chEn:['Steel floor','Welded mesh','Oven-baked paint'],
   specs:[['المقاس','Size','حسب الطلب','Made to order',0],['الدهان','Finish','دهان فرن','Oven-baked paint',0],
          ['الاستخدام','Use','المخازن والثلاجات','Warehouses and cold stores',0]]},

  {id:'p3', photo:'/assets/p3.webp', ar:'ترول حديد', en:'Steel trolley', shortAr:'ترول', shortEn:'Trolley',
   oneAr:'إطار مفتوح 2.00 م · 4 عجلات', oneEn:'Open frame 2.00 m · 4 castors', sizeAr:'2.00 × 1.03 × 1.00 م', sizeEn:'2.00 × 1.03 × 1.00 m',
   ton:0, typeAr:'ترول', typeEn:'Trolley', price:null, m3d:'trolley', pal:'blue', view:'iso', ramp:false,
   chAr:['4 عجلات حمراء','فرامل أمامية','دهان فرن'], chEn:['4 red castors','Front brakes','Oven-baked paint'],
   specs:[['المقاس','Size','2.00 × 1.03 × 1.00 م','2.00 × 1.03 × 1.00 m',0],['الدهان','Finish','دهان فرن','Oven-baked paint',0],
          ['الاستخدام','Use','تحريك الحمولة في المخزن','Moving loads in the warehouse',0]]},

  {id:'d1', photo:'/assets/d1.webp', ar:'ميزان تحميل هيدروليك', en:'Hydraulic dock leveler', shortAr:'ميزان تحميل', shortEn:'Dock leveler',
   oneAr:'حمولة 10 طن · بيتثبت في الرصيف', oneEn:'10 ton · fixed into the dock', sizeAr:'2.00 × 2.80 م', sizeEn:'2.00 × 2.80 m',
   ton:10, typeAr:'هيدروليك', typeEn:'Hydraulic', price:null, m3d:'dock', pal:'blue', view:'iso', ramp:false, lift:true,
   chAr:['أسطوانتين هيدروليك','لوحة تحكم إلكترونية','ريموت كنترول'], chEn:['Two hydraulic cylinders','Electronic control panel','Remote control'],
   specs:[['المقاس','Deck size','2.00 × 2.80 م','2.00 × 2.80 m',1],['اللسان','Lip','40 سم','40 cm',1],
          ['إجمالي الطول','Total length','3.20 م','3.20 m',1],['من نقطة الصفر','From zero level','70 سم','70 cm',1],
          ['ارتفاع الرافعة','Lift height','1 م','1 m',1],['صاج البقلاوة','Deck plate','8 مم','8 mm',1],
          ['الشاسيه','Chassis','كمر 14','Channel 14',0],['الحمولة','Capacity','10 طن','10 ton',1],
          ['الأسطوانات','Cylinders','أسطوانتين هيدروليك','Two hydraulic',0],['التحكم','Controls','لوحة إلكترونية + ريموت','Panel + remote',0]]},

  {id:'c1', photo:'/assets/c1.webp', ar:'رامب ثابت حسب الطلب', en:'Fixed ramp, made to order', shortAr:'ثابت حسب الطلب', shortEn:'Fixed, to order',
   oneAr:'حمولة 4 طن · يتصنع على مقاسك', oneEn:'4 ton · built to your size', sizeAr:'حسب الطلب', sizeEn:'Made to order',
   ton:4, len:0, typeAr:'ثابت', typeEn:'Fixed', price:120000, m3d:'r1', pal:'black', view:'iso', ramp:true,
   chAr:['2 عجلة حركة','دهان فرن','يتصنع على حسب طلبك'], chEn:['2 travel wheels','Oven-baked paint','Built to your order'],
   specs:[['المقاس','Size','حسب الطلب','Made to order',0],['الحمولة','Capacity','4 طن','4 ton',1],
          ['النوع','Type','ثابت','Fixed',0],['الدهان','Finish','دهان فرن','Oven-baked paint',0]]},

  {id:'c2', photo:'/assets/c2.webp', ar:'رامب ثابت 2 × 7', en:'Fixed ramp 2 × 7', shortAr:'ثابت 2 × 7', shortEn:'Fixed 2 × 7',
   oneAr:'حمولة 4 طن · بدون استراحة', oneEn:'4 ton · no rest platform', sizeAr:'2 × 7 م', sizeEn:'2 × 7 m',
   ton:4, len:7, typeAr:'ثابت', typeEn:'Fixed', price:150000, m3d:'r2', pal:'black', view:'iso', ramp:true,
   chAr:['بدون استراحة','2 عجلة حركة','دهان فرن'], chEn:['No rest platform','2 travel wheels','Oven-baked paint'],
   specs:[['المقاس','Size','2 × 7 م','2 × 7 m',1],['الحمولة','Capacity','4 طن','4 ton',1],
          ['النوع','Type','ثابت','Fixed',0],['الدهان','Finish','دهان فرن','Oven-baked paint',0]]},

  {id:'c3', photo:'/assets/c3.webp', ar:'رامب متحرك 2 × 7', en:'Mobile ramp 2 × 7', shortAr:'متحرك 2 × 7', shortEn:'Mobile 2 × 7',
   oneAr:'حمولة 4 طن · 2 فتيل يدوي', oneEn:'4 ton · 2 manual jacks', sizeAr:'2 × 7 م', sizeEn:'2 × 7 m',
   ton:4, len:7, typeAr:'فتيل يدوي', typeEn:'Manual jack', price:180000, m3d:'r3', pal:'black', view:'iso', ramp:true,
   chAr:['2 فتيل يدوي','2 عجلة حركة','دهان فرن'], chEn:['2 manual jacks','2 travel wheels','Oven-baked paint'],
   specs:[['المقاس','Size','2 × 7 م','2 × 7 m',1],['الحمولة','Capacity','4 طن','4 ton',1],
          ['النوع','Type','فتيل يدوي','Manual jack',0],['الدهان','Finish','دهان فرن','Oven-baked paint',0]]},

  {id:'c4', photo:'/assets/c4.webp', ar:'رامب متحرك هيدروليك 2 × 8', en:'Hydraulic mobile ramp 2 × 8', shortAr:'هيدروليك 2 × 8', shortEn:'Hydraulic 2 × 8',
   oneAr:'حمولة 5 طن · رفع هيدروليك', oneEn:'5 ton · hydraulic lift', sizeAr:'2 × 8 م', sizeEn:'2 × 8 m',
   ton:5, len:8, typeAr:'هيدروليك', typeEn:'Hydraulic', price:220000, m3d:'r4', pal:'blue', view:'iso', ramp:true,
   chAr:['رفع هيدروليك','2 عجلة حركة','2 فتيل'], chEn:['Hydraulic lift','2 travel wheels','2 jacks'],
   specs:[['المقاس','Size','2 × 8 م','2 × 8 m',1],['الحمولة','Capacity','5 طن','5 ton',1],
          ['النوع','Type','هيدروليك','Hydraulic',0],['الدهان','Finish','دهان فرن','Oven-baked paint',0]]},

  {id:'c5', photo:'/assets/c5.webp', ar:'رامب متحرك هيدروليك 2 × 13', en:'Hydraulic mobile ramp 2 × 13', shortAr:'هيدروليك 2 × 13', shortEn:'Hydraulic 2 × 13',
   oneAr:'حمولة 8 طن · مع استراحة', oneEn:'8 ton · with rest platform', sizeAr:'2 × 13 م', sizeEn:'2 × 13 m',
   ton:8, len:13, typeAr:'هيدروليك + استراحة', typeEn:'Hydraulic + rest', price:350000, m3d:'r5', pal:'blue', view:'iso', ramp:true,
   chAr:['2 بستم هيدروليك مانويل','6 كوريك','2 طرابزين + شبك 5 مم','رامب كامر','دهان إيبوكسي'], chEn:['2 manual hydraulic cylinders','6 jacks','2 guard rails + 5 mm mesh','Cambered deck','Epoxy paint'],
   specs:[['المقاس','Size','2 × 13 م','2 × 13 m',1],['الحمولة','Capacity','8 طن','8 ton',1],
          ['النوع','Type','هيدروليك + استراحة','Hydraulic + rest',0],
          ['البستم','Cylinders','2 بستم هيدروليك مانويل','2 manual hydraulic',0],
          ['الكوريك','Jacks','6 كوريك','6 jacks',0],
          ['الحماية','Guard','2 طرابزين + شبك سلك 5 مم','2 rails + 5 mm wire mesh',0],
          ['الأرضية','Deck','رامب كامر','Cambered deck',0],
          ['الشاسيه','Chassis','شاسيه كامل كامر IPN','Full cambered IPN chassis',0],
          ['الدهان','Finish','دهان إيبوكسي','Epoxy paint',0]]},

  {id:'c6', photo:'/assets/c6.webp', ar:'رامب متحرك هيدروليك 2.5 × 13', en:'Hydraulic mobile ramp 2.5 × 13', shortAr:'هيدروليك 2.5 × 13', shortEn:'Hydraulic 2.5 × 13',
   oneAr:'حمولة 10 طن · مع استراحة', oneEn:'10 ton · with rest platform', sizeAr:'2.5 × 13 م', sizeEn:'2.5 × 13 m',
   ton:10, len:13, typeAr:'هيدروليك + استراحة', typeEn:'Hydraulic + rest', price:410000, m3d:'r6', pal:'blue', view:'iso', ramp:true,
   chAr:['2 بستم هيدروليك مانويل','6 كوريك','2 طرابزين + شبك 5 مم','رامب كامر','دهان إيبوكسي'], chEn:['2 manual hydraulic cylinders','6 jacks','2 guard rails + 5 mm mesh','Cambered deck','Epoxy paint'],
   specs:[['المقاس','Size','2.5 × 13 م','2.5 × 13 m',1],['الحمولة','Capacity','10 طن','10 ton',1],
          ['النوع','Type','هيدروليك + استراحة','Hydraulic + rest',0],
          ['البستم','Cylinders','2 بستم هيدروليك مانويل','2 manual hydraulic',0],
          ['الكوريك','Jacks','6 كوريك','6 jacks',0],
          ['الحماية','Guard','2 طرابزين + شبك سلك 5 مم','2 rails + 5 mm wire mesh',0],
          ['الأرضية','Deck','رامب كامر','Cambered deck',0],
          ['الشاسيه','Chassis','شاسيه كامل كامر IPN','Full cambered IPN chassis',0],
          ['الدهان','Finish','دهان إيبوكسي','Epoxy paint',0]]}
];
var IMGS = {};   /* no product photos in the compare columns */
var lang = 'ar', WA_NUM = '201017574574';
function T(ar, en) { return lang === 'ar' ? ar : en; }
function ltr(s) { return String(s).replace(/(\d+(?:\.\d+)?\s*[×x]\s*\d+(?:\.\d+)?)/g, function (m) { return '\u2066' + m.replace(/\s+/g, '\u00a0') + '\u2069'; }); }
function money(n) { return n.toLocaleString('en-US'); }
function unit() { return T('جنيه', 'EGP'); }
function cap(n) { return T(n + ' طن', n + ' ton'); }
function waLink(msg) { return 'https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(msg); }
function askMsg(p) {
  var size = T(p.sizeAr, p.sizeEn);
  var body = T('أنا مهتم بـ' + p.ar + '، مقاس ' + size + (p.ton ? '، حمولة ' + p.ton + ' طن' : '') + (p.price ? '، بسعر ' + money(p.price) + ' جنيه' : '') + '.',
               'I am interested in the ' + p.en + ' (' + size + (p.ton ? ', ' + p.ton + ' ton' : '') + (p.price ? ', ' + money(p.price) + ' EGP' : '') + ').');
  return p.price ? body : body + T(' ممكن السعر والمقاسات؟', ' Could you send the price and the sizes?');
}
function navMsg() {
  return T('أنا مهتم بمنتجات قرطام ستيل، عايز أعرف الأسعار والمقاسات.',
           'I am interested in Cortam Steel products. Could you send me prices and sizes?');
}
function bars(ton) {
  var out = '';
  for (var n = 0; n < 10; n++) out += '<i' + (n < ton ? ' class="on"' : '') + '></i>';
  return '<div class="bars" aria-hidden="true">' + out + '</div>';
}
function cardChips(p) {
  var type = T(p.typeAr, p.typeEn), size = T(p.sizeAr, p.sizeEn);
  return '<li class="ty">' + type + '</li><li class="ty">' + size + '</li>' +
    (lang === 'ar' ? p.chAr : p.chEn).map(function (c) { return '<li>' + ltr(c) + '</li>'; }).join('');
}
function renderTable() {
  var body = document.getElementById('cmpBody');
  if (!body) return;
  body.innerHTML = P.map(function (p) {
    var name = ltr(T(p.ar, p.en)), size = ltr(T(p.sizeAr, p.sizeEn)), type = T(p.typeAr, p.typeEn);
    return '<tr><td class="name">' + name + '</td><td class="size">' + size + '</td>' +
      '<td class="load">' + (p.ton ? cap(p.ton) : '') + '</td><td class="type">' + type + '</td>' +
      '<td class="p">' + (p.price ? '<span class="num">' + money(p.price) + '</span> ' + unit() : T('على الطلب', 'On request')) + '</td></tr>';
  }).join('');
}



/* one picker, one viewer: every product swaps in the same canvas */
(function () {
  var host = document.getElementById('plist');
  if (!host || !window.K3D) return;
  var cv = document.getElementById('pCanvas'), box = document.getElementById('pbox'),
      tagEl = document.getElementById('pTag'), chipsEl = document.getElementById('pChips'),
      liftEl = document.getElementById('pLift'), liftIn = liftEl ? liftEl.querySelector('input') : null,
      nameEl = document.getElementById('pName'), tagsEl = document.getElementById('pTags'),
      specEl = document.getElementById('pSpec'), photoEl = document.getElementById('pPhoto'),
      photoImg = document.getElementById('pPhotoImg'), waEl = document.getElementById('pWa'),
      cmpEl = document.getElementById('pCmp');
  if (!cv || !nameEl) return;

  var VIEWS = [['iso', 'مجسم', '3D'], ['side', 'من الجنب', 'Side'], ['front', 'من قدام', 'Front'], ['top', 'من فوق', 'Top']];
  var cur = 0, curView = 'iso', curPal = null, v = null, dead = false;

  /* the six ramps share one scale so a 7 m ramp is drawn shorter than a 13 m one */
  function zoomFor(p) {
    if (p.m3d === 'dock') return 1.08;          /* wide and low: fill the frame */
    return p.ramp ? Math.max(0.5, 13 / (p.len || 13)) : 1;
  }

  function ensureViewer() {
    if (v || dead) return !!v;
    try {
      v = K3D.createViewer(cv, { model: P[cur].m3d, palette: P[cur].pal || 'blue', view: curView });
      window.K3DVIEW = v;
      curPal = P[cur].pal || 'blue';
      if (v.setLiftDrag) v.setLiftDrag(function (d) {
        var md = v.model && v.model();
        if (!md || !md.userData.lift) return;
        setLift(Math.max(0, Math.min(1, md.userData.lift() + d)));
      });
    } catch (err) { dead = true; if (window.console) console.warn('showcase 3D failed', err); }
    return !!v;
  }
  function applyModel(p) {
    if (!v) return;
    var pal = p.pal || 'blue';
    if (curPal !== pal) { curPal = pal; v.setPalette(pal); }
    v.setModel(p.m3d);
    if (v.setZoom) v.setZoom(zoomFor(p));
    v.setView(curView);
  }
  function setLift(t) {
    if (!v) return;
    var md = v.model && v.model();
    if (!md || !md.userData.setLift) return;
    md.userData.setLift(t, false);
    if (v.redraw) v.redraw();
    /* refit the camera as the deck rises, so the raised machine stays in frame */
    if (v.setZoom) v.setZoom(zoomFor(P[cur]));
    if (liftIn) liftIn.value = Math.round(t * 100);
  }
  function paintChips() {
    chipsEl.innerHTML = VIEWS.map(function (x) {
      return '<button type="button" data-v="' + x[0] + '" aria-pressed="' + (curView === x[0]) + '">' + T(x[1], x[2]) + '</button>';
    }).join('');
  }
  function renderPanel(p) {
var SLUG={c1:'ramp-fixed-custom',c2:'ramp-fixed-2x7',c3:'ramp-mobile-2x7',c4:'ramp-hydraulic-2x8',c5:'ramp-hydraulic-2x13',c6:'ramp-hydraulic-25x13',p1:'steel-pallet',p2:'steel-storage-cage',p3:'steel-trolley',d1:'hydraulic-dock-leveler'};
    tagEl.textContent = T(p.shortAr, p.shortEn);
    nameEl.textContent = ltr(T(p.ar, p.en));
    tagsEl.innerHTML = cardChips(p);
    specEl.innerHTML = p.specs.map(function (r) {
      var val = lang === 'ar' ? r[2] : r[3];
      return '<li><span class="k">' + T(r[0], r[1]) + '</span><b' + (r[4] ? ' class="num"' : '') + '>' +
        (r[4] ? ltr(val) : val) + '</b></li>';
    }).join('');
    paintSize(p);
    if (p.photo) { photoImg.src = p.photo; photoEl.hidden = false; }
    else { photoEl.hidden = true; photoImg.removeAttribute('src'); }
    waEl.href = waLink(askMsg(p));
    var pl=document.getElementById('pPhotoLink'), nl=document.getElementById('pNameLink');
    var href=(lang==='ar'&&SLUG[p.id])?('/p/'+SLUG[p.id]+'.html'):'';
    if(pl){ if(href) pl.setAttribute('href',href); else pl.removeAttribute('href'); }
    if(nl){ if(href) nl.setAttribute('href',href); else nl.removeAttribute('href'); }
    liftEl.hidden = !p.lift;
  }
  /* ---- size control: one generator, the dimensions chosen inside it ---- */
  var sizeEl = document.getElementById('pSize'), szL = document.getElementById('szL'),
      szW = document.getElementById('szW'), szH = document.getElementById('szH'),
      szHWrap = document.getElementById('szHWrap');
  function sizeSpec(p) {
    if (p.m3d === 'pallet') return { l: 'depth', w: 'width', h: 'height' };
    if (p.ramp) return p.len ? { l: 'length', w: 'width', h: null } : null;   /* made to order: no fixed size */
    return null;
  }
  function paintSize(p) {
    if (!sizeEl) return;
    var sp = sizeSpec(p);
    sizeEl.hidden = !sp;
    if (!sp || !v || !v.setCfg) return;
    var c = v.setCfg() || {};
    szL.value = (sp.l === 'depth' ? c.depth : c.length) || '';
    szW.value = c.width || '';
    if (sp.h) { szHWrap.hidden = false; szH.value = Math.round((c.height || 0.145) * 100); }
    else { szHWrap.hidden = true; }
    if (!p._d0) p._d0 = parseFloat(szL.value);
  }
  function applySize() {
    var p = P[cur], sp = sizeSpec(p);
    if (!sp || !v || !v.setCfg) return;
    var l = parseFloat(szL.value), w = parseFloat(szW.value), c = {};
    if (!(l > 0) || !(w > 0)) { paintSize(p); return; }
    c[sp.l] = l; c[sp.w] = w;
    if (sp.h) { var hh = parseFloat(szH.value); if (hh > 0) c.height = hh / 100; }
    v.setCfg(c);
    var base = p._d0 || l;
    if (v.setZoom) v.setZoom(zoomFor(p) * (base / l));
    v.setView(curView);
  }
  if (szL) szL.addEventListener('change', applySize);
  if (szW) szW.addEventListener('change', applySize);
  if (szH) szH.addEventListener('change', applySize);

  function select(i, keepView) {
    var p = P[i]; if (!p) return;
    cur = i;
    if (!keepView) curView = p.view || 'iso';
    if (box) box.setAttribute('data-model', p.m3d);
    Array.prototype.forEach.call(host.children, function (b, k) {
      var on = k === i;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (on && b.scrollIntoView && host.scrollWidth > host.clientWidth + 4) {
        try { b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) {}
      }
    });
    renderPanel(p);
    paintChips();
    ensureViewer();
    applyModel(p);
    paintSize(p);
    if (p.lift) setTimeout(function () { setLift(1); }, 90);   /* open raised: the state his photo shows */
  }
  function renderRows() {
    host.innerHTML = P.map(function (p, i) {
      return '<button class="prow" type="button" role="tab" data-i="' + i + '" aria-selected="false" aria-controls="pPanel">' +
        '<b>' + ltr(T(p.shortAr, p.shortEn)) + '</b><small>' + T(p.oneAr, p.oneEn) + '</small></button>';
    }).join('');
  }
  window.renderPicker = function () { renderRows(); select(cur, true); };

  host.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.prow') : null;
    if (!b) return;
    select(+b.dataset.i, false);
  });
  chipsEl.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null;
    if (!b || !v) return;
    curView = b.dataset.v; paintChips(); v.setView(curView);
  });
  box.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-z]') : null;
    if (!b || !v) return;
    if (b.dataset.z === 'in') v.zoomBy(0.85);
    else if (b.dataset.z === 'out') v.zoomBy(1.18);
    else {
      curView = P[cur].view || 'iso';
      paintChips();
      if (v.setZoom) v.setZoom(zoomFor(P[cur]));
      v.setView(curView);
    }
  });
  if (liftIn) liftIn.addEventListener('input', function () { setLift(+liftIn.value / 100); });
  if (cmpEl) cmpEl.addEventListener('click', function () { if (window.openCompareFor) window.openCompareFor(cur); });
  Array.prototype.forEach.call(document.querySelectorAll('nav a[data-pick]'), function (a) {
    a.addEventListener('click', function () { select(+a.dataset.pick, false); });
  });

  renderRows();
  select(0, false);
})();



(function () {
  var pick = document.getElementById('pick'), nameEl = document.getElementById('name'),
      phoneEl = document.getElementById('phone'), waEl = document.getElementById('wa'),
      chosen = document.getElementById('chosen');
  function selected() { return P[+pick.value] || P[0]; }
  function fillOptions() {
    var v = pick.value;
    pick.innerHTML = P.map(function (p, i) { return '<option value="' + i + '">' + ltr(T(p.ar, p.en)) + '</option>'; }).join('');
    if (v !== '') pick.value = v;
  }
  function order() {
    var p = selected(), nm = nameEl.value.trim(), ph = phoneEl.value.trim();
    chosen.innerHTML = '<b>' + T('المنتج المختار:', 'Selected:') + '</b> ' + ltr(T(p.ar, p.en)) +
      (p.price ? ' · <span class="num">' + money(p.price) + '</span> ' + unit() : '');
    var msg = askMsg(p);
    if (nm) msg = T('أنا ' + nm + '. ', 'This is ' + nm + '. ') + msg;
    if (ph) msg += '\n' + T('رقمي: ' + ph, 'My number: ' + ph);
    waEl.href = waLink(msg);
  }
  /* ---- ramp calculator: load + height -> which of the six fits ---- */
  var cLoad = document.getElementById('cLoad'), cRise = document.getElementById('cRise'),
      cOut = document.getElementById('calcOut');
  var REF_PCT = 12.5;   /* EN 1398 max gradient for dock levellers: 12.5% = 1:8, about 7 degrees */
  function rampLen(p) {
    var m = String(p.sizeAr).match(/(\d+(?:\.\d+)?)\s*×\s*(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[2]) : 0;
  }
  function ratioTxt(r) { if (!(r > 0)) return ''; return '1:' + (r < 10 ? r.toFixed(1) : String(Math.round(r))); }
  function numTxt(v) { return '<span class="num">' + v + '</span>'; }
  function customMsg(t, h) {
    return T('أنا مهتم برامب تحميل مقاس مخصص — الحمولة ' + t + ' طن والفرق ' + h.toFixed(2) + ' م. ممكن السعر والمقاسات؟',
             'I am interested in a custom loading ramp: ' + t + ' ton load, ' + h.toFixed(2) + ' m rise. Can you send the price and the sizes?');
  }
  /* the answer card is built once; typing only rewrites the values inside it */
  var calcUI = null, calcSig = '';
  function buildCalcUI() {
    cOut.innerHTML =
      '<article class="card res" id="cCard"><div class="body">' +
        '<span class="k" id="cK"></span>' +
        '<h3 id="cT"></h3>' +
        '<div id="cBars"></div>' +
        '<ul id="cChips"></ul>' +
        '<div class="price" id="cPrice"><span class="num" id="cPriceNum"></span> <small id="cUnit"></small></div>' +
        '<div class="row" id="cRow">' +
          '<button class="btn btn-dark" type="button" id="cDet"></button>' +
        '</div>' +
      '</div></article>' +
      '<p class="cnote" id="cNote"></p>' +
      '<div class="cnote-warn" id="cWarn"><b id="cWarnB"></b><p id="cWarnP"></p>' +
      '</div>';
    var $ = function (id) { return document.getElementById(id); };
    calcUI = { card: $('cCard'), k: $('cK'), t: $('cT'), bars: $('cBars'), chips: $('cChips'),
      price: $('cPrice'), pnum: $('cPriceNum'), unit: $('cUnit'), row: $('cRow'), det: $('cDet'),
      note: $('cNote'), warn: $('cWarn'), warnB: $('cWarnB'),
      warnP: $('cWarnP'), i: null };
    calcUI.det.addEventListener('click', function () { if (calcUI.i !== null) openProduct(calcUI.i); });
  }
  function mathText(o, h) {
    return T('فرق ', 'Rise ') + numTxt(h.toFixed(2)) + T(' م على طول ', ' m over a ') + numTxt(o.L) + T(' م = ميل ', ' m ramp = ') +
      numTxt(ratioTxt(o.ratio)) + ' (' + numTxt(o.theta.toFixed(1)) + '°)' +
      (o.ok ? T(' — في حدود المرجع.', ' — within the reference.')
            : T(' — أشد من المرجع.', ' — steeper than the reference.'));
  }
  function showCalc(mode, o, t, h) {
    if (!calcUI) buildCalcUI();
    var U = calcUI, custom = mode === 'custom';
    var sig = (custom ? 'custom' : 'p' + o.i) + '|' + lang;
    if (sig !== calcSig) {
      calcSig = sig;
      if (custom) {
        U.bars.innerHTML = '';
        U.chips.innerHTML = '<li class="ty">' + T('الحمولة ', 'Load ') + '<span class="num" id="cLd"></span>' + T(' طن', ' t') + '</li>' +
          '<li class="ty">' + T('الفرق ', 'Rise ') + '<span class="num" id="cRs"></span>' + T(' م', ' m') + '</li>' +
          '<li>' + T('تصميم على حسب طلبك', 'Designed to your details') + '</li>';
      } else {
        U.bars.innerHTML = bars(o.p.ton);
        U.chips.innerHTML = cardChips(o.p) + '<li>' + T('الميل ', 'Gradient ') + '<span class="num" id="cGrad"></span></li>';
      }
    }
    U.card.hidden = false;
    U.k.textContent = custom ? T('مقاس مخصص', 'Custom size')
      : mode === 'steep' ? T('أقرب حل عندنا', 'Closest we have') : T('الأنسب لطلبك', 'Best for your job');
    U.t.textContent = custom ? T('رامب بيتصنع على حمولتك والفرق اللي محتاجه', 'A ramp built to your load and rise')
      : ltr(T(o.p.ar, o.p.en));
    U.bars.hidden = custom;
    if (custom) {
      document.getElementById('cLd').textContent = String(t);
      document.getElementById('cRs').textContent = h.toFixed(2);
    } else {
      var g = document.getElementById('cGrad');
      if (g) g.textContent = ratioTxt(o.ratio);
      U.i = o.i;
      U.det.textContent = T('التفاصيل', 'Details');
      U.pnum.textContent = money(o.p.price);
      U.unit.textContent = unit();
    }
    U.price.hidden = custom;
    U.row.hidden = custom;
    U.note.hidden = custom;
    if (!custom) {
      U.note.innerHTML = mathText(o, h);
      var cst = P.filter(function (q) { return q.ramp && rampLen(q) === 0; })[0];
      if (cst && t <= cst.ton && o.p.price > cst.price) {
        U.note.innerHTML += '<br><b>' + T('الرامب الثابت بيتصنع على الطلب ويبدأ من ', 'The fixed ramp is made to order and starts at ') +
          '<span class="num">' + money(cst.price) + '</span> ' + unit() + T(' ويتصنع بالمقاس اللي الشغل محتاجه.', ' and is built to the size the job needs.') + '</b>';
      }
    }
    U.warn.hidden = mode !== 'steep';
    if (mode === 'steep') {
      U.warnB.textContent = T('الرامب ده أشد من الميل المرجعي', 'This ramp is steeper than the reference');
      U.warnP.innerHTML = T('أطول رامب عندنا يحمل ', 'The longest ramp of ours that carries ') + numTxt(t) + T(' طن هو ', ' t is the ') +
        ltr(T(o.p.ar, o.p.en)) + T('، وعلى فرق ', ', and at a rise of ') + numTxt(h.toFixed(2)) + T(' م بيطلع بميل ', ' m it sits at ') +
        numTxt(ratioTxt(o.ratio)) + T('. رامب أطول بيقلل الميل: ', '. A longer ramp reduces the gradient: ') +
        T('ابعتلنا الحمولة والفرق ونعملك مقاس مخصص.', 'send us the load and the rise and we will make a custom size.');
    }
  }
  function calcRun() {
    if (!cOut) return;
    requestAnimationFrame(function () { if (window.placePill) window.placePill(); });
    var t = parseFloat(cLoad.value) || 0, h = parseFloat(cRise.value) || 0;
    if (!(t > 0) || !(h > 0)) {
      if (calcUI) { calcUI.card.hidden = true; calcUI.note.hidden = true; calcUI.warn.hidden = true; }
      return;
    }
    var rows = P.map(function (p, i) { return { p: p, i: i, L: rampLen(p) }; })
      .filter(function (o) { return o.p.ramp && o.L > 0 && o.p.ton >= t; });
    rows.forEach(function (o) {
      if (h >= o.L) { o.ok = false; o.theta = 90; o.ratio = 0; o.pct = 999; return; }
      o.theta = Math.atan(h / o.L) * 180 / Math.PI;
      var run = o.L;
      o.pct = h / run * 100;
      o.ratio = run / h;
      o.ok = o.pct <= REF_PCT + 0.01;
    });
    if (!rows.length) { showCalc('custom', null, t, h); return; }
    var byPrice = rows.slice().sort(function (a, b) { return a.p.price - b.p.price; });
    var fits = byPrice.filter(function (o) { return o.ok; });
    if (fits.length) { showCalc('fits', fits[0], t, h); return; }
    var gentlest = rows.slice().sort(function (a, b) { return (b.L - a.L) || (a.p.price - b.p.price); })[0];
    showCalc('steep', gentlest, t, h);
  }
  if (cOut) {
    cLoad.addEventListener('input', calcRun);
    cRise.addEventListener('input', calcRun);
  }

  /* ---- two-product comparison ---- */
  var cmpModal = document.getElementById('cmpModal'), cmpA = document.getElementById('cmpA'),
      cmpB = document.getElementById('cmpB'), cmpGrid = document.getElementById('cmpGrid'),
      cmpOpen = document.getElementById('cmpOpen'), cmpClose = document.getElementById('cmpClose');
  function finishLabel() { return T('دهان فرن', 'Oven-baked paint'); }
  function cmpCol(p, other) {
    var cheaper = !!(p.price && other.price) && p.price < other.price, stronger = !!(p.ton && other.ton) && p.ton > other.ton;
    var size = ltr(T(p.sizeAr, p.sizeEn));
    return '<div class="cc">' +
      (IMGS[p.m3d] ? '<div class="ccshot"><img src="' + IMGS[p.m3d] + '" alt="" loading="lazy"></div>' : '') +
      '<h3>' + ltr(T(p.ar, p.en)) + '</h3>' +
      '<div class="crow"><span class="cl">' + T('المقاس', 'Size') + '</span><b>' + size + '</b></div>' +
      (p.ton ? '<div class="crow"><span class="cl">' + T('الحمولة', 'Capacity') + '</span><b>' + cap(p.ton) + '</b>' +
        (stronger ? '<i class="mk">' + T('أقوى', 'Stronger') + '</i>' : '') + '</div>' : '') +
      '<div class="crow"><span class="cl">' + T('النوع', 'Type') + '</span><b>' + T(p.typeAr, p.typeEn) + '</b></div>' +
      '<div class="crow"><span class="cl">' + T('الدهان', 'Finish') + '</span><b>' + finishLabel() + '</b></div>' +
      (p.price ? '<div class="crow"><span class="cl">' + T('السعر', 'Price') + '</span><b><span class="num">' + money(p.price) + '</span> ' + unit() + '</b>' +
        (cheaper ? '<i class="mk">' + T('أرخص', 'Cheaper') + '</i>' : '') + '</div>' : '') +
      '</div>';
  }
  function renderCmp() {
    var opts = P.map(function (p, i) { return '<option value="' + i + '">' + ltr(T(p.ar, p.en)) + '</option>'; }).join('');
    var a = cmpA.value, b = cmpB.value;
    cmpA.innerHTML = opts; cmpB.innerHTML = opts;
    cmpA.value = (a === '' || a == null) ? '0' : a;
    cmpB.value = (b === '' || b == null) ? '1' : b;
    var pa = P[+cmpA.value] || P[0], pb = P[+cmpB.value] || P[1];
    cmpGrid.innerHTML = cmpCol(pa, pb) + cmpCol(pb, pa);
  }
  function openCmp() {
    renderCmp();
    if (SEL.length === 1) { cmpA.value = String(SEL[0]); cmpB.value = String(SEL[0] === 0 ? 1 : 0); renderCmp(); }
    else if (SEL.length === 2) { cmpA.value = String(SEL[0]); cmpB.value = String(SEL[1]); renderCmp(); }
    cmpModal.hidden = false;
    document.body.style.overflow = 'hidden';
    try { document.getElementById('cmpPanel').focus(); } catch (e) {}
  }
  function closeCmp() {
    cmpModal.hidden = true;
    document.body.style.overflow = '';
    SEL = []; paintSel();
    try { cmpOpen.focus(); } catch (e) {}
  }
  var SEL = [];
  function paintSel() {
    var tray = document.getElementById('cmpTray'), cnt = document.getElementById('cmpCount');
    Array.prototype.forEach.call(document.querySelectorAll('#cards .cmpadd'), function (b) {
      var on = SEL.indexOf(+b.dataset.i) > -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? T('مضاف', 'Added') : T('قارن', 'Compare');
    });
    if (tray) tray.hidden = SEL.length === 0;
    placePill();
    if (cnt) cnt.innerHTML = T('مقارنة', 'Compare') + ' <span class="num">(' + SEL.length + ')</span>';
  }
  window.paintSel = paintSel;
  window.openCompareFor = function (i) { SEL = [i]; paintSel(); openCmp(); };
  var cardsHost = document.getElementById('cards');
  if (cardsHost) cardsHost.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.cmpadd') : null;
    if (!b) return;
    var i = +b.dataset.i, at = SEL.indexOf(i);
    if (at > -1) SEL.splice(at, 1);
    else { SEL.push(i); if (SEL.length > 2) SEL.shift(); }
    paintSel();
  });
  function placePill() {
    var pill = document.getElementById('cmpTray');
    if (!pill || pill.hidden) return;
    var vh = window.innerHeight || 800, base = 78;
    var bot = vh - base, top = bot - pill.offsetHeight, shift = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.card .row'), function (r) {
      var b = r.getBoundingClientRect();
      if (b.bottom < 0 || b.top > vh) return;
      if (b.bottom > top && b.top < bot) { var need = bot - b.top + 10; if (need > shift) shift = need; }
    });
    var maxShift = Math.max(0, vh - base - pill.offsetHeight - 130);
    pill.style.bottom = (base + Math.min(shift, maxShift)) + 'px';
  }
  window.placePill = placePill;
  var pillRaf = 0;
  window.addEventListener('scroll', function () {
    if (pillRaf) return;
    pillRaf = requestAnimationFrame(function () { pillRaf = 0; if (window.placePill) window.placePill(); });
  }, { passive: true });
  window.addEventListener('resize', function () { if (window.placePill) window.placePill(); });
  var clearBtn = document.getElementById('cmpClear');
  if (clearBtn) clearBtn.addEventListener('click', function () { SEL = []; paintSel(); });
  paintSel();
  cmpOpen.addEventListener('click', openCmp);
  cmpClose.addEventListener('click', closeCmp);
  cmpA.addEventListener('change', renderCmp);
  cmpB.addEventListener('change', renderCmp);
  cmpModal.addEventListener('click', function (e) { if (e.target === cmpModal) closeCmp(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !cmpModal.hidden) closeCmp(); });

  pick.addEventListener('change', order);
  nameEl.addEventListener('input', order);
  phoneEl.addEventListener('input', order);

  function apply(l) {
    lang = l === 'en' ? 'en' : 'ar';
    var ar = lang === 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.title = ar ? 'قرطام ستيل · رامبات تحميل وموازين هيدروليك' : 'Cortam Steel · loading ramps and dock levelers';
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', ar
      ? 'قرطام ستيل: رامبات تحميل وموازين هيدروليك وأقفاص تخزين حديد، حمولات من 4 لـ 10 طن، دهان فرن، وتصنيع على حسب طلبك في مصر.'
      : 'Cortam Steel: loading ramps, hydraulic dock levelers and steel storage cages. 4 to 10 ton capacity, oven-baked paint, made to your order in Egypt.');
    var og = document.querySelector('meta[property="og:title"]');
    if (og) og.setAttribute('content', document.title);
    var els = document.querySelectorAll('[data-ar]');
    for (var i = 0; i < els.length; i++) els[i].textContent = els[i].getAttribute(ar ? 'data-ar' : 'data-en');
    var ph = document.querySelectorAll('[data-phar]');
    for (var j = 0; j < ph.length; j++) ph[j].placeholder = ph[j].getAttribute(ar ? 'data-phar' : 'data-phen');
    var cx = document.getElementById('cmpClose');
    if (cx) cx.setAttribute('aria-label', ar ? 'إغلاق' : 'Close');
    fillOptions(); if (window.renderPicker) window.renderPicker(); renderTable(); order(); if (typeof calcRun === 'function') calcRun();
    if (window.paintSel) window.paintSel();
    if (cmpModal && !cmpModal.hidden) renderCmp();
  }
  var forced = window.KORTAM_LANG || (document.documentElement.lang === 'en' ? 'en' : 'ar');
  apply(forced);

  /* ---- 3D models: hero spins straight away, the rest start when scrolled into view ---- */
  if (!window.K3D) return;
  
  var OVR = { dock: { iso: { yaw: 0.86, pitch: 0.30 }, side: { yaw: 0.02, pitch: 0.12 }, front: { yaw: Math.PI / 2, pitch: 0.14 }, top: { yaw: 0.5, pitch: 1.28 } } };
  function wire(box, v, id) {
    var views = box.querySelector('.vchips'), tools = box.querySelector('.zt');
    function press(b) {
      if (!views) return;
      Array.prototype.forEach.call(views.querySelectorAll('button'), function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
    }
    function view(n) {
      var o = OVR[id] && OVR[id][n];
      if (o && v.setAngles) v.setAngles(o.yaw, o.pitch); else v.setView(n);
    }
    if (views) views.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || !b.dataset.v) return;
      press(b); view(b.dataset.v);
    });
    if (tools) tools.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.z === 'in') v.zoomBy(0.85);
      else if (b.dataset.z === 'out') v.zoomBy(1.18);
      else { press(views && views.querySelector('[data-v="iso"]')); view('iso'); }
    });
    view('iso');
  }
  function wireLift(box, v) {
    var sl = box.querySelector('.lift input'), out = box.querySelector('.lift .lval');
    function mdl() { return v.model && v.model(); }
    function label(t) {
      if (!out) return;
      var ar = document.documentElement.lang !== 'en';
      out.textContent = t > 0.66 ? (ar ? 'مرتفع' : 'Up') : t < 0.34 ? (ar ? 'منخفض' : 'Down') : (ar ? 'في النص' : 'Mid');
    }
    function set(t, animate) {
      var md = mdl();
      if (!md || !md.userData.setLift) return;
      md.userData.setLift(t, !!animate);
      if (v.redraw) v.redraw();
      if (sl) sl.value = Math.round(t * 100);
      label(t);
    }
    if (sl) sl.addEventListener('input', function () { set(+sl.value / 100, false); });
    v.setLiftDrag(function (d) {
      var md = mdl();
      if (!md || !md.userData.lift) return;
      set(Math.max(0, Math.min(1, md.userData.lift() + d)), false);
    });
    set(1, false);   /* opens on the raised pose in the photo */
  }
  function initBox(box) {
    if (box.dataset.on) return;
    var cv = box.querySelector('canvas');
    if (!cv) return;
    box.dataset.on = '1';
    var id = box.dataset.model;
    try {
      var v = K3D.createViewer(cv, { model: id, palette: box.dataset.pal || 'blue', view: 'iso' });
      box._v = v;
      wire(box, v, id);
      if (id === 'dock') wireLift(box, v);
    }
    catch (err) { if (window.console) console.warn('3D failed', id, err); box._err = String(err); }
  }
  var boxes = Array.prototype.slice.call(document.querySelectorAll('.k3dbox'));
  var iq = [], iqt = 0, quietUntil = 0;
  window.addEventListener('scroll', function () { quietUntil = Date.now() + 160; }, { passive: true });
  function pumpInit() {
    if (iqt || !iq.length) return;
    var wait = Math.max(0, quietUntil - Date.now());
    iqt = setTimeout(function () {
      iqt = 0;
      if (Date.now() < quietUntil) { pumpInit(); return; }
      initBox(iq.shift());
      pumpInit();
    }, wait + 40);
  }
  function queueInit(b) { if (b.dataset.on) return; iq.push(b); pumpInit(); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); queueInit(en.target); } });
    }, { rootMargin: '300px 0px' });
    boxes.forEach(function (b) { io.observe(b); });
  } else {
    boxes.forEach(function (b) { queueInit(b); });
  }
  /* product cards: live, animated 3D while on screen; a still picture once scrolled away (frees the GPU context) */
  var liveIO = null;
  function goLive(shot) {
    if (shot._v) return;
    var art = shot.closest('.card'); if (!art) return;
    var cv = shot._cv;
    if (!cv) return;
    if (shot._img && shot._img.parentNode === shot) { shot.replaceChild(cv, shot._img); shot._img = null; }
    if (!cv.parentNode) shot.appendChild(cv);
    try {
      var v = K3D.createViewer(cv, { model: art.dataset.m3d, palette: art.dataset.pal || 'blue', view: 'iso', snapshot: true });
      v.autoSpin(true);
      shot._v = v;
    } catch (err) { if (window.console) console.warn('card 3D failed', art.dataset.m3d, err); }
  }
  function goStill(shot) {
    if (!shot._v) return;
    var cv = shot._cv;
    try {
      var url = shot._v.snap();
      var img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.src = url;
      img.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain';
      if (cv && cv.parentNode === shot) { shot.replaceChild(img, cv); shot._img = img; }
    } catch (err) { /* keep the live view if a snapshot fails */ }
    try { shot._v.dispose(); } catch (e) {}
    shot._v = null;
  }
  K3D.initCards = function () {
    var shots = Array.prototype.slice.call(document.querySelectorAll('.card .shot'));
    if (!('IntersectionObserver' in window)) {
      shots.forEach(function (shot) { if (!shot._cv) { shot._cv = shot.querySelector('canvas'); goLive(shot); } });
      return;
    }
    if (!liveIO) {
      liveIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) goLive(en.target); else goStill(en.target); });
      }, { rootMargin: '250px 0px' });
    }
    shots.forEach(function (shot) {
      if (shot._watch) return;
      shot._watch = 1;
      shot._cv = shot.querySelector('canvas');
      liveIO.observe(shot);
    });
  };
  K3D.initCards();

  var hc = document.getElementById('heroCanvas');
  if (false && hc) {
    try {
      var hero = K3D.createViewer(hc, { model: 'r5', palette: 'blue', view: 'iso' });
      hero.zoomBy(1.06);
      hc.addEventListener('pointerdown', function () { hero.spinPause(6000); });
      hc.addEventListener('wheel', function () { hero.spinPause(6000); }, { passive: true });
      hero.autoSpin(true);
    } catch (err) { if (window.console) console.warn('hero 3D failed', err); }
  }
  window.SITE_READY = true;
})();


(function () {
  var sheet = document.getElementById('pSheet'), panel = document.getElementById('psPanel'),
      cv = document.getElementById('psStage').querySelector('canvas'),
      chips = document.getElementById('psChips'), title = document.getElementById('psTitle'),
      tags = document.getElementById('psTags'), price = document.getElementById('psPrice'),
      v = null, cur = 0, curView = 'iso';
  var VIEWS = [['iso', 'مجسم', '3D'], ['side', 'من الجنب', 'Side'], ['front', 'من قدام', 'Front'], ['top', 'من فوق', 'Top']];
  function paintChips() {
    chips.innerHTML = VIEWS.map(function (x) {
      return '<button type="button" data-v="' + x[0] + '" aria-pressed="' + (curView === x[0]) + '">' + T(x[1], x[2]) + '</button>';
    }).join('');
  }
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !v) return;
    curView = b.dataset.v; paintChips(); v.setView(curView);
  });
  document.getElementById('psStage').addEventListener('click', function (e) {
    var b = e.target.closest('[data-z]'); if (!b || !v) return;
    if (b.dataset.z === 'in') v.zoomBy(0.85);
    else if (b.dataset.z === 'out') v.zoomBy(1.18);
    else { curView = 'iso'; paintChips(); v.setView('iso'); }
  });
  window.openProduct = function (i) {
    var p = P[i]; if (!p) return;
    cur = i;
    title.innerHTML = ltr(T(p.ar, p.en));
    tags.innerHTML = cardChips(p);
    price.innerHTML = p.price ? '<span class="num">' + money(p.price) + '</span> <small>' + unit() + '</small>' : '<span>' + T('السعر على الطلب', 'Price on request') + '</span>';
    curView = 'iso'; paintChips();
    sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () {
      try {
        if (!v) v = K3D.createViewer(cv, { model: p.m3d, palette: p.pal || 'blue', view: 'iso' });
        else { v.setPalette(p.pal || 'blue'); v.setModel(p.m3d); v.setView('iso'); }
        v.resize(); v.setView('iso');
      } catch (err) { if (window.console) console.warn('3D failed', err); }
      panel.focus();
    }, 40);
  };
  function close() { sheet.hidden = true; document.body.style.overflow = ''; }
  document.getElementById('psClose').addEventListener('click', close);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !sheet.hidden) close(); });
})();


/* إظهار زرار المقارنة فقط أثناء وجود قسم الرامبات على الشاشة */
(function(){
  var sec=document.getElementById('ramps');
  if(!sec||!('IntersectionObserver' in window)){document.body.classList.add('in-ramps');return;}
  var io=new IntersectionObserver(function(en){
    document.body.classList.toggle('in-ramps',en[0].isIntersecting);
  },{threshold:0.05});
  io.observe(sec);
})();


try{fetch('https://api.counterapi.dev/v1/kortam-steel-factory/visits/up').catch(()=>{});}catch(e){}
document.addEventListener('click',e=>{if(e.target.closest('a[href*="wa.me"]')){try{fetch('https://api.counterapi.dev/v1/kortam-steel-factory/whatsapp-clicks/up').catch(()=>{});}catch(err){}}});
