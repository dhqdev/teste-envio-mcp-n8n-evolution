// ✉️ PREPARAR A MENSAGEM: quem recebe, o que vai escrito e até que horas o grupo fica aberto.
// No sábado, cada vídeo vai para o grupo do seu plano. No ▶️ Testar agora, vai só para o número de testar_whatsapp (uma pessoa, nunca um grupo), pela conexão de testar_pela_conexao.
const A = $('⚙️ Ajustes').first().json, { testando, sabado } = $('📅 Qual é a semana?').first().json, limpo = v => String(v ?? '').trim();
const grupos = { cronologica: limpo(A.grupo_cronologica), alfabetica: limpo(A.grupo_alfabetica) }; let pessoa = '';
if (testando) {
  const texto = limpo(A.testar_whatsapp); if (!texto) return [];
  pessoa = texto.replace(/\D/g, ''); if (pessoa.length === 10 || pessoa.length === 11) pessoa = '55' + pessoa;
  if (/@g\.us/i.test(texto) || !/^55\d{10,11}$/.test(pessoa)) throw new Error('Em ⚙️ Ajustes, testar_whatsapp precisa ser o número de uma pessoa, com DDD (exemplo: 11999999999)');
} else {
  for (const p in grupos) if (grupos[p] && !/^\d{10,}(-\d+)?@g\.us$/.test(grupos[p])) throw new Error(`Em ⚙️ Ajustes, grupo_${p} precisa ser o código do grupo, que termina em @g.us`);
  if (grupos.cronologica && grupos.cronologica === grupos.alfabetica) throw new Error('Em ⚙️ Ajustes, os dois planos estão com o mesmo grupo');
}
// a hora de fechar. Se faltar menos de 1 hora (vídeo que saiu tarde), o grupo fica aberto por mais 3 (acertando na meia hora, que é quando o 🌙 confere)
const agora = $now.setZone('America/Sao_Paulo'), hm = limpo(A.fechar_as).match(/^([01]?\d|2[0-3])(?:[:h]([0-5]\d)?)?$/); let fim = null;
if (limpo(A.fechar_as) && !hm) throw new Error('Em ⚙️ Ajustes, escreva fechar_as assim: 20:00');
if (hm) { fim = agora.set({ hour: +hm[1], minute: +(hm[2] || 0), second: 0, millisecond: 0 }); if (fim.diff(agora, 'minutes').minutes < 60) { fim = agora.plus({ hours: 3 }).startOf('minute'); fim = fim.plus({ minutes: (30 - fim.minute % 30) % 30 }); } }
const lida = t => DateTime.fromFormat(t, 'dd/MM/yyyy HH:mm', { zone: 'America/Sao_Paulo' }), escrita = f => f.hour === 0 && !f.minute ? 'a meia-noite' : (f.hour < 2 ? 'a ' : 'as ') + f.toFormat(f.minute ? "H'h'mm" : "H'h'");
const nomes = t => String(t || '').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
const semanas = $('📚 Ler as semanas').all().map(i => i.json), novas = $('📒 Anotar no histórico').isExecuted ? $('📒 Anotar no histórico').all().map(i => i.json) : [];
const antes = testando ? [] : $('📒 Ler o que já foi feito').all().map(i => i.json).filter(f => f.sabado === sabado); // tentativas anteriores deste mesmo sábado
const falado = t => t.replace(/\[[^\]]*\]/g, ' ').replace(/[*{}]/g, '').replace(/\s+/g, ' ').replace(/ ([,.!?;:])/g, '$1').trim();
return $input.all().filter(i => i.binary && i.binary.data && (testando || grupos[i.json.plano])).map(i => {
  const v = i.json, s = semanas.find(x => x.plano === v.plano && Number(x.semana) === Number(v.semana)), a = antes.filter(f => f.plano === v.plano), aberta = a.find(f => f.aberto_em && !f.fechado_em);
  // se este fluxo já tinha aberto o grupo hoje, continua valendo a hora marcada naquela vez
  const fecha = aberta && (!aberta.fechar_em || lida(aberta.fechar_em).diff(agora, 'minutes').minutes >= 60) ? (aberta.fechar_em ? lida(aberta.fechar_em) : null) : fim;
  // a pergunta do vídeo por escrito, com a última frase em negrito
  const frases = falado(s.pergunta.roteiro).replace(/^.*?pensa comigo[:,.]?\s*/i, '').split(/(?<=[.!?])\s+/), ultima = frases.pop();
  const legenda = [
    `🎬 *Resumo da semana ${v.semana}*\n${v.titulo}`,
    `🤔 *Pensa comigo:* ${[...frases, `*${ultima}*`].join(' ')}`,
    '💬 *Hoje o grupo está aberto!* Assista ao vídeo e conte pra gente.',
    ...(testando ? [`🧪 _Teste · grupo da ordem ${v.plano === 'cronologica' ? 'cronológica' : 'alfabética'}_`] : []),
  ].join('\n\n');
  return { json: { tipo: 'envio', linha: v.linha || (novas.find(l => l.plano === v.plano) || {}).id || 0, plano: v.plano, semana: v.semana, titulo: v.titulo, destino: testando ? pessoa : grupos[v.plano], instancias: (testando && limpo(A.testar_pela_conexao)) || limpo(A.numeros_whatsapp), legenda,
    falharam: [...new Set(a.filter(f => !f.enviado_em && f.erro_envio).flatMap(f => nomes(f.enviado_por)))], // números que já tentaram neste sábado e não conseguiram
    abrir: !testando && /^s/i.test(limpo(A.abrir_grupos)), ate: fecha ? escrita(fecha) : '', fechar_em: fecha ? fecha.toFormat('dd/MM/yyyy HH:mm') : '', ja_aberto: !!aberta, ja_fecha: aberta ? aberta.fechar_em || '' : '', ja_tentou: a.length > 0, delay_ms: 6000 + Math.floor(Math.random() * 4000) }, binary: { data: i.binary.data } };
});
