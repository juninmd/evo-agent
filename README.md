<div align="center">

<img src="knowledge/assets/icon.svg" alt="Ícone do IA Know" width="96" height="96" />

# evo-agent

**Agente de publicação com IA que se auto-aprimora, com a base de conhecimento IA Know integrada.**<br/>
Coleta fontes de IA e desenvolvimento, aprende com as tendências e gera artigos técnicos em pt-BR publicados no GitHub Pages, avisando via Telegram. Um console desktop (Tauri) acompanha saúde, edições e ciclos pela API REST do agente. A base de conhecimento IA Know é um site estático em VitePress, em português, com glossário, catálogo de papers e 5 seções de conteúdo.

[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-blue)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-22%2B-green)](https://nodejs.org/)
[![Biome](https://img.shields.io/badge/Lint-Biome-60a5fa)](https://biomejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Documentation](https://img.shields.io/badge/docs-vitepress-green.svg)](https://vitepress.dev/)

<br/>

<img src="knowledge/assets/screenshots/home.png" alt="Página inicial do IA Know com o título, os botões Começar e Glossário e três cartões de seção" width="860" />

</div>

> Agente: copie `.env.example` para `.env`, rode `npm ci && npm run build` e `npm start`.
> Base de conhecimento: rode `cd knowledge && npm ci && npm run docs:dev` e abra http://localhost:5173.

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

A base de conhecimento IA Know, originalmente no repositório `juninmd/ia-know`, vive agora em [`knowledge/`](knowledge/) e mantém o próprio pacote npm, build VitePress, Dockerfile/nginx e README em [`knowledge/README.md`](knowledge/README.md).

### 📚 Sobre

**IA Know** é uma base de conhecimento centralizada e em constante evolução para desenvolvedores que desejam entender e utilizar:

- **🧠 Large Language Models (LLMs)**: GPT, Claude, Gemini, LLaMA, Mistral
- **🤖 Agentes de IA**: Sistemas autônomos, multi-agent systems, frameworks
- **🛠️ Ferramentas de Desenvolvimento**: GitHub Copilot, Claude Code, Cursor, Codex
- **🎯 AGI**: Conceitos de Inteligência Artificial Geral
- **✨ Boas Práticas**: Prompt engineering, segurança, ética

### 🖼️ Tour

<table>
<tr>
<td width="50%"><img src="knowledge/assets/screenshots/llm-introducao.png" alt="Página de introdução aos LLMs com a barra lateral de navegação" /><br/><b>Páginas de conteúdo</b> com barra lateral por tema.</td>
<td width="50%"><img src="knowledge/assets/screenshots/glossario.png" alt="Página do glossário com termos técnicos em ordem alfabética" /><br/><b>Glossário</b> de termos técnicos de A a Z.</td>
</tr>
</table>

<sub>Capturas do site local (`npm run docs:preview`), tema escuro padrão, sem dados pessoais.</sub>

### 🚀 Acesso Rápido

#### Documentação Online
A documentação completa está disponível em formato VitePress dentro de `knowledge/`:

```bash
cd knowledge

# Instalar dependências (reprodutível pelo package-lock.json)
npm ci

# Rodar localmente (http://localhost:5173)
npm run docs:dev

# Build para produção (gera knowledge/docs/.vitepress/dist)
npm run docs:build

# Servir o build de produção localmente
npm run docs:preview
```

Na raiz do `evo-agent` os mesmos comandos ficam disponíveis como `npm run knowledge:dev`, `npm run knowledge:build` e `npm run knowledge:preview` (depois de instalar as dependências em `knowledge/`).

O path base do VitePress é `/` por padrão; para publicar sob um subpath, defina `VITEPRESS_BASE=/evo-agent/ia-know/` no build.

#### Docker

A imagem de produção em [`knowledge/Dockerfile`](knowledge/Dockerfile) compila o site em Node 22 e serve os arquivos estáticos com nginx como usuário não-root (configuração em [`knowledge/docker/nginx.conf`](knowledge/docker/nginx.conf)):

```bash
# a partir da raiz do evo-agent
docker build -t evo-agent-knowledge knowledge/
docker run --rm -p 8080:80 evo-agent-knowledge
```

Acesse: `http://localhost:8080`

#### Documentação

| Documento | O que tem |
|---|---|
| 📝 [Resumo Executivo](knowledge/docs/resumo.md) | visão geral de todos os tópicos |
| 📚 [Glossário Completo](knowledge/docs/glossario.md) | dicionário de termos técnicos de A-Z |
| 🧠 [Large Language Models](knowledge/docs/llm/introducao.md) | GPT, Claude, Gemini e outros |
| 🛠️ [Ferramentas de Desenvolvimento](knowledge/docs/ferramentas/github-copilot.md) | Copilot, Claude Code, Cursor, Codex |
| 🤖 [Agentes de IA](knowledge/docs/agentes/conceitos.md) | sistemas autônomos e multi-agent |
| 🔮 [AGI](knowledge/docs/agi/introducao.md) | o futuro da Inteligência Artificial |
| ✅ [Boas Práticas](knowledge/docs/praticas/prompt-engineering.md) | prompt engineering, segurança e ética |

### 🧭 Como funciona

```mermaid
flowchart LR
  MD["knowledge/docs/**/*.md"] --> CFG["knowledge/docs/.vitepress/config.js<br/>nav e sidebar"]
  CFG -->|npm run docs:dev| DEV["Servidor local :5173"]
  CFG -->|npm run docs:build| DIST["knowledge/docs/.vitepress/dist"]
  DIST -->|npm run docs:preview| PREV["Servidor de preview"]
```

- O conteúdo é Markdown puro em `knowledge/docs/`; a navegação e a barra lateral são definidas só em `knowledge/docs/.vitepress/config.js`.
- O `docs:dev` recarrega a página a cada alteração; o `docs:build` gera o site estático que o `docs:preview` serve.

### 📖 Conteúdo

#### 1. Large Language Models (LLM)

Aprenda sobre os modelos que estão revolucionando a tecnologia:

- **GPT-4 Turbo** (OpenAI): Modelo multimodal de última geração
- **Claude 3.5 Sonnet** (Anthropic): Focado em segurança e coding
- **Gemini 1.5** (Google): Contexto de até 1M tokens
- **LLaMA 3** (Meta): Open-source e customizável
- **Mistral**: Modelos europeus de alta performance

#### 2. Ferramentas de Desenvolvimento

Aumente sua produtividade com IA:

- **GitHub Copilot**
  - Autocompletar código inteligente
  - Chat integrado no editor
  - Suporta 100+ linguagens
- **Claude Code**
  - CLI para desenvolvimento
  - Edição multi-arquivo
  - Refatoração em escala
- **Cursor**
  - IDE completa com IA
  - Composer mode
  - Chat contextual
- **Outras Ferramentas**
  - OpenAI Codex
  - Amazon CodeWhisperer
  - Tabnine, Codeium, Replit Ghostwriter

#### 3. Agentes de IA

Sistemas autônomos que executam tarefas complexas:

- **Conceitos**: Arquitetura, planejamento, memória, ferramentas
- **Frameworks**: LangChain, CrewAI, AutoGen, LlamaIndex
- **Agentes Autônomos**: AutoGPT, BabyAGI, MetaGPT
- **Multi-Agent Systems**: Colaboração entre agentes

#### 4. AGI - Inteligência Artificial Geral

O futuro da IA:

- O que é AGI e por que importa
- Estado atual da pesquisa
- Desafios técnicos e éticos
- Implicações para sociedade

#### 5. Boas Práticas

Use IA de forma eficiente e responsável:

- **Prompt Engineering**: Técnicas avançadas (CoT, Few-shot, etc)
- **Segurança**: Prompt injection, validação, privacidade
- **Ética**: Vieses, transparência, impacto social

### 🆕 Novidades (2024-2026)

#### Modelos Recentes
- **GPT-4 Turbo**: 128k contexto, mais rápido e barato
- **Claude 3.5 Sonnet**: Melhor em coding e análise
- **Gemini 1.5 Pro**: Até 1M tokens de contexto
- **Llama 3**: Nova geração open-source

#### Ferramentas
- **Claude Code**: Nova CLI da Anthropic
- **Cursor Composer**: Multi-file editing
- **GitHub Copilot Workspace**: IDE completa
- **Devin AI**: "Engenheiro de software autônomo"

#### Conceitos
- **RAG** (Retrieval Augmented Generation)
- **Fine-tuning eficiente**: LoRA, QLoRA
- **Mixture of Experts** (MoE)
- **Multimodalidade**: Texto + Imagem + Áudio + Vídeo

### 🎯 Para Quem é Esta Base?

- **Desenvolvedores** que querem usar IA no dia a dia
- **Engenheiros de ML** explorando LLMs e agentes
- **Tech Leads** avaliando ferramentas de IA
- **Estudantes** aprendendo sobre IA moderna
- **Entusiastas** acompanhando evolução da área

### 🔗 Links Úteis

#### Empresas e Modelos
- [OpenAI](https://openai.com/) - GPT-4, ChatGPT, DALL-E
- [Anthropic](https://anthropic.com/) - Claude
- [Google AI](https://ai.google/) - Gemini, PaLM
- [Meta AI](https://ai.meta.com/) - LLaMA
- [Mistral AI](https://mistral.ai/) - Mistral Models

#### Ferramentas
- [GitHub Copilot](https://github.com/features/copilot)
- [Cursor](https://cursor.sh/)
- [Replit](https://replit.com/)

#### Frameworks
- [LangChain](https://python.langchain.com/)
- [LlamaIndex](https://www.llamaindex.ai/)
- [CrewAI](https://www.crewai.io/)
- [AutoGen](https://microsoft.github.io/autogen/)

#### Comunidades
- [HuggingFace](https://huggingface.co/)
- [r/MachineLearning](https://reddit.com/r/MachineLearning)
- [r/LocalLLaMA](https://reddit.com/r/LocalLLaMA)

### ⚠️ Limitações conhecidas

- A seção **Novidades (2024-2026)** cita versões como GPT-4 Turbo, Claude 3.5 Sonnet e Gemini 1.5, que podem já ter sido substituídas; não há verificação automática de versões.
- O site é gerado e servido localmente com `npm run docs:build`/`npm run docs:preview` ou pela imagem Docker em `knowledge/`; nenhuma URL pública do site é referenciada aqui.
- O `knowledge/Dockerfile` compila o site em Node 22 e serve os arquivos estáticos com nginx como usuário não-root; a publicação da imagem da base de conhecimento não tem workflow próprio neste repositório.

---

## Requisitos

- Node.js 22 ou superior (a CI usa 22; o Dockerfile do agente compila na imagem `mcr.microsoft.com/playwright` e roda em `ubuntu:24.04` só com o `chromium-headless-shell`; o Dockerfile da base de conhecimento compila em `node:22-alpine` e serve com `nginx:alpine`)
- npm (o repositório usa `package-lock.json` na raiz e em `knowledge/`)
- Toolchain nativa para compilar `better-sqlite3` (compilador C/C++ e Python 3), caso não haja binário pré-compilado para a plataforma
- Opcional, só para o console desktop: Rust estável e as dependências do Tauri 2 (ver [`desktop/README.md`](desktop/README.md))

## Instalação

### Agente evo-agent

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

### Base de conhecimento IA Know

```bash
cd knowledge
npm ci
npm run docs:build   # gera knowledge/docs/.vitepress/dist
npm run docs:preview # serve o build localmente
```

Para desenvolvimento com hot reload, use `npm run docs:dev` (http://localhost:5173).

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
| `CRAWL_INTERVAL_MINUTES` | Não | `40` | Frequência do ciclo de aprendizado no modo daemon |
| `ARTICLE_CRON` | Não | `0 8,13,18 * * *` | Cron das edições diárias (uma edição por horário) |
| `MODEL_ALERT_CRON` | Não | `*/30 * * * *` | Cron do alerta de novos LLMs (catálogo OpenRouter, grandes fornecedores, Telegram) |
| `DAILY_EDITIONS` | Não | `1` | Edições publicadas por dia; uma varredura às 22h preenche horários perdidos |
| `SEARXNG_URL` | Não | `http://searxng.searxng.svc.cluster.local` | URL da instância SearXNG |
| `API_HOST` | Não | `127.0.0.1` | Endereço de bind do `RUN_MODE=API` |
| `API_PORT` | Não | `8787` | Porta do `RUN_MODE=API` |
| `API_TOKEN` | Só `API` | — | Bearer token de `/api/v1`; a API se recusa a iniciar sem ele |
| `API_ALLOW_RUNS` | Não | `false` | Habilita `POST /api/v1/runs` |
| `API_CORS_ORIGINS` | Não | — | Origens de navegador permitidas, separadas por vírgula |
| `RADAR_CRON` | Não | `0 21 * * *` | Cron da edição Radar |
| `REDDIT_COMMENTS_ENABLED` | Não | `false` | Busca threads de comentários do Reddit, só nas comunidades de foco (ClaudeCode, LocalLLaMA, codex, vscode, GithubCopilot); desligado porque o `.json` do post responde 403 em IPs de datacenter e gasta o orçamento compartilhado por IP |
| `HF_API_KEY` | Não | — | Token do Hugging Face para a marcação de entidades com GLiNER; vazio desabilita |
| `GLINER_MODEL` | Não | `urchade/gliner_multi-v2.1` | Modelo GLiNER usado quando `HF_API_KEY` está definida |
| `BACKFILL_START` / `BACKFILL_END` | Não | — | Intervalo de dias do `npm run backfill:articles` quando não passado como argumento |
| `OPENCODE_API_KEY` / `OPENCODE_MODEL` | Não | — | Aliases legados de `LITELLM_API_KEY` / `LITELLM_MODEL` |
| `TZ` | Não | `America/Sao_Paulo` | Fuso de todos os crons e da chave do dia da edição diária |
| `LOG_LEVEL` | Não | `info` | Verbosidade dos logs (`debug`, `info`, `warn`, `error`) |
| `LOG_FORMAT` | Não | `json` | Logs estruturados `json` ou saída local `text` |
| `DB_PATH` | Não | `data/knowledge.db` | Caminho do banco SQLite |

## Modos de execução

Defina `RUN_MODE` para controlar a execução (`npm start -- --help` imprime esta lista):

| Modo | Comportamento |
|---|---|
| `DAEMON` (padrão) | Roda o ciclo de aprendizado na hora e agenda via cron coleta, edições diárias e relatório semanal |
| `CRAWL` | Um ciclo de coleta + aprimoramento, drena o outbox do Telegram, envia os alertas instantâneos (modelo novo, nota de release do Claude, remoção a até 7 dias) e lê os votos do Telegram, e sai |
| `DAILY` | Gera e publica um artigo diário (preenche o orçamento de edições do dia um horário por vez) e sai |
| `DAILY_SWEEP` | Publica o que falta do orçamento de edições de hoje, recuperando um horário que falhou antes; não faz nada se o dia está completo |
| `RADAR` | Publica o radar entre fontes (tabelas determinísticas mais uma leitura escrita pelo modelo, sem portão editorial) e sai |
| `TECHLEAD` | Publica o digest para tech leads e sai |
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

### Screenshot

![Console desktop, visão geral](docs/prints/console-visao-geral.png)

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
    agent-skills.ts     # Repositórios de skills de agentes (GitHub topic:agent-skills + README)
    reddit.ts           # Ritmo, rate limit e sinais da comunidade do Reddit
    reddit-smoke.ts     # Smoke test isolado dos sinais do Reddit
  knowledge/
    store.ts            # Persistência SQLite (artigos, snippets, estado, log de publicação)
  agent/
    improver.ts         # Auto-aprimoramento: atualiza prompt e palavras-chave a partir das fontes recentes
    writer.ts           # Geração de artigos e relatórios semanais via LLM
    ebook.ts            # Refino do manual vivo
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

Base de conhecimento IA Know (em `knowledge/`):

```
knowledge/
├── docs/
│   ├── .vitepress/
│   │   └── config.js          # Configuração VitePress (nav, sidebar, base)
│   ├── index.md               # Página inicial
│   ├── resumo.md              # Resumo executivo
│   ├── glossario.md           # Glossário A-Z
│   ├── llm/                   # Large Language Models
│   │   ├── introducao.md
│   │   ├── gpt-openai.md
│   │   ├── claude.md
│   │   └── outros-modelos.md
│   ├── ferramentas/           # Ferramentas de desenvolvimento
│   │   ├── github-copilot.md
│   │   ├── claude-code.md
│   │   ├── codex.md
│   │   ├── cursor.md
│   │   └── outras.md
│   ├── agentes/               # Agentes de IA
│   │   ├── conceitos.md
│   │   ├── autonomos.md
│   │   ├── multi-agent.md
│   │   └── frameworks.md
│   ├── agi/                   # AGI
│   │   ├── introducao.md
│   │   ├── estado-atual.md
│   │   └── desafios.md
│   ├── papers/                # Catálogo de papers (ia-llms.json e ia-llms.md)
│   ├── praticas/              # Boas práticas
│   │   ├── prompt-engineering.md
│   │   ├── seguranca.md
│   │   └── etica.md
│   └── public/                # Favicon e assets estáticos
├── docker/
│   └── nginx.conf             # Cache, gzip e 404 real para rotas desconhecidas
├── assets/                    # Ícone e screenshots do README
├── Dockerfile                 # Build VitePress + runtime nginx non-root
├── package.json
├── package-lock.json
├── LICENSE
├── SECURITY.md
└── README.md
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

Contribuições são muito bem-vindas! Este projeto está em constante evolução.

### Como você pode ajudar:

1. **Adicione novos conteúdos**
   - Novos modelos lançados
   - Ferramentas emergentes
   - Técnicas e padrões

2. **Atualize informações existentes**
   - Versões de modelos
   - Preços e features
   - Links quebrados

3. **Melhore a documentação**
   - Corrija erros
   - Adicione exemplos
   - Melhore explicações

4. **Compartilhe casos de uso**
   - Exemplos práticos
   - Tutoriais
   - Lições aprendidas

### Processo:

```bash
# Fork o repositório
git clone https://github.com/juninmd/evo-agent.git
cd evo-agent

# Crie um branch
git checkout -b feature/novo-conteudo

# Faça suas alterações
# Edite arquivos em knowledge/docs (base de conhecimento) ou src/ (agente)

# Commit e push
git add .
git commit -m "Adiciona conteúdo sobre [tópico]"
git push origin feature/novo-conteudo

# Abra um Pull Request
```

## Licença

A base de conhecimento IA Know (originalmente `juninmd/ia-know`) está licenciada sob a Licença MIT — veja [`knowledge/LICENSE`](knowledge/LICENSE) para detalhes.

## Autor

**juninmd**

- GitHub: [@juninmd](https://github.com/juninmd)

## ⭐ Star History

Se este repositório foi útil para você, considere dar uma ⭐!

---

**Última atualização**: Dezembro 2026

**Status**: 🟢 Ativo e em constante evolução
