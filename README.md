# Leitura Bíblica no WhatsApp: fluxos do n8n e vídeo da semana

> **Não apague, não renomeie e não deixe privado este repositório.** Todo sábado o fluxo do vídeo baixa daqui os roteiros, os desenhos, os sons e as músicas. Sem ele, o vídeo não é criado.

Este repositório guarda duas coisas:

1. **Os fluxos do n8n** que enviam a leitura bíblica diária (arte, texto e áudio) para dois grupos de WhatsApp: um lê na ordem cronológica, o outro na ordem alfabética.
2. **O vídeo da semana**: um fluxo separado que, todo sábado, cria um desenho animado de papel recortado contando o que cada grupo leu, abre o grupo para a conversa, manda o vídeo lá e fecha o grupo no fim do dia.

![Semana 1 do plano cronológico](mapa/semanas/cronologica-01.webp)

## Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| [`mapa/`](mapa) | As 52 semanas em imagens, com tudo o que é falado: [plano cronológico](mapa/cronologica.md) e [plano alfabético](mapa/alfabetica.md) |
| `fluxos/` | Os fluxos do n8n em JSON, prontos para importar. O de teste de 10 dias já foi desligado e fica só como registro |
| `dados/` | Os 180 dias de leitura nas duas ordens e os roteiros do vídeo já montados |
| `video/` | O que o fluxo baixa na hora de criar: motor do desenho, sons e músicas |
| `oficina/` | Os roteiros, os desenhos e os programas que montam tudo ([como mexer](oficina/LEIA-ME.md)) |

## O que cada vídeo conta

1. **Abertura**: "Imagina..." e três momentos curiosos da semana
2. **O aviso**: hoje o grupo vai ser aberto para conversar sobre a leitura
3. **De 7 a 9 histórias**, na ordem da leitura, cada uma com faixas, legenda e bonecos que atuam
4. **"Pensa comigo"**: uma pergunta tirada do próprio texto, sem opinião
5. **"O grupo está aberto!"**

Dura perto de 2 minutos, em pé (720 x 1280), e pesa uns 10 MB.

## Como o fluxo cria o vídeo

O fluxo `fluxos/3-video-da-semana.json` não usa inteligência artificial para desenhar. São 243 personagens, 34 grupos de pessoas, 57 bichos, 245 objetos e 68 cenários já desenhados em código, e o roteiro diz quem entra, quando e fazendo o quê.

1. Aos sábados, às 8h10, ele calcula qual é a semana e lê os roteiros em `dados/`
2. Para cada cena, grava a voz da frase e monta uma página com o desenho
3. O Browserless (um navegador no servidor) desenha quadro por quadro e grava o pedaço de vídeo
4. A trilha mistura voz, música e efeitos
5. Tudo é colado num MP4, guardado no Google Drive e anotado numa tabela do n8n

## Como o vídeo chega nos grupos

1. Antes de mandar, ele lê o grupo e confere: é o grupo do plano certo? O número que manda é administrador? O vídeo desta semana já está lá?
2. Se só os administradores falam, ele **abre o grupo** para todos. Se já estiver aberto, não mexe
3. Mostra "digitando" e manda o vídeo com a legenda, que traz a pergunta por escrito e até que horas o grupo fica aberto
4. **Às 9h e às 10h10** ele confere. Se o WhatsApp estava fora do ar, pega o vídeo pronto no Drive e manda. Nunca repete um vídeo que já chegou, porque olha o grupo por dois números antes de mandar
5. **Às 20h** fecha o grupo que ele mesmo abriu. Se não conseguir, continua tentando de meia em meia hora, trocando de número
6. Se algo falhar, uma pessoa recebe o motivo por e-mail e por WhatsApp

**A ordem dos números** é a da lista `numeros_whatsapp`. O primeiro abre, manda e fecha. Se ele estiver desligado, o segundo faz tudo na mesma hora. Se ele falhar ao mandar, o segundo tenta às 9h, e o terceiro às 10h10.

Um plano com problema não atrapalha o outro. A hora de fechar, os grupos e quem recebe o aviso ficam nos nós ⚙️.

**Para testar sem mandar nos grupos**, use o **▶️ Testar agora**: o vídeo vai só para o número de `testar_whatsapp`, e código de grupo não é aceito. **Para ensaiar um sábado em outro dia**, escreva a data em `fingir_sabado` e execute pelo nó ⏰. Nesse caso ele abre e manda de verdade nos grupos configurados.

**Memória:** filma uma cena por vez e solta tudo no fim de cada cena. Num teste com os dois vídeos, que levou 10 minutos, o Browserless passou de 0,5 GB (parado) para 0,8 a 0,9 GB (filmando), com pico de 1,03 GB, dentro de um limite de uns 1,5 GB. Enquanto filma, usa quase um núcleo inteiro do processador, então vale escolher um horário longe de outras tarefas.

**Custo:** nenhum serviço pago. A voz, o navegador e o n8n rodam no próprio servidor.

## Para importar em outro n8n

Os fluxos foram limpos: não têm senhas, chaves, telefones nem códigos de grupo. Depois de importar o `3-video-da-semana.json`:

1. Instale o nó da comunidade `n8n-nodes-evolution-api` e escolha as suas credenciais: Google Drive (nós ☁️ e ⬇️ Pegar no Drive), Browserless (🎥 e 🎧), Evolution API (📡, 👥, 🔎, 🔓, 📤, 🔒 e 📲 Avisar) e Gmail (📧)
2. Crie uma tabela de dados para o histórico e escolha essa tabela em todos os nós 📒. As colunas são:
   - **texto**: `quando`, `sabado`, `plano`, `titulo`, `arquivo`, `link`, `cenas`, `cenas_que_faltaram`, `grupo`, `conexao`, `aberto_em`, `fechar_em`, `fechado_em`, `enviado_em`, `enviado_por`, `mensagem_id`, `erro_envio`
   - **número**: `semana`, `duracao_s`, `tamanho_mb`, `minutos_para_fazer`, `memoria_mb`
3. No nó **⚙️ Ajustes**, preencha `pasta_videos`, `tts_url`, `numeros_whatsapp` (os nomes das suas conexões na Evolution, na ordem de uso e separados por vírgula; todas precisam ser administradoras dos grupos), `grupo_cronologica` e `grupo_alfabetica`
4. No nó **⚙️ Quem recebe o aviso**, preencha o e-mail, o número e a conexão
5. Coloque o seu número em `testar_whatsapp`, escolha em `testar_pela_conexao` de qual número sai o teste (vazio: o primeiro da lista) e clique em **▶️ Testar agora**. Quando estiver tudo certo, publique o fluxo

## Licenças

- **Músicas**: [FreePD](https://freepd.com), domínio público (CC0)
- **Efeitos sonoros**: gravações do [FSD50K](https://zenodo.org/record/4060432) e efeitos do [SFXMint](https://sfxmint.com), todos CC0; baque, tic, vupt, boing e passos foram feitos por código
- **Letra**: [Baloo 2](https://github.com/EkType/Baloo2), licença OFL
- **Gravação do áudio no navegador**: [Mediabunny](https://github.com/Vanilagy/mediabunny) (MPL 2.0), com partes do FFmpeg (LGPL)

Os textos das licenças estão em `oficina/licencas/`.
