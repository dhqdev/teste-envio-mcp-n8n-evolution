// 📅 QUAL É A SEMANA?
// Todo sábado o vídeo relembra o que foi lido até sexta-feira.
// 1º vídeo: 09/01/2027 (dias 1 a 8). Depois, blocos de 7 dias, até a semana 26 (dias 177 a 180).
const A = $('⚙️ Ajustes').first().json;
const testando = $('▶️ Testar agora').isExecuted;
const hoje = $now.setZone('America/Sao_Paulo').startOf('day');
const inicio = DateTime.fromISO(String(A.data_inicio).slice(0, 10), { zone: 'America/Sao_Paulo' }).startOf('day');
const lidos = Math.round(hoje.diff(inicio, 'days').days); // quantos dias do plano já foram lidos até ontem
let semana = lidos < 8 ? 0 : Math.floor((lidos - 9) / 7) + 2;
if (lidos === 8) semana = 1;
if (testando) semana = Number(A.testar_semana) || semana || 1;
if (semana < 1 || semana > 26) return []; // fora do plano: não faz nada
let planos = String(testando ? A.testar_plano : 'os dois').toLowerCase();
planos = /cron/.test(planos) ? ['cronologica'] : /alfa/.test(planos) ? ['alfabetica'] : ['cronologica', 'alfabetica'];
return planos.map(plano => ({ json: { plano, semana, testando, comecou: Date.now() } }));
