# The English App

App local para falantes de português estudarem inglês. A trilha reúne 51 lições em seis níveis, de A1 a C2, com um desafio de fechamento por nível.

## Executar localmente

Use Node.js 20.19 ou posterior na série 20, ou Node.js 22.12 ou posterior.

No Linux, use o script com Bash e `flock` para iniciar o Vite em segundo plano.

```sh
npm install
./app.sh start
```

Abra `http://localhost:5173/`. Para parar a app, execute `./app.sh stop`. A saída do Vite fica em `.app/vite.log`.

Para rodar no terminal, use `npm run dev` e abra o endereço exibido pelo Vite. O progresso fica no `localStorage` daquele navegador e endereço. Volte ao mesmo endereço para retomar a atividade ou refazer a prática.

Escolha seu nível na **Trilha de estudo**. O bloco **Hoje** permite retomar uma lição ou fazer a revisão. A trilha abre no A1 no primeiro acesso e, depois, no nível da última lição estudada. Em **Meu progresso**, consulte a conclusão por nível.

As lições combinam exemplos, leituras e escutas conforme o objetivo. Áudios de escuta têm transcrição. Ao fazer uma atividade de escrita livre, compare sua resposta com o modelo e os critérios. O resumo mostra os acertos das questões com correção automática e registra as atividades abertas realizadas. Use **Pular atividade oral** para seguir adiante sem revelar o modelo.

O índice de cada lição leva à **Explicação**, ao **Infográfico** e aos **Vídeos de apoio**. Antes de cada exercício, o material de estudo reúne a explicação, um exemplo e os mesmos recursos de apoio. Cada vídeo informa a fonte, o idioma e o que observar. O link abre o vídeo no site de origem.

Para gerar e conferir o build, use `npm run build` e `npm run preview`. O build copia `public/content/` para `dist/content/`. Edite a pasta `content/` que o servidor está usando e atualize a página. O app revalida os arquivos a cada carregamento.

## Revisões espaçadas

A primeira resposta escrita em uma habilidade agenda uma revisão para o dia seguinte. Acesse **Revisão de hoje** na trilha quando houver questões disponíveis. A sessão tem até cinco questões, incluindo correções, e pode ser retomada no mesmo dia. Habilidades pendentes continuam na fila.

Escreva de memória e use **Mostrar dica** se precisar. Os intervalos começam em 1 dia e aumentam para 3, 7, 14 e 30 após acertos sem dica. Um acerto com dica mantém a etapa e volta no dia seguinte. Um erro reinicia o intervalo de um dia, mesmo que você acerte a questão de correção depois.

**Meu progresso** mostra as próximas datas e os acertos sem dica nos últimos sete dias com revisões. As datas seguem o calendário local do navegador. As revisões têm armazenamento próprio no navegador e os resultados das lições existentes são preservados.

## Práticas de TI e indicadores

Em **Inglês para TI**, escolha a atualização de daily (B1), o relato de bug (B1) ou o pedido de mudança em um pull request (B2). Resolva a questão guiada e escreva uma resposta curta. O navegador salva seu rascunho. O modelo e os pontos de comparação aparecem depois que você envia a resposta.

Em **Meu progresso**, consulte as tentativas concluídas por lição, as primeiras respostas corretas sem dica após 7 a 14 dias desde a última exposição à habilidade e os erros por habilidade e por questão. Os indicadores mostram o tamanho das amostras e usam os registros deste navegador. Para lições antigas, a contagem inicial usa o resultado salvo e a tentativa em andamento que estiver disponível.

Use as contagens por questão para localizar enunciados que merecem revisão. Para comparar uma versão reescrita, mantenha o ID da habilidade e cadastre o enunciado equivalente com um novo ID de variante. O campo `reviewIntervals` em `public/content/catalog.json` permite ajustar os cinco intervalos inteiros crescentes a partir de 1 dia. Os novos valores entram nas próximas tentativas e as datas já agendadas continuam válidas até a próxima resposta.

## Editar o conteúdo

- **Lição existente.** Abra o JSON em `public/content/lessons/`. Edite a explicação, o material, os exemplos, o vocabulário ou as atividades e atualize a página. Preserve os IDs de lição e atividade para manter o progresso. Se editar o título ou o objetivo, execute `npm run content:index` para atualizar a listagem.
- **Lição nova.** Use uma lição existente como modelo e salve o novo arquivo como `public/content/lessons/<id>.json`. Use o mesmo ID no nome do arquivo, no campo `id` e na lista `lessonIds` do módulo escolhido em `public/content/catalog.json`. O campo `level` da lição deve corresponder ao nível do módulo. Execute `npm run content:index` para gerar e validar a listagem.
- **Ordem e módulos.** Reordene as listas `modules` e `lessonIds` dentro do nível desejado. Use `challengeId` no nível para referenciar um desafio separado. Use `practiceIds` no módulo para vincular práticas de TI do mesmo nível. Os níveis sem conteúdo publicado exibem **Em preparação**.
- **Áudio.** Coloque o arquivo na pasta `public/content/media/` e use um caminho como `"audio": "media/exemplo.wav"` em um exemplo ou em uma atividade oral. Atualize a gravação quando mudar a frase correspondente.
- **Contexto.** Use `context` em um exemplo da lição para explicar em português quando a frase é útil. Use `example` em um item de vocabulário para mostrar seu uso em uma frase em inglês.
- **Inglês para TI.** Edite os grupos e a lista `practices` em `public/content/english-for-it.json`. Cada frase contém `en` (inglês), `pt` (tradução) e `context` (quando usar). Cada prática tem um `scenario`, uma questão `guided` e uma etapa `writing` com enunciado, modelo e pontos de comparação.

