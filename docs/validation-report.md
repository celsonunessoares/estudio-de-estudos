# Relatório de validação · Estúdio de Estudos 1.0.0

**Ambiente testado** — Chromium headless, Playwright, Node.js 24 e servidor HTTP local para os testes interativos. Capturas inspecionadas em 1440 × 960 e 390 × 844, incluindo painel claro, painel escuro e resolução.

| Área | Resultado observado |
| --- | --- |
| Abertura e navegação | Banco inicialmente vazio. Menu recolhido e tema escuro persistiram depois da atualização. Perfil, identificação acadêmica e metas foram exibidos após salvar. |
| Banco e importação | Cadastro e edição manuais. Exclusão confirmada. Arquivo com 122 registros resultou em 120 aceitos e 2 rejeitados. Exportação e leitura de 120 registros em CSV. Pesquisa pelo cabeçalho. |
| Embaralhamento | Uma tentativa de 120 manteve IDs únicos e ordem diferente da ordem do banco. Alternativas permaneceram na mesma ordem após recarregar. Gabarito exibido com 30 posições por letra. Os quatro blocos ficaram com 6 fáceis, 18 médias e 6 difíceis cada. |
| Resolução integral | 120 respostas confirmadas pela interface, com 119 acertos e 1 erro induzido. Foram verificados o bloqueio após confirmação, o destaque da resposta, o BIZU, os quatro comentários e o resultado agregado. |
| Caderno e desempenho | O erro induzido apareceu no caderno e no painel. Revisão manual, favoritos e desempenho foram conferidos. |
| Cronômetros | Pausa individual persistida após recarregar, expiração com estado distinto e ocultação da correção no modo avaliação antes de finalizar. Um segundo teste confirmou encerramento total de um conjunto de 240 questões sem registrar erros em questões esgotadas. |
| Materiais e cartões | Um arquivo Markdown foi importado como texto. Uma cadeia com código HTML permaneceu visível como texto no conteúdo. Um cartão classificado com bom domínio recebeu intervalo de três dias. |
| Backup e reset | Backup completo exportado. Reset apagou respostas e preservou o banco. Restauração recuperou 120 respostas da primeira tentativa, um material e um cartão. |
| Responsividade e teclado | Dez rotas verificadas sem rolagem horizontal em 390 px e repetidas em 320 px com fonte a 150%. Menu móvel abriu e fechou por Escape. O teste integrado não registrou erros JavaScript. |
| Recursos locais e modo offline | HTML, CSS e JavaScript são arquivos separados. Com a rede externa bloqueada, todos os recursos locais carregaram, o tema foi salvo e recuperado após recarregar. |

## Limites da validação

Como o HTML referencia folhas de estilo e scripts externos locais, execute a aplicação por HTTP em vez de abrir via `file://`. O teste offline atende os arquivos estáticos locais por interceptação controlada e bloqueia origens externas.

Os testes usaram questões sintéticas temporárias, em um contexto isolado. Nenhuma delas foi incluída no banco da entrega. O anexo consistia na especificação do software. A validação acadêmica de gabaritos, distratores e referências dependerá do conteúdo cadastrado. A auditoria estatística foi exercitada sobre as 480 alternativas de teste para verificar os cálculos e a interface. Não foi realizada certificação WCAG nem verificação em todos os navegadores e dispositivos.

A versão usa gravação local e backups manuais. O acesso ao gabarito via dados locais é possível. Não há integração de IA, validação automática de fontes, sincronização remota ou importação de PDF, DOCX e HTML.
