<div align="center">

# evo-agent

**Um jornal diário sobre IA e agentes de código, em português, escrito e publicado por um agente.**<br/>
Ele coleta releases, papers e comunidades, seleciona o que importa, publica no GitHub Pages e avisa no Telegram. Cada destaque guarda o link e o trecho da fonte.

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-blue)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-22%2B-green)](https://nodejs.org/)
[![Biome](https://img.shields.io/badge/Lint-Biome-60a5fa)](https://biomejs.dev/)
[![Tauri](https://img.shields.io/badge/Console-Tauri%202-24c8db)](desktop/README.md)

<br/>

<img src="docs/prints/gazeta.png" alt="Edição da Gazeta dos Agentes: manchete, resumo em três frases, o que observar e seis editorias" width="860" />

<sub>A edição diária, gerada pelo renderizador do projeto com notícias de exemplo.</sub>

</div>

<table>
<tr>
<td width="50%"><img src="docs/prints/console-visao-geral.png" alt="Console desktop com saúde, contadores e execução manual" /><br/><b>Console</b>: saúde do agente, edições de hoje e disparo manual.</td>
<td width="50%"><img src="docs/prints/console-edicoes.png" alt="Lista de edições com a evidência preservada de cada publicação" /><br/><b>Edições</b>: cada publicação com a fonte e o trecho que a sustenta.</td>
</tr>
</table>

> Agente: copie `.env.example` para `.env`, rode `npm ci && npm run build` e `npm start`.
> Só ver o console, sem agente nem token: em `desktop/`, `npm ci && npx playwright install chromium && npm run e2e` roda a interface real com dados de exemplo e grava as telas em `docs/prints/`.

---

## Visão geral

O repositório reúne duas aplicações complementares:

| Parte | Onde fica | O que faz |
|---|---|---|
| **evo-agent** | `src/`, `desktop/` | Agente de publicação com auto-aprimoramento, API REST, console desktop Tauri e publicação no GitHub Pages |
| **IA Know** | `knowledge/` | Base de conhecimento em VitePress sobre LLMs, agentes, AGI, ferramentas e boas práticas, com glossário e papers |

## Arquitetura

```mermaid
flowchart TD
    subgraph Crawler
        RSS[RSS Feeds]
        GN[Google News]
        SX[SearXNG]
        RC[Reddit Community Signals]
    end

    Crawler -->|articles, signals| SQLite[(SQLite)]
    SQLite -->|context| Improver[Agent Improver]
    Improver -->|system prompt, keywords| SQLite
    SQLite -->|recent articles, snippets| Writer[Article Writer]
    Writer -->|markdown content| Publisher[GitHub Pages Publisher]
    Publisher -->|Jekyll assets, markdown| GH[gh-pages branch]
    Publisher -->|published URL| Notifier[Telegram Notifier]
    SQLite -->|read-only| API[REST API]
    API --> Console[Console desktop Tauri]
```

## Funcionalidades

- **Coleta multi-fonte**: RSS/HTML, busca por palavra-chave no Google News, SearXNG para Reddit/X.com, Hacker News, TabNews (só posts de IA), GitHub Trending, repositórios de skills de agentes (GitHub `topic:agent-skills`, ordenados por estrelas, com README), Hugging Face Daily Papers (ranqueado por votos), modelos em alta no Hugging Face, lançamentos de modelos dos grandes laboratórios (catálogo OpenRouter, últimos 14 dias), release notes de coding agents (Claude Code, Codex, Gemini CLI, Copilot CLI, Cursor, MCP), release notes da plataforma Claude (API, Console e SDKs, lidas do Markdown oficial), changelogs oficiais das APIs da OpenAI e do Gemini (também do Markdown oficial, com datas de desligamento), changelogs de Windsurf e notícias de xAI, Ollama e Meta AI (feeds espelhados em `Olshansk/rss-feeds`), servidores novos do MCP Registry com repositório público e pacote instalável, histórico diário de estrelas do GitHub Trending (velocidade em 7 dias e data de criação) e análise de sinais da comunidade no Reddit. Itens de feed com mais de 14 dias são ignorados e corpos Atom preenchem snippets vazios
- **Ciclo de auto-aprimoramento**: o system prompt e as palavras-chave de busca evoluem a partir do conteúdo ingerido
- **Orquestração confiável**: ciclos sobrepostos são pulados e cada execução fica registrada no SQLite
- **Pontuação editorial**: recência, engajamento, autoridade da fonte, diversidade e evidência entre fontes definem a seleção
- **Proveniência da evidência**: cada destaque selecionado preserva URL da fonte, título e trecho de apoio
- **Auto-aprimoramento com guarda**: candidatos de prompt são pontuados, versionados, promovidos só sem regressão e podem sofrer rollback
- **Geração de artigos**: uma edição diária longa (sem repetir fontes no dia) e relatórios semanais/periódicos em pt-BR via LLM, com evidência ampliada de Reddit/comunidade quando disponível
- **Semana de IA** (`AI_WEEK`): um resumo por semana com modelos novos, novidades nas APIs, agent harnesses, skills, plugins, hooks, prompts e ferramentas em alta. As release notes de cada harness viram uma entrada por produto, sem correções nem chores, e as linhas sobre skills, plugins e hooks vão para as seções deles. Os repositórios são ordenados por estrelas ganhas na semana, não pelo total, e não se repetem por quatro edições. Repositório com muitas estrelas e quase nenhum fork, repositório novo sem licença reconhecida e pacote de jailbreak ficam de fora; os demais saem marcados como não auditados
- **Skill da semana** (`SKILL_WEEK`): uma aula prática por semana, com passo a passo, exercício e armadilhas. Todo bloco de código e todo comando precisa existir na fonte, senão a aula é descartada e a edição sai sem ela. Não há cota de tópicos: cada item recebe nota de 0 a 10 (executável, tração, transferível entre harnesses, novo nos últimos 60 dias, mensurável) e cai em uma faixa, "Experimente" (card com comando ou artefato) ou "Fique sabendo" (uma linha). Um orçamento de cerca de 12 min de leitura rebaixa itens de faixa em vez de cortá-los. Posts de Reddit, HN e Google News só viram item com repositório, docs ou release por trás; debates entram agregados no "Termômetro"; pré-releases, notícias de negócio e repetidos são descartados e contados no rodapé. O "Placar" traz os repositórios de skills mais estrelados e o índice da Artificial Analysis
- **Material completo das fontes**: além do resumo, o crawler guarda o corpo de feeds e READMEs em Markdown com os blocos de código (coluna `body`, até 12 mil caracteres) e os links externos de posts do Reddit
- **Ebook vivo**: manual semanal e refinável de desenvolvimento assistido por IA, publicado no GitHub Pages
- **Publicação atômica no GitHub Pages**: artigo, layouts e índices entram em um único commit
- **Páginas descobríveis**: URL canônica, metadados Open Graph/Twitter, feed Atom e sitemap em toda página publicada, mais feeds por tema em `feeds/claude.xml`, `feeds/modelos.xml` e `feeds/repos.xml`
- **Feedback no Telegram**: cada destaque do `DEV_BRIEF` tem 👍 / 👎 / já sabia; o `CRAWL` horário lê os votos por `getUpdates` (sem webhook), aceita só cliques do chat configurado e transforma o saldo por fonte num peso que reordena o `DEV_BRIEF` e soma ±1 na nota da `SKILL_WEEK`. Se o bot tiver webhook ativo, o Telegram recusa `getUpdates` e os votos não são lidos
- **Escape por construção**: títulos e resumos coletados são escapados em HTML nos layouts Jekyll e achatados no front matter YAML
- **Outbox do Telegram**: entregas falhas são retentadas com backoff exponencial (respeitando o `retry_after` do Telegram) e isoladas em dead-letter após 5 tentativas; erro permanente (400, 401, 403, 404) vai direto para lá; o job horário `CRAWL` drena a fila em produção, e avisos não entregues em 24h são suprimidos em vez de enviados atrasados
- **Saúde operacional**: logs estruturados, métricas persistentes, alertas de fonte primária e um comando de health legível por máquina
- **Fallback Playwright stealth**: busca automática via navegador quando fontes RSS respondem 403/429

---

## Base de conhecimento IA Know

[`knowledge/`](knowledge/README.md) é um site estático em VitePress sobre LLMs, agentes, ferramentas de código e boas práticas, com glossário e catálogo de papers. Tem pacote npm, Dockerfile e README próprios, e não depende do agente.

<img src="knowledge/assets/screenshots/home.png" alt="Página inicial do IA Know com os botões Começar e Glossário e três cartões de seção" width="640" />

```bash
npm --prefix knowledge ci
npm run knowledge:dev        # http://localhost:5173
npm run knowledge:build      # gera knowledge/docs/.vitepress/dist
```

Conteúdo, Docker, estrutura e como contribuir: [`knowledge/README.md`](knowledge/README.md).

---

## Requisitos

- Node.js 22 ou superior (a CI usa 22; o Dockerfile do agente compila na imagem `mcr.microsoft.com/playwright` e roda em `ubuntu:24.04` só com o `chromium-headless-shell`; o Dockerfile da base de conhecimento compila em `node:22-alpine` e serve com `nginx:alpine`)
- npm (o repositório usa `package-lock.json` na raiz e em `knowledge/`)
- Toolchain nativa para compilar `better-sqlite3` (compilador C/C++ e Python 3), caso não haja binário pré-compilado para a plataforma
- Opcional, só para o console desktop: Rust estável e as dependências do Tauri 2 (ver [`desktop/README.md`](desktop/README.md))

## Instalação

```bash
git clone git@github.com:juninmd/evo-agent.git
cd evo-agent
cp .env.example .env
# Edite o .env com suas credenciais
npm ci
npm run build
```

Use `npm ci` sem `--legacy-peer-deps`: com a flag, o peer `zod` exigido por `@ai-sdk/provider-utils` não é instalado e o processo compilado falha ao iniciar com `ERR_MODULE_NOT_FOUND`.

`@juninmd/digest-kit` é um pacote público no npm: não é preciso token de registry para instalar nem para construir a imagem.

## Configuração

As variáveis vêm do ambiente ou de um `.env` na raiz (use `.env.example` como modelo). Nunca commite valores reais.

| Variável | Obrigatória | Padrão | Descrição |
|---|---|---|---|
| `LITELLM_API_BASE` | Não | `http://litellm.ai.svc.cluster.local:4000/v1` | URL base do LiteLLM; fora do cluster, defina para o seu gateway (ex.: `http://localhost:4000/v1`) |
| `LITELLM_API_KEY` | Não | `no-key` | Chave de API do LiteLLM |
| `LITELLM_MODEL` | Não | `cloud/auto` | Modelo primário; `cloud/auto` é a cadeia do LiteLLM que decide o provider |
| `READER_STACK` | Não | `typescript,nestjs,python,kubernetes,claude code,mcp` | Termos da sua stack, separados por vírgula: dão bônus no ranking do `DEV_BRIEF` e da `SKILL_WEEK` |
| `DEV_BRIEF_TRANSLATE` | Não | `false` | `true` reescreve título e frase de cada item do `DEV_BRIEF` em pt-BR via LiteLLM (uma chamada por edição); sem resposta válida, o item mantém o texto da fonte. Exige as variáveis `LITELLM_*` no CronJob |
| `SKILL_WEEK_MODEL` | Não | vazio | Modelo tentado primeiro na aula da `SKILL_WEEK`; vazio usa `LITELLM_MODEL` e os fallbacks |
| `LITELLM_FALLBACK_MODELS` | Não | — | Modelos de fallback (diferentes do primário) separados por vírgula, usados se o primário falhar, estourar o tempo ou vier vazio. A cadeia do `cloud/auto` já roda no LiteLLM |
| `LITELLM_MAX_OUTPUT_TOKENS` | Não | `12000` | Máximo de tokens de saída por requisição |
| `LITELLM_TIMEOUT_MS` | Não | `300000` | Timeout da requisição ao LiteLLM, em milissegundos |
| `EMBEDDING_MODEL` | Não | `local/nomic-embed` | Modelo de embedding (endpoint `/embeddings` do LiteLLM; no cluster, `local/nomic-embed` é o Ollama `ollama-embed`, sem cota) usado para deduplicar notícias por significado, na edição e contra edições recentes; vazio desliga e volta à similaridade de título |
| `EMBEDDING_TIMEOUT_MS` | Não | `20000` | Timeout por lote de embeddings; falha abre um circuito de 5 min e o ciclo segue sem embeddings |
| `EMBEDDING_DUP_THRESHOLD` | Não | `0.88` | Similaridade de cosseno a partir da qual duas notícias contam como a mesma história |
| `TELEGRAM_BOT_TOKEN` | Sim | — | Token da Bot API do Telegram |
| `TELEGRAM_CHAT_ID` | Sim | — | ID do chat/grupo de destino no Telegram |
| `GITHUB_TOKEN` | Sim | — | PAT do GitHub com escrita no repositório |
| `GITHUB_OWNER` | Sim | — | Usuário ou organização no GitHub |
| `GITHUB_REPO` | Sim | — | Nome do repositório do Pages |
| `GITHUB_BRANCH` | Não | `gh-pages` | Branch de destino do conteúdo publicado |
| `CRAWL_INTERVAL_MINUTES` | Não | `40` | Intervalo entre os ciclos de aprendizado no modo daemon; aceita mais de 60 e frações |
| `ARTICLE_CRON` | Não | `0 8,13,18 * * *` | Cron das edições diárias (uma edição por horário) |
| `MODEL_ALERT_CRON` | Não | `*/30 * * * *` | Cron do alerta de novos LLMs (catálogo OpenRouter, grandes fornecedores, Telegram) |
| `DAILY_EDITIONS` | Não | `1` | Edições publicadas por dia; uma varredura às 22h preenche horários perdidos |
| `SEARXNG_URL` | Não | `http://searxng.searxng.svc.cluster.local` | URL da instância SearXNG |
| `API_HOST` | Não | `127.0.0.1` | Endereço de bind do `RUN_MODE=API` |
| `API_PORT` | Não | `8787` | Porta do `RUN_MODE=API` |
| `API_TOKEN` | Só `API` | — | Bearer token de `/api/v1`; a API se recusa a iniciar sem ele |
| `API_ALLOW_RUNS` | Não | `false` | Habilita `POST /api/v1/runs` |
| `API_RUN_TIMEOUT_MS` | Não | `7200000` | Tempo máximo de um ciclo disparado pela API (2 h); passou disso, é encerrado e libera o próximo |
| `API_CORS_ORIGINS` | Não | — | Origens de navegador permitidas, separadas por vírgula |
| `RADAR_CRON` | Não | `0 21 * * *` | Cron da edição Radar |
| `REDDIT_COMMENTS_ENABLED` | Não | `false` | Busca threads de comentários do Reddit, só nas comunidades de foco (ClaudeCode, LocalLLaMA, codex, vscode, GithubCopilot); desligado porque o `.json` do post responde 403 em IPs de datacenter e gasta o orçamento compartilhado por IP |
| `HF_API_KEY` | Não | — | Token do Hugging Face para a marcação de entidades com GLiNER; vazio desabilita |
| `GLINER_MODEL` | Não | `urchade/gliner_multi-v2.1` | Modelo GLiNER usado quando `HF_API_KEY` está definida |
| `BACKFILL_START` / `BACKFILL_END` | Não | — | Intervalo de dias do `npm run backfill:articles` quando não passado como argumento |
| `OPENCODE_API_KEY` / `OPENCODE_MODEL` | Não | — | Aliases legados de `LITELLM_API_KEY` / `LITELLM_MODEL` |
| `TZ` | Não | `America/Sao_Paulo` | Fuso de todos os crons e da chave do dia da edição diária |
| `LOG_LEVEL` | Não | `info` | Verbosidade dos logs (`debug`, `info`, `warn`, `error`, em qualquer caixa). Valor desconhecido vira `info`, com aviso |
| `LOG_FORMAT` | Não | `json` | Logs estruturados `json` ou saída local `text`. Valor desconhecido vira `json`, com aviso |
| `DB_PATH` | Não | `data/knowledge.db` | Caminho do banco SQLite |

## Modos de execução

Defina `RUN_MODE` para controlar a execução (`npm start -- --help` imprime esta lista):

| Modo | Comportamento |
|---|---|
| `DAEMON` (padrão) | Roda o ciclo de aprendizado na hora e a cada `CRAWL_INTERVAL_MINUTES`; agenda via cron as edições diárias e o relatório semanal |
| `CRAWL` | Um ciclo de coleta + aprimoramento, drena o outbox do Telegram, envia os alertas instantâneos (modelo novo, nota de release do Claude, remoção a até 7 dias) e lê os votos do Telegram, e sai |
| `DAILY` | Gera e publica um artigo diário (preenche o orçamento de edições do dia um horário por vez) e sai |
| `DAILY_SWEEP` | Publica o que falta do orçamento de edições de hoje, recuperando um horário que falhou antes; não faz nada se o dia está completo |
| `RADAR` | Publica o radar entre fontes (tabelas determinísticas mais uma leitura escrita pelo modelo, sem portão editorial) e sai |
| `TECHLEAD` | Publica o digest para tech leads e sai |
| `AI_WEEK` | Publica a "Semana de IA" dos últimos 7 dias como `aiweek-<data>` e sai, com um card no Telegram de uma linha por seção; no `DAEMON` roda aos domingos às 10h. As frases vão para pt-BR via LiteLLM e, sem resposta válida, ficam no texto da fonte. Na primeira edição só entram repositórios criados nos últimos 30 dias, porque o ganho semanal dos antigos depende do histórico que o `CRAWL` começa a gravar. Falha só quando não há nenhuma novidade |
| `SKILL_WEEK` | Publica a "Skill da semana" (aula prática + itens verificados em faixas, Placar e Termômetro) como `skillweek-<data>` e sai; no `DAEMON` roda aos sábados às 10h; falha só quando nenhum item da semana passa no filtro |
| `DEV_BRIEF` | Publica o "Radar dev" curto do dia como `devbrief-<data>`: O que vai quebrar (deprecações com data de Claude, OpenAI e Gemini), Novidades do Claude (release notes da API, SDKs, Claude Code), Changelogs das empresas (APIs da OpenAI e do Gemini, Cursor, GitHub, Codex/Gemini/Copilot CLI, Windsurf; um por empresa antes de repetir), Modelos novos (tabela com preço, contexto, pesos e onde rodar), O que a comunidade está discutindo (Reddit, HN, TabNews e Lobsters das últimas 24 h, por votos e comentários; um por fórum antes de repetir), Repositórios em alta (estrelas/dia em 7 dias, novo ou veterano, comando de instalação) e Ferramentas novas (MCP Registry, skills). Envia no Telegram só os 8 destaques, numerados, com botões 👍 / 👎 / já sabia por item, e sai; falha só quando nenhuma seção tem item |
| `DEV_TIPS` | Transforma as release notes da semana de Claude Code, VS Code e OpenCode em dicas práticas (o que mudou, como usar, boa prática), publicadas como `devtips-<data>`, e sai; falha sem candidatos e cai para um ranking quando a saída do modelo cita algo fora do material |
| `WEEKLY` | Gera e publica um artigo semanal e sai |
| `BIWEEKLY` | Gera e publica um relatório quinzenal e sai |
| `MONTHLY` | Gera e publica um relatório mensal e sai |
| `BIMONTHLY` | Gera e publica um relatório bimestral e sai |
| `SEMESTER` | Gera e publica um relatório semestral e sai |
| `EBOOK` | Refina e publica o manual vivo de desenvolvimento assistido por IA e sai |
| `MODEL_ALERTS` | Consulta o catálogo OpenRouter uma vez e envia um alerta no Telegram por novo LLM de grande fornecedor, e sai (precisa só das credenciais do Telegram; a primeira execução grava a linha de base em silêncio) |
| `API` | Serve a API REST somente leitura consumida pelo console desktop (`docs/API.md`); precisa só de `API_TOKEN` |

## Uso

```bash
npm run dev                    # modo watch com tsx
npm start                      # roda a saída compilada (RUN_MODE=DAEMON por padrão)
RUN_MODE=CRAWL npm start       # um ciclo de coleta e sai
npm run health                 # emite o JSON de saúde operacional
npm run prompt:rollback        # restaura o system prompt promovido anterior
npm run edition -- list        # busca, reenfileira, retrata e repontua edições publicadas
npm run backfill:articles -- 2026-06-01 2026-06-11 # publica edições históricas sem spam no Telegram
npm run smoke:reddit-comments  # testa o coletor de sinais do Reddit com banco isolado
npm run knowledge:dev          # dev server do IA Know (requer deps em knowledge/)
npm run knowledge:build        # build de produção do IA Know
npm run knowledge:preview      # preview do build do IA Know
```

Saídas reais de `--help` e `npm run health` (banco vazio) estão em [`docs/terminal.txt`](docs/terminal.txt). Em banco vazio o health responde `critical`, o que é esperado: ainda não há ciclo nem artigo.

## Testes, lint e build

```bash
npm test                  # vitest run (suíte do agente)
npm run test:coverage     # testes com os pisos de cobertura do repositório
npm run benchmark:editorial # corpus determinístico de regressão editorial
npm run lint              # Biome (biome check src/)
npm run lint:fix          # corrige o que o Biome corrige sozinho
npm run build             # tsc + cópia de src/publisher/assets para dist/

cd knowledge
npm ci
npm run docs:build        # build do site VitePress (knowledge/docs/.vitepress/dist)
```

O console desktop tem pacote e gate próprios (ver abaixo).

## Console desktop

`desktop/` é um app Tauri 2 + React 19 + Tailwind v4 que lê a API REST do agente: saúde, edições publicadas com a evidência preservada, saúde das fontes, histórico de ciclos, versões de prompt e métricas, além de execuções de ciclo sob demanda (opcional). O token fica no processo Rust e nunca chega ao webview.

```bash
RUN_MODE=API API_TOKEN=<segredo> npm start   # na raiz do repositório
cd desktop && npm install && npm run tauri dev
```

Os prints em [`docs/prints/`](docs/prints/) são regenerados pelo `npm run e2e` do `desktop/`.

Veja [`desktop/README.md`](desktop/README.md) para o app e [`docs/API.md`](docs/API.md) para o contrato REST.

## Estrutura do projeto

```
src/
  api/                  # RUN_MODE=API: servidor node:http, auth, rotas e disparo de execuções
  index.ts              # Ponto de entrada, agendamento cron, modos de execução
  config.ts             # Leitura do ambiente, validação, config congelada
  crawler/
    index.ts            # RSS, Google News, SearXNG, HN/TabNews e crawlAll
    agent-sources.ts    # Releases de coding agents, SDKs de agentes, feeds de praticantes
    feed-items.ts       # Janela de recência, seleção mais novo primeiro, fallback de resumo
    hf-papers.ts        # Hugging Face Daily Papers ranqueado por votos
    model-launches.ts   # Modelos em alta no HF + lançamentos de modelos (OpenRouter)
    agent-kits.ts       # Estrelas por dia de skills, plugins, hooks e prompts (busca por tópico no GitHub)
    agent-skills.ts     # Repositórios de skills de agentes (GitHub topic:agent-skills + README)
    reddit.ts           # Ritmo, rate limit e sinais da comunidade do Reddit
    reddit-smoke.ts     # Smoke test isolado dos sinais do Reddit
  knowledge/
    store.ts            # Persistência SQLite (artigos, snippets, estado, log de publicação)
  agent/
    improver.ts         # Auto-aprimoramento: atualiza prompt e palavras-chave a partir das fontes recentes
    writer.ts           # Geração de artigos e relatórios semanais via LLM
    ebook.ts            # Refino do manual vivo
    ai-week/            # Semana de IA: release notes por harness, repositórios em alta, página e card
    skill-week/         # Skill da semana: nota, faixas sem cota, aula com código ancorado na fonte
    editorial-renderer.ts # Renderização determinística de artigos e citações
    prompt-policy.ts    # Política de promoção e rollback de prompts
  newspaper/
    edition.ts          # Baldes do radar + leitura -> manchete, editorias, matérias
    images.ts           # URLs de imagem de cartão a partir de ids GitHub/Hub validados (allowlist de hosts)
    inline.ts           # Parser da leitura e markdown inline escapado
    render.ts           # Página HTML standalone (documento do site ou fragmento embutível)
    styles.ts           # CSS do jornal com tokens claro/escuro
  publisher/
    github.ts           # Transação atômica na API do GitHub e publicação
    site-renderer.ts    # Scaffold Jekyll, layouts, CSS e renderização dos índices
  notifier/
    telegram.ts         # Notificações pela Bot API do Telegram
    outbox.ts           # Política de retry e dead-letter
  observability/
    health.ts           # Avaliação de saúde operacional
  utils/
    ai.ts               # Wrapper do cliente LiteLLM para geração de texto
    logger.ts           # Níveis de log com timestamp via console
```

## Site publicado

Os artigos ficam em `https://<GITHUB_OWNER>.github.io/<GITHUB_REPO>/` com:

- Alternância de tema claro/escuro (persistida em `localStorage`)
- Arquivo de artigos agrupado por ano e mês
- Seção de relatórios semanais
- Edição diária do jornal em `jornal/<YYYY-MM-DD>.html` ("Gazeta dos Agentes"), publicada no mesmo commit do radar e linkada a partir dele: manchete, TL;DR, uma editoria por balde do radar e imagens de cartão derivadas de URLs do GitHub e do Hugging Face (sem raspar páginas)
- Botão de download do Markdown por artigo
- Tipografia responsiva (Source Serif 4 no corpo, IBM Plex Mono no código, IBM Plex Sans na UI)

## Gates de CI

| Workflow | Job | O que checa |
|---|---|---|
| `ci.yml` | `test` | Node 22: `npm ci --legacy-peer-deps`, lint (Biome), build, `npm test`, `benchmark:editorial`, `test:coverage` e `npm audit --omit=dev --audit-level=moderate` |
| `ci.yml` | `desktop` | Em `desktop/`: lint (`tsc --noEmit` + Biome), `npm test`, build, `npm run e2e` (Playwright) e `npm audit` (não bloqueante) |
| `ci.yml` | `desktop-rust` | Em `desktop/src-tauri`: `cargo fmt --check`, `cargo clippy -D warnings` e `cargo test --locked` |
| `ci.yml` | `docker` | Constrói a imagem do agente no pull request e roda smoke dentro dela: `node --version`, `better-sqlite3` nativo e lançamento do Chromium headless |
| `ci.yml` | `gitleaks` | Varredura de segredos no histórico completo |
| `docker.yml` | build | Constrói e publica `ghcr.io/juninmd/evo-agent` pelo workflow reutilizável `juninmd/base-actions` (push na `main`) |
| `security.yml` | scan | Scan de segurança pelo workflow reutilizável `juninmd/base-actions` (push na `main` e `workflow_dispatch`) |
| `sast.yml` | sast | SAST pelo workflow reutilizável `juninmd/base-actions` (push na `main` e `workflow_dispatch`) |
| `central-validate.yml` | validate | Validação central via workflow reutilizável `juninmd/base-actions` (pull requests) |
| `comments-scan.yml` | comments | Varredura de segredos em issues, PRs, reviews e comentários pelo workflow reutilizável `juninmd/base-actions` |
| `knowledge.yml` | build | Em `knowledge/`: `npm ci` e `npm run docs:build` (VitePress), com path filter `knowledge/**`, no pull request e push na `main` |

Os workflows reutilizáveis de `juninmd/base-actions` são referenciados por `@main`, nunca por SHA. Ações de terceiros são fixadas por SHA com comentário de versão. A base de conhecimento em `knowledge/` é validada com `cd knowledge && npm ci && npm run docs:build`.

## Deploy

A imagem Docker do agente é publicada em `ghcr.io/juninmd/evo-agent:latest`. Os manifestos Kubernetes ficam em um repositório separado, `app-charts/evo-agent/`. Segredos são injetados pelo ambiente — nunca commite `.env` nem credenciais neste repositório.

A base de conhecimento IA Know tem Dockerfile próprio em `knowledge/Dockerfile` (build VitePress em Node 22 + runtime nginx non-root com `knowledge/docker/nginx.conf`), construído localmente com `docker build -t evo-agent-knowledge knowledge/`.

## Qualidade de código (SonarQube Cloud)

O `sonar-project.properties` configura análise do SonarQube Cloud via CI, com cobertura (`coverage/lcov.info` gerado por `npm run test:coverage`). O passo de scan na CI ainda não está habilitado; antes de adicioná-lo:

1. No SonarQube Cloud, crie o projeto `juninmd_evo-agent` na organização `juninmd` (público).
2. No projeto, **Administration → Analysis Method**: desligue **Automatic Analysis** (conflita com a análise via CI).
3. Gere um token e salve como secret do repositório `SONAR_TOKEN`.

## Segurança

- `.env` fora do controle de versão
- Tokens nunca são logados nem expostos
- Sandbox do navegador habilitado (sem `--disable-web-security`)
- Handlers de sinal fecham o SQLite com segurança no shutdown
- Conteúdo dos artigos envolvido em `{% raw %}` para evitar injeção de Liquid no Jekyll
- A base de conhecimento inclui orientações de segurança em `knowledge/docs/praticas/seguranca.md` e política própria em `knowledge/SECURITY.md`

Detalhes operacionais e checagens no estilo SLO estão em [`docs/OPERATIONS.md`](docs/OPERATIONS.md).

## Como contribuir

1. Abra uma issue antes de uma mudança grande.
2. Agente e console: os comandos e as regras estão em [`AGENTS.md`](AGENTS.md). Mudança de tela leva as capturas novas de `docs/prints/`.
3. Conteúdo da base de conhecimento: veja [`knowledge/README.md`](knowledge/README.md#-como-contribuir).

## Licença

A base de conhecimento IA Know (originalmente `juninmd/ia-know`) está licenciada sob a Licença MIT — veja [`knowledge/LICENSE`](knowledge/LICENSE) para detalhes.

## Autor

**juninmd**

- GitHub: [@juninmd](https://github.com/juninmd)
