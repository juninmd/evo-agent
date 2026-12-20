# Security Policy

## Supported Versions

A branch `main` do `evo-agent` é a linha suportada para correções de segurança da base de conhecimento IA Know.

## Reporting a Vulnerability

Do not open public issues for suspected vulnerabilities. Report privately through GitHub Security Advisories when available, or contact the repository owner directly through the GitHub profile for juninmd.

Please include:

- A concise description of the issue.
- Reproduction steps or proof of concept.
- Impacted files, endpoints, commands, or environments.
- Any secrets or credentials that may have been exposed.

## Operational Baseline

- Runtime secrets must stay out of git. Commit only examples such as .env.example or .env.template.
- Dependências ficam em `knowledge/package-lock.json` e são revisadas manualmente.
- Segredos e credenciais não entram no repositório; exemplos ficam em `.env.example` na raiz.