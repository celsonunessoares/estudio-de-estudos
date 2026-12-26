# Estúdio de Estudos

Aplicação web estática para cadastro, estudo, simulação e revisão de conteúdo. Funciona sem backend ou integração externa: os dados são armazenados no `localStorage` do navegador e podem ser exportados em backup.

## Executar

### Servidor local

```powershell
npm run serve
```

Abra `http://127.0.0.1:3000/`. Como o HTML carrega CSS e JavaScript em arquivos externos, execute-o por um servidor local em vez de abrir diretamente via `file://`.

## Estrutura

```text
index.html            Estrutura HTML e referências aos recursos
src/
  styles/main.css     Estilos responsivos e temas
  scripts/
    config.js         Versão, armazenamento e constantes
    core.js           Estado, validação e utilidades
    ui.js             Renderização e componentes compartilhados
    content.js        Questões, materiais e flashcards
    study.js          Tentativas, seleção e correção
    settings.js       Configurações e perfil
    io.js             Importação, exportação e backup
    app.js            Navegação e eventos
data/templates/       Modelos JSON e CSV
tests/                Testes Playwright
docs/                 Relatórios de validação
```

## Dados

- Questões, tentativas e preferências continuam em `localStorage` até uma integração por registro ser aplicada.
- Materiais podem ser persistidos no Supabase, com metadados na tabela `public.materiais` e arquivos no bucket privado `materiais`.
- Limpar dados do navegador não remove materiais publicados no Supabase.

## Variáveis e configuração

O projeto já contém uma configuração pública do Supabase em `src/scripts/config.js`. `.env.example` documenta os nomes das variáveis.
Nunca coloque `service_role`, secret key ou chaves administrativas no frontend.

Use `ESTUDIO_URL` para apontar testes para outra URL e `ESTUDIO_CHROMIUM` para indicar manualmente o executável do Chromium.

## Publicação com Supabase e Vercel

1. No Supabase, abra **SQL Editor** e execute `supabase/setup.sql`.
2. Em **Authentication > Providers > Email**, habilite o login por e-mail e confirme se a confirmação de e-mail atende a sua operação.
3. Cadastre usuários em **Authentication > Users**.
4. Em **Table Editor > profiles**, defina `role=admin` para o administrador, `publisher` para quem pode publicar ou `member` para leitura.
5. O frontend já usa a URL e a Publishable key pública configuradas em `src/scripts/config.js`.
6. Implante a pasta na Vercel ou Netlify. Para Vercel: `npx vercel --prod`.
7. No provedor de hospedagem, configure o domínio personalizado e HTTPS; ambos devem ser gerenciados pelo provedor.

### Publicar materiais

Crie antes o bucket privado `materiais` em **Storage > New bucket**. Configure limite de 100 MB e mantenha o bucket privado.

Entre pelo ícone de acesso administrativo usando o e-mail e senha da conta. Contas `admin` e `publisher` podem enviar arquivos.
O conteúdo é limitado a 100 MB e aceita PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, JPG/JPEG, PNG, GIF, WebP, MP4, WebM, MOV, AVI, TXT, MD, ZIP e RAR.
Contas `member` entram pelo mesmo fluxo e podem visualizar e baixar materiais; não podem editar ou excluir.

## Testes

```powershell
npm install
npx playwright install chromium
npm test
npm run test:edge
npm run test:offline
```

Detalhes e limitações estão em [tests/README.md](./tests/README.md) e [docs/validation-report.md](./docs/validation-report.md).
