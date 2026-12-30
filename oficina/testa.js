// uso: node testa.js folha saida.jpg "nome,nome,..."            (catálogo de peças)
//      node testa.js poses saida.jpg personagem                 (um boneco em todas as posições)
//      node testa.js fundos saida.jpg "nome,nome"               (cenários)
//      node testa.js cena saida.jpg roteiro.json n               (n quadros da cena em grade)
//      node testa.js quadro saida.png roteiro.json 1.2,3.4       (quadros inteiros)
const { chromium } = require('playwright'), fs = require('fs'), P = __dirname;
const [, , modo, saida, arg, extra] = process.argv;
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1400, height: 1000 } }); pg.on('console', m => console.log('>', m.text())); pg.on('pageerror', e => console.log('ERRO', e.stack.slice(0, 700)));
  const f64 = p => fs.readFileSync(P + '/letras/baloo-2-latin-' + p + '-normal.woff2').toString('base64');
  await pg.setContent(`<style>@font-face{font-family:"Baloo 2";font-weight:800;src:url(data:font/woff2;base64,${f64(800)})}@font-face{font-family:"Baloo 2";font-weight:700;src:url(data:font/woff2;base64,${f64(700)})}body{margin:0;background:#EAD9B8}</style><canvas id=c></canvas>`);
  await pg.evaluate(async () => { await document.fonts.load('800 40px "Baloo 2"'); await document.fonts.load('700 40px "Baloo 2"'); });
  for (const f of ['motor', 'gente', 'bichos', 'coisas', 'extras', 'fundos']) await pg.addScriptTag({ content: fs.readFileSync(`${P}/desenho/${f}.js`, 'utf8').replace('const Papel =', 'window.Papel =') });
  const op = { arg, extra, roteiro: ['cena', 'quadro'].includes(modo) ? JSON.parse(fs.readFileSync(arg, 'utf8')) : null };
  const r = await pg.evaluate(async ([modo, op]) => {
    const { GENTE, GRUPO, COISA, FUNDO, POSE, fazGente, fazCoisa, fazGrupo, receita, nova, prepara, W, H } = Papel, C = document.getElementById('c'), x0 = (w, h) => { C.width = w; C.height = h; const x = C.getContext('2d'); x.fillStyle = '#EFE0C0'; x.fillRect(0, 0, w, h); return x; };
    if (modo === 'folha') {
      let L = op.arg ? op.arg.split(',') : Object.keys(COISA); if (op.arg === 'gente') L = Object.keys(GENTE); if (op.arg === 'grupos') L = Object.keys(GRUPO); if (op.arg === 'bichos') L = Object.keys(COISA).filter(k => COISA[k].bicho); if (op.arg === 'coisas') L = Object.keys(COISA).filter(k => !COISA[k].bicho); if (op.extra) { const [a, z] = op.extra.split('-').map(Number); L = L.slice(a, z); }
      const G = L.length && GRUPO[L[0]], cw = G ? 340 : 150, ch = G ? 240 : 190, n = G ? 4 : 10, lin = Math.ceil(L.length / n), x = x0(cw * n, ch * lin); x.textAlign = 'center';
      L.forEach((nome, i) => { const cx = (i % n) * cw + cw / 2, cy = Math.floor(i / n) * ch, D = COISA[nome]; let bo, k, base; if (GENTE[nome]) { k = nome === 'golias' ? .5 : .8; bo = fazGente(nome, receita(GENTE[nome]), k * 1.2); base = cy + ch - 22; } else if (GRUPO[nome]) { k = .95; bo = fazGrupo(nome, nome, k * 1.2); base = cy + ch - 26; } else if (D) { const w = D.cx[2] - D.cx[0], h = D.cx[3] - D.cx[1]; k = Math.min(132 / w, 158 / h); bo = fazCoisa(nome, k * 1.2); base = cy + 6 - D.cx[1] * k; } else { x.fillText('?' + nome, cx, cy + 60); return; }
        x.save(); x.translate(D ? cx - (D.cx[0] + D.cx[2]) / 2 * k : cx, base); x.scale(k, k); bo.desenha(x, { T: 3.3 + i * .37, pose: 'parado', pa: 'parado', up: 9, anda: 0, fase: 0, itens: {}, olha: 0, ex: '' }); x.restore(); x.fillStyle = '#5B4030'; x.font = '700 13px "Baloo 2"'; x.fillText(nome, cx, cy + ch - 4); });
    } else if (modo === 'poses') {
      const L = Object.keys(POSE), cw = 170, ch = 200, n = 9, x = x0(cw * n, ch * Math.ceil(L.length / n)); x.textAlign = 'center'; const e = .72, itens = {}; for (const i of Object.keys(COISA)) if (COISA[i].pega) { const c = fazCoisa(i, e * 1.2); itens[i] = (g, s) => { const p = COISA[i].pega; g.save(); g.scale(p[2], p[2]); g.translate(-p[0], -p[1]); c.desenha(g, { ...s, anda: 0, up: 9 }); g.restore(); }; }
      const bo = fazGente('t', receita(GENTE[op.arg]), e * 1.2); L.forEach((p, i) => { const cx = (i % n) * cw + cw / 2, cy = Math.floor(i / n) * ch; x.save(); x.translate(cx, cy + ch - 24); x.scale(e, e); bo.desenha(x, { T: 2.1 + (+op.extra || 0), pose: p, pa: 'parado', up: 9, anda: 0, fase: 0, itens, olha: 0, ex: '', dir: 1 }); x.restore(); x.fillStyle = '#5B4030'; x.font = '700 13px "Baloo 2"'; x.fillText(p, cx, cy + ch - 5); });
    } else if (modo === 'fundos') {
      const L = op.arg ? op.arg.split(',') : Object.keys(FUNDO), n = 6, k = .32, x = x0(W * k * n + 4 * n, (H * k + 20) * Math.ceil(L.length / n)); x.textAlign = 'center'; for (const [i, nome] of L.entries()) { const c = Papel.montaCena({ roteiro: '[=jesus@50] a', fundo: nome, ref: nome }, null), [k2, y] = nova(W, H); if (!FUNDO[nome]) throw Error(nome); c.quadro(y, 1.2); x.drawImage(k2, (i % n) * (W * k + 4), Math.floor(i / n) * (H * k + 20), W * k, H * k); x.fillStyle = '#5B4030'; x.font = '700 15px "Baloo 2"'; x.fillText(nome, (i % n) * (W * k + 4) + W * k / 2, Math.floor(i / n) * (H * k + 20) + H * k + 15); }
    } else if (modo === 'cena' || modo === 'quadro') {
      const Pp = await prepara(op.roteiro), n = +op.extra || 12; let ts = modo === 'cena' ? Array.from({ length: n }, (_, i) => (i + .5) / n * Pp.DUR) : op.extra.split(',').map(Number); const col = modo === 'cena' ? Math.min(6, n) : ts.length, k = modo === 'cena' ? .36 : 1, x = x0(W * k * col, H * k * Math.ceil(ts.length / col)); const t0 = performance.now(); ts.forEach((t, i) => { if (t < 0) t += Pp.DUR; Pp.quadro(t); x.drawImage(Pp.canvas, (i % col) * W * k, Math.floor(i / col) * H * k, W * k, H * k); if (modo === 'cena') { x.fillStyle = '#fff'; x.font = '700 14px sans-serif'; x.fillText(t.toFixed(1), (i % col) * W * k + 6, Math.floor(i / col) * H * k + 16); } });
      console.log('dura', Pp.DUR.toFixed(2), 'preparo', Pp.preparo, 'ms; quadro', ((performance.now() - t0) / ts.length).toFixed(1), 'ms', Pp.cena.erros ? 'ERROS: ' + Pp.cena.erros.join(' | ') : '');
    }
    return 'ok';
  }, [modo, op]);
  const d = await pg.evaluate(j => document.getElementById('c').toDataURL(j ? 'image/jpeg' : 'image/png', .9), saida.endsWith('jpg')); fs.writeFileSync(saida, Buffer.from(d.split(',')[1], 'base64')); await b.close();
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
