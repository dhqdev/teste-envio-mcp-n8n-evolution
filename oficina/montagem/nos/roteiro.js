// 🎞️ MONTAR O ROTEIRO: transforma a semana numa lista de cenas (1 item = 1 cena)
const A = $('⚙️ Ajustes').first().json;
const semanas = $('📚 Ler as semanas').all().map(i => i.json);
const cenas = Object.fromEntries($('🖼️ Ler as cenas').all().map(i => [i.json.ref, i.json]));
// como a voz deve ler "1 Coríntios", "2 Samuel"...
const falado = t => t.replace(/\b([12]) (Samuel|Reis|Crônicas)/g, (_, n, l) => ['', 'Primeiro ', 'Segundo '][n] + l)
  .replace(/\b([123]) (Coríntios|Tessalonicenses|Timóteo|Pedro|João)/g, (_, n, l) => ['', 'Primeira ', 'Segunda ', 'Terceira '][n] + l);
const feitos = $('📒 Ler o que já foi feito').all().map(i => i.json), saida = [];
for (const { json: p } of $('📅 Qual é a semana?').all()) {
  if (!p.testando && feitos.some(f => f.plano === p.plano && Number(f.semana) === p.semana && f.link)) continue; // já foi feito hoje mais cedo
  const s = semanas.find(x => x.plano === p.plano && Number(x.semana) === p.semana);
  if (!s) throw new Error(`Não achei a semana ${p.semana} do plano ${p.plano} em dados/video-semanas.json`);
  const troca = t => String(t || '').replace(/\{(\w+)\}/g, (_, k) => s[k] ?? '');
  const refs = ['ABERTURA', 'LIVRO', ...String(s.cenas).split(';').map(x => x.trim()).filter(Boolean), 'LICAO', 'PERGUNTA', 'FINAL'];
  const boas = refs.filter(r => cenas[r] && cenas[r].pronta !== false), semPintura = refs.filter(r => !boas.includes(r));
  if (boas.length < 8) throw new Error(`Faltam pinturas na semana ${p.semana} (${p.plano}): ` + semPintura.join(', '));
  boas.forEach((ref, i) => saida.push({ json: {
    tipo: 'cena', plano: p.plano, semana: p.semana, titulo: s.titulo, comecou: p.comecou, ordem: i, total: boas.length, ultima: i === boas.length - 1, sem_pintura: semPintura,
    ref, fala: troca(cenas[ref].fala), fala_voz: falado(troca(cenas[ref].fala)), sons: cenas[ref].sons || '{}', troca: { titulo: s.titulo, semana: s.semana, de: s.de, ate: s.ate, lido: s.lido || `${s.de} até ${s.ate}` }, capa: i ? '' : `${A.biblioteca}/video/capas/${p.plano}_${String(p.semana).padStart(2, '0')}.webp`,
    pintura: `${A.biblioteca}/video/cenas/${cenas[ref].arquivo}`, papel: `${A.biblioteca}/video/material/base.json`, som: `${A.biblioteca}/video/material/som.json`, musica: `${A.biblioteca}/video/musicas/musica_${s.musica || 'jardim'}.mp3`,
    tts_url: A.tts_url, voz: A.voz, velocidade: Number(A.velocidade_voz) || 1, qualidade: Number(A.qualidade_kbps) || 700,
  } }));
}
return saida;
