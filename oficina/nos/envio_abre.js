// 📦 ABRIR O VÍDEO: a Evolution recebe o arquivo escrito em base64. Só um vídeo por vez fica na memória.
const b = await this.helpers.getBinaryDataBuffer(0, 'data');
if (b.length > 16 * 1048576) throw new Error('O vídeo passou de 16 MB e o WhatsApp não aceita. Diminua qualidade_kbps em ⚙️ Ajustes');
return [{ json: { ...$input.first().json, media_b64: b.toString('base64') } }];
