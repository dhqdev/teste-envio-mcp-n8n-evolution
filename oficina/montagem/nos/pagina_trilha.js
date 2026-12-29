// 🎼 MONTAR A TRILHA: voz + música + sons do lugar, mixados numa página do Browserless
const c = $('📥 Recebe uma cena').first().json;
const ler = async n => await this.helpers.getBinaryDataBuffer(0, n);
const P = JSON.parse((await ler('som')).toString('utf8')), sons = {};
for (const q of [...c.toques, ...c.lugar]) if (P.sons[q.k]) sons[q.k] = P.sons[q.k];
const vozes = []; for (const v of c.vozes) vozes.push({ t: v.t, audio: (await ler(v.arq)).toString('base64') });
const T = { dur: c.dur, vozes, toques: c.toques.filter(q => sons[q.k]), lugar: c.lugar.filter(q => sons[q.k]), sons, musica: (await ler('musica')).toString('base64'), volMusica: 0.42 };
const pagina = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>${P.bib1}</script><script>${P.bib2}</script><script>${P.trilha}</script><script>
(async () => { let r; try { r = await Trilha(${JSON.stringify(T)}); } catch (e) { r = { ok: false, erro: String(e && e.stack || e).slice(0, 900) }; }
document.body.innerHTML = ''; const p = document.createElement('pre'); p.id = 'resultado'; p.textContent = JSON.stringify(r); document.body.appendChild(p); })();
</script></body></html>`;
return [{ json: { pagina_kb: Math.round(pagina.length / 1024), browserless_body: {
  url: 'https://video-da-semana.local/',
  requestInterceptors: [{ pattern: '^https://video-da-semana\\.local/', response: { status: 200, contentType: 'text/html; charset=utf-8', body: pagina } }],
  gotoOptions: { waitUntil: ['load'], timeout: 20000 }, waitForSelector: { selector: '#resultado', timeout: 100000 }, bestAttempt: true,
} } }];
