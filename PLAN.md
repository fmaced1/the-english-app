# Plano do web app de inglês

Criar um web app para falantes de português estudarem inglês por conta própria. A primeira versão roda em `localhost` e permite escolher uma lição, praticar por escrito e em voz alta e retomar o estudo. A trilha, as lições e os exercícios são carregados de arquivos editáveis.

## Trilha baseada no Reel

Apresenta sete tópicos e recomenda ampliar o vocabulário para usar essas estruturas na fala. A proposta é manter a sequência dos tópicos e distribuir palavras e expressões pelas lições, com exemplos e exercícios próprios.

| Tópico | Prática proposta no app |
| --- | --- |
| 1. Pronomes | Usar pronomes de sujeito e de objeto, determinantes possessivos e formas reflexivas em apresentações e conversas. |
| 2. Artigos | Escolher entre `the`, `a` e `an`. Praticar também o determinante `some` ao falar de quantidades. |
| 3. Demonstrativos | Escolher entre `this`, `that`, `these` e `those` conforme a distância e a quantidade de objetos. |
| 4. Números | Ler e dizer números de 1 a 1 milhão, praticando a composição de dezenas, centenas e milhares com preços e quantidades. |
| 5. `There` + `to be` | Descrever o que existe ou existia em um lugar com `there is`, `there are`, `there was` e `there were`. |
| 6. Estruturas de frase | Usar a grade de presente, passado e futuro mostrada no Reel para transformar frases em afirmações, negativas e perguntas. |
| 7. `Have been` | Falar sobre experiências e fazer perguntas usando formas com `have been`, `never` e `ever`. |

O vocabulário começa com palavras necessárias para as primeiras lições. Verbos, preposições, advérbios, adjetivos e expressões do dia a dia entram aos poucos, com cerca de 1.500 itens como meta de expansão inspirada no Reel.

## Experiência inicial

| Etapa | O que o aluno pode fazer |
| --- | --- |
| Trilha | Ver as lições na ordem sugerida, escolher uma pelo objetivo ou retomar uma lição em andamento. |
| Lição | Estudar frases em inglês com contexto e explicações em português. Ouvir os exemplos quando houver áudio. |
| Prática | Escolher uma alternativa ou digitar uma resposta e receber uma explicação. Na atividade oral, dizer a frase antes de revelar a resposta-modelo para comparar. |
| Resumo | Ver os acertos na prática escrita, refazer atividades ou seguir para a próxima lição disponível. |

A primeira entrega terá duas lições completas para iniciantes. Uma pratica pronomes de sujeito e objeto e a outra, artigos em frases do cotidiano. As duas validam o mesmo fluxo com conteúdos diferentes antes de produzir a trilha completa.

## Arquitetura local

- Usar JavaScript, CSS e Vite para rodar o app no navegador. Após instalar as dependências com `npm install`, iniciar com `npm run dev` e abrir o endereço local exibido no terminal.
- Manter a ordem dos módulos e das lições em `public/content/catalog.json`, cada lição em `public/content/lessons/<id>.json` e mídias em `public/content/media/`. O app busca os arquivos em `/content/` durante o uso, com revalidação no navegador para refletir as edições.
- Armazenar no `localStorage` o estado do estudo nesse navegador, incluindo a posição na lição, a conclusão e o resultado mais recente. Usar IDs estáveis de lições e atividades para que revisões de texto preservem o progresso.
- Para editar uma lição, salvar seu JSON e atualizar a página. Para adicionar uma, criar o arquivo e incluir sua referência no catálogo. Se o app for executado a partir de um build, os arquivos de `content/` da pasta servida também devem aceitar edição direta.

## Formato do conteúdo

O catálogo terá uma versão de formato e uma lista ordenada de módulos, cada um com título e IDs das lições. Os arquivos das lições guardam explicações, exemplos, vocabulário e exercícios. Cada tipo de atividade define seus próprios campos. Uma alternativa tem opções e resposta correta, uma questão de texto lista respostas aceitas e uma atividade oral traz uma frase-modelo. Exemplos e frases-modelo podem referenciar áudio local e trazem o texto correspondente.

Exemplo de `public/content/lessons/pronomes-sujeito-objeto.json`

