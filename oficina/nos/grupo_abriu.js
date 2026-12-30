// ✅ CONFERIR SE ABRIU: se o grupo não abriu, o vídeo não vai agora (ele diz que o grupo está aberto)
const r = $input.first().json || {}, e = r.error || {}, g = $('🚦 O que fazer?').first();
if (r.success !== true) throw new Error(`Não consegui abrir o grupo "${g.json.grupo_nome}": ` + String((typeof e === 'string' ? e : e.message) || 'sem resposta').slice(0, 200));
return [{ json: g.json, binary: g.binary }];
