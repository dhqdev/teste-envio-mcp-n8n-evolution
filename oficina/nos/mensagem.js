// ✉️ PREPARAR A MENSAGEM: só vale no ▶️ Testar agora, e só para o número de testar_whatsapp (uma pessoa, nunca um grupo).
// No sábado não manda nada: os grupos ainda não estão ligados a este fluxo.
const A = $('⚙️ Ajustes').first().json, texto = String(A.testar_whatsapp || '').trim();
if (!$('▶️ Testar agora').isExecuted || !texto) return [];
let numero = texto.replace(/\D/g, '');
if (numero.length === 10 || numero.length === 11) numero = '55' + numero;
if (/@g\.us/i.test(texto) || !/^55\d{10,11}$/.test(numero)) throw new Error('Em ⚙️ Ajustes, testar_whatsapp precisa ser o número de uma pessoa, com DDD (exemplo: 11999999999)');
const semanas = $('📚 Ler as semanas').all().map(i => i.json);
const falado = t => t.replace(/\[[^\]]*\]/g, ' ').replace(/[*{}]/g, '').replace(/\s+/g, ' ').replace(/ ([,.!?;:])/g, '$1').trim();
return $input.all().map(i => {
  const v = i.json, s = semanas.find(x => x.plano === v.plano && Number(x.semana) === Number(v.semana));
  // a pergunta do vídeo por escrito, com a última frase em negrito
  const frases = falado(s.pergunta.roteiro).replace(/^.*?pensa comigo[:,.]?\s*/i, '').split(/(?<=[.!?])\s+/), fim = frases.pop();
  const legenda = [
    `🎬 *Resumo da semana ${v.semana}*\n${v.titulo}`,
    `🤔 *Pensa comigo:* ${[...frases, `*${fim}*`].join(' ')}`,
    '💬 *Hoje o grupo está aberto!* Assista ao vídeo e conte pra gente.',
    `🧪 _Teste · grupo da ordem ${v.plano === 'cronologica' ? 'cronológica' : 'alfabética'}_`,
  ].join('\n\n');
  return { json: { tipo: 'envio', plano: v.plano, semana: v.semana, titulo: v.titulo, destino: numero, instancias: String(A.numeros_whatsapp || ''), legenda, delay_ms: 6000 + Math.floor(Math.random() * 4000) }, binary: { data: i.binary.data } };
});