```json
{
  "schemaVersion": 1,
  "id": "pronomes-sujeito-objeto",
  "title": "Pronomes de sujeito e de objeto",
  "level": "A1",
  "objective": "Escolher a forma do pronome conforme seu papel na frase.",
  "explanation": "Em «She knows me», she é o sujeito e me é o objeto.",
  "vocabulary": [
    { "en": "know", "pt": "conhecer", "category": "verb" }
  ],
  "examples": [
    {
      "en": "She knows me.",
      "pt": "Ela me conhece."
    }
  ],
  "activities": [
    {
      "id": "escolher-pronome-objeto",
      "type": "text",
      "prompt": "Complete a tradução de «Eu a conheço». I know ___.",
      "acceptedAnswers": ["her"],
      "feedback": "Her é a forma de objeto. Nessa frase, aparece depois de know."
    },
    {
      "id": "dizer-frase",
      "type": "speaking",
      "prompt": "Diga em voz alta «Ele me conhece» em inglês. Depois, confira a frase.",
      "modelAnswer": "He knows me."
    }
  ]
}
```

## Ordem de implementação

1. **Montar a base local.** Criar o projeto, o catálogo e as duas primeiras lições. Validar versão, campos obrigatórios, IDs, tipos de atividade e referências. Identificar o arquivo e o campo quando houver erro.
2. **Construir o percurso de estudo.** Implementar trilha, lição, prática e resumo. Aceitar as variações de resposta previstas na lição e ignorar diferenças de maiúsculas e espaços externos. Na prática oral, revelar a frase-modelo após a tentativa. Permitir navegação por teclado.
3. **Salvar e retomar o progresso.** Registrar atividade atual, conclusão e resultado por lição. Conferir que o aluno pode fechar a página, voltar e refazer a prática.
4. **Testar a edição e a execução local.** Verificar o percurso no computador e em uma tela de celular. Documentar como iniciar o app, editar uma lição, adicionar outra e corrigir arquivos inválidos.
5. **Completar a trilha.** Publicar os demais tópicos com o mesmo formato de conteúdo. Reaproveitar o vocabulário de uma lição nas atividades seguintes para que o aluno pratique as palavras em contextos diferentes.

## Critérios de conclusão do MVP

- O app abre em `localhost` e permite completar as duas primeiras lições, incluindo prática escrita com feedback e prática oral com frase-modelo.
- Fechar a página e reabri-la no mesmo navegador preserva o progresso da lição.
- Alterar uma frase, uma resposta ou o feedback no JSON aparece ao atualizar a página, sem editar o JavaScript ou recompilar.
- Uma lição nova aparece no catálogo depois de criar seu JSON e adicionar seu ID ao catálogo.
- Alterar a ordem das lições no catálogo muda a sequência exibida e preserva o progresso associado a cada ID.
- Um arquivo ausente ou inválido exibe uma mensagem que identifica o problema. Corrigir o arquivo e atualizar a página restabelece o acesso à lição.

## Plano de expansão por fases

### Fase 1 — Melhorar as duas lições disponíveis

- Adicionar um infográfico à explicação de cada lição. Em pronomes, mostrar a ordem sujeito → verbo → objeto e comparar pares como `she / her`. Em artigos, mostrar quando usar `a`, `an` e `the`, com `some` em um bloco de quantidade.
- Oferecer mais de uma videoaula por lição, com as opções em inglês primeiro e o idioma visível. Manter a explicação, os exemplos e o treino acessíveis no próprio app para quem preferir seguir direto.
- Conferir os infográficos em tela estreita, a navegação por teclado, os links e a retomada de uma lição que já estava em andamento.

**Entrega concluída** — As lições de pronomes e artigos têm dois infográficos com exercícios de memória. Cada um dos 16 exercícios oferece três opções de vídeo, com as duas primeiras em inglês. A seleção reúne 13 vídeos, 10 em inglês. A navegação por teclado, o layout em tela estreita, a abertura dos links e a retomada do progresso foram verificados no Chromium.

### Fase 2 — Cobrir os cinco tópicos que faltam

Publicar nove lições em dois lotes. A trilha passa a ter 11 lições, incluindo as duas atuais.

