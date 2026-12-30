// 🎞️ MONTAR O ROTEIRO: transforma a semana numa lista de cenas (1 item = 1 cena)
const A = $('⚙️ Ajustes').first().json;
const semanas = $('📚 Ler as semanas').all().map(i => i.json);
const cenas = Object.fromEntries($('🖼️ Ler as cenas').all().map(i => [i.json.ref, i.json]));
// só o que é falado: tira as deixas entre [colchetes] e os *asteriscos* das palavras em destaque
const falado = t => t.replace(/\[[^\]]*\]/g, ' ').replace(/[*{}]/g, '').replace(/\s+/g, ' ').replace(/ ([,.!?;:])/g, '$1').trim();
const feitos = $('📒 Ler o que já foi feito').all().map(i => i.json), saida = [];
for (const { json: p } of $('📅 Qual é a semana?').all()) {
  // o vídeo deste sábado já está pronto: não faz de novo (se faltou mandar, quem manda é o 📬)
  if (!p.testando && feitos.some(f => f.sabado === p.sabado && f.plano === p.plano && Number(f.semana) === p.semana && (f.link || f.enviado_em))) continue;
  const s = semanas.find(x => x.plano === p.plano && Number(x.semana) === p.semana) || { cenas: '' };
  const refs = String(s.cenas).split(';').map(x => x.trim()).filter(Boolean), faltam = refs.filter(r => !cenas[r]);
  const lista = [s.abertura, ...refs.map(r => cenas[r]).filter(Boolean), s.pergunta, cenas[s.final]].filter(c => c && c.roteiro);
  // problema num plano não atrapalha o outro: o 🏁 mostra o motivo no fim
  if (lista.length < 6) { saida.push({ json: { tipo: 'problema', plano: p.plano, semana: p.semana, erro: s.titulo ? 'faltam cenas nos roteiros: ' + faltam.join(', ') : 'não achei esta semana em dados/video-semanas.json' } }); continue; }
  lista.forEach((c, i) => saida.push({ json: {
    tipo: 'cena', plano: p.plano, semana: p.semana, titulo: s.titulo, comecou: p.comecou, ordem: i, total: lista.length, faltam,
    ref: c.ref, fala: falado(c.roteiro), cena: { ref: c.ref, fundo: c.fundo, etiqueta: c.etiqueta, roteiro: c.roteiro, primeira: i === 0, ultima: i === lista.length - 1 },
    anterior: i ? { ref: lista[i - 1].ref, fundo: lista[i - 1].fundo, etiqueta: lista[i - 1].etiqueta, roteiro: lista[i - 1].roteiro, primeira: i === 1 } : null,
    papel: `${A.biblioteca}/video/motor.json`, som: `${A.biblioteca}/video/som.json`, musica: `${A.biblioteca}/video/musicas/musica_${s.musica || 'ukulele'}.mp3`,
    tts_url: A.tts_url, voz: A.voz, velocidade: Number(A.velocidade_voz) || 1, qualidade: Number(A.qualidade_kbps) || 900,
  } }));
}
return saida;
