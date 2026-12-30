// ✅ CONFERIR SE FECHOU: lê o grupo de novo para ter certeza de que só os administradores falam
const c = $('📥 Recebe uma cena').first().json, a = $('🔒 Fechar o grupo').first().json || {}, r = $input.first().json || {}, g = (Array.isArray(r.data) ? r.data[0] : r.data) || {}, e = a.error || r.error || {};
if (g.announce !== true) throw new Error('o WhatsApp não confirmou: ' + String((typeof e === 'string' ? e : e.message) || 'o grupo continua aberto').slice(0, 200));
return [{ json: { linha: c.linha, plano: c.plano, grupo_nome: g.subject, fechado_em: $now.setZone('America/Sao_Paulo').toFormat('dd/MM/yyyy HH:mm') } }];
