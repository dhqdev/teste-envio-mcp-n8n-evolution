// 🗺️ faz o mapa das 52 semanas: uma tira de miniaturas por semana e as páginas com tudo o que é falado
// node mapa.js            (tudo)        node mapa.js texto   (só as páginas, sem refazer as miniaturas)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { semanas, lista, cenas, P } = require('./monta.js');
const M = path.join(P, '../mapa/'), D = path.join(P, '../dados/'); fs.mkdirSync(M + 'semanas', { recursive: true });
const falado = t => t.replace(/\[[^\]]*\]/g, ' ').replace(/[*{}]/g, '').replace(/\s+/g, ' ').replace(/ ([,.!?;:])/g, '$1').trim();
const arq = s => `${s.plano}-${String(s.semana).padStart(2, '0')}.webp`, NOME = { cronologica: 'Cronológico', alfabetica: 'Alfabético' }, dois = n => String(n).padStart(2, '0');
const dias = n => n === 1 ? [1, 8] : [9 + 7 * (n - 2), Math.min(180, 15 + 7 * (n - 2))], sabado = n => { const d = new Date(Date.UTC(2027, 0, 9 + 7 * (n - 1))); return `${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; };

function paginas() {
  for (const plano of ['cronologica', 'alfabetica']) {
    const leituras = JSON.parse(fs.readFileSync(D + (plano === 'cronologica' ? 'plano-cronologico.json' : 'plano-alfabetico.json'), 'utf8')), W = semanas.filter(s => s.plano === plano);
    const t = [`# Plano ${NOME[plano]}: as 26 semanas`, '', 'Cada tira mostra a abertura, as histórias na ordem em que aparecem e a pergunta final. Clique em **O que é falado** para ler o texto completo.', '', '| Semana | Sábado | Título | Dias |', '|---|---|---|---|'];
    for (const s of W) { const [a, b] = dias(s.semana); t.push(`| [${s.semana}](#semana-${s.semana}) | ${sabado(s.semana)} | ${s.titulo} | ${a} a ${b} |`); }
    for (const s of W) {
      const [a, b] = dias(s.semana), L = leituras.filter(x => x.dia >= a && x.dia <= b);
      t.push('', `## Semana ${s.semana}`, '', `**${s.titulo}** · sábado, ${sabado(s.semana)}`, '', `Leituras dos dias ${a} a ${b}: ${L.map(x => x.leitura).join(' · ')}`, '', `![Cenas da semana ${s.semana}](semanas/${arq(s)})`, '', '<details><summary>O que é falado</summary>', '');
      for (const c of lista(s)) t.push(`- **${c.ref === 'ABERTURA' ? 'Abertura' : c.ref === 'PERGUNTA' ? 'Pergunta' : /^FINAL/.test(c.ref) ? 'Final' : c.etiqueta}**: ${falado(c.roteiro)}`);
      t.push('', '</details>');
    }
    fs.writeFileSync(M + plano + '.md', t.join('\n') + '\n');
  }
}

(async () => {
  paginas(); if (process.argv[2] === 'texto') return;
  const b = await chromium.launch(), fila = semanas.map(s => ({ s, L: [{ ...s.abertura, roteiro: s.gancho }, ...lista(s).slice(1, -1)] })), f64 = p => fs.readFileSync(P + '/letras/baloo-2-latin-' + p + '-normal.woff2').toString('base64'); let i = 0;
  await Promise.all(Array.from({ length: +(process.env.N || 4) }, async () => {
    const pg = await b.newPage(); pg.on('pageerror', e => console.log('ERRO', e.message));
    await pg.setContent(`<style>@font-face{font-family:"Baloo 2";font-weight:800;src:url(data:font/woff2;base64,${f64(800)})}</style>`); await pg.evaluate(() => document.fonts.load('800 40px "Baloo 2"')); for (const f of ['motor', 'gente', 'bichos', 'coisas', 'extras', 'fundos']) await pg.addScriptTag({ content: fs.readFileSync(`${P}/desenho/${f}.js`, 'utf8').replace('const Papel =', 'window.Papel =') });
    while (i < fila.length) {
      const { s, L } = fila[i++];
      const d = await pg.evaluate(async L => {
        const k = .32, w = Math.round(720 * k), h = Math.round(1100 * k), G = 8, col = Math.ceil(L.length / 2), C = document.createElement('canvas'); C.width = col * (w + G) + G; C.height = 2 * (h + G) + G; const x = C.getContext('2d'); x.fillStyle = '#FBF6EC'; x.fillRect(0, 0, C.width, C.height); x.imageSmoothingQuality = 'high'; const erros = [];
        for (const [n, c] of L.entries()) {
          const Q = await Papel.prepara(c), viradas = Q.cena.toques.filter(t => /^folha/.test(t.k)).map(t => t.t), t0 = document.createElement('canvas'); t0.width = 180; t0.height = 275; const y = t0.getContext('2d'); let melhor = [0, Q.DUR * .6]; if (Q.cena.erros) erros.push(c.ref + ': ' + Q.cena.erros.join(', '));
          for (let q = n ? .3 : .1; q < .97; q += .065) { const t = q * Q.DUR; if (!n && t > Math.min(99, ...viradas)) break; /* na abertura, só a 1ª página, que tem o título */ if (viradas.some(v => t > v - .15 && t < v + .9)) continue; Q.quadro(t); y.drawImage(Q.canvas, 0, 110, 720, 1100, 0, 0, 180, 275); const peso = t0.toDataURL('image/jpeg', .5).length; if (peso > melhor[0]) melhor = [peso, t]; } // o quadro com mais coisas acontecendo
          Q.quadro(melhor[1]); x.drawImage(Q.canvas, 0, 110, 720, 1100, G + (n % col) * (w + G), G + Math.floor(n / col) * (h + G), w, h);
        }
        return { img: C.toDataURL('image/webp', .8), erros };
      }, L);
      if (d.erros.length) console.log(s.plano, s.semana, 'ERROS', d.erros.join(' | ')); fs.writeFileSync(M + 'semanas/' + arq(s), Buffer.from(d.img.split(',')[1], 'base64')); console.log(arq(s), Math.round(d.img.length * .75 / 1024) + ' KB');
    }
  })); await b.close();
})().catch(e => { console.error('FALHOU', e.stack); process.exit(1); });
