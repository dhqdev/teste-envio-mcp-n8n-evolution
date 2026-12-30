// 📱 ESCOLHER O NÚMERO: usa o primeiro da lista numeros_whatsapp que estiver conectado (os outros são reserva)
const p = $('📥 Recebe uma cena').first(), r = $input.first().json || {}, chave = v => String(v ?? '').trim().normalize('NFC').toLowerCase();
const lista = (Array.isArray(r.data) ? r.data : [r.data]).filter(Boolean).map(x => x.instance || x);
const nomes = [...new Set(String(p.json.instancias).split(/[,;\n]+/).map(s => s.trim()).filter(Boolean))];
if (!nomes.length) throw new Error('Preencha numeros_whatsapp em ⚙️ Ajustes');
const numeros = nomes.map(n => { const x = lista.find(i => chave(i.name || i.instanceName) === chave(n)); return { nome: x ? (x.name || x.instanceName) : n, estado: r.success !== true ? 'sem resposta' : x ? String(x.connectionStatus || x.status || x.state || '') : 'não encontrado' }; });
const livre = numeros.find(n => n.estado === 'open');
if (!livre) throw new Error('Nenhum número de WhatsApp conectado: ' + numeros.map(n => `${n.nome} (${n.estado})`).join(', '));
const { plano, semana, titulo, destino, legenda, delay_ms } = p.json;
return [{ json: { instancia: livre.nome, plano, semana, titulo, destino, legenda, delay_ms }, binary: { data: p.binary.data } }];
