import { expect, test, type Page } from "@playwright/test";
import { metricSeries, responses, settingsView } from "./fixtures";

/**
 * O `invoke` do `@tauri-apps/api` entrega tudo a `window.__TAURI_INTERNALS__`,
 * entao o backend e simulado sem nenhum gancho no app.
 */
async function mockIpc(page: Page, overrides: Record<string, unknown> = {}) {
  const fixtures = { ...responses, metricSeries, ...overrides };
  await page.addInitScript((all) => {
    (window as unknown as { __EVO_FIXTURES__: unknown }).__EVO_FIXTURES__ = all;
    (window as unknown as { __TAURI_INTERNALS__: unknown }).__TAURI_INTERNALS__ = {
      invoke: (command: string, args: { name?: string } | undefined) => {
        const fixtures = (window as unknown as { __EVO_FIXTURES__: Record<string, unknown> })
          .__EVO_FIXTURES__;
        // A serie de uma metrica so vem quando o nome e pedido.
        if (command === "metrics" && args?.name) {
          return Promise.resolve(fixtures.metricSeries);
        }
        // `{ __reject: "msg" }` simula o comando Rust devolvendo Err(String).
        const value = fixtures[command] as { __reject?: string } | undefined;
        if (value?.__reject) return Promise.reject(value.__reject);
        return Promise.resolve(fixtures[command] ?? null);
      },
    };
  }, fixtures);
}

async function open(page: Page, overrides: Record<string, unknown> = {}) {
  await mockIpc(page, overrides);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Console do Evo Agent" })).toBeVisible();
}

test("visão geral mostra saúde, contadores e execução manual", async ({ page }) => {
  await open(page);

  await expect(page.getByText("Degradado")).toBeVisible();
  // Os motivos chegam em ingles do contrato de /health e a UI traduz.
  await expect(
    page.getByRole("listitem").filter({ hasText: "ciclos com falha em 24h" }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: "nenhuma fonte primária recente" }),
  ).toBeVisible();
  await expect(page.getByText("2/3")).toBeVisible();
  await expect(page.getByText("384")).toBeVisible();
  // runsEnabled=true no fixture: os botoes respondem.
  await expect(page.getByRole("button", { name: "Daily" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Crawl" })).toBeEnabled();
  await expect(page.getByText("Agentes de código em produção")).toBeVisible();
  await expect(page.getByText("feed unavailable after 3 attempts")).toBeVisible();

  await page.screenshot({ path: "../docs/prints/console-visao-geral.png", fullPage: true });
});

test("navega por todas as seções", async ({ page }) => {
  await open(page);

  await page.getByRole("tab", { name: "Edições" }).click();
  await expect(page.getByText("2026-10-17 · agentes-de-codigo-em-producao")).toBeVisible();
  await page.getByRole("button", { name: "Agentes de código em produção" }).click();
  await expect(page.getByText("Modelo Exemplo 3 chega com janela de 1M tokens")).toBeVisible();
  await expect(
    page.getByText("O anúncio cita ganhos de 30% em tarefas longas."),
  ).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-edicoes.png", fullPage: true });

  await page.getByRole("tab", { name: "Fontes" }).click();
  await expect(page.getByRole("cell", { name: "Reddit: LocalLLaMA" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Fonte Quebrada" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Modelo Exemplo 3 chega com janela de 1M tokens" }),
  ).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-fontes.png", fullPage: true });

  await page.getByRole("tab", { name: "Ciclos" }).click();
  await expect(page.getByRole("cell", { name: "300 s" })).toBeVisible();
  // O tipo vem em minusculas do banco e o rotulo tem que sair capitalizado.
  await expect(page.getByRole("cell", { name: "Daily", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Radar", exact: true })).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-ciclos.png", fullPage: true });

  await page.getByRole("tab", { name: "Prompts" }).click();
  await expect(page.getByText(/88 caracteres/)).toBeVisible();
  await expect(page.getByRole("cell", { name: "95", exact: true })).toBeVisible();
  await expect(page.getByText(/candidate passed policy gate/)).toBeVisible();
  await expect(page.getByText(/prompt policy regression/)).toBeVisible();
  await page.getByRole("button", { name: "Mostrar" }).click();
  await expect(page.getByText("Você escreve em português brasileiro")).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-prompts.png", fullPage: true });

  await page.getByRole("tab", { name: "Métricas" }).click();
  await expect(page.getByText("llm.latency_ms")).toBeVisible();
  await page.getByRole("button", { name: "llm.latency_ms" }).click();
  await expect(page.getByRole("img", { name: "llm.latency_ms" })).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-metricas.png", fullPage: true });

  await page.getByRole("tab", { name: "Ajustes" }).click();
  await expect(page.getByText("/app/data/knowledge.db")).toBeVisible();
  await expect(page.getByText("America/Sao_Paulo")).toBeVisible();
  await expect(page.getByText("habilitado (6 modos)")).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-ajustes.png", fullPage: true });
});

test("as abas sinalizam o que exige olhar", async ({ page }) => {
  await open(page);

  // Os badges saem da visao geral: 2 pendentes, 4 fontes com falha, 1 ciclo falho.
  await expect(page.getByRole("tab", { name: /2 notificações/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /4 fontes com falha/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /1 ciclo com falha/ })).toBeVisible();
});

test("sem nada pendente, nenhuma aba ganha badge", async ({ page }) => {
  await open(page, {
    overview: {
      ...responses.overview,
      stats: {
        ...responses.overview.stats,
        pendingNotifications: 0,
        deadLetterNotifications: 0,
        failedCycles24h: 0,
      },
      sources: { total: 51, failing: 0, primary: 12 },
    },
  });

  await expect(page.getByRole("tab", { name: /notificações/ })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /fontes? com falha/ })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: /ciclos? com falha/ })).toHaveCount(0);
});

