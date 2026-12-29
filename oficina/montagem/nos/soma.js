// 🧮 SOMAR OS TEMPOS: descobre em que segundo cada voz e cada som entram (1 item por vídeo)
const VIRA = 0.62, planos = {};
for (const i of $input.all()) if (i.json && i.json.dur && i.binary && i.binary.parte) (planos[i.json.plano] ??= []).push(i);
const saida = [];
for (const plano in planos) {
  const L = planos[plano].sort((a, b) => a.json.ordem - b.json.ordem), p = L[0].json, binary = {}, vozes = [], toques = [], lugar = [], refs = []; let T = 0;
  if (L.length < p.total - 2) throw new Error(`Só ${L.length} de ${p.total} cenas ficaram prontas no plano ${plano}`);
  L.forEach((i, n) => {
    const c = i.json, s = JSON.parse(c.sons || '{}'), k = String(n).padStart(2, '0');
    binary['parte_' + k] = i.binary.parte; binary['voz_' + k] = i.binary.voz; refs.push(c.ref);
    (c.vozes || []).slice(0, 1).forEach(v => vozes.push({ t: +(T + v[0]).toFixed(3), arq: 'voz_' + k }));
    (s.lugar || []).forEach(q => lugar.push({ ...q, t0: +T.toFixed(3), t1: +(T + c.dur).toFixed(3) }));
    (s.toques || []).forEach(({ f, t, ...q }) => toques.push({ ...q, t: +(T + (c.capa || 0) + (f != null ? f * c.dur : t || 0)).toFixed(3) }));
    if (c.capa) toques.push({ k: 'folha', v: 0.55, t: +(T + c.capa - VIRA - 0.05).toFixed(3) }); // a capa do livro vira
    if (n < L.length - 1) toques.push({ k: 'folha', v: 0.55, t: +(T + c.dur - VIRA - 0.05).toFixed(3) }); // som da página virando
    T += c.dur;
  });
  saida.push({ json: { tipo: 'trilha', plano, semana: p.semana, titulo: p.titulo, comecou: p.comecou, dur: +T.toFixed(3), cenas: refs.join('; '), faltaram: p.total - L.length, sem_pintura: p.sem_pintura, som: p.som, musica: p.musica, vozes, toques, lugar,
    memoria_mb: Math.max(...L.map(i => i.json.memoria_mb || 0)), segundos_filmando: +L.reduce((a, i) => a + (i.json.segundos || 0), 0).toFixed(1) }, binary });
}
return saida;
