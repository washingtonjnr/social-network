# Plano de Estudo: Claude Code

Guia de estudo progressivo cobrindo os cinco sistemas centrais do Claude Code — de instalação até agents em produção.

---

## Visão Geral

O Claude Code opera em três camadas:

```
┌─────────────────────────────────────────┐
│           EXTENSION LAYER               │
│   MCP | Hooks | Skills | Plugins        │
│   Ferramentas externas e automação      │
├─────────────────────────────────────────┤
│           DELEGATION LAYER              │
│   Subagents (até 10 em paralelo)        │
│   Contextos isolados para tarefas       │
├─────────────────────────────────────────┤
│              CORE LAYER                 │
│   Conversa principal                    │
│   Tools: Read, Edit, Bash, Glob…        │
└─────────────────────────────────────────┘
```

A maioria dos usuários vive só no Core Layer. O diferencial está em usar o Delegation Layer para exploração e o Extension Layer para automação.

---

## Os 5 sistemas que definem sua eficiência

1. **Configuration hierarchy** — controla o comportamento
2. **Permission system** — define o que eu posso fazer sem pedir confirmação
3. **Hook system** — automação determinística (não depende do modelo)
4. **MCP protocol** — estende minhas capacidades com serviços externos
5. **Subagent system** — delega tarefas complexas sem poluir o contexto principal

---

## Fase 1: Fundação (Semana 1)

### Objetivo

Instalar, autenticar e entender o modelo mental do Claude Code.

### Conteúdo

**Instalação**

```bash
# macOS / Linux
curl -fsSL https://claude.ai/install.sh | bash

# Verificação
claude doctor
```

Após instalar, autentique com sua conta Claude Pro/Max ou via API key no Console.

**Primeira sessão**

```bash
cd seu-projeto
claude                          # abre o REPL
claude "explica a arquitetura"  # com prompt inicial
claude -c                       # retoma a sessão mais recente
```

**Comandos essenciais do REPL**

| Comando    | O que faz                                 |
| ---------- | ----------------------------------------- |
| `/cost`    | mostra uso de tokens e custo da sessão    |
| `/compact` | comprime o contexto quando estiver grande |
| `/exit`    | encerra a sessão                          |
| `Ctrl+C`   | cancela a resposta atual                  |
| `Alt+T`    | ativa extended thinking                   |

**O `CLAUDE.md`**

É o arquivo mais importante. Fica na raiz do projeto e é lido automaticamente em toda sessão. Sem ele, cada sessão começa do zero. Com ele, o Claude entra contextualizado.

Estrutura recomendada:

- Stack e versões
- Comandos de build, test, lint
- Convenções de código
- O que nunca fazer
- Arquitetura resumida

**Modelos disponíveis**

| Modelo     | Uso ideal                        |
| ---------- | -------------------------------- |
| Opus 4.6   | Raciocínio complexo, arquitetura |
| Sonnet 4.6 | Trabalho geral (padrão)          |
| Haiku 4.5  | Exploração rápida e barata       |

### Exercício prático

Instalar o Claude Code, abrir o projeto da rede social, criar o `CLAUDE.md` e pedir ao Claude para explicar a arquitetura atual.

---

## Fase 2: Configuração e Permissões (Semana 2)

### Objetivo

Entender a hierarquia de configuração e controlar o que o Claude pode fazer sem pedir confirmação.

### Conteúdo

**Hierarquia de configuração**

O Claude Code lê configurações em ordem de prioridade:

```
1. ~/.claude/settings.json        (global — todos os projetos)
2. .claude/settings.json          (projeto — commitado no repo)
3. .claude/settings.local.json    (projeto — não commitado, segredos)
4. Flags da CLI                   (--system-prompt, --append-system-prompt)
```

Configuração mais específica sobrescreve a mais genérica.

**`settings.json` básico**

```json
{
  "model": "claude-sonnet-4-6",
  "permissions": {
    "allow": [
      "Bash(npm run lint)",
      "Bash(npm run test:run)",
      "Bash(npm run type-check)",
      "Bash(git status)",
      "Bash(git diff)",
      "Bash(git add:*)",
      "Bash(git commit:*)",
      "Read(**)",
      "Edit(src/**)",
      "Edit(app/**)",
      "Edit(components/**)",
      "Edit(lib/**)"
    ],
    "deny": [
      "Bash(git push)",
      "Bash(npx prisma migrate deploy)",
      "Bash(rm -rf:*)"
    ]
  },
  "env": {
    "DISABLE_AUTOUPDATER": "0"
  }
}
```

**Granularidade de permissões**

```
Bash(comando)              — libera exatamente esse comando
Bash(comando:*)            — libera o comando com qualquer argumento
Read(**)                   — libera leitura em qualquer path
Edit(src/**)               — libera edição só dentro de src/
WebFetch(domain:*)         — libera fetch em um domínio específico
```