test("as abas respondem ao teclado", async ({ page }) => {
  await open(page);

  await page.getByRole("tab", { name: "Visão geral" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Edições" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Ajustes" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Visão geral" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("o tema claro troca as cores, não só o atributo", async ({ page }) => {
  await mockIpc(page);
  await page.addInitScript(() =>
    localStorage.setItem("evo-console.theme", "claro"),
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Console do Evo Agent" })).toBeVisible();

  await expect(page.locator("html")).toHaveAttribute("data-skin", "claro");
  // O `data-theme` e a ponte para o Sonido: sem ele o pacote serve o tema
  // escuro por padrao e o console claro ficaria com componentes escuros.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  // O acento do console precisa chegar aos tokens `--sn-*` do design system.
  const accent = await page.evaluate(() =>
    getComputedStyle(document.documentElement)
      .getPropertyValue("--sn-color-accent")
      .trim(),
  );
  expect(accent).toBe("#15803d");
  // O token precisa chegar ao fundo: um atributo trocado com a skin antiga
  // deixaria o texto escuro sobre fundo escuro.
  const background = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  expect(background).toBe("rgb(241, 245, 249)");

  await page.getByRole("tab", { name: "Fontes" }).click();
  await expect(page.getByRole("cell", { name: "Reddit: LocalLLaMA" })).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-tema-claro.png", fullPage: true });
});

test("sem token salvou, o console pede a configuração e esconde as abas", async ({ page }) => {
  await open(page, { settings_get: { ...settingsView, hasToken: false } });

  await expect(
    page.getByText("Informe a URL e o token do agente para começar."),
  ).toBeVisible();
  await expect(page.getByRole("tablist")).toHaveCount(0);
  // Nada para conectar: o card de conexao nao pode ficar carregando para sempre.
  await expect(page.getByText("Conexão do agente")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Tema" })).toBeVisible();
  await page.screenshot({ path: "../docs/prints/console-sem-configuracao.png", fullPage: true });
});

test("com o disparo desligado no agente, os botões ficam inertes", async ({ page }) => {
  await open(page, {
    overview: { ...responses.overview, runsEnabled: false } as Record<string, unknown>,
  });

  await expect(page.getByRole("button", { name: "Daily" })).toBeDisabled();
  await expect(page.getByText(/API_ALLOW_RUNS/)).toBeVisible();
});

test("uma falha da API mantém o painel anterior e oferece repetir", async ({ page }) => {
  await mockIpc(page);
  await page.goto("/");
  await expect(page.getByText("Degradado")).toBeVisible();

  // A partir daqui toda leitura de overview falha.
  await page.evaluate(() => {
    const internals = (window as unknown as { __TAURI_INTERNALS__: { invoke: unknown } })
      .__TAURI_INTERNALS__;
    internals.invoke = (command: string) =>
      command === "overview"
        ? Promise.reject("sem conexão com o agente")
        : Promise.resolve(null);
  });
  await page.getByRole("button", { name: "Atualizar" }).click();

  await expect(page.getByText(/sem conexão com o agente/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Tentar de novo" })).toBeVisible();
});

test("execução manual anuncia o resultado, inclusive a falha", async ({ page }) => {
  await open(page, { run_start: { __reject: "outro ciclo já está rodando" } });

  await page.getByRole("button", { name: "Daily" }).click();
  const status = page.getByRole("status").filter({ hasText: "Não foi possível iniciar" });
  await expect(status).toContainText("outro ciclo já está rodando");
  await expect(status).toHaveClass(/text-danger/);
});

test("Enter num campo dos ajustes salva a configuração", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Ajustes" }).click();
  await page.getByLabel("API_TOKEN").fill("novo-token");
  await page.getByLabel("API_TOKEN").press("Enter");
  await expect(page.getByText("Configuração salva")).toBeVisible();
});

test("voltar para a janela depois de um tempo escondida atualiza o painel na hora", async ({ page }) => {
  await page.clock.install();
  await open(page);

  // Conta as leituras de overview a partir daqui.
  await page.evaluate(() => {
    const w = window as unknown as {
      __TAURI_INTERNALS__: { invoke: (c: string, a?: unknown) => Promise<unknown> };
      __OVERVIEW_READS__: number;
    };
    const original = w.__TAURI_INTERNALS__.invoke;
    w.__OVERVIEW_READS__ = 0;
    w.__TAURI_INTERNALS__.invoke = (command, args) => {
      if (command === "overview") w.__OVERVIEW_READS__ += 1;
      return original(command, args);
    };
  });
  const setVisibility = (state: string) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", { value, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, state);
  const reads = () =>
    page.evaluate(() => (window as unknown as { __OVERVIEW_READS__: number }).__OVERVIEW_READS__);

  await setVisibility("hidden");
  await page.clock.runFor(5 * 60_000);
  expect(await reads()).toBe(0);

  await setVisibility("visible");
  await expect.poll(reads).toBe(1);
});

test("o reset do Tailwind não apaga o espaçamento dos componentes do Sonido", async ({ page }) => {
  await open(page);
  const padding = (el: Element) => Number.parseFloat(getComputedStyle(el).paddingInlineStart);

  expect(await page.getByRole("button", { name: "Daily" }).evaluate(padding)).toBeGreaterThan(0);
  expect(await page.getByRole("tab", { name: "Prompts" }).evaluate(padding)).toBeGreaterThan(0);
});

test("os botões dos ajustes ficam inteiros numa janela baixa", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "Ajustes" }).click();
  const salvar = page.getByRole("button", { name: "Salvar" });
  await salvar.scrollIntoViewIfNeeded();

  // Com o cartão encolhido, o botão existia mas ficava cortado pelo overflow.
  await expect(salvar).toBeInViewport({ ratio: 1 });
});
