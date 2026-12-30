// 🧯 MONTAR O AVISO: só acontece quando o fluxo publicado falha
const x = $('🚨 Se o fluxo falhar').first().json.execution || {}, C = $('⚙️ Quem recebe o aviso').first().json, agora = DateTime.now().setZone('America/Sao_Paulo');
if (x.mode === 'integrated') return []; // falhou uma cena só: quem conta o resultado é o fluxo principal
const erro = String((x.error && x.error.message) || 'sem detalhes').replace(/\s*\[line \d+[^\]]*\]\s*$/, ''), exemplo = erro === 'Example Error Message', fechar = /fechar o grupo/.test(erro);
const proxima = agora.weekday === 6 && !fechar ? ['08:10', '09:00', '10:10'].find(h => h > agora.toFormat('HH:mm')) : '';
let numero = String(C.avisar_whatsapp || '').replace(/\D/g, ''); if (numero.length === 10 || numero.length === 11) numero = '55' + numero;
const texto = [
  exemplo ? '🧪 *Teste do aviso · Vídeo da semana*' : '🚨 *Vídeo da semana: algo não deu certo*', `_${agora.setLocale('pt-BR').toFormat("cccc, dd/MM/yyyy 'às' HH:mm")}_`, '',
  exemplo ? 'O aviso está funcionando. Quando o vídeo de sábado falhar, a explicação chega por aqui.' : erro.slice(0, 700),
  ...(exemplo || fechar ? [] : ['', proxima ? `🔁 Vou tentar de novo às ${proxima}, só o que faltou.` : '⚠️ Não vou tentar de novo sozinho. Para mandar hoje, abra o fluxo no n8n e execute o ⏰ Sábado.']),
  ...(x.url && !exemplo ? ['', `🔗 Detalhes: ${x.url}`] : []),
].join('\n');
return [{ json: { email: String(C.avisar_email || '').trim(), numero, conexao: String(C.conexao || '').trim(), assunto: exemplo ? '🧪 Teste do aviso · Vídeo da semana' : '🚨 Vídeo da semana: algo não deu certo', texto } }];
