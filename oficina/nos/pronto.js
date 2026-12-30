// 📬 PRONTO E NÃO ENVIADO? Acha o vídeo deste sábado que já foi feito mas ainda não chegou no grupo
// (por exemplo, se o WhatsApp estava fora do ar). Ele é baixado do Drive, sem fazer tudo de novo.
const feitos = $('📒 Ler o que já foi feito').all().map(i => i.json), saida = [];
for (const { json: p } of $('📅 Qual é a semana?').all()) {
  const L = feitos.filter(f => f.sabado === p.sabado && f.plano === p.plano && Number(f.semana) === p.semana);
  if (p.testando || L.some(f => f.enviado_em)) continue;
  const f = L.filter(x => x.link).sort((a, b) => b.id - a.id)[0], id = f && (String(f.link).match(/\/d\/([\w-]+)/) || [])[1];
  if (id) saida.push({ json: { linha: f.id, plano: f.plano, semana: Number(f.semana), titulo: f.titulo, arquivo_id: id } });
}
return saida;