**Regra prática:** libere explicitamente o que é seguro e rotineiro (lint, test, git status). Mantenha em deny o que é destrutivo ou irreversível (push, migrate deploy, rm).

### Exercício prático

Criar o `settings.json` do projeto com permissões calibradas para o workflow da rede social. Testar: pedir ao Claude para rodar o lint sem confirmação e tentar um `git push` (deve pedir confirmação).

---

## Fase 3: Hooks (Semana 3)

### Objetivo

Entender a diferença entre prompts e hooks, e usar hooks para automação determinística.

### Conteúdo

**Por que hooks e não prompts?**

Prompts são sugestões — o modelo pode ou não seguir. Hooks são garantidos: são scripts shell que executam independentemente do comportamento do modelo.

> Use hooks para qualquer coisa que deve sempre acontecer, independente do que o Claude decidir.

**Tipos de hooks**

| Hook           | Quando dispara                         |
| -------------- | -------------------------------------- |
| `PreToolUse`   | antes de qualquer ferramenta ser usada |
| `PostToolUse`  | depois de uma ferramenta executar      |
| `Stop`         | quando o Claude termina uma resposta   |
| `Notification` | quando o Claude precisa da sua atenção |

**Configuração de hooks no `settings.json`**

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit",
        "hooks": [
          {
            "type": "command",
            "command": "npm run lint --fix"
          }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "osascript -e 'display notification \"Claude terminou\" with title \"Claude Code\"'"
          }
        ]
      }
    ]
  }
}
```

**Casos de uso práticos para o projeto**

```json
"PostToolUse": [
  {
    "matcher": "Edit(**.ts)",
    "hooks": [{
      "type": "command",
      "command": "npm run type-check 2>&1 | head -20"
    }]
  },
  {
    "matcher": "Edit(**.tsx)",
    "hooks": [{
      "type": "command",
      "command": "npm run lint 2>&1 | head -20"
    }]
  }
]
```

**Controle de fluxo via exit code**

- Exit `0` — hook passou, continua
- Exit `2` — bloqueia a operação (útil para gates de segurança)
- Qualquer outro — log de erro, continua

**Hook como gate de segurança**

```bash
#!/bin/bash
# hooks/block-main-push.sh
if git rev-parse --abbrev-ref HEAD | grep -q "^main$"; then
  echo "BLOQUEADO: push direto na main não é permitido"
  exit 2
fi
exit 0
```

```json
"PreToolUse": [
  {
    "matcher": "Bash(git push*)",
    "hooks": [{
      "type": "command",
      "command": "bash .claude/hooks/block-main-push.sh"
    }]
  }
]
```

### Exercício prático

Configurar três hooks no projeto: (1) type-check automático após editar `.ts`, (2) lint após editar `.tsx`, (3) notificação sonora quando o Claude terminar uma resposta longa.

---

## Fase 4: MCP Servers (Semana 4)

### Objetivo

Conectar o Claude a serviços externos: banco de dados, GitHub, APIs internas.

### Conteúdo

**O que o MCP muda**

Sem MCP: o Claude lê arquivos e roda bash.
Com MCP: o Claude consulta o banco, abre PRs, lê issues, checa logs do Sentry — tudo via linguagem natural.

O ecossistema foi de 100K downloads em novembro de 2024 para 8 milhões em abril de 2025. Hoje tem 300+ integrações.

**Configuração no `settings.json`**

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "${DATABASE_URL}"
      }
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      }
    }
  }
}
```

**Ou via arquivo `.mcp.json` na raiz do projeto (commitável)**

```json
{
  "mcpServers": {
    "postgres": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-postgres"],
      "env": {
        "DATABASE_URL": "${DATABASE_URL}"
      }
    }
  }
}
```

**Comandos de gerenciamento**

```bash
claude mcp list                          # lista os servidores configurados
claude mcp add nome -- comando args      # adiciona via CLI
claude mcp remove nome                   # remove
claude mcp get nome                      # inspeciona configuração
```

**MCP servers úteis para o projeto da rede social**

| Servidor                                  | Uso                     |
| ----------------------------------------- | ----------------------- |
| `@modelcontextprotocol/server-postgres`   | queries no banco direto |
| `@modelcontextprotocol/server-github`     | PRs, issues, reviews    |
| `@modelcontextprotocol/server-filesystem` | já embutido             |

**Segredos: nunca no `settings.json` commitado**

Use variáveis de ambiente ou `.claude/settings.local.json` (no `.gitignore`) para tokens e connection strings.

### Exercício prático

Configurar o MCP do PostgreSQL apontando para o banco de dev da rede social. Pedir ao Claude: "quantos usuários estão cadastrados?" e "me mostre o schema da tabela posts".

---

## Fase 5: Subagents (Semana 5)

### Objetivo

Delegar tarefas complexas a subagents sem poluir o contexto principal.

### Conteúdo

