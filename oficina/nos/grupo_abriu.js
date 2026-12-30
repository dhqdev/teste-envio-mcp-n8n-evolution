// ✅ CONFERIR SE ABRIU: se o grupo não abriu, o vídeo não vai agora (ele diz que o grupo está aberto)
const i = $input.first() || {}, g = $('🚦 O que fazer?').first();
const motivo = i => { let e = (i && (i.error || (i.json || {}).error)) || ''; e = e.error || e; const t = typeof e === 'string' ? e : [e.details, e.description, e.message].filter(Boolean).join(' · '); return /not-authorized|forbidden/i.test(t) ? 'esse número não é administrador do grupo' : t.slice(0, 250); }; // o que a Evolution respondeu
if ((i.json || {}).success !== true) throw new Error(`Não consegui abrir o grupo "${g.json.grupo_nome}": ` + (motivo(i) || 'sem resposta da Evolution') + ` (pelo número ${g.json.instancia})`);
return [{ json: g.json, binary: g.binary }];
