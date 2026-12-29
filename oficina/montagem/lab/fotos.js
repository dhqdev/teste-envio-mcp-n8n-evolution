// node lab/fotos.js [refs…] : tira uma "foto" de cada cena pronta (para conferir tudo e para o mapa das 52 semanas)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const W = path.resolve(__dirname, '..'), P = W + '/prontos/', O = __dirname + '/fotos/'; fs.mkdirSync(O, { recursive: true });
  const { css, motor, ...base } = JSON.parse(fs.readFileSync(P + 'base.json')), tab = JSON.parse(fs.readFileSync(W + '/tabelas.json')), s1 = tab.semanas[0], so = process.argv.slice(2);
  const troca = v => typeof v === 'string' && v.length < 300 ? v.replace(/\{(\w+)\}/g, (m, k) => s1[k] ?? m) : v, mt = f => fs.existsSync(f) ? fs.statSync(f).mtimeMs : 0;
  const L = tab.cenas.filter(c => fs.existsSync(P + c.arquivo) && (so.length ? so.includes(c.ref) : mt(O + c.arquivo.replace('.json', '.jpg')) < Math.max(mt(P + c.arquivo), mt(P + 'base.json'))));
  if (!L.length) return console.log('nada novo');
  const b = await chromium.launch({ args: ['--disable-gpu'] }), html = `<!DOCTYPE html><meta charset=utf-8><style>${css}</style><body><script>${motor}</script></body>`; let n = 0; const fim = Date.now() + 42000;
  const faz = async () => { for (;;) { const c = L.shift(); if (!c || Date.now() > fim) return; const p = await b.newPage(); try {
    await p.route('https://video.local/**', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })); await p.goto('https://video.local/');
    const C = JSON.parse(fs.readFileSync(P + c.arquivo)); C.etiqueta = troca(C.etiqueta); for (const k of ['titulo', 'cartaz', 'rodape']) if (C[k]) for (const q in C[k]) C[k][q] = troca(C[k][q]);
    Object.assign(C, { base, falas: [{ texto: troca(c.fala) }], soQuadros: true });
    const u = await p.evaluate(async C => { await Promise.all(['700 40px "Baloo 2"', '900 40px "Londrina Solid"'].map(f => document.fonts.load(f, 'aA'))); const m = await Motor(C), k = document.createElement('canvas'); k.width = 432; k.height = 768; const g = k.getContext('2d'), o = []; for (const f of [.34, .82]) { m.quadroEm(m.info.dur * f - .4); m.quadroEm(m.info.dur * f); g.drawImage(m.canvas, 0, 0, 432, 768); o.push(k.toDataURL('image/jpeg', .86)); } return o; }, C);
    u.forEach((v, i) => fs.writeFileSync(O + c.arquivo.replace('.json', ['.jpg', '_b.jpg'][i]), Buffer.from(v.split(',')[1], 'base64'))); n++; } catch (e) { console.log('ERRO', c.ref, e.message.slice(0, 200)); } await p.close(); } };
  await Promise.all([faz(), faz()]); await b.close(); console.log('fotos', n, 'faltam', L.length);
})();
