// 📱 ESCOLHER O NÚMERO: segue a ordem da lista numeros_whatsapp. O primeiro é o principal e os outros são reserva.
// Número fora do ar é pulado. Número que falhou na tentativa anterior deste sábado vai para o fim da fila.
const p = $('📥 Recebe uma cena').first(), r = $input.first().json || {}, chave = v => String(v ?? '').trim().normalize('NFC').toLowerCase();
const lista = (Array.isArray(r.data) ? r.data : [r.data]).filter(Boolean).map(x => x.instance || x);
const nomes = [...new Set(String(p.json.instancias).split(/[,;\n]+/).map(s => s.trim()).filter(Boolean))];
if (!nomes.length) throw new Error('Preencha numeros_whatsapp em ⚙️ Ajustes');
const numeros = nomes.map(n => { const x = lista.find(i => chave(i.name || i.instanceName) === chave(n)); return { nome: x ? (x.name || x.instanceName) : n, numero: x ? String(x.ownerJid || x.owner || '').split('@')[0].split(':')[0] : '', estado: r.success !== true ? 'sem resposta' : x ? String(x.connectionStatus || x.status || x.state || '') : 'não encontrado' }; });
const falharam = (p.json.falharam || []).map(chave), noAr = numeros.filter(n => n.estado === 'open'), livre = noAr.find(n => !falharam.includes(chave(n.nome))) || noAr[0];
if (!livre) throw new Error('Nenhum número de WhatsApp conectado: ' + numeros.map(n => `${n.nome} (${n.estado})`).join(', '));
// outro: por onde olhar o grupo mais uma vez antes de mandar (o último que falhou, ou o próximo da lista). conexoes: a fila para fechar o grupo à noite
const { instancias, ...resto } = p.json, demais = numeros.filter(n => n !== livre), outro = demais.find(n => chave(n.nome) === falharam[falharam.length - 1]) || demais.find(n => n.estado === 'open') || livre;
return [{ json: { ...resto, instancia: livre.nome, numero: livre.numero, outro: outro.nome, conexoes: [livre, ...demais].map(n => n.nome).join(', ') }, binary: { data: p.binary.data } }];
