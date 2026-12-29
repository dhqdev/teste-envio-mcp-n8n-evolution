// MOTOR DO LIVRO ANIMADO: recebe uma cena (pinturas + fala) e devolve o pedaço de vídeo pronto
async function Motor(C) {
  'use strict';
  const W = 720, H = 1280, AP = C.altura || 1016, FPS = C.fps || 24, t00 = performance.now();
  const mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sua = t => { t = lim(t); return t * t * (3 - 2 * t); };
  const sai = t => 1 - Math.pow(1 - lim(t), 3), volta = (t, k = 1.7) => { t = lim(t) - 1; return t * t * ((k + 1) * t + k) + 1; }, TAU = Math.PI * 2;
  const sorteio = s => { s = (s * 2654435761) >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const hash = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const nova = (w, h, op) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d', op)]; };
  const foto = async b => createImageBitmap(await (await fetch(b.startsWith('data:') ? b : 'data:image/' + (b.startsWith('iVBOR') ? 'png' : 'webp') + ';base64,' + b)).blob());
  const semente = hash(C.ref + (C.semente || '')), rnd = sorteio(semente);
  // ruído suave (para aquarela, fogo, tremor da mão)
  const NT = new Float32Array(4096); { const r = sorteio(99); for (let i = 0; i < 4096; i++) NT[i] = r() * 2 - 1; }
  const no = (i, j) => NT[((i & 63) + (j & 63) * 64)];
  const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sua(x - i), v = sua(y - j); return mix(mix(no(i, j), no(i + 1, j), u), mix(no(i, j + 1), no(i + 1, j + 1), u), v); };
  // --- malha elástica: estica a pintura como borracha (é o que dá vida ao desenho)
  function malha(src, sw, sh, dst, dw, dh, p, nx, U, V) {
    const mu = (sw - 2) * 65536, mv = (sh - 2) * 65536;
    for (let j = 0; j * p < dh; j++) {
      const y0 = j * p, y1 = Math.min(dh, y0 + p);
      for (let y = y0; y < y1; y++) {
        const ty = (y - y0) / p; let o = y * dw;
        for (let i = 0; i * p < dw; i++) {
          const a = j * nx + i, b = a + nx, u0 = U[a] + (U[b] - U[a]) * ty, u1 = U[a + 1] + (U[b + 1] - U[a + 1]) * ty, v0 = V[a] + (V[b] - V[a]) * ty, v1 = V[a + 1] + (V[b + 1] - V[a + 1]) * ty;
          let u = (u0 * 65536) | 0, v = (v0 * 65536) | 0; const du = ((u1 - u0) * 65536 / p) | 0, dv = ((v1 - v0) * 65536 / p) | 0, n = Math.min(p, dw - i * p);
          for (let k = 0; k < n; k++, o++, u += du, v += dv) {
            const uu = u < 0 ? 0 : u > mu ? mu : u, vv = v < 0 ? 0 : v > mv ? mv : v, q = (vv >> 16) * sw + (uu >> 16), fx = (uu >> 8) & 255, fy = (vv >> 8) & 255, gx = 256 - fx, gy = 256 - fy;
            const A = src[q], B = src[q + 1], D = src[q + sw], E = src[q + sw + 1];
            const r1 = ((Math.imul(A & 0xff00ff, gx) + Math.imul(B & 0xff00ff, fx)) >>> 8) & 0xff00ff, g1 = ((Math.imul((A >>> 8) & 0xff00ff, gx) + Math.imul((B >>> 8) & 0xff00ff, fx)) >>> 8) & 0xff00ff;
            const r2 = ((Math.imul(D & 0xff00ff, gx) + Math.imul(E & 0xff00ff, fx)) >>> 8) & 0xff00ff, g2 = ((Math.imul((D >>> 8) & 0xff00ff, gx) + Math.imul((E >>> 8) & 0xff00ff, fx)) >>> 8) & 0xff00ff;
            dst[o] = (((Math.imul(r1, gy) + Math.imul(r2, fy)) >>> 8) & 0xff00ff) | ((Math.imul(g1, gy) + Math.imul(g2, fy)) & 0xff00ff00);
          }
        }
      }
    }
  }
  // --- fala: dura quanto? onde estão as sílabas fortes?
  const ac = new OfflineAudioContext(1, 8, 24000), vozes = [];
  for (const f of C.falas || []) {
    let dur = f.dur || 0, env = null;
    if (f.audio) { const b = await ac.decodeAudioData(Uint8Array.from(atob(f.audio), c => c.charCodeAt(0)).buffer); const d = b.getChannelData(0), n = Math.round(b.sampleRate / 50); let fim = d.length; while (fim > n && Math.abs(d[fim - 1]) < .006) fim--; let ini = 0; while (ini < fim - n && Math.abs(d[ini]) < .006) ini++; dur = fim / b.sampleRate; env = new Float32Array(Math.ceil(d.length / n)); let mx = .001; for (let i = 0; i < env.length; i++) { let s = 0; for (let k = i * n; k < Math.min(d.length, i * n + n); k++) s += d[k] * d[k]; env[i] = Math.sqrt(s / n); mx = Math.max(mx, env[i]); } for (let i = 0; i < env.length; i++) env[i] /= mx; f.ini = ini / b.sampleRate; }
    vozes.push({ texto: f.texto, dur: dur || Math.max(2, f.texto.length / 15), env, ini: f.ini || 0 });
  }
  const T0 = C.antes ?? .62, PAUSA = .34, VIRA = C.semVirada ? 0 : .62; let tt = T0;
  for (const v of vozes) { v.t0 = tt; v.t1 = tt + v.dur; tt = v.t1 + PAUSA; }
  const fimFala = vozes.length ? vozes[vozes.length - 1].t1 : 2.5, DUR = Math.ceil((fimFala + (C.depois ?? .5) + VIRA) * FPS) / FPS, tVira = DUR - VIRA;
  const energia = t => { for (const v of vozes) if (v.env && t >= v.t0 && t < v.t1) { const i = (t - v.t0) * 50; return v.env[Math.min(v.env.length - 1, i | 0)] || 0; } return 0; };
  // --- papel e moldura rasgada da aquarela
  const papel = await foto(C.base.papel), [cPap, xPap] = nova(W, H); xPap.imageSmoothingQuality = 'high'; xPap.drawImage(papel, 0, 0, W, H);
  const M = 8, mw = W / M, mh = AP / M + 3 | 0, borda = new Float32Array(W * (AP + 20)); { // 1 = pintura, 0 = papel
    for (let y = 0; y < AP + 20; y++) for (let x = 0; x < W; x++) { const n = ruido(x / 46 + 9, y / 46) * 9 + ruido(x / 13, y / 13 + 40) * 4 + ruido(x / 4.5, y / 4.5 + 7) * 2; const d = Math.min(x - 13, W - 13 - x, y - 13, AP - 12 - y) + n; borda[y * W + x] = lim(d / 2.6 + .5); }
  }
  const [cMol, xMol] = nova(W, H); { xMol.drawImage(cPap, 0, 0); const d = xMol.getImageData(0, 0, W, AP + 20), a = d.data; for (let i = 0; i < borda.length; i++) { const b = borda[i]; a[i * 4 + 3] = 255 * (1 - b); if (b < 1 && b > 0) { const k = .62 + .38 * Math.abs(b - .5) * 2; a[i * 4] *= k; a[i * 4 + 1] *= k * .97; a[i * 4 + 2] *= k * .93; } } xMol.putImageData(d, 0, 0); }
  // campo da aquarela que se espalha: menor = pinta primeiro
  const campo = new Float32Array(mw * mh); { const pts = []; for (let i = 0; i < 6; i++) pts.push([rnd() * mw, mh * (.25 + rnd() * .6), .7 + rnd() * .5]); let mx = 0; for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { let d = 1e9; for (const p of pts) d = Math.min(d, Math.hypot(x - p[0], (y - p[1])) * p[2]); d = d / 58 + ruido(x / 9 + 3, y / 9) * .22 + ruido(x / 3.2, y / 3.2 + 60) * .1; campo[y * mw + x] = d; mx = Math.max(mx, d); } for (let i = 0; i < campo.length; i++) campo[i] = lim(campo[i] / mx); }
  const [cRev, xRev] = nova(mw, mh), dRev = xRev.createImageData(mw, mh), [cTmp, xTmp] = nova(W, H);
  const [cT, x] = nova(W, H, { alpha: false, willReadFrequently: true }), [cQ, xQ] = nova(W, AP);
  const fx = {}; for (const [k, v] of Object.entries(C.base.fx || {})) { const b = await foto(v); fx[k] = b; }
  const gota = (r, cor) => { const [c, x] = nova(r * 2, r * 2), g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, `rgba(${cor},1)`); g.addColorStop(.25, `rgba(${cor},.55)`); g.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c; };
  const pont = gota(24, '255,236,170'), clarao = gota(128, '255,196,104'), alvo = gota(160, '255,240,196');
  const desenha = (x, im, px, py, tam, rot, a, ex = 1, ey = 1) => { if (!im || a <= .01) return; const w = tam, h = tam * im.height / im.width; x.save(); x.globalAlpha = a; x.translate(px, py); x.rotate(rot); x.scale(ex, ey); x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); };
  // --- letras
  const TX = C.cor || '#3a2618', FT = C.fonte || '"Baloo 2"', FTIT = C.fonteTitulo || '"Londrina Solid"';
  const linhas = (txt, larg, tam, f, peso = 700) => { x.font = `${peso} ${tam}px ${f}`; const L = [[]]; let w = 0; for (const p of txt.split(/\s+/)) { const l = x.measureText(p + ' ').width; if (w + l > larg && L[L.length - 1].length) { L.push([]); w = 0; } L[L.length - 1].push({ p, x: w, l }); w += l; } return L; };
  const legenda = vozes.map((v, vi) => {
    let tam = C.tam || 43, L; const max = C.linhas || 4, larg = C.larg || W - 96; do { L = linhas(v.texto, larg, tam, FT); if (L.length <= max) break; tam -= 1.5; } while (tam > 26);
    // equilibra: tenta estreitar para as linhas ficarem parecidas
    let lg = larg; while (lg > 320) { const t = linhas(v.texto, lg - 12, tam, FT); if (t.length > L.length) break; L = t; lg -= 12; }
    // tempo de cada palavra: letras + pausa na pontuação, encaixado na fala
    const W2 = L.flat(); let s = 0; for (const p of W2) { p.i = s; s += p.p.replace(/[^\p{L}\p{N}]/gu, '').length + 1.6 + (/[,;:]$/.test(p.p) ? 3.4 : /[.!?]$/.test(p.p) ? 6 : 0); } const ult = W2[W2.length - 1], fim = s - (/[.!?]$/.test(ult.p) ? 6 : 0); for (const p of W2) p.t = v.t0 + v.ini + (v.dur - v.ini) * p.i / fim;
    const ent = tam * 1.13, y0 = (C.textoY ?? (AP + (H - AP) / 2 + 12)) - (L.length - 1) * ent / 2; return { L, tam, ent, y0, v, vi, lar: L.map(l => l.reduce((a, p) => a + p.l, 0) - x.measureText(' ').width) };
  });
  const faixa = C.base.faixa ? await foto(C.base.faixa) : null, perg = C.base.pergaminho && C.cartaz ? await foto(C.base.pergaminho) : null;
  function letreiro(x, texto, cx, cy, tam, t, op = {}) { // título com letras que saltam uma a uma
    x.font = `${op.peso || 900} ${tam}px ${op.fonte || FTIT}`; x.textBaseline = 'middle'; x.textAlign = 'left'; const ls = [...texto], w = x.measureText(texto).width; let px = cx - w / 2;
    ls.forEach((l, i) => { const wl = x.measureText(l).width, u = (t - i * .028) / .34; if (u > 0) { const e = volta(u, 2.2); x.save(); x.translate(px + wl / 2, cy + (1 - Math.min(1, e)) * 26); x.rotate((((i * 37) % 7) - 3) * .011); x.scale(e, e); if (op.contorno) { x.lineJoin = 'round'; x.strokeStyle = op.contorno; x.lineWidth = tam * .17; x.strokeText(l, -wl / 2, 0); } x.fillStyle = op.cor || TX; x.fillText(l, -wl / 2, 0); x.restore(); } px += wl; });
  }
  const etiqueta = t => { // faixa pintada com o livro e o capítulo
    if (!C.etiqueta || !faixa) return; const u = volta((t - .35) / .5, 1.5); if (u <= 0) return; x.font = `900 40px ${FTIT}`; const l = x.measureText(C.etiqueta).width, w = Math.max(230, l * 1.62), h = w * faixa.height / faixa.width, hh = Math.min(h, 104), cx = 26 + w / 2, cy = AP - 14; x.save(); x.translate(cx, cy); x.rotate(-.022 + Math.sin(t * 1.4) * .004); x.scale(u, u); x.drawImage(faixa, -w / 2, -hh / 2, w, hh); x.fillStyle = TX; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 40px ${FTIT}`; x.fillText(C.etiqueta, 0, C.faixaDy ?? 2); x.restore();
  };
  function escreve(t) {
    x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    for (const g of legenda) { const a = lim((t - g.v.t0 + .28) / .25), s = g.vi < legenda.length - 1 ? lim((g.v.t1 + PAUSA * .5 - t) / .2) : 1, op = Math.min(a, s); if (op <= 0) continue; x.font = `700 ${g.tam}px ${FT}`; g.L.forEach((l, i) => { const ox = W / 2 - g.lar[i] / 2, y = g.y0 + i * g.ent + g.tam * .34; for (const p of l) { const u = lim((t - p.t + .06) / .16), sobe = u > 0 && u < 1 ? Math.sin(u * Math.PI) * 5 : 0; x.globalAlpha = op * mix(.3, 1, u); x.fillStyle = TX; x.fillText(p.p, ox + p.x, y - sobe); } }); x.globalAlpha = 1; }
  }
  // --- tomadas de câmera (plano aberto -> corte -> plano mais perto)
  const TM = (C.tomadas && C.tomadas.length ? C.tomadas : [{ de: { x: .5, y: .5, z: 1.04 }, ate: { x: .5, y: .5, z: 1.14 } }]).map((q, i, l) => ({ ...q, t0: q.t0 ?? DUR * i / l.length }));
  const camera = t => { let i = 0; while (i + 1 < TM.length && TM[i + 1].t0 <= t) i++; const q = TM[i], f = TM[i + 1] ? TM[i + 1].t0 : DUR, u = lim((t - q.t0) / Math.max(.1, f - q.t0)), e = q.solta ? sai(u) : u * .5 + sua(u) * .5, a = q.de, b = q.ate; return { x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), z: mix(a.z, b.z, e), perto: !!q.perto, plano: q.plano || 0, i, desde: t - q.t0 }; };
  async function montaPlano(Pl, pi) {
    const meus = TM.filter(q => (q.plano || 0) === pi), ini = meus.length ? meus[0].t0 : 0, fim = (() => { const k = TM.lastIndexOf(meus[meus.length - 1]); return TM[k + 1] ? TM[k + 1].t0 : DUR; })();
  // --- cenário com profundidade
  const F = Pl.fundo, bmp = await foto(F.img), bw = bmp.width, bh = bmp.height, [cF, xF] = nova(bw, bh, { willReadFrequently: true }); xF.drawImage(bmp, 0, 0);
  const luzCor = F.amb || [200, 190, 170], fundoA = new Uint32Array(xF.getImageData(0, 0, bw, bh).data.buffer); let fundoB = null;
  { const [c2, x2] = nova(bw / 3, bh / 3); x2.imageSmoothingQuality = 'high'; x2.filter = 'blur(1.3px)'; x2.drawImage(cF, 0, 0, bw / 3, bh / 3); xF.filter = 'none'; xF.imageSmoothingQuality = 'high'; xF.drawImage(c2, 0, 0, bw, bh); fundoB = new Uint32Array(xF.getImageData(0, 0, bw, bh).data.buffer); }
  const mp = await foto(F.mapa), gw = mp.width, gh = mp.height, [cM, xM] = nova(gw, gh); xM.drawImage(mp, 0, 0); const MD = xM.getImageData(0, 0, gw, gh).data;
  const EF = W / bw, MH = bh * EF; // mundo: 720 x MH
  const mapa = (X, Y, c) => { const x = lim(X / W * gw, 0, gw - 1.01), y = lim(Y / MH * gh, 0, gh - 1.01), i = x | 0, j = y | 0, u = x - i, v = y - j, q = (j * gw + i) * 4 + c, r = gw * 4; return ((MD[q] * (1 - u) + MD[q + 4] * u) * (1 - v) + (MD[q + r] * (1 - u) + MD[q + r + 4] * u) * v) / 255; };
  const PQ = 12, nx = Math.ceil(W / PQ) + 2, ny = Math.ceil(AP / PQ) + 2, UU = new Float32Array(nx * ny), VV = new Float32Array(nx * ny), idF = new ImageData(W, AP), outF = new Uint32Array(idF.data.buffer);
  const FOCO = .5, PZ = .85, PX = .16;
  // projeta um ponto do mundo (X,Y,profundidade) na tela
  const proj = (X, Y, d, c) => { const z = 1 + (c.z - 1) * (1 + (d - FOCO) * PZ); return [W / 2 + (X - c.x) * z - (c.x - W / 2) * (d - FOCO) * PX * z * 2, AP / 2 + (Y - c.y) * z - (c.y - MH / 2) * (d - FOCO) * PX * z * .7, z]; };
  const vento = (Pl.efeitos || []).includes('vento') || (Pl.efeitos || []).includes('chuva') ? 1.9 : 1, agito = (Pl.efeitos || []).includes('ondas') ? 1.5 : 1;
  function cenario(c, t, desf) {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const px = i * PQ, py = j * PQ; let X = c.x + (px - W / 2) / c.z, Y = c.y + (py - AP / 2) / c.z;
      for (let k = 0; k < 2; k++) { const d = mapa(X, Y, 0), z = 1 + (c.z - 1) * (1 + (d - FOCO) * PZ); X = c.x + (px - W / 2 + (c.x - W / 2) * (d - FOCO) * PX * z * 2) / z; Y = c.y + (py - AP / 2 + (c.y - MH / 2) * (d - FOCO) * PX * z * .7) / z; }
      const g = mapa(X, Y, 1), b = mapa(X, Y, 2);
      if (g > .02) { if (g > .5) { const k = (g - .45) * 7 * agito; X += Math.sin(Y * .055 + t * 2.6) * k + Math.sin(Y * .021 - t * 1.7 + X * .012) * k; Y += Math.sin(X * .03 + t * 2.1) * k * .55; } else { X += Math.sin(t * .42 + Y * .004) * g * 26; Y += Math.cos(t * .33 + X * .006) * g * 8; } }
      if (b > .02) { if (b > .68) { const k = (b - .6) * 9; X += ruido(X / 22, Y / 26 + t * 5.5) * k; Y += ruido(X / 24 + 9, Y / 30 + t * 6.5) * k; } else { const k = b * 7 * vento; X += (Math.sin(t * 2.1 + X * .021 + Y * .013) + .6 * Math.sin(t * 3.7 + X * .05)) * k * .5; Y += Math.sin(t * 2.6 + X * .034) * k * .28; } }
      const o = j * nx + i; UU[o] = X / EF; VV[o] = Y / EF;
    }
    malha(desf ? fundoB : fundoA, bw, bh, outF, W, AP, PQ, nx, UU, VV);
  }
  // --- personagens
  const noite = F.luz === 'noite' || F.luz === 'azul', brilhoAmb = Math.max(...luzCor), tinta = luzCor.map(v => mix(1, v / brilhoAmb, noite ? .42 : F.luz === 'fogo' ? .36 : .2)), escuro = noite ? .86 : F.luz === 'tempestade' ? .88 : F.luz === 'interior' ? .95 : 1;
  async function boneco(P) {
    const b = await foto(P.img), sw = b.width, sh = b.height, mg = Math.round(Math.max(18, sh * .1)), w = sw + mg * 2, h = sh + mg + 14, base = mg + sh; // base = pés
    const faz = fechado => {
      const [c, x] = nova(w, h, { willReadFrequently: true }); x.drawImage(b, mg, mg);
      if (fechado) for (const r of P.rostos || []) for (const e of r.o || []) { const [ex, ey, rx, ry, p] = e; x.fillStyle = `rgb(${p[0]},${p[1]},${p[2]})`; x.beginPath(); x.ellipse(mg + ex, mg + ey, rx * 1.14 + .9, ry * 1.12 + .9, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgb(62,38,28)'; x.lineWidth = Math.max(1.1, rx * .24); x.lineCap = 'round'; x.beginPath(); x.ellipse(mg + ex, mg + ey + ry * .08, rx * .98, ry * .58, 0, .22, Math.PI - .22); x.stroke(); }
      const d = x.getImageData(0, 0, w, h), a = d.data, n = w * h;
      // luz do lugar no personagem
      for (let i = 0; i < n; i++) { const q = i * 4; if (a[q + 3]) { const s = escuro * mix(1.02, .93, (i / w) / h); a[q] *= tinta[0] * s; a[q + 1] *= tinta[1] * s; a[q + 2] *= tinta[2] * s; } }
      if (P.semLuz !== true) { const cor = noite ? [150, 190, 255] : F.luz === 'fogo' ? [255, 170, 80] : F.luz === 'gloria' || F.luz === 'dourado' ? [255, 226, 150] : [255, 246, 214], lado = P.ladoLuz || 1, k0 = noite ? .3 : F.luz === 'fogo' || F.luz === 'gloria' ? .42 : .22, al = new Uint8Array(n); for (let i = 0; i < n; i++) al[i] = a[i * 4 + 3]; const s1 = -lado * 5 - w * 3; for (let i = w * 4; i < n - w * 4; i++) if (al[i] > 200) { const f = 1 - al[i + s1] / 255; if (f > 0) { const q = i * 4, k = f * k0; a[q] += (cor[0] - a[q]) * k; a[q + 1] += (cor[1] - a[q + 1]) * k; a[q + 2] += (cor[2] - a[q + 2]) * k; } } }
      // espalha a cor da beirada para fora (senão o contorno fica sujo ao esticar)
      const u = new Uint32Array(d.data.buffer.slice(0)); for (let v = 0; v < 3; v++) { const z = u.slice(); for (let y = 1; y < h - 1; y++) for (let k = y * w + 1; k < y * w + w - 1; k++) if (!(z[k] >>> 24) && !(z[k] & 0xffffff)) { const m = z[k - 1] || z[k + 1] || z[k - w] || z[k + w]; if (m) u[k] = m & 0xffffff; } }
      return u;
    };
    const A = faz(false), temOlho = (P.rostos || []).some(r => (r.o || []).length), B = temOlho ? faz(true) : A;
    // sombra: a própria silhueta, borrada e deitada no chão
    const [cs, xs] = nova(w / 4, h / 4); xs.filter = 'blur(2px)'; xs.drawImage(b, mg / 4, mg / 4, sw / 4, sh / 4); xs.globalCompositeOperation = 'source-in'; xs.filter = 'none'; xs.fillStyle = noite ? 'rgb(8,10,32)' : 'rgb(48,28,30)'; xs.fillRect(0, 0, w, h);
    const p = 9, mx = Math.ceil(w / p) + 2, my = Math.ceil(h / p) + 2, id = new ImageData(w, h), [cb, xb] = nova(w, h);
    const R = (P.rostos || []).map(r => ({ x: mg + r.x, y: mg + r.y, w: r.w, h: r.h, r: r.h * .98 }));
    return { P, sw, sh, w, h, mg, base, A, B, sombra: cs, p, mx, my, U: new Float32Array(mx * my), V: new Float32Array(mx * my), id, out: new Uint32Array(id.data.buffer), cv: cb, x: xb, R, chave: -1 };
  }
  function atua(b, q) { // q: respira, inclina, cabeca[], braco, passo, achata, tremeSem, fecha
    const { w, h, p, mx, my, U, V, R, base, sh } = b, cx = w / 2, um = R.length === 1 ? R[0] : null, ombroY = um ? um.y + um.h * .98 : 0, dx = um ? um.w : 0, sx = 1 / (1 + (1 - q.achata) * .55);
    for (let j = 0; j < my; j++) for (let i = 0; i < mx; i++) {
      let x = i * p, y = j * p; const alt = lim((base - y) / sh, 0, 1.15);
      // passo: a barra da roupa e os pés vão para um lado e para o outro
      if (q.passo) { const k = lim((.24 - alt) / .24); x -= q.passo * k * (x > cx ? 1 : -1) * sh * .02; y += Math.max(0, q.passo * (x > cx ? 1 : -1)) * k * sh * .028; }
      y = base - (base - y) / q.achata; x = cx + (x - cx) * sx;
      let inc = q.inclina; if (R.length > 1) { let s = 0, sp = 0; for (let k = 0; k < R.length; k++) { const g = Math.exp(-Math.pow((x - R[k].x) / (R[k].w * 1.1), 2)) + 1e-4; s += g * (q.cabeca[k] || 0); sp += g; } inc += s / sp * .16; }
      x -= inc * Math.pow(alt, 1.35) * sh * .11;
      x = cx + (x - cx) / (1 + q.respira * .013 * Math.sin(lim(alt / .85) * Math.PI)); y = base - (base - y) / (1 + q.respira * .009);
      if (um && q.braco) { // braços e mangas giram a partir do ombro
        const lado = x < um.x ? -1 : 1, ox = um.x + lado * dx * .62, k = sua((Math.abs(x - um.x) - dx * .86) / (dx * .85)) * sua((ombroY + um.h * 1.9 - y) / (um.h * .8));
        if (k > 0) { const g = -lado * q.braco * .085 * k, vx = x - ox, vy = y - ombroY; x = ox + vx - vy * g; y = ombroY + vy + vx * g; }
      }
      for (let k = 0; k < R.length; k++) { const r = R[k], d = Math.hypot(x - r.x, (y - r.y) * .92), g = 1 - sua((d - r.r * .92) / (r.r * .75)); if (g > 0) { const a = -(q.cabeca[k] || 0) * .075 * g, px = r.x, py = r.y + r.h * .8, vx = x - px, vy = y - py; x = px + vx - vy * a; y = py + vy + vx * a - (q.sim || 0) * r.h * .035 * g; } }
      // contorno que "respira" como desenho feito quadro a quadro
      x += ruido(x * .06 + q.traco * 7.3, y * .06) * .75; y += ruido(x * .06, y * .06 + q.traco * 5.1) * .75;
      const o = j * mx + i; U[o] = x; V[o] = y;
    }
    malha(q.fecha ? b.B : b.A, w, h, b.out, w, h, p, mx, U, V); b.x.putImageData(b.id, 0, 0);
  }
  const jeito = k => /corre|corredores|foge/.test(k) ? 'corre' : /povo\.anda|cativo|magos|viajante|semeador|menino\.lampada|carregada/.test(k) ? 'anda' : /danca|festa|salta|tamborim|brincam|jovens|jovem|menino$/.test(k) ? 'pula' : /voa|corvo|pomba|passaros|gabriel|trombeta$/.test(k) && !/filhotes/.test(k) ? 'voa' : /barco|bebe\.cesto/.test(k) ? 'boia' : /anjo|serafim|miguel/.test(k) ? 'flutua' : /triste|chora|cai/.test(k) ? 'chora' : /ora$|dorme|joelho|deitado|pascoa|adoram|adora/.test(k) ? 'quieto' : /bravo|golias|dragao/.test(k) ? 'bravo' : /ovelh|cordeiro|camelo|jumento|bode|carneiro|elefante|girafas|corca|codorniz|leao|lobo|formigas|pardal|filhotes|serpente$/.test(k) ? 'bicho' : /coroa|vaso|figos|macas|cesto$|idolos|ossos|vara|bezerro|serpente_bronze|pao_vinho|jarro/.test(k) ? 'coisa' : 'gente';
  const gesto = (s, a, b) => { const r = sorteio(s), T = [-9], Q = [0]; let t = r() * .6; while (t < DUR + 3) { T.push(t); Q.push(r() * 2 - 1); t += a + r() * (b - a); } return x => { let i = 0; while (i + 1 < T.length && T[i + 1] <= x) i++; const u = (x - T[i]) / .46; return mix(Q[Math.max(0, i - 1)], Q[i], u >= 1 ? 1 : volta(u, 1.3)); }; };
  const atores = []; {
    const L = Pl.atores || [], n = L.length;
    for (let i = 0; i < n; i++) {
      const A = L[i], poses = []; for (const p of A.poses) poses.push(await boneco(p));
      const k = A.poses[0].k, s = semente + i * 131 + pi * 977, r = sorteio(s + 5), jt = jeito(k);
      atores.push({ A, poses, k, jt, i, x: A.x ?? W * (n === 1 ? .5 : n === 2 ? [.29, .72][i] : n === 3 ? [.22, .52, .8][i] : (i + .5) / n), y: (A.y ?? .835) * MH, d: A.d ?? .6, alt: A.alt || 540, vira: A.vira ? -1 : 1, entra: A.entra || 'junto', t0: A.t0 ?? (ini + T0 * .75 + i * .22), lado: A.lado || ((A.x ?? .5) < W / 2 ? -1 : 1), g: [gesto(s, 1.1, 2.3), gesto(s + 1, .8, 1.9), gesto(s + 2, .9, 2.2)], gc: Array.from({ length: 9 }, (_, z) => gesto(s + 20 + z, .9, 2.4)), fase: r() * TAU, pisca: r() * 2.2 + .5, troca: A.poses.length > 1 ? (A.troca || null) : null });
    }
  }
  for (const a of atores) if (a.poses.length > 1 && !a.troca) { const m = TM.filter(q => (q.plano || 0) === pi); a.troca = m[1] ? Math.max(ini + 1.1, m[1].t0 - .34 + a.i * .12) : ini + (fim - ini) * .45; }
  const limCam = c => { const z = Math.max(1.035, c.z), mx = W / 2 / z, my = AP / 2 / z, f = 16; return { x: lim(c.x, mx + f * .4, W - mx - f * .4), y: lim(c.y, my + f * .4, MH - my - f * .4), z }; };
  // --- enfeites pintados que voam pela cena
  const EFE = Pl.efeitos || [], parts = [];
  { const r = sorteio(semente + 77 + pi * 13), add = (tipo, n, f) => { for (let i = 0; i < n; i++) parts.push({ tipo, i, a: r(), b: r(), c: r(), d: r(), e: r(), ...f }); };
    if (EFE.includes('brilhos') || EFE.includes('gloria')) add('brilho', 20, {}); if (EFE.includes('po')) add('po', 22, {}); if (EFE.includes('estrelas')) add('estrela', 9, {}); if (EFE.includes('borboletas')) add('borboleta', 3, {});
    if (EFE.includes('folhas')) add('folha', 7, {}); if (EFE.includes('vento')) add('folha', 9, { rap: 1 }); if (EFE.includes('petalas')) add('petala', 11, {}); if (EFE.includes('coracoes')) add('coracao', 6, {}); if (EFE.includes('notas')) add('nota', 6, {});
    if (EFE.includes('neve')) add('neve', 24, {}); if (EFE.includes('mana')) add('mana', 26, {}); if (EFE.includes('passaros')) add('passaro', 4, {}); if (EFE.includes('fogo')) add('fagulha', 26, {}); if (EFE.includes('confete')) add('confete', 20, {}); }
  // chuva: traços de pincel numa folha que rola
  let chuva = null; if (EFE.includes('chuva')) { const [c, x] = nova(W, 900), r = sorteio(5); x.lineCap = 'round'; for (let i = 0; i < 90; i++) { const px = r() * W, py = r() * 900, l = 26 + r() * 46; x.strokeStyle = `rgba(214,230,246,${.22 + r() * .34})`; x.lineWidth = 1.2 + r() * 1.9; for (const o of [0, -900, 900]) { x.beginPath(); x.moveTo(px, py + o); x.lineTo(px - l * .2, py + o + l); x.stroke(); } } chuva = c; }
  let raio = null; if (EFE.includes('luz') || EFE.includes('gloria')) { const [c, x] = nova(W / 2, AP / 2), r = sorteio(semente + 3); x.filter = 'blur(7px)'; for (let i = 0; i < 6; i++) { const a = mix(.5, 2.1, (i + r() * .7) / 6), l = 640, ab = .035 + r() * .05, ox = W * .42, oy = -40; const g = x.createLinearGradient(ox, oy, ox + Math.cos(a) * l, oy + Math.sin(a) * l); g.addColorStop(0, 'rgba(255,240,196,.6)'); g.addColorStop(1, 'rgba(255,240,196,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(ox, oy); x.lineTo(ox + Math.cos(a - ab) * l, oy + Math.sin(a - ab) * l); x.lineTo(ox + Math.cos(a + ab) * l, oy + Math.sin(a + ab) * l); x.fill(); } raio = c; }
  // --- um personagem no quadro
  function poe(a, c, t) {
    const tp = Math.floor(t * 12) / 12, jt = a.jt, tr = a.troca && t >= a.troca, b = a.poses[tr ? 1 : 0], k = b.P.k, j2 = tr ? jeito(k) : jt, e0 = a.alt / a.poses[0].sh * (tr && b.P.fator ? b.P.fator : 1), en = energia(tp);
    let X = a.x, Y = a.y, d = a.d, rot = 0, sobe = 0, ach = 1, op = 1, passo = 0, esc = 1, inc = a.g[0](tp) * .5, ent = 1;
    const u = (t - a.t0) / (a.A.dur || 1.05);
    if (a.entra === 'anda') { ent = lim(u); const e = 1 - Math.pow(1 - ent, 1.7); X = mix(a.lado < 0 ? -a.alt * .4 : W + a.alt * .4, a.x, e); if (ent < 1) { const ph = tp * 8.4; passo = Math.sin(ph); sobe = Math.abs(Math.cos(ph)) * a.alt * .022; rot = Math.sin(ph) * .022; inc = -a.lado * 1.1; } else ach = 1 - .045 * Math.exp(-(t - a.t0 - (a.A.dur || 1.05)) * 7) * Math.cos((t - a.t0 - (a.A.dur || 1.05)) * 19); if (u <= 0) return; }
    else if (a.entra === 'pula') { if (u <= 0) return; esc = volta(u * 1.9, 1.9); ach = 1 + Math.sin(lim(u * 1.9) * Math.PI) * .1; }
    else if (a.entra === 'desce') { if (u <= 0) return; const e = sai(u * .75); sobe += (1 - e) * 520; op = lim(u * 3); }
    if (j2 === 'corre') { const ph = tp * 10.5; passo = Math.sin(ph) * 1.3; sobe += Math.abs(Math.cos(ph)) * a.alt * .035; rot += Math.sin(ph) * .02; inc += a.vira * .5; X += (t / DUR - .5) * 150 * a.vira * (a.A.dx ?? 1); }
    else if (j2 === 'anda') { const ph = tp * 7; passo = Math.sin(ph) * .9; sobe += Math.abs(Math.cos(ph)) * a.alt * .012; rot += Math.sin(ph) * .01; X += (t / DUR - .5) * 90 * (a.A.dx ?? 1) * a.vira; }
    else if (j2 === 'pula') { const ph = (tp * 1.45 + a.fase) % 1, h = Math.max(0, Math.sin(ph * Math.PI * 1.35)); sobe += h * a.alt * .075; ach *= ph > .74 ? 1 - Math.sin((ph - .74) / .26 * Math.PI) * .07 : 1 + h * .025; rot += Math.sin(tp * 4.5 + a.fase) * .02; }
    else if (j2 === 'voa') { sobe += a.alt * .06 * Math.sin(t * 2.2 + a.fase); if (!/gabriel|anjo/.test(k)) { X += (t / DUR - .5) * 210 * a.vira * (a.A.dx ?? 1); ach *= 1 + Math.sin(tp * 13) * .09; } rot += Math.sin(t * 1.6) * .03; }
    else if (j2 === 'boia') { rot += Math.sin(t * 1.55 + a.fase) * .05 * agito; sobe += Math.sin(t * 2.05 + a.fase) * 9 * agito; }
    else if (j2 === 'flutua') sobe += 8 + Math.sin(t * 1.9 + a.fase) * 8;
    else if (j2 === 'chora') { ach *= 1 - .008 * (1 + Math.sin(tp * 15)) * (Math.sin(tp * 1.7) > .1 ? 1 : 0); inc *= .5; }
    else if (j2 === 'bravo') { rot += (Math.sin(tp * 23) * .004) * (Math.sin(tp * 2) > 0 ? 1 : 0); ach *= 1 + .02 * Math.abs(Math.sin(tp * 5)); inc *= 1.6; }
    else if (j2 === 'coisa') inc = Math.sin(t * 1.6 + a.fase) * .12;
    else if (j2 === 'bicho') { ach *= 1 + .012 * Math.sin(tp * 4 + a.fase); const z = (tp + a.fase) % 3.1; if (z < .42) { sobe += Math.sin(z / .42 * Math.PI) * a.alt * .05; } }
    // troca de pose: encolhe, estica e assenta
    if (a.troca) { const z = t - a.troca; if (z > -.15 && z < 0) ach *= 1 - .1 * sua((z + .15) / .15); else if (z >= 0 && z < .7) ach *= 1 + .13 * Math.exp(-z * 7.5) * Math.cos(z * 17); }
    const lento = j2 === 'quieto' ? .35 : 1, parado = j2 === 'coisa', chave = tp * 100 + (tr ? 1 : 0), fecha = (() => { const z = (tp + a.pisca) % 3.3; return z < .17 || (z > .34 && z < .42 && a.i % 2 === 0); })();
    if (b.chave !== chave) { b.chave = chave; atua(b, { respira: parado ? 0 : Math.sin(tp * 2.7 + a.fase), inclina: inc * lento, cabeca: b.R.map((_, z) => parado ? 0 : (a.gc[z % 9](tp) * .9 + en * .35 * (z % 2 ? -1 : 1)) * lento), sim: parado ? 0 : en * (j2 === 'quieto' ? .2 : .8), braco: parado ? 0 : (a.g[1](tp) * .8 + (/louvor|louva|adora|chama|danca|festa|abraca|ceu|menina|mae$|menino/.test(k) ? Math.sin(tp * 5.4 + a.fase) * .75 : 0) + en * .25) * lento, passo, achata: ach, traco: Math.floor(tp * 8) % 3, fecha }); }
    const [sx, sy, z] = proj(X, Y, d, c), e = e0 * z * esc, w = b.w * e, h = b.h * e; if (sx < -w || sx > W + w) return;
    if (j2 !== 'boia' && !(j2 === 'voa' && !/gabriel/.test(k)) && !a.A.semSombra) { const f = 1 / (1 + sobe / 130); x.save(); x.translate(sx, sy - 2); x.globalAlpha = (noite ? .5 : .34) * f * op; x.transform(a.vira, 0, (b.P.ladoLuz || 1) * -.55, .2, 0, 0); x.drawImage(b.sombra, -w / 2, -b.base * e, w, h); x.restore(); x.save(); x.globalAlpha = .3 * f * op; x.fillStyle = noite ? '#080a20' : '#30201e'; x.filter = 'none'; const lw = Math.min(b.sw * e * .4, 170); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, noite ? 'rgba(8,10,32,1)' : 'rgba(48,30,30,1)'); g.addColorStop(1, 'rgba(48,30,30,0)'); x.fillStyle = g; x.translate(sx, sy - 3); x.scale(lw, lw * .17); x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore(); }
    if (/^jesus|anjo|serafim|gabriel|miguel/.test(k)) { x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = (.3 + .06 * Math.sin(t * 2.3)) * op * ent; const r = h * .62; x.drawImage(alvo, sx - r, sy - h * .62 - r - sobe * z, r * 2, r * 2); x.restore(); }
    x.save(); x.globalAlpha = op; x.translate(sx, sy - sobe * z); x.rotate(rot); x.scale(a.vira, 1); x.drawImage(b.cv, -w / 2, -b.base * e, w, h); x.restore();
    if (j2 === 'boia' && EFE.includes('ondas')) { // a água passa na frente do casco
      const cw = Math.min(W, w * 1.5), y = sy - 14 * z, id = [Math.max(0, sx - cw / 2) | 0, y | 0]; x.save(); x.beginPath(); x.moveTo(id[0], H); for (let q = id[0]; q <= id[0] + cw; q += 12) x.lineTo(q, y + Math.sin(q * .035 + t * 3.1) * 7 + Math.sin(q * .012 - t * 2) * 6); x.lineTo(id[0] + cw, H); x.clip(); x.globalAlpha = .93; const s = cQ; x.drawImage(s, id[0], y + 10, cw, 130 * z, id[0], y - 8, cw, 130 * z); x.restore();
    }
  }
  function enfeites(c, t, frente) {
    for (const p of parts) {
      const i = p.i, T = t + p.e * 9;
      if (p.tipo === 'brilho' && frente) { const v = (T * (.16 + p.c * .12) + p.a) % 1, X = (p.b * 1.1 - .05) * W + Math.sin(T * .8 + i) * 22, Y = AP * (1.02 - v * .95), a = Math.sin(v * Math.PI) * (.45 + .4 * Math.sin(T * 6 + i)); const s = 10 + p.d * 26; x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = lim(a); x.drawImage(pont, X - s / 2, Y - s / 2, s, s); x.restore(); }
      else if (p.tipo === 'po' && frente) { const X = ((p.a + T * .012 * (p.c - .3)) % 1 + 1) % 1 * W, Y = ((p.b - T * .015) % 1 + 1) % 1 * AP, s = 6 + p.d * 14; x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .28 + .22 * Math.sin(T * 1.7 + i); x.drawImage(pont, X - s / 2, Y - s / 2, s, s); x.restore(); }
      else if (p.tipo === 'estrela' && !frente) { const [X, Y] = proj(p.a * W, p.b * MH * .34 + 20, 0, c), s = 13 + p.c * 20; desenha(x, fx.estrela, X, Y, s * (1 + .22 * Math.sin(T * 3 + i)), Math.sin(T + i) * .2, .55 + .4 * Math.sin(T * 2.4 + i * 2)); }
      else if (p.tipo === 'borboleta' && frente) { const X = W * (.5 + .46 * Math.sin(T * .42 + p.a * 6)), Y = AP * (.5 + .24 * Math.sin(T * .7 + p.b * 6)), f = Math.floor(t * 12) / 12; desenha(x, i % 2 ? fx.borboleta2 : fx.borboleta1, X, Y, 46 + p.c * 22, Math.sin(T * 1.7) * .35, 1, .35 + .65 * Math.abs(Math.sin(f * 11 + i)), 1); }
      else if (p.tipo === 'folha' && frente) { const v = p.rap ? .34 : .13, q = (T * (v + p.c * .1) + p.a) % 1, X = p.rap ? W * (q * 1.4 - .2) : W * p.b + Math.sin(T * 1.2 + i) * 60, Y = p.rap ? AP * (p.b * .85 + .08 * Math.sin(T * 3 + i)) : AP * (q * 1.2 - .1); desenha(x, i % 3 ? fx.folha : fx.folha_seca, X, Y, 24 + p.d * 22, T * (p.rap ? 4 : 1.4) + i, .92, 1, .5 + .5 * Math.abs(Math.sin(T * 2.2 + i))); }
      else if (p.tipo === 'petala' && frente) { const q = (T * (.1 + p.c * .08) + p.a) % 1; desenha(x, fx.petala, W * p.b + Math.sin(T * 1.1 + i) * 70, AP * (q * 1.2 - .1), 17 + p.d * 15, T * 1.3 + i, .9, 1, .45 + .55 * Math.abs(Math.sin(T * 1.9 + i))); }
      else if ((p.tipo === 'coracao' || p.tipo === 'nota') && frente) { const q = (T * (.17 + p.c * .08) + p.a) % 1; desenha(x, fx[p.tipo], W * (.16 + .68 * p.b) + Math.sin(T * 1.6 + i) * 26, AP * (.8 - q * .72), (p.tipo === 'nota' ? 30 : 26) + p.d * 16, Math.sin(T * 1.9 + i) * .28, Math.sin(q * Math.PI) * .95); }
      else if (p.tipo === 'neve' && frente) { const q = (T * (.09 + p.c * .08) + p.a) % 1; desenha(x, fx.floco, W * p.b + Math.sin(T * .9 + i) * 40, AP * (q * 1.15 - .08), 12 + p.d * 20, T * .7 + i, .85); }
      else if (p.tipo === 'mana' && frente) { const q = (T * (.16 + p.c * .1) + p.a) % 1, s = 9 + p.d * 12; x.save(); x.globalAlpha = .95; x.fillStyle = '#fffaf0'; x.strokeStyle = 'rgba(120,96,70,.55)'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(W * p.b + Math.sin(T + i) * 20, AP * (q * 1.1 - .06), s, s * .62, T + i, 0, TAU); x.fill(); x.stroke(); x.restore(); }
      else if (p.tipo === 'passaro' && !frente) { const q = (T * (.055 + p.c * .03) + p.a) % 1, f = Math.floor(t * 12) / 12, [X, Y] = proj(W * (q * 1.4 - .2), MH * (.16 + p.b * .22) + Math.sin(T * 1.8 + i) * 14, .1, c); desenha(x, fx.passaro, X, Y, 34 + p.d * 26, Math.sin(T * 1.5) * .12, 1, 1, .55 + .45 * Math.abs(Math.sin(f * 9 + i))); }
      else if (p.tipo === 'fagulha' && frente) { const q = (T * (.3 + p.c * .25) + p.a) % 1, s = 5 + p.d * 11, X = W * p.b + ruido(T * 1.4, i * 3.3) * 60; x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = (1 - q) * .9; x.drawImage(clarao, X - s, AP * (1 - q * .95) - s, s * 2, s * 2); x.restore(); }
      else if (p.tipo === 'confete' && frente) { const q = (T * (.2 + p.c * .12) + p.a) % 1; desenha(x, i % 2 ? fx.petala : fx.estrela, W * p.b + Math.sin(T * 1.7 + i) * 44, AP * (q * 1.15 - .08), 15 + p.d * 13, T * 3 + i, .95, 1, .4 + .6 * Math.abs(Math.sin(T * 3 + i))); }
    }
    if (frente && chuva) { const o = (t * 1500) % 900; x.globalAlpha = .8; x.drawImage(chuva, 0, o - 900); x.drawImage(chuva, 0, o); x.globalAlpha = 1; }
    if (frente && raio) { x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = .42 + .12 * Math.sin(t * .8); x.translate(W * .84, -60); x.rotate(Math.sin(t * .35) * .05); x.translate(-W * .84, 60); x.drawImage(raio, 0, 0, W, AP); x.restore(); }
    if (frente && EFE.includes('raios')) { for (const q of [DUR * .24, DUR * .62]) { const z = t - q; if (z > 0 && z < .4) { x.fillStyle = `rgba(236,242,255,${(z < .07 || (z > .13 && z < .19)) ? .55 : .3 * (1 - z / .4)})`; x.fillRect(0, 0, W, AP); } } }
  }
  function luzes(c, t) { if (!F.luzes || !F.luzes.length) return; x.save(); x.globalCompositeOperation = 'screen'; F.luzes.forEach((l, i) => { const X = l[0] * W, Y = l[1] * MH, [sx, sy, z] = proj(X, Y, mapa(X, Y, 0), c), k = .5 + .5 * ruido(t * 7 + i * 9, i * 3.7), r = (l[2] * W * 1.5 + 46) * (1 + k * .12) * z; x.globalAlpha = .2 + .2 * k; x.drawImage(clarao, sx - r, sy - r, r * 2, r * 2); }); x.restore(); }
  function pinta(c0, t) { // desenha este plano na tela
    const c = limCam({ x: c0.x * W + Math.sin(t * .9 + 1) * 2.2, y: c0.y * MH + Math.cos(t * .75) * 2.2, z: c0.z * (1 + .0012 * Math.sin(t * 1.3)) }), tremor = EFE.includes('tremor') ? lim(1 - Math.abs((t % 2.6) - .9) / .8) : 0; if (tremor) { c.x += Math.sin(t * 71) * 5 * tremor; c.y += Math.cos(t * 63) * 5 * tremor; }
    cenario(c, t, c0.perto); x.globalAlpha = 1; x.putImageData(idF, 0, 0); if (EFE.includes('ondas')) xQ.drawImage(cT, 0, 0);
    luzes(c, t); enfeites(c, t, false); for (const a of atores.slice().sort((p, q) => p.y - q.y)) poe(a, c, t); enfeites(c, t, true);
  }
  return { pinta, atores };
  }
  const planos = []; for (let i = 0; i < C.planos.length; i++) planos.push(await montaPlano(C.planos[i], i));
  const [cAnt, xAnt] = nova(W, AP), mascara = (e, inverte) => { const d = dRev.data; for (let i = 0; i < campo.length; i++) { const m = lim((e - campo[i]) / .15); d[i * 4 + 3] = 255 * (1 - m); } xRev.putImageData(dRev, 0, 0); xTmp.globalCompositeOperation = 'copy'; xTmp.imageSmoothingQuality = 'medium'; xTmp.drawImage(cRev, 0, 0, W, mh * M); xTmp.globalCompositeOperation = 'source-in'; };
  function quadro(t) {
    const c = camera(t); planos[c.plano].pinta(c, t);
    if (c.i > 0 && c.desde < .55 && (TM[c.i - 1].plano || 0) !== c.plano) { // uma pintura escorre por cima da outra
      if (!quadro.ant || quadro.ant !== c.i) { const g = nova(W, AP); g[1].drawImage(cT, 0, 0); const k = camera(TM[c.i].t0 - .02); planos[k.plano].pinta(k, TM[c.i].t0 - .02); xAnt.drawImage(cT, 0, 0); x.drawImage(g[0], 0, 0); quadro.ant = c.i; }
      mascara(sai(c.desde / .55) * 1.22); xTmp.drawImage(cAnt, 0, 0); x.drawImage(cTmp, 0, 0); xTmp.globalCompositeOperation = 'source-over';
    }
    // entrada: a tinta se espalha pelo papel; depois só a moldura rasgada
    const r = C.semPintar ? 1 : t / .86; if (r < 1) {
      mascara(sai(r) * 1.24); xTmp.drawImage(cPap, 0, 0); x.drawImage(cTmp, 0, 0); xTmp.globalCompositeOperation = 'source-over';
    }
    x.drawImage(cMol, 0, 0); if (C.sobre) C.sobre(x, t);
    if (perg) cartaz(t); else { etiqueta(t); escreve(t); }
    if (C.rodape) rodape(t); if (C.titulo) titulo(t);
  }
  function cartaz(t) { // pergaminho pintado com a lição ou a pergunta
    const q = C.cartaz, u = volta((t - .3) / .55, 1.25); if (u <= 0) return; const w = W * .95, h = q.h || 520, cx = W / 2, cy = q.y || 330; x.save(); x.translate(cx, cy); x.rotate(Math.sin(t * .9) * .006); x.scale(u, u); x.drawImage(perg, -w / 2, -h / 2, w, h); x.fillStyle = q.cor || '#8a3b22'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${q.tam || 54}px ${FTIT}`; x.fillText(q.titulo, 0, -h * .5 + (q.ty || 104)); x.restore(); if (t > .55) { x.save(); escreve(t); x.restore(); } if (q.pe) { const v = volta((t - (q.pt ?? fimFala - 1.2)) / .5, 1.6); if (v > 0) { x.save(); x.translate(cx, H - 104); x.scale(v * (1 + .012 * Math.sin(t * 5)), v * (1 + .012 * Math.sin(t * 5))); if (faixa) x.drawImage(faixa, -W * .47, -74, W * .94, 148); x.fillStyle = TX; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${q.ptam || 46}px ${FTIT}`; x.fillText(q.pe, 0, C.faixaDy ?? 2); x.restore(); } }
  }
  function rodape(t) { const q = C.rodape, u = lim((t - (q.t ?? .8)) / .5); if (u <= 0) return; x.save(); x.globalAlpha = u; x.fillStyle = q.cor || '#6b4a35'; x.textAlign = 'center'; x.textBaseline = 'middle'; let tam = q.tam || 40; x.font = `900 ${tam}px ${FTIT}`; const l = x.measureText(q.texto).width; if (l > W - 90) { tam *= (W - 90) / l; x.font = `900 ${tam}px ${FTIT}`; } const y = q.y || AP + (H - AP) / 2 + (q.sub ? -14 : 4); x.fillText(q.texto, W / 2, y); if (q.sub) { x.font = `700 ${q.subtam || 31}px ${FT}`; x.fillText(q.sub, W / 2, y + 50); } x.restore(); }
  function titulo(t) { const q = C.titulo, z = t - (q.t ?? 1); if (z <= 0) return; const u = volta(z / .5, 1.5), w = W * .98, h = q.h || 190, cy = q.y || 150; x.save(); x.translate(W / 2, cy); x.rotate(-.012 + Math.sin(t * 1.1) * .004); x.scale(u, u); if (faixa) x.drawImage(faixa, -w / 2, -h / 2, w, h); x.restore(); let tam = q.tam || 66; x.font = `900 ${tam}px ${FTIT}`; const l = x.measureText(q.texto).width, mxl = W * .66; if (l > mxl) tam *= mxl / l; letreiro(x, q.texto, W / 2, cy + (q.dy ?? -h * .115), tam, z - .25, { cor: q.cor || '#8a3b22' }); if (q.sub) letreiro(x, q.sub, W / 2, cy + h * .62, 34, z - .7, { cor: '#fff6e2', contorno: '#4a2d1c', peso: 900 }); }
  // --- virada de página
  const [cV, xV] = nova(W, H); function vira(q) {
    xV.drawImage(cT, 0, 0); const e = sua(q), ang = mix(.32, .05, e), px = mix(W * 1.16, -W * .42, e), py = H * .5, nX = Math.cos(ang), nY = -Math.sin(ang); // reta da dobra
    const lado = (x, s, extra = 0) => { x.beginPath(); const dx = -nY, dy = nX, L = 2400, ax = px + nX * extra, ay = py + nY * extra; x.moveTo(ax + dx * L, ay + dy * L); x.lineTo(ax - dx * L, ay - dy * L); x.lineTo(ax - dx * L + nX * L * s, ay - dy * L + nY * L * s); x.lineTo(ax + dx * L + nX * L * s, ay + dy * L + nY * L * s); x.closePath(); };
    x.drawImage(cPap, 0, 0); let g = x.createLinearGradient(px, py, px + nX * 210, py + nY * 210); g.addColorStop(0, 'rgba(60,36,20,.42)'); g.addColorStop(.35, 'rgba(60,36,20,.16)'); g.addColorStop(1, 'rgba(60,36,20,0)'); x.fillStyle = g; x.save(); lado(x, 1); x.clip(); x.fillRect(0, 0, W, H); x.restore();
    x.save(); lado(x, -1); x.clip(); x.drawImage(cV, 0, 0); g = x.createLinearGradient(px, py, px - nX * 300, py - nY * 300); g.addColorStop(0, 'rgba(50,30,18,.32)'); g.addColorStop(1, 'rgba(50,30,18,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
    // o verso da folha, espelhado na dobra
    const larg = 330 * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2); x.save(); lado(x, -1); x.clip(); x.beginPath(); const dx = -nY, dy = nX; x.moveTo(px + dx * 2400, py + dy * 2400); x.lineTo(px - dx * 2400, py - dy * 2400); x.lineTo(px - dx * 2400 - nX * larg, py - dy * 2400 - nY * larg); x.lineTo(px + dx * 2400 - nX * larg, py + dy * 2400 - nY * larg); x.closePath(); x.save(); x.shadowColor = 'rgba(40,24,12,.55)'; x.shadowBlur = 34; x.shadowOffsetX = -8; x.fillStyle = '#efe2c8'; x.fill(); x.restore(); x.clip();
    const k = 2 * (px * nX + py * nY); x.save(); x.transform(1 - 2 * nX * nX, -2 * nX * nY, -2 * nX * nY, 1 - 2 * nY * nY, k * nX, k * nY); x.drawImage(cPap, 0, 0); x.globalAlpha = .13; x.drawImage(cV, 0, 0); x.restore(); g = x.createLinearGradient(px, py, px - nX * larg, py - nY * larg); g.addColorStop(0, 'rgba(80,52,30,.38)'); g.addColorStop(.28, 'rgba(255,250,235,.35)'); g.addColorStop(.7, 'rgba(120,86,54,.12)'); g.addColorStop(1, 'rgba(70,44,26,.34)'); x.fillStyle = g; x.fillRect(-10, -10, W + 20, H + 20); x.restore();
  }
  // --- capa do livro: é o primeiro quadro do vídeo (a imagem que aparece no WhatsApp antes de tocar); depois a página vira
  let CAPA = 0, cCapa = null; if (C.capa) try {
    const q = C.capa, im = q.img ? await foto(q.img) : await createImageBitmap(await (await fetch(q.url, { signal: AbortSignal.timeout(9000) })).blob()), [c, g] = nova(W, H); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H);
    const escreveCapa = (txt, cy, tam, f, cor, grosso) => { g.font = f.replace('$', tam); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.save(); g.shadowColor = 'rgba(40,20,8,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 6; g.strokeStyle = '#4a2814'; g.lineWidth = grosso; g.strokeText(txt, W / 2, cy); g.restore(); g.strokeText(txt, W / 2, cy); g.fillStyle = cor; g.fillText(txt, W / 2, cy); };
    const pal = q.titulo.split(' '), FC = `900 $px ${FTIT}`, larg = (txt, tam) => { g.font = FC.replace('$', tam); return g.measureText(txt).width; }; let L = [q.titulo], tam = 112;
    if (larg(q.titulo, 100) > 600) { let m = 1e9; for (let i = 1; i < pal.length; i++) { const a = pal.slice(0, i).join(' '), b = pal.slice(i).join(' '), w = Math.max(larg(a, 100), larg(b, 100)); if (w < m) { m = w; L = [a, b]; } } } while (tam > 40 && Math.max(...L.map(l => larg(l, tam))) > 612) tam -= 2;
    const y0 = q.y || 196, topo = y0 + 58 + tam * .62; if (faixa) { const w = 500, h = 106; g.save(); g.translate(W / 2, y0); g.rotate(-.012); g.drawImage(faixa, -w / 2, -h / 2, w, h); g.restore(); g.font = `900 40px ${FTIT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#8a3b22'; g.fillText(q.alto, W / 2, y0 - 9); }
    L.forEach((l, i) => escreveCapa(l, topo + i * tam * .98, tam, FC, '#fff4d2', tam * .2)); escreveCapa(q.baixo, topo + (L.length - 1) * tam * .98 + tam * .5 + 44, 38, `700 $px ${FT}`, '#ffffff', 11); cCapa = c; CAPA = q.dur || 1.7;
  } catch (e) { CAPA = 0; }
  const pCapa = Array.from({ length: 16 }, (_, i) => [NT[i * 7] * .5 + .5, NT[i * 11 + 3] * .5 + .5, NT[i * 5 + 9] * .5 + .5]);
  function capa(t) { x.globalAlpha = 1; x.drawImage(cCapa, 0, 0); x.save(); x.globalCompositeOperation = 'screen'; for (const [a, b, c] of pCapa) { const s = 14 + c * 30; x.globalAlpha = lim(.45 + .45 * Math.sin(t * (3 + c * 3) + a * 9)); x.drawImage(pont, 30 + a * (W - 60) + Math.sin(t + b * 6) * 12 - s / 2, 60 + b * (H - 200) - t * 34 - s / 2, s, s); } x.restore(); }
  const pagina = t => { quadro(Math.min(t, tVira + .3)); if (VIRA && t > tVira) vira(lim((t - tVira) / VIRA)); };
  const quadroEm = t => { if (t >= CAPA - 1e-6) return pagina(t - CAPA); capa(t); if (t > CAPA - .62) vira(lim((t - CAPA + .62) / .62)); };
  if (C.capa && !CAPA) C.semPintar = true; // sem capa: começa já pintado, para a miniatura não sair em branco
  const info = { dur: +(DUR + CAPA).toFixed(4), capa: CAPA, vozes: vozes.map(v => [v.t0 + CAPA, v.t1 + CAPA]), preparo: Math.round(performance.now() - t00) };
  if (C.soQuadros) return { info, W, H, canvas: cT, quadroEm, n: Math.round((DUR + CAPA) * FPS) };
  // --- grava
  const N = Math.round((DUR + CAPA) * FPS), pedacos = [], tam = [], chaves = []; let desc = null, erro = null; const enc = new VideoEncoder({ output: (k, m) => { if (m && m.decoderConfig && m.decoderConfig.description && !desc) desc = new Uint8Array(m.decoderConfig.description.slice ? m.decoderConfig.description.slice(0) : m.decoderConfig.description); const u = new Uint8Array(k.byteLength); k.copyTo(u); if (k.type === 'key') chaves.push(tam.length); tam.push(u.length); pedacos.push(u); }, error: e => { erro = e; } });
  const cfg = { width: W, height: H, bitrate: C.bitrate || 1100000, framerate: FPS, latencyMode: 'quality', contentHint: 'detail', avc: { format: 'avc' }, ...(C.enc || {}) }; let codec = null; for (const k of ['avc1.640020', 'avc1.4d0020', 'avc1.420020']) { try { if ((await VideoEncoder.isConfigSupported({ ...cfg, codec: k })).supported) { codec = k; break; } } catch (e) { } } if (!codec) throw new Error('Este navegador não grava H.264'); enc.configure({ ...cfg, codec });
  // cor no padrão de TV/celular (evita imagem lavada em alguns aparelhos)
  const YU = new Uint8Array(W * H * 1.5), yuv = () => { const s = new Uint32Array(x.getImageData(0, 0, W, H).data.buffer); let o = 0, u = W * H, v = u + u / 4; for (let y = 0; y < H; y += 2) { for (let k = 0; k < W; k += 2) { const i = y * W + k, A = s[i], B = s[i + 1], D = s[i + W], E = s[i + W + 1]; const r1 = A & 255, g1 = A >>> 8 & 255, b1 = A >>> 16 & 255, r2 = B & 255, g2 = B >>> 8 & 255, b2 = B >>> 16 & 255, r3 = D & 255, g3 = D >>> 8 & 255, b3 = D >>> 16 & 255, r4 = E & 255, g4 = E >>> 8 & 255, b4 = E >>> 16 & 255; YU[i] = (11966 * r1 + 40254 * g1 + 4064 * b1 + 1081344) >> 16; YU[i + 1] = (11966 * r2 + 40254 * g2 + 4064 * b2 + 1081344) >> 16; YU[i + W] = (11966 * r3 + 40254 * g3 + 4064 * b3 + 1081344) >> 16; YU[i + W + 1] = (11966 * r4 + 40254 * g4 + 4064 * b4 + 1081344) >> 16; const r = r1 + r2 + r3 + r4, g = g1 + g2 + g3 + g4, b = b1 + b2 + b3 + b4; YU[u++] = (-6596 * r - 22188 * g + 28784 * b + 33685504) >> 18; YU[v++] = (28784 * r - 26145 * g - 2639 * b + 33685504) >> 18; } } return YU; };
  // quadro inteiro no começo de cada tomada (o resto só guarda o que mudou). contentHint 'detail' deixa o traço bem mais limpo
  const CH = new Set(C.chaves || TM.map(q => Math.ceil((q.t0 + CAPA) * FPS - 1e-6)).filter(i => i < N - 12)); CH.add(0);
  let tq = 0; for (let i = 0; i < N; i++) { const a = performance.now(); quadroEm(i / FPS); tq += performance.now() - a; const f = new VideoFrame(yuv(), { format: 'I420', codedWidth: W, codedHeight: H, timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS), colorSpace: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false } }); enc.encode(f, { keyFrame: CH.has(i) }); f.close(); while (enc.encodeQueueSize > 3) await new Promise(r => setTimeout(r, 1)); if (erro) throw erro; if (i % 24 === 0) await new Promise(r => setTimeout(r)); }
  await enc.flush(); enc.close(); if (erro) throw erro;
  const tot = tam.reduce((a, b) => a + b, 0), J = new Uint8Array(tot); let o = 0; for (const p of pedacos) { J.set(p, o); o += p.length; } const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  return { ok: true, info: { ...info, codec, quadros: N, por_quadro: +(tq / N).toFixed(1), total: Math.round(performance.now() - t00), kb: Math.round(tot / 1024), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0 }, avcC: b64(desc), tam, chaves, dados: b64(J) };
}
