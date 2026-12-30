// 🧩 MONTAR A PÁGINA: junta o roteiro da cena + o motor do desenho + a voz numa página que o Browserless vai "filmar"
const c = $('📥 Recebe uma cena').first().json;
const ler = async n => await this.helpers.getBinaryDataBuffer(0, n);
const { css, motor } = JSON.parse((await ler('papel')).toString('utf8'));
const voz = await ler('voz');
if (voz.length < 2000) throw new Error('A voz veio vazia');
const cena = { ...c.cena, anterior: c.anterior, audio: voz.toString('base64'), bitrate: c.qualidade * 1000 };
const seguro = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/[\u0100-\uffff]/g, x => '\\u' + x.charCodeAt(0).toString(16).padStart(4, '0'));
const pagina = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body><script>${motor}</script><script>
(async () => { let r; try {
  await Promise.all(['700 40px "Baloo 2"', '800 40px "Baloo 2"'].map(f => document.fonts.load(f, 'aÃ')));
  r = await Papel.Motor(${seguro(cena)});
} catch (e) { r = { ok: false, erro: String(e && e.stack || e).slice(0, 900) }; }
document.body.innerHTML = ''; const p = document.createElement('pre'); p.id = 'resultado'; p.textContent = JSON.stringify(r); document.body.appendChild(p); })();
</script></body></html>`;
return [{ json: { pagina_kb: Math.round(pagina.length / 1024), browserless_body: {
  url: 'https://video-da-semana.local/',
  requestInterceptors: [{ pattern: '^https://video-da-semana\\.local/', response: { status: 200, contentType: 'text/html; charset=utf-8', body: pagina } }],
  gotoOptions: { waitUntil: ['load'], timeout: 20000 }, waitForSelector: { selector: '#resultado', timeout: 100000 }, bestAttempt: true,
} }, binary: { voz: $input.first().binary.voz } }];
