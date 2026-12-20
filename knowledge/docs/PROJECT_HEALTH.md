# Project Health

Registro da base de conhecimento IA Know integrada ao `evo-agent` em 2026-12-19.

## Superfície detectada

- Node.js / JavaScript (site estático em VitePress) em `knowledge/`
- Docker / runtime nginx (`knowledge/Dockerfile`, `knowledge/docker/nginx.conf`)
- GitHub Actions: workflows do repositório raiz (`ci.yml`, `validate`/`central-validate`, `security.yml`, `sast.yml`, `docker.yml`)

## Automação presente

- Build do site validado localmente com `cd knowledge && npm ci && npm run docs:build`; a CI dedicada com filtro de paths para `knowledge/**` pode ser adicionada em um workflow próprio.
- Workflows de validação, segurança e SAST do repositório raiz continuam usando os workflows reutilizáveis de `juninmd/base-actions@main`.
- Política de segurança e licença preservadas em `knowledge/SECURITY.md` e `knowledge/LICENSE`.

## Comandos disponíveis

A partir de `knowledge/`:

- `npm run docs:build` — compila o VitePress para `docs/.vitepress/dist`
- `npm run docs:dev` — servidor local em `http://localhost:5173`
- `npm run docs:preview` — serve o build de produção

Na raiz do `evo-agent`, os mesmos comandos ficam disponíveis como
`npm run knowledge:dev`, `npm run knowledge:build` e `npm run knowledge:preview`.

## Acompanhamentos

- Manter as versões de dependências revisadas manualmente.
- Manter segredos fora do git.
- Revisar o `fail-semgrep` do SAST raiz após triagem.
