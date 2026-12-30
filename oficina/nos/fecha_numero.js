// 📱 ESCOLHER QUEM FECHA: o primeiro número da fila que estiver conectado
const c = $('📥 Recebe uma cena').first().json, r = $input.first().json || {}, chave = v => String(v ?? '').trim().normalize('NFC').toLowerCase();
const lista = (Array.isArray(r.data) ? r.data : [r.data]).filter(Boolean).map(x => x.instance || x), fila = String(c.conexoes || '').split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
const noAr = n => lista.some(i => chave(i.name || i.instanceName) === chave(n) && (i.connectionStatus || i.status || i.state) === 'open');
return [{ json: { ...c, conexao: fila.find(noAr) || fila[0] || '' } }];
