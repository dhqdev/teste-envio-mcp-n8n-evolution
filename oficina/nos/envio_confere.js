// ✅ CONFERIR O ENVIO: a Evolution só confirma com success = true e o código da mensagem
const p = $('📱 Escolher o número').first().json, it = $input.first() || {}, r = it.json || {}, id = (r.data && r.data.key && r.data.key.id) || '', ok = r.success === true && !!id;
const motivo = () => { let e = it.error || r.error || {}; e = e.error || e; return String((typeof e === 'string' ? e : e.details || e.description || e.message) || 'sem resposta da Evolution').slice(0, 300); };
return [{ json: { plano: p.plano, semana: p.semana, titulo: p.titulo, enviado: ok, enviado_por: p.instancia, para: p.destino.replace(/^(\d{4})\d+(\d{4})$/, '$1•••••$2'), hora: $now.setZone('America/Sao_Paulo').toFormat('HH:mm:ss'), mensagem_id: id, erro: ok ? '' : motivo() } }];
