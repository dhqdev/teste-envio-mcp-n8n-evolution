// 🏁 CONFERIR TUDO: roda no fim. Se algum vídeo não ficou pronto ou não chegou, para aqui com o motivo (e, no automático, o aviso vai para você)
const P = $('📅 Qual é a semana?').all().map(i => i.json), A = $('⚙️ Ajustes').first().json, linhas = $input.all().map(i => i.json);
const sai = (no, saida = 0) => { try { return $(no).all(saida).map(i => i.json); } catch (e) { return []; } }, curto = t => String(t || 'sem detalhes').replace(/\s*\[line \d+[^\]]*\]\s*$/, '').slice(0, 250);
const novas = sai('📒 Anotar no histórico').map(l => l.id), nome = { cronologica: 'ordem cronológica', alfabetica: 'ordem alfabética' }, erros = [];
const R = P.map(p => {
  const L = linhas.filter(l => l.plano === p.plano && Number(l.semana) === p.semana && l.sabado === p.sabado && (!p.testando || novas.includes(l.id))).sort((a, b) => b.id - a.id);
  const manda = String((p.testando ? A.testar_whatsapp : A['grupo_' + p.plano]) || '').trim(), l = L.find(x => x.enviado_em) || L[0];
  if (l && (l.enviado_em || !manda)) return { plano: p.plano, semana: p.semana, titulo: l.titulo, enviado_em: l.enviado_em || 'não era para mandar', grupo_aberto_em: l.aberto_em || '', grupo_fecha_em: l.fechar_em || '', video: l.link || 'não foi para o Drive' };
  let motivo;
  if (l) motivo = 'o vídeo ficou pronto, mas não foi mandado: ' + curto(l.erro_envio || 'não consegui pegar o arquivo no Drive');
  else {
    const problema = sai('🎞️ Montar o roteiro').find(c => c.tipo === 'problema' && c.plano === p.plano), cenas = sai('🎨 Animar cada cena', 1).filter(c => c.plano === p.plano), trilha = sai('🎼 Fazer a trilha', 1).find(c => c.plano === p.plano);
    motivo = 'o vídeo não ficou pronto: ' + (problema ? problema.erro : cenas.length > 2 ? `${cenas.length} de ${cenas[0].total} cenas falharam (${curto(cenas[0].error)})` : trilha ? curto(trilha.error) : 'veja a execução no n8n');
  }
  erros.push(`${nome[p.plano]}: ${motivo}`);
});
if (erros.length) throw new Error(`Semana ${P[0].semana} · ${erros.join(' · ')}`);
return R.map(json => ({ json }));
