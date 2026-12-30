// 📮 RESULTADO DO ENVIO: se algum vídeo não foi aceito, para aqui mostrando o motivo (o arquivo já está salvo no Drive)
const envios = $input.all().map(i => i.json), ruins = envios.filter(j => !j.enviado);
if (ruins.length) throw new Error('O vídeo está no Drive, mas o WhatsApp não aceitou: ' + ruins.map(j => `${j.titulo || 'vídeo'} (${j.erro || 'sem resposta'})`).join('; '));
return envios.map(json => ({ json }));
