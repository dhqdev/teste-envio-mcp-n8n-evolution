// 🚦 O QUE FAZER? Confere o grupo antes de mandar qualquer coisa: é o grupo certo? está fechado? o vídeo já está lá?
const p = $('📱 Escolher o número').first().json, txt = v => String(v ?? ''), r = $('👥 Ver o grupo').first().json || {}, m = $('🔎 Já chegou no grupo?').first().json || {};
const g = (Array.isArray(r.data) ? r.data[0] : r.data) || {}, e = r.error || {};
if (r.success !== true || !g.subject) throw new Error('Não consegui ler o grupo no WhatsApp: ' + txt((typeof e === 'string' ? e : e.message) || 'sem resposta').slice(0, 200));
// proteção: o código de um grupo não pode ir parar no lugar do outro
const nome = txt(g.subject).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), cron = /cronolog/.test(nome), alfa = /alfabet/.test(nome);
if (p.plano === 'cronologica' ? alfa && !cron : cron && !alfa) throw new Error(`O grupo "${g.subject}" parece ser do outro plano. Confira grupo_cronologica e grupo_alfabetica em ⚙️ Ajustes`);
const so = v => txt(v).split('@')[0].split(':')[0].replace(/^55(\d\d)9(\d{8})$/, '55$1$2'), eu = (g.participants || []).find(x => [x.phoneNumber, x.id, x.jid, x.pn].some(v => v && so(v) === so(p.numero)));
const fechado = g.announce === true;
if (fechado && eu && !eu.admin) throw new Error(`No grupo "${g.subject}" só os administradores falam, e o número que manda o vídeo não é administrador`);
// o vídeo desta semana já chegou hoje? (a Evolution às vezes diz que falhou, mas a mensagem foi)
const hoje = DateTime.now().setZone('America/Sao_Paulo').startOf('day').toSeconds(), regs = m.success === true && m.data && m.data.messages && m.data.messages.records;
const leu = Array.isArray(regs) && (regs.length < 200 || regs.some(x => Number(x.messageTimestamp) < hoje));
const legendaDe = x => { let k = x.message || {}; k = (k.ephemeralMessage && k.ephemeralMessage.message) || k; return txt(k.videoMessage && k.videoMessage.caption); };
const ja = (regs || []).find(x => x && x.key && Number(x.messageTimestamp) >= hoje && legendaDe(x).includes(`Resumo da semana ${p.semana}*`) && legendaDe(x).includes(p.titulo));
if (!ja && !leu && p.ja_tentou) throw new Error('Não consegui conferir se o vídeo já tinha chegado no grupo, então não mandei de novo');
// abre se estiver fechado. Se já estava aberto por este fluxo e a hora de fechar mudou, passa por lá só para anotar a hora nova
const abrir = p.abrir && (fechado || (p.ja_aberto && p.ja_fecha !== p.fechar_em)), comHora = p.ate && (abrir || (p.ja_aberto && !fechado));
return [{ json: { ...p, grupo_nome: g.subject, acao: ja ? 'pronto' : abrir ? 'abrir' : 'enviar', ja_id: ja ? ja.key.id : '', ja_hora: ja ? DateTime.fromSeconds(Number(ja.messageTimestamp), { zone: 'America/Sao_Paulo' }).toFormat('dd/MM/yyyy HH:mm') : '',
  legenda: comHora ? p.legenda.replace('Hoje o grupo está aberto!', `O grupo está aberto até ${p.ate}!`) : p.legenda }, binary: { data: $('📥 Recebe uma cena').first().binary.data } }];
