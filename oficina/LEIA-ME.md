# Oficina: como as cenas foram feitas

Aqui ficam os textos e os programas que criaram as pinturas e as cenas. O fluxo do n8n não usa esta pasta: ele só baixa o que já está pronto em `video/` e `dados/`.

| Pasta | O que tem |
| --- | --- |
| `textos/` | A lista de cenas da Bíblia, as 52 semanas e as descrições de cada cenário e personagem |
| `pintura/` | A fila que pinta (FLUX.2 [klein] no processador), o recorte dos personagens e os retoques |
| `motor/` | O motor da animação e o programa que monta cada cena (posições, câmera e sons) |
| `som/` | A mistura de voz, música e sons |
| `montagem/` | Os códigos dos nós do n8n, um simulador que gera o vídeo sem o n8n, as capas e o mapa |

## Para criar uma cena nova

1. Escreva a cena em `textos/cenas_*.txt` e, se faltar, a descrição do cenário em `fundos.txt` e a do personagem em `folhas.txt`.
2. Rode `textos/escolhe.py` e `textos/faz_fila.py`: eles descobrem o que falta pintar.
3. Rode `pintura/fila.py` para pintar e `pintura/pos.py` para recortar.
4. Rode `montagem/tabelas.py pacotes` para montar as cenas prontas.
5. Copie os arquivos novos para `video/cenas/` e `dados/`.
