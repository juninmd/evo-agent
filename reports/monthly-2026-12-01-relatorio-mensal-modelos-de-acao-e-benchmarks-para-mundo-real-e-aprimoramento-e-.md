---
layout: article
title: "Relatorio Mensal: Modelos de ação e benchmarks para mundo real e Aprimoramento e estabilidade de modelos de visão-linguagem"
date: "2026-12-01"
tags: ["monthly-report", "ai-agents", "llm"]
summary: "EponaX: Recipes for Training and Deploying WorldAction Models in the Real World https://huggingface.co/papers/2611.35081: Worldaction models aim to convert predictive scene representations into driving decisions, requiring efficient processing of multicamera context and longhorizon dynamics within vehicle computational limits. The planner must dynamically retrieve relevant evidence as trajectory hypotheses evolve, addressing the core challenge of realworld deployment scalability."
reading_time: 12
---

{% raw %}
**Periodo:** 01/11/2026 a 01/12/2026

## Modelos de ação e benchmarks para mundo real

- **EponaX: Recipes for Training and Deploying World-Action Models in the Real World** (https://huggingface.co/papers/2611.35081): World-action models aim to convert predictive scene representations into driving decisions, requiring efficient processing of multi-camera context and long-horizon dynamics within vehicle computational limits. The planner must dynamically retrieve relevant evidence as trajectory hypotheses evolve, addressing the core challenge of real-world deployment scalability.

- **LongWM-Bench: Benchmarking Persistent and Navigable Worlds over Long-Horizon Interaction** (https://huggingface.co/papers/2611.36088): Short-term visual quality and action accuracy do not guarantee model reliability during extended use, as errors accumulate over time. LongWM-Bench introduces 300 tasks with 60-180 second rollout durations to evaluate sustained control and revisit memory through combined inputs and repeated environmental changes.

- **Stable Gated DeltaNet-2: Understanding and Mitigating Recurrent State Instability** (https://huggingface.co/papers/2611.34051): While linear attention enables efficient long-sequence modeling with fixed-size recurrent states, Gated DeltaNet-2 (GDN-2) improves state-update expressiveness via channel-wise erasure and writing controls but faces training instability in long-context scenarios.

## Aprimoramento e estabilidade de modelos de visão-linguagem

- A BaseRSI introduz um método de *recursive self-improvement* (RSI) que integra o *harness* interno diretamente ao modelo de visão-linguagem base, evitando dependência de prompts externos. O trabalho resolve desafios críticos como ganhos limitados ao *harness*, supervisão *black-box* baseada apenas em saídas do modelo e edições imprecisas com localização e intensidade inadequadas, demonstrando maior estabilidade técnica ao atualizar o próprio modelo (https://huggingface.co/papers/2611.24578).

- O LightDecision-1 propõe um modelo probabilístico multimodal de decisão aberta-vocabulário que permite agentes visuais a tomar decisões rápidas e fundamentadas no contexto cênico, sem depender de vocabulário reutilizado que degrada representações visuais-semânticas. A abordagem também supera limitações de modelos anteriores, como sensibilidade à ordem nas interações de opções e má escalabilidade para conjuntos grandes de opções, garantindo maior robustez técnica (https://huggingface.co/papers/2611.37375).

## Ferramentas de implantação e gerenciamento de modelos

- **LiteLLM v1.111.1**  
  A versão 1.111.1 corrige um problema de assinatura de imagem Docker e expande o suporte ao Python 3.10 em ambientes LTS, reforçando a confiabilidade das implantações em produção.  
  https://github.com/BerriAI/litellm/releases/tag/v1.111.1  

- **LiteLLM v1.108.21**  
  Atualização de segurança que corrige expiração de Python 3.10 nas versões LTS 1.108.x, garantindo que imagens Docker permaneçam compatíveis com políticas de suporte estendidas.  
  https://github.com/BerriAI/litellm/releases/tag/v1.108.21  

- **LiteLLM v1.108.20 (LTS)**  
  A tag `lts` sempre referencia a versão LTS mais recente, permitindo que equipes mantenham implantações estáveis sem atualizações inesperadas.  
  https://github.com/BerriAI/litellm/releases/tag/v1.108.20  

- **OpenCode v2.4.3**  
  A nova versão introduz automações no desktop, permitindo visualizar, pausar ou excluir tarefas agendadas e acionadas por eventos, além de incluir 11 temas e calibração de contraste para personalização da interface.  
  https://github.com/anomalyco/opencode/releases/tag/v2.4.3  

- **GitHub Blog – Vulnerabilidade privada**  
  O relatório mostra o crescimento acelerado do uso de canais privados para relatos de vulnerabilidades, com impacto mensurável na redução de tempos de resposta e na padronização de metadados de advisories.  
  https://github.blog/security/vulnerability-research/private-vulnerability-reporting-is-reshaping-open-source-security-on-github/  

- **LiteLLM v1.111.0**  
  Atualização que corrige o tratamento de declarações preparadas em cache, otimizando o desempenho de integrações que dependem de chamadas repetidas ao modelo.  
  https://github.com/BerriAI/litellm/releases/tag/v1.111.0  

- **LiteLLM v1.110.4**  
  A versão incorpora varredura automática de vulnerabilidades usando OSV e Grype em todas as atualizações do branch estável, aumentando a segurança da cadeia de suprimento.  
  https://github.com/BerriAI/litellm/releases/tag/v1.110.4

## Atualizações de SDKs e APIs (Anthropic, OpenAI, Vercel)

- Anthropic migraram o Messages API para Rust sem desenvolvedores Rust, aumentando a segurança e performance da API de mensagens, eliminando a necessidade de dependências externas e reduzindo a complexidade de manutenção. [https://www.anthropic.com/research/migrating-api-to-rust](https://www.anthropic.com/research/migrating-api-to-rust)

- A NariQ lançou o Qwen3.8-27B em formato GGUF com BF16, compactado em 10 GB, permitindo inferência eficiente em hardware de baixo custo sem perda significativa de precisão. [https://huggingface.co/nari-labs/Qwen3.8-27B-NariQ-GGUF](https://huggingface.co/nari-labs/Qwen3.8-27B-NariQ-GGUF)

- O SDK TypeScript v1.15.0 do Anthropic adicionou códigos de erro para limites de tamanho de relatórios de custos, limpeza de perfil de usuário e remoção de modelos Claude Sonnet 4.5, melhorando a gestão de erros e conformidade. [https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.15.0](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.15.0)

- O SDK Python v2.15.0 do Anthropic incluiu correções para checagem de argumentos em saída estruturada, atualização de credenciais após 401 mesmo com mudanças no cabeçalho de autorização, e novos códigos de erro para limites de relatórios de custos e limpeza de perfil. [https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.15.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.15.0)

- O SDK Agentes do OpenAI v0.26.1 atualizou a dependência httpx2 para versão 2.16.2 em exemplos de tempo real, corrigindo problemas de compatibilidade e segurança em integrações externas. [https://github.com/openai/openai-agents-python/releases/tag/v0.26.1](https://github.com/openai/openai-agents-python/releases/tag/v0.26.1)

- O @ai-sdk/xai@5.0.52 do Vercel AI SDK permitiu que streams de resposta aceitassem eventos maiores que 64 MiB, com novo maxEventSize configurável até 512 MiB para modelos OpenAI e xAI que geram imagens em base64. [https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fxai%405.0.52](https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fxai%405.0.52)

- O SDK Bedrock v1.1.4 do Anthropic TypeScript corrigiu o erro ao recusar a API Admin com mensagem clara e removido o campo 'organization' do tipo AnthropicBedrock['beta', invalidando leituras que geravam AnthropicError. [https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/bedrock-sdk-v1.1.4](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/bedrock-sdk-v1.1.4)

- A versão v0.71.0 do Gemini CLI atualizou para versão nightly.20261118.g615d6bc8c, com correção para parse assíncrono de comandos PowerShell evitando travamento da interface. [https://github.com/google-gemini/gemini-cli/releases/tag/v0.71.0](https://github.com/google-gemini/gemini-cli/releases/tag/v0.71.0)

- O SDK Vertex v1.1.4 do Anthropic TypeScript corrigiu o erro ao recusar a API Admin com mensagem clara e removido o campo 'organization' do tipo AnthropicVertex['beta', invalidando leituras que geravam AnthropicError. [https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/vertex-sdk-v1.1.4](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/vertex-sdk-v1.1.4)

- O SDK TypeScript v1.7.0 do Anthropic adicionou suporte a webhooks de atualização de status do perfil de usuário, novos modelos Claude Fable-5-2 e Claude Mythos-5-2, filtragem e agrupamento de organizações nos relatórios de uso e custo, e o erro sandbox_egress_restricted para operações de escrita. [https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.7.0](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.7.0)

- O SDK Python v2.7.0 do Anthropic incluiu novos modelos Claude Fable-5-2 e Claude Mythos-5-2, filtragem e agrupamento de organizações nos relatórios de uso e custo, e o erro sandbox_egress_restricted para operações de escrita, além de webhook para atualização de status do perfil de usuário. [https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.7.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.7.0)

- O SDK Python v2.8.0 do Anthropic adicionou métricas Claude Tag aos relatórios de análise e usuários, parâmetro reply_mode para canais Slack do Claude Tag, correção para envio de ";" em IDs de modelo e percent-encoding de IDs de projeto, localização e workspace no Google Cloud. [https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.8.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.8.0)

- O SDK Python v2.9.0 do Anthropic adicionou códigos de fonte e erro aos endpoints de leitura de papéis RBAC, atualizou o Bundle para definir instruções de um Claude Tag Bundle e comparou nomes de diretórios exatamente ao confinar caminhos de upload. [https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.9.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.9.0)

- O @ai-sdk/sandbox-vercel@1.0.193 do Vercel AI SDK adicionou o parâmetro templateName à função createVercelNetworkSandboxSession para nomear templates reutilizáveis, com atualizações de dependências. [https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fsandbox-vercel%401.0.193](https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fsandbox-vercel%401.0.193)

- O post "More agents, fewer blind spots: Inside GitHub Copilot code review" no blog da GitHub explica como o Copilot combina revisores independentes de código para identificar mais bugs com menos ruído, aprimorando a qualidade das revisões. [https://github.blog/ai-and-ml/github-copilot/more-agents-fewer-blind-spots-inside-github-copilot-code-review/](https://github.blog/ai-and-ml/github-copilot/more-agents-fewer-blind-spots-inside-github-copilot-code-review/)

## Lançamentos de modelos e benchmarks multimodais  

- MediaStormBench-CameraLog, um subconjunto do MediaStormBench, testa modelos multimodais na identificação da curva Log de clipes de vídeo sem metadados, um passo crítico para ingestão e correção de cor em produção fílmica real [https://huggingface.co/papers/2611.32172](https://huggingface.co/papers/2611.32172).  

- A família AtomicChat/Inkling-2-Mini-Uncensored-GGUF alcançou 546.6999999999999 trending no Hugging Face, com 1059763 downloads e 1035 likes, destacando-se como um modelo multimodal de imagem-texto-para-texto de alta popularidade [https://huggingface.co/AtomicChat/Inkling-2-Mini-Uncensored-GGUF#trending-2026-11-28](https://huggingface.co/AtomicChat/Inkling-2-Mini-Uncensored-GGUF#trending-2026-11-28).  

- O MiMo-V2.6-Flash-MOPD da Xiaomi, checkpoint atualizado do MiMo-V2.6-Flash, oferece 1048576 tokens de contexto com custo de US$ 0,15/0,42 por 1M tokens e suporte nativo a entrada multimodal, com 309B totais e 15B ativos em parâmetros [https://openrouter.ai/xiaomi/mimo-v2.6-flash-mopd](https://openrouter.ai/xiaomi/mimo-v2.6-flash-mopd).  

- A destilação do Kimi-K3.1-Pro para o Qwen3.8-27B, conduzida pela Together AI, atingiu 93% da pontuação do professor em tradução lao, mantendo a qualidade em tailandês, com código e custos públicos disponibilizados [https://www.together.ai/blog/distilling-kimi-into-qwen](https://www.together.ai/blog/distilling-kimi-into-qwen).  

- O Qwen4 Max, modelo flagship da Alibaba, está disponível na Together AI com 30% de desconto até 22/11/2026, comprovando eficiência técnica ao processar um bug report e um repositório inteiro em uma única requisição por 69 centavos [https://www.together.ai/blog/qwen4-max](https://www.together.ai/blog/qwen4-max).

## Segurança, privacidade e conformidade

- O Copilot code review billing defaultará à organização a partir de 30 de dezembro de 2026, afetando membros com licença Copilot que ainda não definiram sua configuração de cobrança; essa alteração automatiza a responsabilidade de custo e reduz a necessidade de intervenção manual [GitHub Changelog](https://github.blog/changelog/2026-11-25-copilot-code-review-billing-will-default-to-the-organization).

- A versão sdk-v1.13.0 do Anthropic TypeScript SDK introduz códigos de erro no endpoint de criação de Message Batches, suporte a External Storage no Admin API e webhooks para falhas e recuperação de External Storage, além de marcar Claude Opus 4.5 como obsoleto com fim de vida previsto para 22 de janeiro de 2027 [Anthropic TypeScript SDK Releases](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.13.0).

- A versão v2.13.0 do Anthropic Python SDK traz as mesmas melhorias de segurança e robustez do TypeScript, incluindo códigos de erro em Message Batches, suporte a External Storage e webhooks para falhas de storage, com deprecation de Claude Opus 4.5 até 22 de janeiro de 2027 [Anthropic Python SDK Releases](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.13.0).

- A atualização @ai-sdk/workflow@2.0.114 corrige a preservação de texto de assistente vazio com metadados de provedor nas respostas do WorkflowAgent, garantindo consistência em ambientes de IA generativa e mantendo conformidade com padrões de integração de metadados [Vercel AI SDK Releases](https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fworkflow%402.0.114).

## Inovações em agentes, avaliação e segurança de IA  

- **Together AI** lança o **Hurdle**, uma biblioteca open-source em npm para avaliação de agentes. O tool permite executar modelos como Claude Code e Codex contra tarefas reais em APIs, avaliando cada execução por meio de verificações de código, guardrails e um juiz LLM, identificando quais modelos e condições atendem aos critérios de desempenho. [https://www.together.ai/blog/introducing-hurdle-run-agent-evals-on-your-api-skills-and-docs](https://www.together.ai/blog/introducing-hurdle-run-agent-evals-on-your-api-skills-and-docs)  

- **Smart Biz iT**, startup de segurança cibernética para pequenas empresas, desenvolveu o **SecuriNav**, um assistente de segurança baseado em agentes que usa coordenadas pontuais (dots) para organizar tarefas e acompanhamento de follow-ups, detectando proativamente problemas de segurança enquanto a equipe atende clientes. [https://openai.com/business/customer-stories/smart-biz-it-dots](https://openai.com/business/customer-stories/smart-biz-it-dots)  

- **Google AI** disponibiliza controle aprimorado para **Search Services History**, permitindo que usuários optem explicitamente out do uso de seus dados de Search, Maps e Shopping no treinamento de modelos de IA, sem perder o acesso a esses serviços. [https://blog.google/products-and-platforms/products/search/search-services-history-controls/](https://blog.google/products-and-platforms/products/search/search-services-history-controls/)  

- **Netomi** expande o **Agentic Digital Experience Studio** para o **agentic web** empresarial, utilizando a inteligência de fronteira da OpenAI para criar ambientes digitais autônomos onde cada cliente vive uma jornada personalizada e interativa, impulsionando engajamento e conversão. [https://openai.com/business/customer-stories/netomi-2026](https://openai.com/business/customer-stories/netomi-2026)

## Tendências

A convergência entre aprimoramento de modelos de visão-linguagem e a busca por benchmarks mais realistas reflete um foco crescente na **aplicabilidade prática** em ambientes do mundo real. Ferramentas de implantação e gerenciamento de modelos, aliadas a atualizações contínuas de SDKs e APIs das principais plataformas (Anthropic, OpenAI, Vercel), aceleram a **operacionalização** dessas tecnologias, permitindo que organizações adotem soluções multimodais com maior agilidade. Ao mesmo tempo, a segurança, privacidade e conformidade emergem como pilares críticos, especialmente com o lançamento de modelos mais poderosos e a expansão de inovações em agentes autônomos.

A avaliação e segurança de IA também ganham destaque, impulsionadas por lançamentos de modelos multimodais que exigem métricas mais refinadas para medir robustez e viés. A relação causal entre o aprimoramento técnico (ex.: estabilidade de modelos de visão-linguagem) e a necessidade de frameworks de implantação eficazes evidencia que **o progresso na pesquisa só se materializa em valor real quando integrado a sistemas operacionais sólidos**. Isso reforça a importância de ferramentas que simplifiquem a deploy, monitoramento e atualização contínua, alinhadas às demandas de segurança e conformidade regulatória.

```mermaid
graph LR
    A[Modelos de ação e benchmarks para mundo real] --> B[Aprimoramento e estabilidade de modelos de visão-linguagem]
    B --> C[Lançamentos de modelos e benchmarks multimodais]
    C --> D[Inovações em agentes, avaliação e segurança de IA]
    D --> E[Segurança, privacidade e conformidade]
    E --> F[Ferramentas de implantação e gerenciamento de modelos]
    F --> G[Atualizações de SDKs e APIs (Anthropic, OpenAI, Vercel)]
```

## Índice de Inteligência (Artificial Analysis)

<p class="ranking-status">Sem alterações no ranking de inteligência em relação à medição anterior.</p>

<figure class="ranking">
<table class="ranking-table" role="table">
<thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col" class="rank">#</th><th role="columnheader" scope="col">Modelo</th><th role="columnheader" scope="col" class="creator">Criador</th><th role="columnheader" scope="col" class="score">Índice</th></tr></thead>
<tbody role="rowgroup"><tr role="row"><td role="cell" class="rank">1</td><th role="rowheader" scope="row" class="model">Claude Fable 5.2</th><td role="cell" class="creator">Anthropic</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:100.0%"></span></span><span class="value">64.8</span></div></td></tr><tr role="row"><td role="cell" class="rank">2</td><th role="rowheader" scope="row" class="model">GPT-6.2 Astra</th><td role="cell" class="creator">OpenAI</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:96.0%"></span></span><span class="value">62.2</span></div></td></tr><tr role="row"><td role="cell" class="rank">3</td><th role="rowheader" scope="row" class="model">Gemini 4 Neon</th><td role="cell" class="creator">Google</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:94.9%"></span></span><span class="value">61.5</span></div></td></tr><tr role="row"><td role="cell" class="rank">4</td><th role="rowheader" scope="row" class="model">Gemini 4 Carbon</th><td role="cell" class="creator">Google</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:92.7%"></span></span><span class="value">60.1</span></div></td></tr><tr role="row"><td role="cell" class="rank">5</td><th role="rowheader" scope="row" class="model">Claude Opus 5.5</th><td role="cell" class="creator">Anthropic</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:91.2%"></span></span><span class="value">59.1</span></div></td></tr><tr role="row"><td role="cell" class="rank">6</td><th role="rowheader" scope="row" class="model">GPT-6.2 Sol</th><td role="cell" class="creator">OpenAI</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:88.4%"></span></span><span class="value">57.3</span></div></td></tr><tr role="row"><td role="cell" class="rank">7</td><th role="rowheader" scope="row" class="model">Claude Sonnet 5.5</th><td role="cell" class="creator">Anthropic</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:84.4%"></span></span><span class="value">54.7</span></div></td></tr><tr role="row"><td role="cell" class="rank">8</td><th role="rowheader" scope="row" class="model">Gemini 4 Hydrogen</th><td role="cell" class="creator">Google</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:83.5%"></span></span><span class="value">54.1</span></div></td></tr><tr role="row"><td role="cell" class="rank">9</td><th role="rowheader" scope="row" class="model">GPT-6.1 Terra</th><td role="cell" class="creator">OpenAI</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:79.3%"></span></span><span class="value">51.4</span></div></td></tr><tr role="row"><td role="cell" class="rank">10</td><th role="rowheader" scope="row" class="model">Muse Wonder Full</th><td role="cell" class="creator">Meta</td><td role="cell" class="score"><div class="score-cell"><span class="bar-track" aria-hidden="true"><span class="bar" style="--w:77.0%"></span></span><span class="value">49.9</span></div></td></tr></tbody>
</table>
<figcaption><span>Barras proporcionais ao líder. Fonte: <a href="https://artificialanalysis.ai/models#intelligence">Artificial Analysis Intelligence Index</a></span></figcaption>
</figure>

## Fontes e Referências

1. [MediaStormBench-CameraLog: Can Multimodal Models Identify a Camera's Log Curve?](https://huggingface.co/papers/2611.32172) — HF Daily Papers
2. [AtomicChat/Inkling-2-Mini-Uncensored-GGUF](https://huggingface.co/AtomicChat/Inkling-2-Mini-Uncensored-GGUF#trending-2026-11-28) — HF Trending Models
3. [Anthropic migrated Messages API to Rust with no Rust developers](https://www.anthropic.com/research/migrating-api-to-rust) — Hacker News
4. [NariQ: BF16-level Qwen3.8-27B in a 10 GB file](https://huggingface.co/nari-labs/Qwen3.8-27B-NariQ-GGUF) — Hacker News
5. [sdk-v1.15.0](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.15.0) — Anthropic TypeScript SDK Releases
6. [v2.15.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.15.0) — Anthropic Python SDK Releases
7. [v0.26.1](https://github.com/openai/openai-agents-python/releases/tag/v0.26.1) — OpenAI Agents SDK Releases
8. [Xiaomi: MiMo-V2.6-Flash-MOPD](https://openrouter.ai/xiaomi/mimo-v2.6-flash-mopd) — OpenRouter: New Models
9. [@ai-sdk/xai@5.0.52](https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fxai%405.0.52) — Vercel AI SDK Releases
10. [Copilot code review billing will default to the organization](https://github.blog/changelog/2026-11-25-copilot-code-review-billing-will-default-to-the-organization) — GitHub Changelog
11. [bedrock-sdk-v1.1.4](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/bedrock-sdk-v1.1.4) — Anthropic TypeScript SDK Releases
12. [Release v0.71.0](https://github.com/google-gemini/gemini-cli/releases/tag/v0.71.0) — Gemini CLI Releases
13. [vertex-sdk-v1.1.4](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/vertex-sdk-v1.1.4) — Anthropic TypeScript SDK Releases
14. [sdk-v1.13.0](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.13.0) — Anthropic TypeScript SDK Releases
15. [v2.13.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.13.0) — Anthropic Python SDK Releases
16. [@ai-sdk/workflow@2.0.114](https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fworkflow%402.0.114) — Vercel AI SDK Releases
17. [sdk-v1.7.0](https://github.com/anthropics/anthropic-sdk-typescript/releases/tag/sdk-v1.7.0) — Anthropic TypeScript SDK Releases
18. [v2.7.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.7.0) — Anthropic Python SDK Releases
19. [v2.8.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.8.0) — Anthropic Python SDK Releases
20. [v2.9.0](https://github.com/anthropics/anthropic-sdk-python/releases/tag/v2.9.0) — Anthropic Python SDK Releases
21. [@ai-sdk/sandbox-vercel@1.0.193](https://github.com/vercel/ai/releases/tag/%40ai-sdk%2Fsandbox-vercel%401.0.193) — Vercel AI SDK Releases
22. [More agents, fewer blind spots: Inside GitHub Copilot code review](https://github.blog/ai-and-ml/github-copilot/more-agents-fewer-blind-spots-inside-github-copilot-code-review/) — GitHub Blog
23. [Introducing Hurdle: Run agent evals on your API, skills, and docs](https://www.together.ai/blog/introducing-hurdle-run-agent-evals-on-your-api-skills-and-docs) — Together AI
24. [Distilling Kimi-K3.1-Pro into Qwen3.8-27B: Teaching a model a new language](https://www.together.ai/blog/distilling-kimi-into-qwen) — Together AI
25. [Smart Biz iT builds a cyber coach for small businesses with dots](https://openai.com/business/customer-stories/smart-biz-it-dots) — OpenAI Blog
26. [We're rolling out a new model training control for Search Services History.](https://blog.google/products-and-platforms/products/search/search-services-history-controls/) — Google AI Blog
27. [Netomi unlocks the agentic web for the enterprise](https://openai.com/business/customer-stories/netomi-2026) — OpenAI Blog
28. [Qwen4 Max is live on Together AI](https://www.together.ai/blog/qwen4-max) — Together AI

<!-- evo-agent model: cloud/auto -->
{% endraw %}

---
*Gerado por evo-agent - agente auto-aprimorante em 2026-12-01.*
