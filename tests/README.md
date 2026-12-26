# Verificação automatizada

Use Node.js com o pacote `playwright` disponível. Instale as dependências com `npm install` e o navegador com `npx playwright install chromium`.

Execute a partir da raiz do projeto. Em um terminal, inicie `npm run serve` (porta 3000). Em outro, execute `npm test`, `npm run test:edge` e `npm run test:offline`.

Defina `ESTUDIO_CHROMIUM` apenas quando precisar indicar manualmente o executável do Chromium. Defina `ESTUDIO_URL` para testar outra URL ou servidor.

As capturas temporárias ficam em `work/`, criada automaticamente. Os testes usam dados isolados no navegador. O teste offline atende os arquivos estáticos pelo próprio Playwright e bloqueia origens externas.
