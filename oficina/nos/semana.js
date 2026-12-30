// 📅 QUAL É A SEMANA?
// Todo sábado o vídeo relembra o que já foi lido até sexta-feira.
// 1º vídeo: 09/01/2027 (dias 1 a 8). Depois, blocos de 7 dias, até a semana 26 (dias 177 a 180).
const A = $('⚙️ Ajustes').first().json, TZ = 'America/Sao_Paulo', testando = $('▶️ Testar agora').isExecuted;
// fingir_sabado é para ensaiar: só vale quando você executa na mão. No automático ele é sempre ignorado
const fingir = !testando && $execution.mode === 'test' ? String(A.fingir_sabado || '').trim() : '';
const hoje = (fingir ? DateTime.fromISO(fingir, { zone: TZ }) : $now.setZone(TZ)).startOf('day');
if (!testando && hoje.weekday !== 6) throw new Error(fingir ? `fingir_sabado precisa ser um sábado, escrito assim: 2027-01-09 (está "${fingir}")` : 'Hoje não é sábado. Para ensaiar, escreva a data de um sábado em fingir_sabado, nos ⚙️ Ajustes');
const inicio = DateTime.fromISO(String(A.data_inicio).slice(0, 10), { zone: TZ }).startOf('day');
const lidos = Math.round(hoje.diff(inicio, 'days').days); // quantos dias do plano já foram lidos até ontem
let semana = lidos < 8 ? 0 : Math.floor((lidos - 8) / 7) + 1; // só conta a semana que já terminou
if (testando) semana = Number(A.testar_semana) || semana || 1;
if (semana < 1 || semana > 26) return []; // fora do plano: não faz nada
let planos = String(testando ? A.testar_plano : 'os dois').toLowerCase();
planos = /cron/.test(planos) ? ['cronologica'] : /alfa/.test(planos) ? ['alfabetica'] : ['cronologica', 'alfabetica'];
const sabado = testando ? 'teste' : hoje.toFormat('yyyy-MM-dd') + (fingir ? ' (ensaio)' : '');
return planos.map(plano => ({ json: { plano, semana, sabado, testando, comecou: Date.now() } }));
