import { describe, expect, it } from "vitest";
import {
  curateArticles,
  focusCommunity,
  isPrimarySource,
  parseTags,
  sourceBucket,
} from "../agent/curation.js";
import type { Article } from "../knowledge/store.js";

function article(
  title: string,
  source: string,
  url: string,
  score = 0,
  tags = '["ai"]',
  summary = `Resumo relevante e detalhado sobre ${title}, explicando o fato observado, seu contexto técnico e por que ele merece atenção editorial.`,
): Article {
  return {
    id: 1,
    title,
    source,
    url,
    summary,
    tags,
    engagement_score: score,
    crawled_at: "2026-06-12T10:00:00Z",
  };
}

describe("editorial curation", () => {
  it("treats vendor release notes as primary, but not the owner's stack feeds", () => {
    const gh = "https://github.com/x/y/releases/tag/v1";
    expect(isPrimarySource(article("v2.3", "Claude Code Releases", gh))).toBe(
      true,
    );
    expect(isPrimarySource(article("x", "GitHub Changelog", gh))).toBe(true);
    expect(isPrimarySource(article("v1.3", "Techlead: Bun Releases", gh))).toBe(
      false,
    );
    expect(isPrimarySource(article("x", "Reddit: ClaudeCode", gh))).toBe(false);
  });

  it("counts the Artificial Analysis ranking as a primary measurement", () => {
    const aa = "https://artificialanalysis.ai/models#intelligence#2026-09-26";
    expect(isPrimarySource(article("Ranking", "Artificial Analysis", aa))).toBe(
      true,
    );
  });

  it("parses malformed tags without aborting generation", () => {
    expect(parseTags("{broken")).toEqual([]);
    expect(parseTags('["AI", 1, "Agents"]')).toEqual(["ai", "agents"]);
  });

  it("deduplicates lexically similar stories and keeps independent evidence", () => {
    const result = curateArticles(
      [
        article(
          "OpenAI lança novo modelo GPT 6",
          "OpenAI Blog",
          "https://openai.com/gpt-6",
          20,
        ),
        article(
          "OpenAI lanca o novo modelo GPT-6",
          "Hacker News",
          "https://news.ycombinator.com/gpt-6",
          200,
        ),
      ],
      { max: 10, perBucket: 3 },
    );

    expect(result.selected).toHaveLength(1);
    expect(result.selected[0].evidenceUrls).toHaveLength(2);
    expect(result.rejected[0].reason).toBe("duplicate-story");
  });

  it("keeps a primary source as canonical even when a higher-scored repost is lexically similar", () => {
    const result = curateArticles(
      [
        article(
          "OpenAI lança novo modelo GPT 6",
          "OpenAI Blog",
          "https://openai.com/gpt-6",
          1,
        ),
        article(
          "OpenAI lanca o novo modelo GPT-6",
          "Hacker News",
          "https://news.ycombinator.com/gpt-6",
          500,
        ),
      ],
      { max: 10, perBucket: 3, requirePrimary: true },
    );

    expect(result.selected).toHaveLength(1);
    expect(result.selected[0].primary).toBe(true);
    expect(result.selected[0].article.url).toBe("https://openai.com/gpt-6");
    expect(result.selected[0].evidenceUrls).toContain(
      "https://news.ycombinator.com/gpt-6",
    );
  });

  it("caps dominant buckets and preserves a primary source", () => {
    const result = curateArticles(
      [
        article("Reddit 1", "Reddit: AI", "https://reddit.com/1", 500),
        article("Reddit 2", "Reddit: AI", "https://reddit.com/2", 400),
        article("Reddit 3", "Reddit: AI", "https://reddit.com/3", 300),
        article(
          "Release oficial",
          "Anthropic News",
          "https://anthropic.com/news/release",
          1,
        ),
      ],
      { max: 3, perBucket: 2, requirePrimary: true },
    );

    expect(
      result.selected.filter(
        (item) => sourceBucket(item.article.source) === "reddit",
      ),
    ).toHaveLength(2);
    expect(result.selected.some((item) => item.primary)).toBe(true);
  });

  it("rejects placeholders and summaries without enough evidence", () => {
    const result = curateArticles(
      [
        article(
          "Sem corpo",
          "TabNews",
          "https://tabnews.com.br/1",
          100,
          '["developer"]',
          "Sem conteúdo",
        ),
        article(
          "Resumo curto",
          "TabNews",
          "https://tabnews.com.br/2",
          90,
          '["developer"]',
          "Texto curto",
        ),
        article("Fonte completa", "OpenAI Blog", "https://openai.com/full"),
      ],
      { max: 8, perBucket: 2, minSummaryLength: 80 },
    );

    expect(result.selected.map((item) => item.article.title)).toEqual([
      "Fonte completa",
    ]);
    expect(result.rejected.map((item) => item.reason)).toEqual([
      "low-information",
      "low-information",
    ]);
  });

  it("normalizes engagement across channels before ranking", () => {
    const result = curateArticles(
      [
        article(
          "Repo popular",
          "GitHub Trending (daily)",
          "https://github.com/example/repo",
          50_000,
        ),
        article(
          "Release oficial",
          "Anthropic News",
          "https://anthropic.com/news/release",
          0,
        ),
        article(
          "Discussão relevante",
          "Hacker News",
          "https://news.ycombinator.com/item?id=1",
          150,
        ),
      ],
      { max: 3, perBucket: 1, requirePrimary: true },
    );

    expect(result.selected[0].article.title).toBe("Release oficial");
    expect(result.selected.map((item) => item.article.title)).toContain(
      "Discussão relevante",
    );
  });

  it("reserves space for independent community signals", () => {
    const result = curateArticles(
      [
        article("Oficial 1", "OpenAI Blog", "https://openai.com/1"),
        article("Oficial 2", "Anthropic News", "https://anthropic.com/2"),
        article("Oficial 3", "Google AI Blog", "https://google.com/3"),
        article("Oficial 4", "The GitHub Blog", "https://github.blog/4"),
        article(
          "Comunidade 1",
          "Hacker News",
          "https://news.ycombinator.com/1",
        ),
        article("Comunidade 2", "TabNews", "https://tabnews.com.br/2"),
      ],
      {
        max: 6,
        perBucket: 2,
        requirePrimary: true,
        maxPrimaryShare: 0.65,
      },
    );

    expect(result.selected.filter((item) => item.primary)).toHaveLength(4);
    expect(result.selected.filter((item) => !item.primary)).toHaveLength(2);
  });

  it("allows a larger Reddit share when explicitly configured", () => {
    const result = curateArticles(
      [
        article("Oficial", "OpenAI Blog", "https://openai.com/1"),
        ...Array.from({ length: 5 }, (_, index) =>
          article(
            `Reddit sinal ${index}`,
            `Reddit Community Signals (${index})`,
            `https://reddit.com/${index}`,
            500 - index,
            '["reddit","community-signals"]',
          ),
        ),
        article("HN sinal", "Hacker News", "https://news.ycombinator.com/1"),
      ],
      {
        max: 7,
        perBucket: 2,
        perBucketOverrides: { reddit: 5 },
        requirePrimary: true,
      },
    );

    expect(
      result.selected.filter(
        (item) => sourceBucket(item.article.source) === "reddit",
      ),
    ).toHaveLength(5);
    expect(result.selected.some((item) => item.primary)).toBe(true);
  });

  it("promotes available Reddit signals up to the requested minimum", () => {
    const result = curateArticles(
      [
        article("Oficial A", "OpenAI Blog", "https://openai.com/a", 100),
        article("Oficial B", "Anthropic News", "https://anthropic.com/b", 95),
        article("Oficial C", "The GitHub Blog", "https://github.blog/c", 90),
        article(
          "Ferramenta popular",
          "GitHub Trending",
          "https://gh.com/d",
          85,
        ),
        article(
          "Relato Reddit sobre custo",
          "Reddit Community Signals (LocalLLaMA)",
          "https://reddit.com/r/localllama/1",
          20,
          '["reddit","community-signals","cost"]',
        ),
        article(
          "Relato Reddit sobre regressao",
          "Reddit Community Signals (ClaudeCode)",
          "https://reddit.com/r/claudecode/2",
          15,
          '["reddit","community-signals","coding"]',
        ),
      ],
      {
        max: 5,
        perBucket: 5,
        requirePrimary: true,
        maxPrimaryShare: 0.8,
        minCommunitySignals: 2,
        minRedditSignals: 2,
      },
    );

    expect(result.metrics.communitySignals).toBeGreaterThanOrEqual(2);
    expect(result.metrics.redditSignals).toBeGreaterThanOrEqual(2);
    expect(result.selected.some((item) => item.primary)).toBe(true);
  });

  it("fills a daily edition with Reddit posts when official news dominates", () => {
    // The daily policy from generateArticle, fed a day where every official feed
    // published and Reddit is the minority of the pool.
    const official = Array.from({ length: 14 }, (_, index) =>
      article(
        `Anuncio oficial ${index}`,
        index % 2 === 0 ? "OpenAI Blog" : "Anthropic News",
        `https://openai.com/${index}`,
        200 - index,
      ),
    );
    const reddit = Array.from({ length: 6 }, (_, index) =>
      article(
        `Relato da comunidade ${index}`,
        "Reddit Community Signals (LocalLLaMA)",
        `https://reddit.com/r/localllama/${index}`,
        5,
        '["reddit","community-signals","localllama"]',
      ),
    );

    const result = curateArticles([...official, ...reddit], {
      perBucket: 3,
      perBucketOverrides: { reddit: 6 },
      max: 12,
      requirePrimary: true,
      minSummaryLength: 80,
      maxPrimaryShare: 0.5,
      minCommunitySignals: 4,
      minRedditSignals: 3,
    });

    expect(result.selected).toHaveLength(12);
    expect(result.metrics.redditSignals).toBeGreaterThanOrEqual(3);
    expect(result.metrics.primarySources).toBeLessThanOrEqual(6);
    expect(result.selected.some((item) => item.primary)).toBe(true);
  });

  it("merges a launch listing and a community repost of the same model", () => {
    const result = curateArticles([
      article(
        "Introducing Claude Sonnet 5.5, the second model in the Claude 5.5 family",
        "Reddit Community Signals (ClaudeCode)",
        "https://reddit.com/r/claudecode/sonnet",
        900,
        '["reddit","community-signals","claudecode"]',
      ),
      article(
        "Anthropic: Claude Sonnet 5.5",
        "OpenRouter: New Models",
        "https://openrouter.ai/anthropic/claude-sonnet-5.5",
        1,
      ),
      article(
        "GPT-6 Astra gera modelos 3D",
        "Reddit: codex",
        "https://reddit.com/r/codex/astra",
      ),
      article(
        "GPT-6 Sol recebe críticas",
        "Reddit: codex",
        "https://reddit.com/r/codex/sol",
      ),
      article(
        "GPT-4o sai do ChatGPT",
        "OpenAI Blog",
        "https://openai.com/gpt-4o",
      ),
      article(
        "GPT-4 ganha preço menor",
        "Hacker News",
        "https://news.ycombinator.com/gpt-4",
      ),
    ]);

    const sonnet = result.selected.filter((item) =>
      /sonnet/i.test(item.article.title),
    );
    expect(sonnet).toHaveLength(1);
    expect(sonnet[0].primary).toBe(true);
    expect(sonnet[0].evidenceUrls).toContain(
      "https://reddit.com/r/claudecode/sonnet",
    );
    // Distinct variants of one generation are distinct stories.
    expect(
      result.selected.filter((item) => /GPT-6/.test(item.article.title)),
    ).toHaveLength(2);
    expect(
      result.selected.filter((item) => /GPT-4/.test(item.article.title)),
    ).toHaveLength(2);
  });

  it("keeps same-generation Claude variants as distinct stories", () => {
    const result = curateArticles([
      article(
        "Claude 3.5 Sonnet é liberado para todos os clientes",
        "Anthropic News",
        "https://anthropic.com/news/sonnet",
      ),
      article(
        "Claude 3.5 Haiku reduz o custo de entrada",
        "Anthropic News",
        "https://anthropic.com/news/haiku",
      ),
    ]);

    expect(result.selected.map((item) => item.article.title).sort()).toEqual([
      "Claude 3.5 Haiku reduz o custo de entrada",
      "Claude 3.5 Sonnet é liberado para todos os clientes",
    ]);
  });

  it("guarantees a primary quota when community posts outscore official releases", () => {
    const reddit = Array.from({ length: 8 }, (_, index) =>
      article(
        `Relato popular ${index} sobre agentes`,
        "Reddit Community Signals (ClaudeCode)",
        `https://reddit.com/r/claudecode/${index}`,
        900 - index,
        '["reddit","community-signals","claudecode"]',
      ),
    );
    const trending = Array.from({ length: 3 }, (_, index) =>
      article(
        `Repositório em alta ${index}`,
        "GitHub Trending (daily)",
        `https://github.com/trending/${index}`,
        500,
      ),
    );
    const primaries = [
      "Claude Code Releases",
      "Ollama Releases",
      "OpenAI Blog",
      "Anthropic News",
      "HF Daily Papers",
    ].map((source, index) =>
      article(
        `Versão oficial ${index}`,
        source,
        `https://vendor.example/${index}`,
      ),
    );
    primaries[0].crawled_at = "2026-06-01T10:00:00Z";

    const result = curateArticles([...reddit, ...trending, ...primaries], {
      perBucket: 3,
      perBucketOverrides: { reddit: 6 },
      max: 10,
      requirePrimary: true,
      maxPrimaryShare: 0.5,
      minPrimarySources: 5,
      minCommunitySignals: 4,
      minRedditSignals: 3,
      now: Date.parse("2026-06-12T12:00:00Z"),
    });

    expect(result.selected).toHaveLength(10);
    expect(result.metrics.primarySources).toBe(5);
    expect(result.metrics.redditSignals).toBeGreaterThanOrEqual(3);
  });

  it("maps only Reddit sources to focus communities", () => {
    expect(
      focusCommunity(
        article(
          "Relato",
          "Reddit Community Signals (ClaudeCode)",
          "https://reddit.com/r/claudecode/1",
        ),
      ),
    ).toBe("claude-code");
    expect(
      focusCommunity(
        article(
          "Relato",
          "Reddit Post Signals (codex)",
          "https://reddit.com/r/codex/1",
        ),
      ),
    ).toBe("codex");
    expect(
      focusCommunity(
        article(
          "Update",
          "Reddit: GithubCopilot",
          "https://reddit.com/r/githubcopilot/1",
        ),
      ),
    ).toBe("vscode-copilot");
    expect(
      focusCommunity(
        article("Codex CLI", "OpenAI Blog", "https://openai.com/codex"),
      ),
    ).toBeNull();
  });

  it("keeps one post from each focus community even when the pool is full", () => {
    const result = curateArticles(
      [
        article("Oficial A", "OpenAI Blog", "https://openai.com/a", 400),
        article("Oficial B", "Anthropic News", "https://anthropic.com/b", 380),
        article("Oficial C", "The GitHub Blog", "https://github.blog/c", 360),
        article(
          "HN sinal",
          "Hacker News",
          "https://news.ycombinator.com/1",
          300,
        ),
        article(
          "Relato LocalLLaMA",
          "Reddit Community Signals (LocalLLaMA)",
          "https://reddit.com/r/localllama/1",
          280,
          '["reddit","community-signals","localllama"]',
        ),
        article(
          "Regressao no Claude Code",
          "Reddit Community Signals (ClaudeCode)",
          "https://reddit.com/r/claudecode/2",
          5,
          '["reddit","community-signals","claudecode"]',
        ),
        article(
          "Limites do Codex CLI",
          "Reddit Community Signals (codex)",
          "https://reddit.com/r/codex/3",
          4,
          '["reddit","community-signals","codex"]',
        ),
        article(
          "Copilot no VSCode",
          "Reddit Community Signals (GithubCopilot)",
          "https://reddit.com/r/githubcopilot/4",
          3,
          '["reddit","community-signals","githubcopilot"]',
        ),
      ],
      {
        max: 6,
        perBucket: 2,
        requirePrimary: true,
        maxPrimaryShare: 0.65,
        minCommunitySignals: 2,
        minRedditSignals: 1,
        requireFocusCommunities: true,
      },
    );

    const covered = new Set(
      result.selected.flatMap((item) => focusCommunity(item.article) ?? []),
    );
    expect([...covered].sort()).toEqual([
      "claude-code",
      "codex",
      "vscode-copilot",
    ]);
    expect(result.selected).toHaveLength(6);
    expect(result.selected.some((item) => item.primary)).toBe(true);
  });

  it("keeps consecutive releases apart even when long titles clear the Jaccard bar", () => {
    // 6 of 8 tokens in common = 0.75 >= 0.72, but 1.131 and 1.132 are different news.
    const a = article(
      "Visual Studio Code 1.131 traz novidades",
      "Feed",
      "https://a.example/131",
    );
    const b = article(
      "Visual Studio Code 1.132 traz novidades",
      "Feed",
      "https://b.example/132",
    );
    expect(curateArticles([a, b]).selected).toHaveLength(2);
  });

  it("still merges the same title republished with the same version", () => {
    const a = article(
      "Visual Studio Code 1.131 traz novidades",
      "Feed",
      "https://a.example/1",
    );
    const b = article(
      "Visual Studio Code 1.131 traz novidades!",
      "Feed",
      "https://b.example/2",
    );
    expect(curateArticles([a, b]).selected).toHaveLength(1);
  });
});

describe("event and promo filter", () => {
  it("rejects game jams and webinars as low-information", () => {
    const base = {
      id: 1,
      source: "GitHub Blog",
      url: "https://github.blog/a",
      summary: "x".repeat(120),
      tags: "[]",
      crawled_at: new Date().toISOString(),
      engagement_score: 0,
    } as never;
    const jam = {
      ...(base as object),
      title: "Game Off 2026: The theme is SHIFT",
    } as never;
    const result = curateArticles([jam]);
    expect(result.selected).toHaveLength(0);
    expect(result.rejected[0]?.reason).toBe("low-information");
  });
});
