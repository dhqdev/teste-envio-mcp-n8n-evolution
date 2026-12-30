// ✅ CONFERIR O ENVIO: a Evolution só confirma com success = true e o código da mensagem
const g = $('🚦 O que fazer?').isExecuted ? $('🚦 O que fazer?').first().json : null, p = g || $('📱 Escolher o número').first().json, agora = $now.setZone('America/Sao_Paulo').toFormat('dd/MM/yyyy HH:mm');
const base = { linha: p.linha, plano: p.plano, semana: p.semana, titulo: p.titulo, enviado_por: p.instancia, para: g ? g.grupo_nome : p.destino.replace(/^(\d{4})\d+(\d{4})$/, '$1•••••$2') };
if (g && g.acao === 'pronto') return [{ json: { ...base, enviado: true, ja_estava: true, enviado_em: g.ja_hora, mensagem_id: g.ja_id, erro: '' } }];
const it = $input.first() || {}, r = it.json || {}, id = (r.data && r.data.key && r.data.key.id) || '', ok = r.success === true && !!id;
const motivo = () => { let e = it.error || r.error || {}; e = e.error || e; return String((typeof e === 'string' ? e : e.details || e.description || e.message) || 'sem resposta da Evolution').slice(0, 300); };
return [{ json: { ...base, enviado: ok, ja_estava: false, enviado_em: ok ? agora : '', mensagem_id: id, erro: ok ? '' : motivo() } }];