| Lote | Lição | Tarefa que o aluno aprende a escrever |
| --- | --- | --- |
| 1 | Demonstrativos | Apontar um ou vários objetos próximos e distantes com `this`, `that`, `these` e `those`. |
| 1 | Números de 1 a 100 | Escrever preços e quantidades pequenos, distinguindo pares como `thirteen` e `thirty`. |
| 1 | Centenas a 1 milhão | Escrever números compostos em preços, quantidades e dados de um relatório simples. |
| 1 | O que existe agora | Descrever um lugar com `there is` e `there are`. |
| 1 | O que existia antes | Comparar dois momentos com `there was` e `there were`. |
| 2 | Frases no presente | Transformar uma rotina em afirmação, negativa e pergunta com `do` ou `does`. |
| 2 | Frases no passado | Relatar uma ação e perguntar sobre ela com `did`. |
| 2 | Frases no futuro | Dizer o que vai acontecer e transformar frases com `will` em negativas e perguntas. |
| 2 | Experiências com `have been` | Perguntar por experiências e responder usando `ever` e `never`. |

**Padrão por lição**

- Definir um objetivo que o aluno consiga demonstrar em uma frase. Oferecer uma explicação breve, um infográfico e pelo menos três exemplos com tradução e contexto.
- Escolher o desenho conforme o assunto. Usar uma grade de distância e quantidade para demonstrativos, blocos para decompor números e frases paralelas para comparar estruturas.
- Curar duas opções de vídeo em inglês, priorizando trechos curtos, nível acessível e legendas verificadas. Informar o tema, o idioma e o que observar em cada opção. Usar uma terceira opção em português quando houver valor para iniciantes.
- Manter seis questões escritas, quatro digitadas e duas de múltipla escolha, seguidas de duas atividades orais opcionais. Começar pelo reconhecimento, passar à escrita guiada e terminar com uma frase produzida em contexto.
- Registrar de seis a dez palavras ou expressões em contexto e reutilizar pelo menos duas já vistas nas lições seguintes. Escrever feedback que indique a regra e mostre uma aplicação. Cobrir respostas equivalentes previstas no enunciado, como contrações e variantes de grafia quando cabíveis.

**Entrega concluída** — Os sete módulos reúnem 11 lições. Os dois lotes acrescentaram nove infográficos, 18 videoaulas em inglês e 72 atividades com material próprio. As nove novas lições foram concluídas no Chromium com as seis questões escritas corretas e as duas atividades orais puladas. O layout em tela estreita e a retomada do progresso anterior também foram verificados.

### Fase 3 — Reforçar com revisões ao longo do tempo

