// ✅ CONFERIR SE FECHOU: lê o grupo de novo para ter certeza de que só os administradores falam
const c = $('📱 Escolher quem fecha').first().json, i = $input.first() || {}, r = i.json || {}, g = (Array.isArray(r.data) ? r.data[0] : r.data) || {};
const motivo = i => { let e = (i && (i.error || (i.json || {}).error)) || ''; e = e.error || e; const t = typeof e === 'string' ? e : [e.details, e.description, e.message].filter(Boolean).join(' · '); return /not-authorized|forbidden/i.test(t) ? 'esse número não é administrador do grupo' : t.slice(0, 250); }; // o que a Evolution respondeu
if (g.announce !== true) throw new Error((motivo($('🔒 Fechar o grupo').first()) || motivo(i) || 'o WhatsApp não confirmou') + ` · número: ${c.conexao}`);
return [{ json: { linha: c.linha, plano: c.plano, grupo_nome: g.subject, fechado_em: $now.setZone('America/Sao_Paulo').toFormat('dd/MM/yyyy HH:mm') } }];