O catálogo usa `schemaVersion: 2` e traz a ordem, os módulos e os metadados de listagem. As lições e as práticas de TI usam `schemaVersion: 1`. Os IDs usam letras minúsculas, números e hífens. O objetivo, a explicação e os enunciados são texto simples. O campo opcional `sentence` mostra a frase em inglês abaixo do enunciado. Execute `npm run content:check` para conferir o catálogo, o conteúdo e os arquivos de áudio. O build executa essa conferência.

| Tipo | Campos específicos |
| --- | --- |
| `choice` | `options` com pelo menos duas alternativas, `correctAnswer` igual à opção correta e `feedback`. Use `optionsLanguage: "pt-BR"` para alternativas em português. |
| `text` | `acceptedAnswers` com as variações aceitas e `feedback`. A comparação ignora maiúsculas e espaços externos. |
| `writing` | `modelAnswer` e `criteria` para comparação após enviar a resposta. O rascunho é salvo durante a edição. |
| `speaking` | `modelAnswer`, `audio` opcional e `criteria` opcionais para comparação. |

Inclua textos ou escutas em `materials`. Cada item tem `id`, `title`, `kind` e, se o título estiver em português, `titleLanguage: "pt-BR"`. Um item `reading` usa `paragraphs` com os parágrafos em inglês. Um item `listening` usa `transcript` com as falas em inglês e `audio` com o caminho do arquivo local. Ambos aceitam `translation` com os parágrafos em português e `glossary` com pares `en` e `pt`. Use `materialIds` em uma atividade para liberar a consulta ao material durante a resposta.

Para personalizar a página de estudo de uma atividade, adicione `study` com `title`, `explanation` e `example`. O exemplo usa `parts` na ordem em que aparecem na frase, com `label` e `en` em cada parte, e `pt` com a tradução. Atividades de lições antigas que não têm `study` usam a explicação e o primeiro exemplo da lição.

Cadastre os **Vídeos de apoio** em `studyVideos`, com `id`, `title`, `source`, `language`, `url` HTTPS e, opcionalmente, `focus` com o que observar. A lista aparece na lição e no material antes das atividades. Use `study.videoIds` para selecionar e ordenar vídeos específicos de uma atividade. O campo `study.videoId` continua disponível para arquivos com uma única referência.

Para adicionar um infográfico, use `infographic` com `title`, `description`, `layout` (`sequence` ou `choices`) e `steps`. Cada etapa tem `label`, `rule` e `examples` com `en` e `pt`. Use `labelLanguage` para marcar um rótulo em inglês ou português quando o idioma diferir do padrão do layout. Use `reminder` com `title` e `text` para uma dica ou `recall` com `question` e `answer` para um teste rápido de memória.

Para incluir uma habilidade na revisão, vincule a atividade com `skillId` a um item de `reviewSkills` na mesma lição. Use `id`, `title`, `hint`, `feedback`, um `example` com `en` e `pt` e pelo menos duas `variants`. Cada variante tem `id`, `prompt`, `acceptedAnswers` e, se necessário, `sentence`. Preserve os IDs da lição, da habilidade e das variantes ao revisar os textos.

Quando o conteúdo estiver inválido, o app indica o arquivo e o campo, por exemplo `/content/lessons/minha-licao.json · activities[0].type`. O caminho `$` indica um problema com o arquivo inteiro, como JSON malformado ou arquivo ausente. Corrija o problema e recarregue a página.

## Mídia

Os áudios locais foram sintetizados com Flite. As novas escutas usam as vozes `slt`, `rms` e `awb` e trazem transcrição. A [ilustração usada no ícone da aba](src/assets/study-illustration.webp) foi gerada com a ferramenta integrada de geração de imagens.

<details>
<summary>Prompt da ilustração</summary>

Create a single wide landscape editorial illustration asset for the right side of a modern, friendly English-learning app hero card. On a perfectly flat, opaque, solid very pale lavender background (#EEE7FF), a gently tilted open cream notebook with bold deep violet covers and a thin lavender drop shadow is centered. Simple curved purple ink lines on its pages, a small lavender speech bubble and a butter yellow speech bubble hovering above it, a lavender pencil with a butter yellow eraser laid diagonally at the right, a few tiny 4-point violet and yellow sparkles. The book is the main object. Sophisticated soft 2D cut-paper shapes and hand-inked dark purple contours, a faint grain on the objects only. Compact fully visible arrangement with generous clean padding on all sides, especially the left. Friendly textbook editorial vibe, periwinkle and cream palette, no people, no lettering, no logos, no frame, no UI, no gradient in the background. Illustration fills roughly 77 percent of the canvas width. Aspect ratio 3:2.

</details>
