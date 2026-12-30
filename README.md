# Leitura Bíblica no WhatsApp: fluxos do n8n e vídeo da semana

Este repositório guarda duas coisas:

1. **Os fluxos do n8n** que enviam a leitura bíblica diária (arte, texto e áudio) para dois grupos de WhatsApp: um lê na ordem cronológica, o outro na ordem alfabética.
2. **O vídeo da semana**: um fluxo separado que, todo sábado, cria um desenho animado de papel recortado contando o que cada grupo leu, avisa que o grupo vai abrir para a conversa e termina com uma pergunta.

O vídeo ainda **não é enviado para os grupos**. Ele fica pronto numa pasta do Google Drive. No botão de teste, ele também pode chegar no WhatsApp de uma pessoa só.

![Semana 1 do plano cronológico](mapa/semanas/cronologica-01.webp)

## Onde está cada coisa

| Pasta | O que tem |
| --- | --- |
| [`mapa/`](mapa) | As 52 semanas em imagens, com tudo o que é falado: [plano cronológico](mapa/cronologica.md) e [plano alfabético](mapa/alfabetica.md) |
| `fluxos/` | Os fluxos do n8n em JSON, prontos para importar |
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
6. Às 10h10 ele confere de novo e só refaz o que tiver faltado

No **▶️ Testar agora** há mais um passo: se `testar_whatsapp` tiver o número de uma pessoa, ele mostra "digitando" e manda o vídeo com a legenda só para ela. Não aceita código de grupo, e aos sábados esse passo não roda.

**Memória:** filma uma cena por vez e solta tudo no fim de cada cena. Num teste com os dois vídeos, que levou 10 minutos, o Browserless passou de 0,5 GB (parado) para 0,8 a 0,9 GB (filmando), com pico de 1,03 GB, dentro de um limite de uns 1,5 GB. O processador fica quase no máximo enquanto filma, então vale escolher um horário longe de outras tarefas.

**Custo:** nenhum serviço pago. A voz, o navegador e o n8n rodam no próprio servidor.

## Para importar em outro n8n

Os fluxos foram limpos: não têm senhas, chaves, telefones nem códigos de grupo. Depois de importar o `3-video-da-semana.json`:

1. Escolha a sua credencial do Google Drive no nó **☁️ Guardar no Drive**, a do Browserless nos nós **🎥 Filmar** e **🎧 Mixar** e a da Evolution API nos nós **📡 Números no ar** e **📤 Enviar vídeo + legenda**
2. No nó **⚙️ Ajustes**, coloque o código da sua pasta do Drive em `pasta_videos` e o endereço do gerador de voz em `tts_url`
3. Crie uma tabela de dados para o histórico, com as colunas usadas no nó **📒 Anotar no histórico**, e escolha essa tabela nos dois nós 📒
4. Para receber o teste no WhatsApp, coloque em `testar_whatsapp` o número com DDD e em `numeros_whatsapp` o nome da sua conexão na Evolution. Para não mandar nada, deixe `testar_whatsapp` vazio
5. Clique em **▶️ Testar agora**

## Licenças

- **Músicas**: [FreePD](https://freepd.com), domínio público (CC0)
- **Efeitos sonoros**: gravações do [FSD50K](https://zenodo.org/record/4060432) e efeitos do [SFXMint](https://sfxmint.com), todos CC0; baque, tic, vupt, boing e passos foram feitos por código
- **Letra**: [Baloo 2](https://github.com/EkType/Baloo2), licença OFL
- **Gravação do áudio no navegador**: [Mediabunny](https://github.com/Vanilagy/mediabunny) (MPL 2.0), com partes do FFmpeg (LGPL)

Os textos das licenças estão em `oficina/licencas/`.