Pedir que o aluno escreva de memória antes de abrir a explicação. Em experimentos com textos, tentar recordar o conteúdo melhorou a retenção em testes realizados dias depois. Pesquisas sobre espaçamento mostram que o intervalo adequado depende de por quanto tempo se quer lembrar. [Roediger e Karpicke, 2006](https://psychnet.wustl.edu/memory/wp-content/uploads/2018/04/Roediger-Karpicke-2006_PsychSci.pdf) · [Cepeda et al., 2008](https://pubmed.ncbi.nlm.nih.gov/19076480/)

1. Vincular cada questão a uma habilidade estável, como `pronome-objeto`. Preparar pelo menos duas variações escritas e um exemplo de correção por habilidade. Para revisar `she / her`, trocar a situação e o verbo, preservando a escolha de sujeito ou objeto.
2. Agendar a primeira revisão para o dia seguinte à prática. Testar intervalos de **1, 3, 7, 14 e 30 dias** entre sessões, calculados a partir da tentativa mais recente. Esses intervalos são parâmetros iniciais do app a ajustar com os resultados.
3. Alongar o intervalo após um acerto sem dica. Após um acerto com dica, voltar no dia seguinte e manter a etapa. Após um erro, explicar a regra, oferecer uma questão equivalente mais adiante na sessão quando houver itens suficientes e agendar a próxima revisão para o dia seguinte mesmo se o aluno acertar a questão de correção.
4. Abrir a trilha com **Revisão de hoje**, com até cinco questões para cerca de cinco minutos. Priorizar habilidades atrasadas, variar os enunciados e misturar tópicos já estudados. Permitir continuar a trilha com revisões pendentes.
5. Salvar habilidade, etapa, resultado, uso de dica e próxima data no `localStorage`. Preservar o histórico das lições e calcular os vencimentos pelo calendário local. Mostrar as próximas revisões e a evolução dos acertos sem dica.

**Entrega concluída** — As 11 lições têm 29 habilidades com 58 questões de revisão. A trilha oferece até cinco questões por dia, e Meu progresso mostra as próximas datas e os acertos sem dica. O agendamento, a correção na mesma sessão, a virada do calendário local e a retomada foram verificados com datas simuladas. O progresso das lições anteriores foi preservado.

### Fase 4 — Aplicar o inglês em situações de TI e ajustar o conteúdo

- Completar pronomes com duas lições, uma de possessivos e outra de reflexivos. Usar mensagens sobre responsabilidade por tarefas e ações feitas por conta própria.
- Criar três práticas curtas de TI a partir das frases já disponíveis. Escrever uma atualização de *daily*, pedir uma mudança em um *pull request* e registrar como reproduzir um erro. Cada prática usa uma questão guiada e uma resposta curta com modelo para comparação.
- Acompanhar localmente a taxa de conclusão da lição, os acertos sem dica na primeira tentativa de revisão após 7 a 14 dias e as habilidades com mais erros. Mostrar a quantidade de respostas por indicador.
- Usar os resultados para reescrever enunciados ambíguos, trocar exemplos pouco úteis e ajustar os intervalos. Validar as mudanças com questões equivalentes, reaproveitando o vocabulário em outra situação.

**Entrega concluída** — A trilha tem 13 lições. Inglês para TI inclui três práticas escritas com questão guiada, rascunho salvo e comparação com um modelo. Meu progresso mostra conclusão por lição, acertos sem dica após 7 a 14 dias e erros por habilidade e por questão, com a quantidade de respostas. Os intervalos podem ser ajustados no catálogo para calibrar as próximas revisões. Os percursos foram testados no Chromium, incluindo celular, e os indicadores foram conferidos com registros simulados.

## Plano de redesign da webapp

### Diagnóstico e direção visual

A trilha abre com a revisão diária, um banner ilustrado e uma grade de 13 cartões com o mesmo peso visual. Em um viewport de 390 × 844 px, com uma revisão pendente e uma lição em andamento, o primeiro cartão começa a 885 px do topo. Na lição de pronomes, o botão **Retomar prática** começa a 2.678 px. São as duas primeiras mudanças de hierarquia do redesign.

A direção é **editorial escura**, com texto confortável para leitura longa, superfícies planas e uma cor de destaque. A identidade vem da apresentação do inglês. A frase recebe o primeiro destaque, a palavra em estudo aparece em negrito e a tradução e o áudio ficam junto do exemplo. Infográficos entram onde a disposição das palavras ajuda a explicar a regra.

| Elemento | Direção proposta |
| --- | --- |
| Cor | Fundo grafite quente `#191713`, superfícies `#25221D`, texto marfim `#F5ECDD` e texto secundário `#C8BBA8`. Usar âmbar `#EAB66E` para ação e foco, com texto `#25180B` sobre botões preenchidos. |
| Tipografia | Usar Manrope com três pesos, corpo de 16–18 px e entrelinha de 1,6 no conteúdo. Limitar explicações a cerca de 65 caracteres por linha no desktop. |
| Composição | Separar módulos, partes da lição, grupos de frases e seções de progresso em caixas. Usar divisórias internas nas listas e deixar espaço entre blocos para facilitar a leitura. |
| Estados | Mostrar progresso e correção com texto explícito. Usar ícone e cor como reforço em ações como ouvir, avançar e conferir o resultado. |
| Texto da interface | Usar rótulos diretos e consistentes. A abertura da Trilha indica o que estudar agora, e cada botão descreve o próximo passo. |

### Fase 1 — Base visual e Trilha

- Consolidar cor, tipografia, espaçamento, botões, foco, campos e listas em estilos reutilizáveis. Usar uma navegação compacta com **Trilha de estudo**, **Meu progresso** e **Inglês para TI**.
- Substituir o banner ilustrado por um cabeçalho curto e um bloco **Hoje**. Destacar, nesta ordem, retomar uma revisão em andamento, iniciar uma revisão disponível, retomar uma lição ou começar a próxima. Quando estudo e revisão estiverem disponíveis, oferecer o outro caminho como ação secundária visível. Ao concluir a trilha e a revisão do dia, oferecer **Ver meu progresso**.
- Organizar a trilha em listas pelos sete módulos. Cada linha mostra título, objetivo curto, nível e estado quando relevante. O título leva para a lição e a área de toque acompanha a linha de forma acessível.

**Aceite** — Em 390 × 844 px, a ação principal e a primeira lição aparecem na primeira dobra. Conferir início sem progresso, retomada, revisão pendente e trilha concluída.

**Entrega concluída** — A Trilha usa a nova base grafite e reúne 13 lições em sete módulos. O bloco **Hoje** indica a próxima ação e mantém a lição acessível quando a revisão tem prioridade. No Chromium, a ação principal e a primeira lição ficaram inteiras na tela de 390 × 844 px no primeiro acesso, na retomada de lição, na revisão disponível ou em andamento e após a conclusão da trilha. A navegação por teclado e o layout em 320, 768 e 1.440 px também foram verificados.

### Fase 2 — Lição e material de estudo

- Aproximar **Começar prática** ou **Retomar prática** do título e do objetivo. Usar a mesma coluna de leitura para a explicação, o esquema visual e os exemplos, com títulos que permitam encontrar o trecho desejado.
- Compor cada exemplo com inglês em destaque, tradução logo abaixo, contexto curto e controle **Ouvir** no mesmo bloco. Usar divisórias entre exemplos. Colocar vocabulário extenso e referências complementares em seções expansíveis com rótulos claros.
- No material que antecede cada exercício, mostrar primeiro a regra e um exemplo comentado. Posicionar **Ir para o exercício** junto desse núcleo e agrupar as opções de vídeo em **Vídeos de apoio**, com idioma e autoria visíveis ao expandir.

**Aceite** — A entrada na prática fica acessível perto do objetivo. Em telas estreitas, o aluno consegue ler o inglês, localizar a tradução e ouvir um exemplo sem perder o contexto.

**Entrega concluída** — As 13 lições têm a ação de prática junto ao objetivo e uma coluna de leitura para explicação, infográfico e exemplos. Cada exemplo reúne a frase em inglês, a tradução, o contexto e o áudio. Vocabulário e vídeos abrem sob demanda. Nos 104 materiais de estudo, a regra e o exemplo comentado vêm antes da ação **Ir para o exercício** e dos **Vídeos de apoio**. No Chromium, **Retomar prática** passou a começar a 371 px na lição de pronomes em 390 × 844 px. Foram verificados áudio, teclado, retomada, conteúdo legado e layout de 320 a 1.440 px.

### Fase 3 — Exercícios e revisão diária

- Usar a mesma ordem visual nas telas de resposta. Primeiro vêm posição na sessão e enunciado, depois campo ou alternativas, ação principal e feedback. Distinguir seleção, acerto e erro com texto, foco e contorno. Mostrar a correção junto à resposta enviada.
- Oferecer **Rever explicação** na prática guiada com retorno ao campo e ao rascunho. Na revisão de memória, apresentar a questão antes da explicação e manter a dica opcional e a correção após o envio.
- Dar posição previsível a **Conferir resposta**, **Próxima questão** e **Pular atividade oral**. Depois de enviar, mover o foco para o feedback. Ao avançar, mover o foco para o novo enunciado.

**Aceite** — Completar pelo teclado uma prática escrita e uma revisão, testar uma resposta errada, abrir uma dica, pular a fala e reabrir o app no ponto salvo. Conferir a volta da explicação com texto em edição e a navegação com o teclado virtual aberto.

**Entrega concluída** — A prática e a revisão usam a mesma ordem de leitura e mostram a resposta enviada junto à correção. O foco passa para o feedback após o envio e para o título da próxima etapa ao avançar. **Rever explicação** mantém o rascunho ou a alternativa selecionada e devolve o foco à resposta. No Chromium, uma lição e uma revisão completas foram testadas pelo teclado, com erro, dica, retomada após recarregar e duas atividades orais puladas. Toque e rolagem foram conferidos em 320 e 390 px com altura reduzida para simular o espaço ocupado pelo teclado virtual.

### Fase 4 — Inglês para TI, progresso e validação

- Em **Inglês para TI**, destacar as três práticas escritas e oferecer um índice curto para os grupos de frases. Na comparação final, usar colunas em telas largas e colocar sua resposta e o modelo em sequência no celular, seguidos dos pontos de comparação.
- Em **Meu progresso**, mostrar primeiro conclusão da trilha e próxima revisão. Agrupar os indicadores em seguida, com numerador e denominador juntos. Abrir detalhes por lição, habilidade e questão sob demanda. Quando a amostra estiver vazia, dizer quando o primeiro resultado aparece.
- Comparar os percursos atuais e propostos no Chromium em 320, 390, 768 e 1.440 px. Testar zoom de 200%, rolagem, foco visível, erros, ausência de dados, retomada, reprodução de áudio e contagem dos indicadores. Abrir as rotas existentes com registros anteriores para validar notas, rascunhos e agenda de revisão.

**Entrega concluída** — Inglês para TI começa com as três práticas escritas e tem um índice para os cinco grupos de frases. A comparação mostra os textos lado a lado quando há espaço e em sequência no celular, com os pontos de comparação logo abaixo. Meu progresso começa pela conclusão da trilha e pela próxima revisão. Os indicadores mostram as contagens e abrem os resultados por lição, habilidade e questão sob demanda. Em 390 × 844 px, o início da conclusão da trilha passou de 871 para 188 px do topo. O Chromium validou as quatro larguras propostas, o refluxo com escala de 200% emulada, contraste, teclado, rolagem, áudio e a abertura de notas, rascunhos e agenda com registros anteriores.

**Aceite geral** — Alcançar contraste de pelo menos 4,5:1 para texto comum e 3:1 para informação visual necessária em controles e estados. O conteúdo deve refluir a 320 px CSS e o foco deve ficar visível ao navegar. Usar área de toque de 44 × 44 px como meta de design para as ações principais. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Refluxo a 320 px](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)

