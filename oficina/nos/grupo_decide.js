// 🚦 O QUE FAZER? Confere o grupo antes de mandar qualquer coisa: é o grupo certo? está fechado? o vídeo já está lá?
const p = $('📱 Escolher o número').first().json, txt = v => String(v ?? ''), i = $('👥 Ver o grupo').first() || {}, r = i.json || {}, m = $('🔎 Já chegou no grupo?').first().json || {}, m2 = $input.first().json || {}, por = ` (pelo número ${p.instancia})`;
const g = (Array.isArray(r.data) ? r.data[0] : r.data) || {};
const motivo = i => { let e = (i && (i.error || (i.json || {}).error)) || ''; e = e.error || e; const t = typeof e === 'string' ? e : [e.details, e.description, e.message].filter(Boolean).join(' · '); return /not-authorized|forbidden/i.test(t) ? 'esse número não é administrador do grupo' : t.slice(0, 250); }; // o que a Evolution respondeu
if (r.success !== true || !g.subject) throw new Error('Não consegui ler o grupo no WhatsApp: ' + (motivo(i) || 'sem resposta da Evolution') + por);
// proteção: o código de um grupo não pode ir parar no lugar do outro
const nome = txt(g.subject).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), cron = /cronolog/.test(nome), alfa = /alfabet/.test(nome);
if (p.plano === 'cronologica' ? alfa && !cron : cron && !alfa) throw new Error(`O grupo "${g.subject}" parece ser do outro plano. Confira grupo_cronologica e grupo_alfabetica em ⚙️ Ajustes`);
const so = v => txt(v).split('@')[0].split(':')[0].replace(/^55(\d\d)9(\d{8})$/, '55$1$2'), eu = (g.participants || []).find(x => [x.phoneNumber, x.id, x.jid, x.pn].some(v => v && so(v) === so(p.numero)));
const fechado = g.announce === true;
if (fechado && eu && !eu.admin) throw new Error(`No grupo "${g.subject}" só os administradores falam, e o número que manda o vídeo não é administrador${por}`);
// o vídeo desta semana já chegou hoje? (a Evolution às vezes diz que falhou, mas a mensagem foi)
// olha por dois números, porque o vídeo pode ter saído pelo outro
const hoje = DateTime.now().setZone('America/Sao_Paulo').startOf('day').toSeconds(), lista = x => (x.success === true && x.data && x.data.messages && x.data.messages.records) || null;
const vistas = [[p.instancia, lista(m)], [p.outro, lista(m2)]].filter(([, L]) => Array.isArray(L)), leu = vistas.some(([, L]) => L.length < 200 || L.some(x => Number(x.messageTimestamp) < hoje));
const legendaDe = x => { let k = x.message || {}; k = (k.ephemeralMessage && k.ephemeralMessage.message) || k; return txt(k.videoMessage && k.videoMessage.caption); };
const achados = vistas.flatMap(([quem, L]) => L.filter(x => x && x.key && Number(x.messageTimestamp) >= hoje && legendaDe(x).includes(`Resumo da semana ${p.semana}*`) && legendaDe(x).includes(p.titulo)).map(x => ({ ...x, quem })));
const ja = achados.find(x => x.key.fromMe) || achados[0];
if (!ja && !leu && p.ja_tentou) throw new Error('Não consegui conferir se o vídeo já tinha chegado no grupo, então não mandei de novo' + por);
// abre se estiver fechado. Se já estava aberto por este fluxo e a hora de fechar mudou, passa por lá só para anotar a hora nova
const abrir = p.abrir && (fechado || (p.ja_aberto && p.ja_fecha !== p.fechar_em)), comHora = p.ate && (abrir || (p.ja_aberto && !fechado));
return [{ json: { ...p, grupo_nome: g.subject, acao: ja ? 'pronto' : abrir ? 'abrir' : 'enviar', ja_id: ja ? ja.key.id : '', ja_por: !ja ? '' : ja.key.fromMe ? ja.quem : (p.falharam || []).slice(-1)[0] || '', ja_hora: ja ? DateTime.fromSeconds(Number(ja.messageTimestamp), { zone: 'America/Sao_Paulo' }).toFormat('dd/MM/yyyy HH:mm') : '',
  legenda: comHora ? p.legenda.replace('Hoje o grupo está aberto!', `O grupo está aberto até ${p.ate}!`) : p.legenda }, binary: { data: $('📥 Recebe uma cena').first().binary.data } }];
