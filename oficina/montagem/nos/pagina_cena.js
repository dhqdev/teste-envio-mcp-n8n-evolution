// 🧩 MONTAR A PÁGINA: junta pintura + papel + letras + voz numa página que o Browserless vai "filmar"
const c = $('📥 Recebe uma cena').first().json;
const ler = async n => await this.helpers.getBinaryDataBuffer(0, n);
const cena = JSON.parse((await ler('pintura')).toString('utf8'));
const { css, motor, ...base } = JSON.parse((await ler('papel')).toString('utf8'));
const voz = await ler('voz');
if (voz.length < 2000) throw new Error('A voz veio vazia');
const troca = v => typeof v === 'string' && v.length < 300 ? v.replace(/\{(\w+)\}/g, (m, k) => c.troca[k] ?? m) : v;
cena.etiqueta = troca(cena.etiqueta);
for (const k of ['titulo', 'cartaz', 'rodape']) if (cena[k]) for (const q in cena[k]) cena[k][q] = troca(cena[k][q]);
Object.assign(cena, { base, falas: [{ texto: c.fala, audio: voz.toString('base64') }], bitrate: c.qualidade * 1000, semVirada: c.ultima });
// só a 1ª cena tem capa: ela vira a miniatura do vídeo no WhatsApp
if (c.capa) cena.capa = { url: c.capa, titulo: c.troca.titulo, alto: `Resumo da semana ${c.troca.semana}`, baixo: c.troca.lido };
const seguro = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/[\u0100-\uffff]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0'));
const pagina = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><script>${motor}</script><script>
(async () => { let r; try {
  await Promise.all(['700 40px "Baloo 2"', '900 40px "Londrina Solid"'].map(f => document.fonts.load(f, 'aA')));
  r = await Motor(${seguro(cena)});
} catch (e) { r = { ok: false, erro: String(e && e.stack || e).slice(0, 900) }; }
document.body.innerHTML = ''; const p = document.createElement('pre'); p.id = 'resultado'; p.textContent = JSON.stringify(r); document.body.appendChild(p); })();
</script></body></html>`;
return [{ json: { pagina_kb: Math.round(pagina.length / 1024), browserless_body: {
  url: 'https://video-da-semana.local/',
  requestInterceptors: [{ pattern: '^https://video-da-semana\\.local/', response: { status: 200, contentType: 'text/html; charset=utf-8', body: pagina } }],
  gotoOptions: { waitUntil: ['load'], timeout: 20000 }, waitForSelector: { selector: '#resultado', timeout: 100000 }, bestAttempt: true,
} }, binary: { voz: $input.first().binary.voz } }];
