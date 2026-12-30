// 📮 RESULTADO DO ENVIO: junta o que voltou de cada vídeo com a linha dele no histórico (certo ou com o motivo da falha)
const M = $('✉️ Preparar a mensagem').all().map(i => i.json);
return $input.all().map((i, k) => {
  const par = Array.isArray(i.pairedItem) ? i.pairedItem[0] : i.pairedItem, m = M[par && par.item !== undefined ? par.item : k] || {}, r = i.json || {}, ok = r.enviado === true;
  return { json: { linha: m.linha, plano: m.plano, semana: m.semana, titulo: m.titulo, para: r.para || '', grupo: /@g\.us$/.test(m.destino) ? m.destino : '', enviado_por: r.enviado_por || '', ja_estava: r.ja_estava === true,
    enviado_em: ok ? r.enviado_em : '', mensagem_id: ok ? r.mensagem_id : '', erro_envio: ok ? '' : String(r.erro || r.error || 'sem resposta').replace(/\s*\[line \d+[^\]]*\]\s*$/, '').slice(0, 300) } };
});