**Por que subagents?**

O contexto principal (Core Layer) é limitado e caro. Subagents rodam em contextos isolados, fazem o trabalho pesado, e retornam apenas o resumo. Isso mantém o contexto principal limpo e o custo controlado.

**Tipos de subagent**

| Tipo            | Uso                                            |
| --------------- | ---------------------------------------------- |
| Explore         | mapeia o codebase sem contexto prévio          |
| Plan            | projeta implementação antes de escrever código |
| General-purpose | qualquer tarefa focada                         |
| Custom          | com system prompt e ferramentas específicas    |

**Plan Mode**

Antes de qualquer tarefa grande, ative o Plan Mode:

```
/plan
```

O Claude projeta a implementação completa e aguarda aprovação antes de escrever uma linha. Ótimo para features que tocam múltiplos arquivos.

**Invocando subagents via CLI**

```bash
# Subagent de exploração
claude -p "mapeie todos os endpoints da API e me dê um resumo" --model claude-haiku-4-5

# Subagent de revisão
claude -p "revise o PR #42 contra as convenções do CLAUDE.md" --model claude-sonnet-4-6
```

**Padrão orquestrador + subagents**

```
Orquestrador (Opus/Sonnet)
  ├── Subagent de exploração (Haiku) — barato, rápido
  ├── Subagent de implementação (Sonnet) — equilibrado
  └── Subagent de revisão (Sonnet) — verifica conformidade
```

**Tasks dentro de uma sessão**

Para tarefas longas, use o sistema de tasks para acompanhar o progresso:

```
> "Implemente o sistema de seguidores. Divida em tasks e me mostre o progresso."
```

O Claude quebra o trabalho em etapas e marca cada uma conforme conclui.

**Worktrees para experimentos paralelos**

```bash
# Cria um branch isolado para o agent trabalhar
git worktree add ../feature-followers feat/followers
cd ../feature-followers && claude
```

O agent trabalha no worktree sem afetar o branch atual.

### Exercício prático

Implementar o sistema de follow/unfollow da rede social usando Plan Mode: pedir ao Claude para projetar a implementação completa (schema Prisma, Server Action, componente), revisar o plano, aprovar e deixar executar.

---

## Fase 6: Automação Avançada (Semana 6)

### Objetivo

Combinar hooks, MCP e subagents em workflows autônomos.

### Conteúdo

**`/schedule` — agents com cron**

```bash
# Todo dia às 9h verifica PRs abertos sem review
/schedule "0 9 * * *" "liste os PRs abertos há mais de 24h sem review e me mande um resumo"
```

**`/loop` — monitoramento contínuo**

```bash
/loop 30s npm test     # monitora os testes enquanto você codar
/loop 60s npm run type-check
```

**Workflow completo de qualidade automática**

Combinando hooks + MCP + subagents:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit(**.ts,**.tsx)",
        "hooks": [
          { "type": "command", "command": "npm run type-check 2>&1 | tail -5" },
          { "type": "command", "command": "npm run lint 2>&1 | tail -5" }
        ]
      }
    ]
  }
}
```

Resultado: a cada arquivo editado pelo Claude, o type-check e lint rodam automaticamente. Se falhar, o Claude vê o output e corrige antes de continuar.

**IDE Integration**

Com a extensão do VS Code instalada:

```
getDiagnostics   — lê erros TypeScript/ESLint em tempo real
executeCode      — executa código no contexto do editor
```

O Claude passa a ter visibilidade dos erros do seu editor sem você precisar copiar e colar.

**Combinando tudo: agent de revisão de PR**

```bash
# Roda como CI ou manualmente
claude -p "
  1. Leia o diff do PR atual com git diff main
  2. Verifique conformidade com as regras do CLAUDE.md
  3. Consulte o banco via MCP para verificar se há migrations pendentes
  4. Gere um relatório de revisão em markdown
" --model claude-sonnet-4-6
```

---

## Resumo de Progressão

| Semana | Foco                      | Entregável                                           |
| ------ | ------------------------- | ---------------------------------------------------- |
| 1      | Instalação e mental model | Claude Code rodando no projeto, `CLAUDE.md` criado   |
| 2      | Configuração e permissões | `settings.json` calibrado pro workflow               |
| 3      | Hooks                     | Type-check e lint automáticos após cada edição       |
| 4      | MCP                       | Claude consultando o banco PostgreSQL                |
| 5      | Subagents e Plan Mode     | Primeira feature implementada com Plan Mode          |
| 6      | Automação avançada        | Workflow completo de qualidade rodando autonomamente |

---

## Recursos

- Documentação oficial: `code.claude.com/docs`
- Guia completo (atualizado): `blakecrosley.com/guides/claude-code`
- Quickstart: `blakecrosley.com/blog/claude-code-quickstart`
- Cheat sheet: `blakecrosley.com/guides/claude-code-cheatsheet`
