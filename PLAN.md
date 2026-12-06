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
