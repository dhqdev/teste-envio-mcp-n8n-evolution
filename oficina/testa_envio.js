// Confere os códigos do envio de teste sem mandar nada: node testa_envio.js
const fs = require('fs'), assert = require('assert'), { roda, bin } = require('./simula.js'), it = a => a.map(json => ({ json }));
const semanas = JSON.parse(fs.readFileSync(__dirname + '/../dados/video-semanas.json', 'utf8')), arquivo = Buffer.alloc(3e6, 7);
const base = (numero, teste = true) => ({ '⚙️ Ajustes': it([{ testar_whatsapp: numero, numeros_whatsapp: 'num_a, num_b; num_c' }]), '▶️ Testar agora': teste ? it([{}]) : null, '📚 Ler as semanas': it(semanas) });
const video = (plano, semana) => ({ json: { plano, semana, titulo: semanas.find(s => s.plano === plano && s.semana === semana).titulo }, binary: { data: bin(arquivo) } });
(async () => {
  const dois = [video('cronologica', 11), video('alfabetica', 11)];
  assert.equal((await roda('mensagem', base('11 99999-9999', false), dois)).length, 0, 'no sábado não manda');
  assert.equal((await roda('mensagem', base(''), dois)).length, 0, 'sem número não manda');
  const grupo = '120363' + '0'.repeat(12); // código de grupo inventado, só para provar que ele é recusado
  for (const ruim of [grupo + '@g.us', grupo, '123', '4499999999999999']) await assert.rejects(roda('mensagem', base(ruim), dois), /número de uma pessoa/, ruim);
  const M = await roda('mensagem', base('(11) 99999-9999'), dois); assert.equal(M.length, 2); assert.equal(M[0].json.destino, '5511999999999');
  const conexoes = (...e) => it([{ success: true, data: e.map(([name, connectionStatus]) => ({ name, connectionStatus })) }]), E = { '📥 Recebe uma cena': [M[0]] };
  assert.equal((await roda('envio_numero', E, conexoes(['num_b', 'open'], ['NUM_A', 'open'])))[0].json.instancia, 'NUM_A', 'o principal vem primeiro');
  assert.equal((await roda('envio_numero', E, conexoes(['num_a', 'close'], ['num_b', 'open'])))[0].json.instancia, 'num_b', 'usa o reserva se o principal caiu');
  await assert.rejects(roda('envio_numero', E, conexoes(['num_a', 'close'], ['num_b', 'connecting'])), /Nenhum número/);
  await assert.rejects(roda('envio_numero', E, it([{ success: false }])), /sem resposta/);
  E['📱 Escolher o número'] = await roda('envio_numero', E, conexoes(['num_a', 'open']));
  const aberto = await roda('envio_abre', E, E['📱 Escolher o número']); assert.equal(Buffer.from(aberto[0].json.media_b64, 'base64').length, arquivo.length);
  const bom = await roda('envio_confere', E, it([{ success: true, data: { key: { id: 'ABC' } } }])), mau = await roda('envio_confere', E, it([{ success: false, error: { message: 'Erro ao enviar vídeo', details: 'timeout' } }]));
  assert.equal(bom[0].json.enviado, true); assert.equal(mau[0].json.erro, 'timeout'); await assert.rejects(roda('envio_resultado', E, mau), /não aceitou/);
  // o que volta de outro fluxo traz um campo a mais (metadata), e o n8n recusa se ele for devolvido
  const volta = bom.map(i => ({ ...i, pairedItem: { item: 0 }, metadata: { subExecution: { executionId: '1' } } })), fim = await roda('envio_resultado', E, volta);
  assert.equal(fim.length, 1); for (const i of [...M, ...aberto, ...bom, ...fim]) assert.deepEqual(Object.keys(i).filter(k => !['json', 'binary', 'pairedItem'].includes(k)), [], 'campo que o n8n não aceita');
  let maior = 0;
  for (const s of semanas) { const t = (await roda('mensagem', base('11999999999'), [video(s.plano, s.semana)]))[0].json.legenda; maior = Math.max(maior, t.length); assert(!/[[\]{}]|pensa comigo.*pensa comigo/i.test(t) && /\*[^*\n]+\*\n\n💬/.test(t), `legenda estranha: ${s.plano} ${s.semana}\n${t}`); }
  console.log(`tudo certo: ${semanas.length} legendas conferidas, a maior tem ${maior} letras`);
})().catch(e => { console.error('FALHOU', e.message); process.exit(1); });
