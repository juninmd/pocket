<div align="center">

# Pocket-like

**Extensão para Firefox no estilo do Pocket: salve links, leia sem distrações e organize a biblioteca com IA.**<br/>
Os dados ficam só no navegador (`browser.storage.local`), sem conta e sem servidor.

![Firefox](https://img.shields.io/badge/Firefox-WebExtension-ff7139)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
[![Validate](https://github.com/juninmd/pocket/actions/workflows/validate.yml/badge.svg?branch=master)](https://github.com/juninmd/pocket/actions/workflows/validate.yml)

[Funcionalidades](#funcionalidades) · [Como funciona](#como-funciona) · [Começando](#começando) · [Segurança](#segurança) · [CI e guardrails](#ci-e-guardrails) · [Limitações](#limitações-conhecidas) · [Contribuindo](#contribuindo)

<br/>

<img src="docs/screenshots/home.png" alt="Dashboard com a lista Minha Lista e cartões de artigos salvos" width="860" />

</div>

## Funcionalidades

- **Salvar**: botão da extensão, menu de contexto ou atalho `Ctrl+Shift+S`.
- **Metadados automáticos**: título, descrição, imagem, autor e tempo de leitura.
- **Leitor imersivo**: texto limpo (Readability), temas claro/sépia/escuro, barra de progresso e leitura em voz alta (TTS).
- **IA com Gemini** (opcional): resumo, conceitos-chave, chat com o artigo e organização automática em pastas e tags, com prévia antes de aplicar.
- **Dashboard**: Início, Favoritos, Arquivo, Redescobrir (item aleatório não lido) e Coleções (pastas hierárquicas e tags).
- **Importar e exportar**: favoritos do Firefox, JSON e exportação de volta para o Firefox.
- **Privacidade**: sem conta e sem servidor. A chave do Gemini fica só no seu navegador.

| Leitor | Popup |
|---|---|
| <img src="docs/screenshots/reader.png" alt="Leitor com um artigo de exemplo e os botões Aa, Favorito, Arquivar, Resumir e Chat"> | <img src="docs/screenshots/popup.png" alt="Popup com os botões Salvar Esta Página e Abrir Minha Lista" width="260"> |

| Coleções | Configurações |
|---|---|
| ![Tela Coleções do dashboard](docs/screenshots/collections.png) | ![Tela Configurações do dashboard](docs/screenshots/settings.png) |

## Como funciona

```mermaid
flowchart LR
  POP["popup/Popup.tsx"] -->|saveLink| BG
  CM["Menu de contexto"] -->|handleContextMenu| BG
  BG["background/background.ts"] -->|getMetadata| CT["content/content.ts (Readability)"]
  CT -->|título, autor, texto| BG
  BG -->|saveItem| ST["utils/storage.ts"]
  ST --> LS[("browser.storage.local")]
  DB["dashboard/"] -->|getLinks| BG
  RD["reader/Reader.tsx"] -->|resumo e chat| AI["utils/aiService.ts"]
  AI -->|generateContent| GG[("API Gemini")]
```

- O texto completo fica em uma chave separada (`content_<id>`); a lista de itens guarda só metadados (`utils/storage.ts`).
- O tempo de leitura é estimado a 200 palavras por minuto (`calculateReadTime`).
- A importação de favoritos do Firefox é feita em lotes de 100 (`background/background.ts`).

## Começando

Requisitos: Node 24+ e pnpm 10 (o `packageManager` do projeto fixa `pnpm@10.34.5`).

```bash
cd firefox-pocket-extension
pnpm install --frozen-lockfile   # instala exatamente as versões do pnpm-lock.yaml
pnpm test                        # Jest com cobertura
pnpm run build:prod              # gera dist/ pronto para o Firefox
```

Para carregar no Firefox, abra `about:debugging` → *Este Firefox* → *Carregar extensão temporária…* e escolha `dist/manifest.json`.

> [!WARNING]
> Extensão carregada por *Carregar extensão temporária…* é removida quando o Firefox fecha. Carregue de novo a cada sessão.

Para rodar em um perfil de desenvolvimento: `pnpm run start:firefox`.

### Configurar a IA

1. Gere uma chave gratuita no [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Na extensão, abra **Configurações**, cole a chave e escolha o modelo.

## Scripts

| Comando | O que faz |
|---|---|
| `pnpm run build` / `build:prod` | Compila para `dist/` |
| `pnpm run smoke:dist` | Abre as três páginas de `dist/` em jsdom e falha se alguma ficar em branco (já roda no fim de `build:prod`) |
| `pnpm run watch` | Recompila ao salvar |
| `pnpm test` | Jest com cobertura |
| `pnpm exec tsc -p tsconfig.build.json --noEmit` | Checagem de tipos do código de produção |
| `pnpm run package` | Gera o `.zip` em `web-ext-artifacts/` (rode `build:prod` antes) |
| `pnpm run start:firefox` | Abre o Firefox com a extensão a partir de `dist/` |

## Estrutura

```text
firefox-pocket-extension/
├── manifest.json
└── src/
    ├── background/   salvar links, importar/exportar, organização com IA
    ├── content/      extração de conteúdo da página
    ├── popup/        popup da extensão
    ├── dashboard/    gerenciamento (views, hooks e modais)
    ├── reader/       leitor, TTS e chat com IA
    ├── components/   ItemCard, Modal, TTSPlayer, ReadingProgressBar e AI/
    ├── utils/        storage, saveItems, itemsWithContent, aiService, aiOrganizer, folderStructure
    └── styles/       tema compartilhado (glassmorphism) e ponte @juninmd/sonido
```

## Contribuindo

Veja [CONTRIBUTING.md](CONTRIBUTING.md) e [AGENTS.md](AGENTS.md). Regras principais: **máx. 150 linhas por arquivo**, testes passando, e nenhum dado sensível no contexto. O roteiro está em [ROADMAP.md](ROADMAP.md).

## Segurança

| Camada | Proteção |
|---|---|
| Armazenamento | itens, conteúdo e chave do Gemini ficam em `browser.storage.local`; a extensão não aplica criptografia própria |
| Rede | a API do Gemini (`generativelanguage.googleapis.com`) recebe dados só nas ações de IA, e a chave vai no cabeçalho `x-goog-api-key` dessa chamada, nunca na URL. O ícone de cada item vem do próprio site salvo; sem ele, aparece a inicial do nome |
| Conteúdo | o HTML salvo passa por DOMPurify antes de ser exibido no leitor e no chat |
| Permissões | o content script roda em todas as páginas (`<all_urls>`) para extrair o texto do artigo |

## CI e guardrails

Os workflows em `.github/workflows/` seguem o padrão do `juninmd/base-actions@main`: reusables internos via `@main`, actions de terceiros fixadas por SHA de 40 caracteres, `permissions: contents: read`, `timeout-minutes`, `concurrency` e sem cron próprio (a automação central cobre a frota).

| Workflow | Gatilho | Guardrail |
|---|---|---|
| `validate.yml` | `pull_request`, `push` em `main`/`master` | Node 24 + pnpm; `jest --ci` e `build:prod` |
| `central-validate.yml` | `pull_request` | `reusable-validate.yml@main` (validação central de PR) |
| `security.yml` | `push` em `main`/`master` | `reusable-security-scan.yml@main` (segredos no histórico) |
| `sast.yml` | `push` em `main`/`master`, `workflow_dispatch` | `reusable-sast.yml@main` em modo relatório (`fail-semgrep: false`) |
| `comments-scan.yml` | `issue_comment`, `issues`, `pull_request_review`, `pull_request_review_comment`, `workflow_dispatch` | `reusable-comments-scan.yml@main` com leitura de issues/PRs |
| `release-drafter.yml` | `push` e `pull_request` | `release-drafter` fixado por SHA |

Evidências de conformidade ficam em `docs/evidence/`; os prints reais da UI ficam em `docs/screenshots/`.

## Limitações conhecidas

- **Só Firefox**: o manifesto declara `strict_min_version` 109.0 e não há build para outros navegadores.
- **Sem sincronização**: os dados ficam no perfil em que foram salvos. Use a exportação em JSON para levar a biblioteca a outro lugar.
- **IA opcional**: resumo, chat e organização exigem sua chave do Gemini e conexão. Sem chave, as funções sem IA continuam funcionando.
- **Leitura limpa depende da página**: quando o Readability não reconhece um artigo, o texto salvo pode faltar.
- **Tempo de leitura é estimativa**: calculado a partir do texto extraído, não medido.

## Stack

React 19, TypeScript, Webpack 5, `@juninmd/sonido`, Framer Motion, `@mozilla/readability`, DOMPurify, `webextension-polyfill` e Google Gemini API.

## Licença

ISC, conforme o campo `license` de `firefox-pocket-extension/package.json`. O repositório ainda não tem arquivo `LICENSE`.