## Expansão da trilha de A1 a C2

Organizar a trilha em seis níveis e ampliar o estudo de estruturas isoladas para situações de comunicação. O aluno escolhe por onde começar, entende o que vai praticar em cada nível e encontra a próxima lição com poucos toques. A mesma página de estudo deve funcionar bem para ler uma mensagem de duas linhas no A1 e comparar textos longos no C2.

O [catálogo atual](public/content/catalog.json) reúne 13 lições em sete módulos. Nove estão no A1 e quatro no A2. B1 a C2 serão criados nesta expansão. As três práticas de [Inglês para TI](public/content/english-for-it.json) entram como complemento, com os níveis recomendados definidos após revisão dos enunciados e dos modelos.

### Currículo por nível

Usar os descritores do CEFR para escolher o que o aluno deverá conseguir fazer em uma situação concreta. Em cada nível, distribuir leitura, escuta, escrita e fala pelos módulos. O desafio de fechamento combina compreensão e produção em um contexto novo. [Escala global do CEFR](https://www.coe.int/en/web/common-European-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale) · [Descritores por habilidade](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors-search)

| Nível | Módulos propostos | Desafio de fechamento | Meta inicial |
| --- | --- | --- | --- |
| **A1** | Apresentações e rotina. Compras e objetos. Horários e lugares. | Ouvir perguntas simples de apresentação, identificar os dados pedidos e preencher um perfil curto. | 12 lições, 3 novas |
| **A2** | Experiências e imprevistos. Planos e convites. Pedidos e comparações. | Ler duas opções de horário, responder a um convite por mensagem e sugerir um encontro. | 9 lições, 5 novas |
| **B1** | Histórias e opiniões. Viagens e resolução de problemas. Comunicação no trabalho. | Ler um aviso de atraso, ouvir uma atualização e escrever uma solução com justificativa. | 9 lições novas |
| **B2** | Argumentos e evidências. Negociação e acordos. Comunicação técnica. | Comparar duas propostas, explicar vantagens e desvantagens e defender uma recomendação por escrito e em voz alta. | 9 lições novas |
| **C1** | Sentidos implícitos e registro. Síntese de fontes. Comunicação delicada. | Sintetizar um texto e uma fala em um resumo executivo e ajustar o tom ao público. | 6 lições novas |
| **C2** | Nuance, ironia e ambiguidade. Síntese de perspectivas divergentes. Adaptação de estilo. | Integrar argumentos de fontes divergentes, explicar nuances decisivas e adaptar a síntese a dois públicos. | 6 lições novas |

Meta proposta de **51 lições**, com **38 novas** e um desafio de fechamento à parte por nível. A distribuição parte das classificações atuais. Na curadoria, conferir o objetivo e os pré-requisitos de cada lição, inclusive **O que existia antes**, hoje no A1. Ao mover uma lição de módulo ou nível, preservar seu ID.

**Primeiros conteúdos a escrever**

- **A1.** Apresentar-se e soletrar o nome. Ler um cardápio e fazer um pedido. Perguntar onde fica um lugar e combinar um horário. Usar as lições de pronomes, números e presente como apoio a essas situações.
- **A2.** Contar o que aconteceu. Comparar duas opções. Pedir ajuda e explicar um problema. Confirmar ou recusar um convite. Ler instruções curtas e responder a uma confirmação.
- **B1.** Começar pelo módulo **Viagens e resolução de problemas**. Produzir três lições sobre localizar uma informação em um aviso, explicar um imprevisto e propor uma alternativa com motivo. Usar esse módulo para validar leitura de um texto contínuo, escuta com transcrição e escrita aberta.

**Padrão das novas unidades**

- Abrir cada lição com um objetivo verificável e um material em contexto. Usar diálogos, avisos e mensagens curtas nos primeiros níveis. Evoluir para relatos, artigos, discussões e fontes divergentes. Ensinar gramática e vocabulário a partir do que a tarefa exige e retomar expressões em situações posteriores.
- Passar da compreensão para a prática guiada e a produção. Incluir ao menos uma tarefa por módulo que peça ao aluno ler ou ouvir e depois escrever ou falar. Aumentar a autonomia gradualmente, de localizar informações explícitas a interpretar intenção, comparar fontes e ajustar o registro.
- Dar feedback explicativo nas respostas verificáveis. Em escrita aberta e fala, oferecer modelo e critérios de autoavaliação, como cumprimento da tarefa, clareza e adequação do tom. Reaproveitar o fluxo de rascunho e comparação de Inglês para TI. Contabilizar essas tarefas como prática realizada e calcular os acertos com as questões de resposta verificável.

### Navegação e leitura

1. **Trilha.** Manter o bloco **Hoje** com uma ação principal. Quando houver revisão a retomar ou começar, oferecê-la primeiro e deixar a lição como link secundário. Exibir os seis níveis em links compactos, com seleção visível e um endereço por nível, como `#trilha/a1`. A primeira visita abre o A1. Ao voltar à raiz da trilha, abrir o nível da última lição estudada. Consultar outro nível atualiza a página e o endereço sem alterar a lição indicada para retomada.
2. **Nível.** Mostrar em uma frase o que o aluno poderá fazer, a contagem de lições concluídas e a lista de módulos do nível escolhido. Usar linhas com título, objetivo curto e estado quando relevante. Níveis sem material exibem **Em preparação**. A revisão de hoje reúne habilidades aprendidas em qualquer nível e continua disponível ao trocar de nível.
3. **Lição.** Manter título, objetivo e **Começar prática** ou **Retomar prática** no topo. Na leitura, apresentar primeiro o inglês. No A1 e A2, colocar a tradução dos exemplos junto da frase. Do B1 ao C2, abrir glossário e traduções de apoio sob demanda. Manter **Ouvir** e **Ver transcrição** junto ao trecho correspondente. Reservar infográficos para relações que ganham clareza visual e oferecer vídeos como apoio expansível.
4. **Continuidade.** No resumo, levar para a próxima lição do mesmo nível. Após a última lição, oferecer o desafio de fechamento e, quando publicado, acesso explícito ao nível seguinte. O link de retorno da lição abre o nível correspondente. **Meu progresso** mostra lições concluídas por nível e mantém a agenda global de revisão.

Usar Atkinson Hyperlegible Next na interface e no conteúdo. As lições ficam em uma coluna de até `64ch`, com texto corrido de aproximadamente 19 px e entrelinha de 1,72. Organizar a navegação em um cabeçalho horizontal e separar as seções da lição com espaço e divisórias. Usar fundo claro de tom quente, com uma versão escura que acompanha a preferência do dispositivo. Reservar o destaque verde para ações, seleção e foco. A interface segue em português, com marcação do idioma nos trechos em inglês para leitores de tela.

### Catálogo, desempenho e progresso

- Tornar explícita a hierarquia nível → módulo → lição no catálogo e validar os seis códigos. Fazer uma leitura de compatibilidade para o catálogo atual e manter os JSONs de lição editáveis. Validar antes da publicação IDs únicos, ordem, referências às lições e mídias e a coerência entre índice e conteúdo. Informar arquivo e campo em caso de erro.
- Carregar na abertura um índice com os metadados de navegação. Buscar o JSON completo ao abrir a lição e adiar a consulta dos áudios de outras lições. Na revisão, carregar as habilidades e variantes da fila e da sessão salva antes de recalcular o estado. Preservar itens da fila durante falhas temporárias de carregamento.
- Preservar as rotas das lições e os IDs que ligam notas, rascunhos, atividades e revisões ao `localStorage`. Calcular o progresso por nível a partir dos IDs já concluídos e das lições publicadas naquele nível. Manter as práticas de TI acessíveis em sua seção e vinculá-las aos módulos em que complementarem o objetivo.

### Ordem de entrega

| Entrega | Escopo | Lições acumuladas |
| --- | --- | ---: |
| **1. Trilha por nível** | Agrupar as 13 lições atuais no A1 e A2. Adicionar navegação, estados vazios e catálogo leve com carregamento sob demanda. Validar a retomada com os registros existentes. | 13 |
| **2. A1, A2 e B1** | Publicar primeiro o módulo piloto B1. Ajustar a leitura e a prática com o piloto, adicionar 3 lições A1, 5 A2 e completar as 9 do B1. | 30 |
| **3. B2** | Publicar 9 lições com comparação de fontes, argumentação e recomendações. Testar textos longos e tarefas abertas no celular. | 39 |
| **4. C1 e C2** | Publicar 6 lições C1 e depois 6 C2, com síntese, leitura de implícitos e adaptação de registro. | 51 |

Preparar o desafio de fechamento quando terminar a produção de cada nível. Após cada lote, usar a taxa de conclusão, os erros recorrentes e os acertos sem dica já registrados no navegador para escolher quais lições precisam de revisão ou reforço.

### Critérios de aceite

- **Navegação e retomada.** Abrir um nível por link direto, trocar de nível, atualizar a página e voltar de uma lição. Conferir a primeira visita, níveis em preparação, fechamento de nível e retomada de notas, rascunhos e revisões salvos antes da expansão.
- **Leitura e acesso.** Em 390 × 844 px, mostrar a ação principal e o início da lista do nível publicado na primeira tela. Conferir A1 e C2 em larguras de 320, 390, 768 e 1.440 px, zoom de 200%, navegação por teclado, foco visível e ausência de rolagem horizontal na leitura. Medir contraste de pelo menos 4,5:1 para texto comum e 3:1 para informação visual essencial dos controles. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- **Conteúdo.** Conferir cada unidade com seu objetivo e descritor de referência. Verificar inglês, tradução ou glossário, transcrição dos áudios, respostas equivalentes e critérios de autoavaliação. Completar uma tarefa de cada habilidade por nível e o desafio final.
- **Carga inicial.** Conferir na rede do navegador que abrir a trilha com o catálogo completo busca o índice e os dados necessários à tela. Abrir uma lição e uma revisão em andamento e verificar que o carregamento sob demanda preserva a fila, a posição e o rascunho.

**Implementação local concluída** — O catálogo reúne 51 lições em 18 módulos, seis desafios e 24 novos áudios com transcrição. As três práticas de TI indicam os níveis recomendados e têm links nos módulos correspondentes. O Chromium verificou os seis desafios, a reprodução de áudio, a separação entre acertos e escrita livre, a retomada de rascunhos e uma revisão com registros anteriores. A primeira visita consultou apenas o catálogo para listar as lições. O layout foi conferido em 320, 390, 768 e 1.440 px e com zoom de 200%. O build valida as referências de conteúdo e mídia antes de gerar a versão local.

**Material de apoio completo** — As 51 lições e os seis desafios têm explicação, infográfico com exemplos e vídeos indicados com uma orientação de estudo. O índice dá acesso direto a essas partes. O material antes da prática apresenta um exemplo e oferece o infográfico e os vídeos da lição. Atividades com vídeos próprios exibem a seleção específica. O Chromium conferiu as 57 páginas de lição, o material da prática e o retorno à resposta.
