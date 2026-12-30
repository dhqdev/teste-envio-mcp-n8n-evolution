# Oficina do vídeo da semana

Aqui ficam os roteiros, os desenhos e os programas que montam o vídeo.

## Mudar um texto

Os roteiros estão em `roteiros/`, em arquivos de texto simples:

- `cenas_a.txt` até `cenas_g.txt`: uma cena por capítulo, de Gênesis a Apocalipse
- `cenas_zfinal.txt`: os quatro finais, que se revezam
- `semanas_a.txt`, `semanas_b.txt` e `semanas_c.txt`: título, música, histórias, abertura e pergunta de cada semana

Depois de mudar, rode `python3 oficina/materiais.py`. Ele refaz o que o n8n baixa (`video/` e `dados/video-*.json`). Suba para o GitHub, e o próximo vídeo já sai com a mudança. Para atualizar também o mapa, rode `node oficina/mapa.js`.

## Como se escreve uma cena

```
# Gn 28 | 3 | noite
[=jaco@30.dorme; v:DORMIU NA PEDRA] Jacó dormiu, e *sonhou*! [_escada@70; >anjo@70; a:ESCADA ATÉ O CÉU] Uma escada até o céu!
```

- A primeira linha tem o capítulo, o peso (3 é essencial) e o cenário
- Fora dos colchetes fica o que a voz fala. `*palavra*` aparece em amarelo na legenda
- Dentro dos colchetes ficam as **deixas**: o que acontece na próxima palavra falada, separadas por `;`

### Deixas

| Escreve | Acontece |
| --- | --- |
| `=nome` | já está em cena desde o começo da página |
| `<nome` `>nome` | entra pela esquerda ou pela direita |
| `^nome` `_nome` | cai de cima, ou levanta do chão |
| `*nome` `~nome` | aparece de repente, ou chega flutuando |
| `-nome` | sai de cena |
| `nome@30` | fica a 30% da largura |
| `nome@30,-60` | e 60 pontos mais ao fundo |
| `nome@50,40x1.5` | para coisas do céu: altura em %, e tamanho 1,5 |
| `nome.festa` `nome.chora` | muda a pose ou a expressão |
| `nome#2` | um segundo boneco igual |
| `nome!` | olha para o outro lado |
| `v:` `a:` `g:` `b:` + texto | faixa vermelha, azul, verde ou creme |
| `!:TEXTO` | estouro amarelo |
| `fala nome:TEXTO` | balão de fala |
| `lista:A/B/C` e `item+` | cartaz com itens que vão sendo marcados |
| `cena nome` | vira a página para outro cenário |
| `fx chuva` | efeito: chuva, fogo, luz, vento, confete, corações... |
| `som trovao .5` | efeito sonoro, com o volume |

A lista completa de personagens, bichos, objetos, cenários, poses, efeitos e sons está em `vocab.json`.

## Programas

| Arquivo | Para que serve |
| --- | --- |
| `materiais.py` | Junta tudo o que o n8n baixa |
| `mapa.js` | Refaz as miniaturas e os textos do `mapa/` |
| `ve.js` | Mostra vários quadros de uma cena: `node ve.js saida.jpg 6 "Gn 28,c2A,a5P"` |
| `testa.js` | Mostra os desenhos: `node testa.js folha saida.jpg "davi,golias"` |
| `simula.js` | Faz o vídeo inteiro neste computador, com os mesmos códigos do n8n: `node simula.js cronologica 1 saida.mp4` |
| `testa_fluxo.js` | Roda o fluxo inteiro de mentira, sem mandar nada: o semestre todo, dia por dia, e o que acontece quando o WhatsApp, o Drive ou uma cena falha: `node testa_fluxo.js` |
| `vocab.js` | Atualiza a lista de nomes |
| `nos/` | Os códigos dos nós do fluxo no n8n |
| `desenho/` | O motor e todos os desenhos |
| `sons/` | Os efeitos sonoros e o misturador da trilha |

Para rodar é preciso ter Node com o Playwright e o Luxon, e Python 3.
