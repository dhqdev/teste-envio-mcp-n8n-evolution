// 🧮 SOMAR OS TEMPOS: descobre em que segundo cada voz e cada som entram (1 item por vídeo)
const planos = {}, saida = [], d3 = n => +n.toFixed(3);
for (const i of $input.all()) if (i.json && i.json.dur && i.binary && i.binary.parte) (planos[i.json.plano] ??= []).push(i);
for (const plano in planos) {
  const L = planos[plano].sort((a, b) => a.json.ordem - b.json.ordem), p = L[0].json, binary = {}, vozes = [], toques = [], lugar = [], refs = []; let T = 0;
  if (L.length < p.total - 2) continue; // faltou cena demais: este vídeo não sai pela metade (o outro plano segue, e o 🏁 mostra o motivo)
  L.forEach((i, n) => {
    const c = i.json, k = String(n).padStart(2, '0');
    binary['parte_' + k] = i.binary.parte; binary['voz_' + k] = i.binary.voz; refs.push(c.ref);
    vozes.push({ t: d3(T + c.vozes[0][0]), arq: 'voz_' + k });
    for (const q of c.toques || []) toques.push({ ...q, t: d3(T + q.t) });
    for (const q of c.lugar || []) lugar.push({ ...q, t0: d3(T + q.t0), t1: d3(T + q.t1) });
    T += c.dur;
  });
  const pedidas = $('🎞️ Montar o roteiro').all().map(i => i.json).filter(c => c.tipo === 'cena' && c.plano === plano), perdidas = pedidas.filter(c => !refs.includes(c.ref)).map(c => 'não filmou: ' + c.ref);
  const avisos = [...(p.faltam || []).map(r => 'sem cena: ' + r), ...perdidas, ...L.flatMap(i => (i.json.avisos || []).map(a => `${i.json.ref}: ${a}`))].join('; ');
  saida.push({ json: { tipo: 'trilha', plano, semana: p.semana, titulo: p.titulo, comecou: p.comecou, dur: d3(T), cenas: refs.join('; '), faltaram: p.total - L.length, avisos, som: p.som, musica: p.musica, vozes, toques, lugar,
    memoria_mb: Math.max(...L.map(i => i.json.memoria_mb || 0)), segundos_filmando: +L.reduce((a, i) => a + (i.json.segundos || 0), 0).toFixed(1) }, binary });
}
return saida;
