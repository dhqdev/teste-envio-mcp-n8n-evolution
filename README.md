# Leitura Bíblica no WhatsApp: fluxos do n8n e vídeo da semana

Este repositório guarda duas coisas:

1. **Os fluxos do n8n** que enviam a leitura bíblica diária (arte, texto e áudio) para dois grupos de WhatsApp.
2. **O vídeo da semana**: um fluxo separado que, todo sábado, cria um desenho animado relembrando o que cada grupo leu e convida para o debate.

## Mapa das 52 semanas

Para conferir semana por semana, com a capa, as cenas, as falas, a lição e a pergunta do debate:

- [Ordem cronológica (26 semanas)](mapa/cronologica.md)
- [Ordem alfabética (26 semanas)](mapa/alfabetica.md)

## O que tem em cada pasta

| Pasta | O que tem |
| --- | --- |
| `fluxos/` | Os fluxos do n8n em JSON, prontos para importar |
| `dados/plano-*.json` | Os 180 dias de leitura nas duas ordens (cronológica e alfabética) |
| `dados/video-semanas.json` | As 52 semanas do vídeo (26 por plano): título, cenas, lição, pergunta e música |
| `dados/video-cenas.json` | O texto que a voz fala em cada cena e os sons dela |
| `video/cenas/` | As cenas prontas, uma por arquivo: pintura, personagens, posições e câmera |
| `video/capas/` | A arte da capa de cada semana (o título entra na hora) |
| `video/material/` | Papel, letras, motor da animação e sons |
| `video/musicas/` | As trilhas de fundo |
| `mapa/` | As 52 semanas para conferir, com miniaturas |
| `pinturas/` | As pinturas soltas: cenários e personagens recortados, com fundo transparente |
| `oficina/` | Os textos e programas que geraram tudo isso |

## Como o vídeo é feito

O n8n não desenha nada na hora. As pinturas já estão prontas aqui, e o fluxo só anima:

1. Descobre qual é a semana e lê a lista de cenas em `dados/`.
2. Para cada cena, grava a voz e baixa a pintura.
3. O Browserless abre uma página que anima a pintura (personagens que respiram e piscam, câmera, luz, chuva, página virando) e devolve o pedaço de vídeo.
4. A primeira cena ganha a capa pintada da semana. É ela que aparece no WhatsApp antes de tocar.
5. Mistura voz, música e sons do lugar numa trilha só.
6. Cola os pedaços num MP4 e guarda no Google Drive.

As cenas são feitas uma de cada vez, de propósito: assim o servidor nunca segura mais de uma na memória.

## Como mudar os textos

Edite direto aqui no GitHub, pelo lápis de edição. Na próxima vez que o fluxo rodar, ele já usa o texto novo.

- **Frase de uma cena:** `dados/video-cenas.json`, campo `fala`. Tente ficar em até 110 letras, para caber na página.
- **Título, lição ou pergunta da semana:** `dados/video-semanas.json`, campos `titulo`, `licao` e `pergunta`.
- **Trocar as cenas de uma semana:** no mesmo arquivo, campo `cenas`, separadas por ponto e vírgula. Cada nome precisa existir em `video-cenas.json`.

## Como importar um fluxo

No n8n, crie um fluxo em branco, abra o menu `⋯` e escolha **Import from file**.

O repositório é público. Por isso, telefone, e-mail, grupos, instâncias e credenciais foram trocados por marcadores, como `ID_DO_GRUPO_1@g.us` e `instancia_1`. Depois de importar, preencha com os seus e escolha as credenciais em cada nó.

Só no fluxo do vídeo (`3-video-da-semana.json`), falta mais isto:

1. No nó **⚙️ Ajustes**, troque `ID_DA_PASTA_NO_GOOGLE_DRIVE` pelo código da sua pasta do Drive.
2. Crie uma tabela de dados no n8n com as colunas de texto `quando`, `plano`, `titulo`, `arquivo`, `link`, `cenas` e `cenas_que_faltaram`, e as de número `semana`, `duracao_s`, `tamanho_mb`, `minutos_para_fazer` e `memoria_mb`. Escolha essa tabela nos dois nós **📒**.
3. O fluxo precisa do nó da comunidade `n8n-nodes-browserless` e de um serviço de voz compatível com o edge-tts.

## Créditos

- **Pinturas:** geradas com o modelo FLUX.2 [klein] 4B, da Black Forest Labs (Apache 2.0).
- **Voz:** edge-tts, voz Francisca.
- **Músicas:** FreePD (domínio público, CC0).
- **Sons:** gravações do FSD50K com licença CC0 e efeitos gerados por IA.
- **Letras:** Baloo 2 e Londrina Solid, do Google Fonts (SIL Open Font License 1.1).
- **Áudio do vídeo:** [Mediabunny](https://github.com/Vanilagy/mediabunny) 1.66.8 e o codificador AAC dele (MPL 2.0, com partes do FFmpeg em LGPL). As licenças estão em `oficina/licencas/`.
