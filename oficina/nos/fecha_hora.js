// 🔒 JÁ ESTÁ NA HORA DE FECHAR? Só fecha o grupo que este fluxo abriu, na hora marcada em fechar_as
const TZ = 'America/Sao_Paulo', agora = DateTime.now().setZone(TZ), lida = t => DateTime.fromFormat(t, 'dd/MM/yyyy HH:mm', { zone: TZ }), saida = [];
const abertos = $input.all().map(i => i.json).filter(l => l && l.aberto_em && !l.fechado_em && l.fechar_em && l.grupo);
for (const l of abertos) {
  // se o mesmo grupo foi aberto mais de uma vez, vale a última hora marcada
  const fim = Math.max(...abertos.filter(x => x.grupo === l.grupo).map(x => lida(x.fechar_em).toMillis())), atraso = Math.floor((agora.toMillis() - fim) / 60000);
  if (atraso >= 0 && atraso < 2880) saida.push({ json: { tipo: 'fechar', linha: l.id, plano: l.plano, grupo: l.grupo, conexao: l.conexao, atraso_min: atraso } });
}
return saida;
