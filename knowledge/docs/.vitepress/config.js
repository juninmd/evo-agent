import { defineConfig } from 'vitepress'

// Base configurável para publicar o site sob um subpath (ex.: /evo-agent/ia-know/).
const base = (process.env.VITEPRESS_BASE || '/').replace(/\/*$/, '/')

export default defineConfig({
  base,
  title: 'IA Know',
  description: 'Base de conhecimento sobre IA, LLM, Agentes e Ferramentas de Desenvolvimento',
  lang: 'pt-BR',
  head: [['link', { rel: 'icon', href: `${base}favicon.svg` }]],

  themeConfig: {
    outline: { label: 'Nesta página' },
    docFooter: { prev: 'Página anterior', next: 'Próxima página' },
    darkModeSwitchLabel: 'Aparência',
    lightModeSwitchTitle: 'Mudar para o tema claro',
    darkModeSwitchTitle: 'Mudar para o tema escuro',
    sidebarMenuLabel: 'Menu',
    returnToTopLabel: 'Voltar ao topo',
    langMenuLabel: 'Mudar idioma',
    nav: [
      { text: 'Início', link: '/' },
      { text: 'Resumo', link: '/resumo' },
      { text: 'Glossário', link: '/glossario' }
    ],

    sidebar: [
      {
        text: 'Introdução',
        items: [
          { text: 'Resumo Executivo', link: '/resumo' },
          { text: 'Glossário', link: '/glossario' }
        ]
      },
      {
        text: 'Large Language Models (LLM)',
        items: [
          { text: 'O que são LLMs', link: '/llm/introducao' },
          { text: 'GPT e OpenAI', link: '/llm/gpt-openai' },
          { text: 'Claude (Anthropic)', link: '/llm/claude' },
          { text: 'Outros Modelos', link: '/llm/outros-modelos' }
        ]
      },
      {
        text: 'Ferramentas de Desenvolvimento com IA',
        items: [
          { text: 'GitHub Copilot', link: '/ferramentas/github-copilot' },
          { text: 'Claude Code', link: '/ferramentas/claude-code' },
          { text: 'OpenAI Codex', link: '/ferramentas/codex' },
          { text: 'Cursor IDE', link: '/ferramentas/cursor' },
          { text: 'Outras Ferramentas', link: '/ferramentas/outras' }
        ]
      },
      {
        text: 'Agentes de IA',
        items: [
          { text: 'Conceitos de Agentes', link: '/agentes/conceitos' },
          { text: 'Agentes Autônomos', link: '/agentes/autonomos' },
          { text: 'Multi-Agent Systems', link: '/agentes/multi-agent' },
          { text: 'Frameworks de Agentes', link: '/agentes/frameworks' }
        ]
      },
      {
        text: 'AGI e Futuro',
        items: [
          { text: 'O que é AGI', link: '/agi/introducao' },
          { text: 'Estado Atual', link: '/agi/estado-atual' },
          { text: 'Desafios e Perspectivas', link: '/agi/desafios' }
        ]
      },
      {
        text: 'Boas Práticas',
        items: [
          { text: 'Prompt Engineering', link: '/praticas/prompt-engineering' },
          { text: 'Segurança', link: '/praticas/seguranca' },
          { text: 'Ética e Responsabilidade', link: '/praticas/etica' }
        ]
      },
      {
        text: 'Pesquisa',
        items: [
          { text: 'Papers de IA e LLMs', link: '/papers/ia-llms' }
        ]
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/juninmd/evo-agent' }
    ],

    footer: {
      message: 'Lançado sob a Licença MIT',
      copyright: 'Copyright © 2024-presente'
    },

    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar' },
          modal: {
            noResultsText: 'Nenhum resultado para',
            resetButtonTitle: 'Limpar busca',
            footer: { selectText: 'selecionar', navigateText: 'navegar', closeText: 'fechar' }
          }
        }
      }
    }
  }
})
