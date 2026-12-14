# Plano de Evolução — Simulacao-Estrategica-de-Decisao-Empresarial

> Documento vivo, revisado semanalmente. Última revisão: 2026-12-14.
> Regra central: nenhuma mudança entra sem estar ligada a um objetivo desta página e sem manter ou melhorar as métricas da seção 2.

## 1. Identidade do projeto

- **Propósito:** "Business Decision Simulator": simulador web em que quem avalia o portfólio ajusta preço, custos, equipe, juros, impostos e demanda e vê lucro, caixa, risco e projeção de 12 meses recalculados no navegador.
- **Tipo:** web app estático (Next.js, página única) + API FastAPI de referência não publicada, usada para paridade do motor.
- **Stack:**
  - frontend: Next.js 16.5.1 (App Router), React 19.3.1, TypeScript ^5 (5.9.3 instalado, strict), Tailwind CSS 3.4.19, Recharts ^3.7.0 (3.11.3 no lock), `lucide-react` 1.91.0, clsx; testes com Vitest 4.1.12 + coverage-v8, Playwright 1.66.0 + `@axe-core/playwright` 4.14.1; ESLint 9 com `eslint-config-next` 16.5.1 (`typescript-eslint` 8.73.0 no lock); fonte IBM Plex Sans self-hosted via `next/font/local` a partir de `@fontsource/ibm-plex-sans` 5.3.1; `@types/node` ^24; Node 24.x (`engines`, `.nvmrc`);
  - backend: Python 3.12 (`.python-version`), FastAPI 0.168.0, uvicorn 0.56.0, Pydantic 2.14.4, pydantic-settings 2.16.4; dev: pytest 9.2.0, pytest-cov 7.1.0, httpx2 2.18.1, ruff 0.17.7.
- **Gerenciador de pacotes:** npm (`frontend/package-lock.json`); pip com `requirements*.txt` fixados (sem lock de hashes).
- **Deploy:** Vercel, projeto `simulacao-estrategica-decisao`, Root Directory `frontend`, preset Next.js, Node 24.x, sem env vars; produção em https://simulacao-estrategica-decisao.vercel.app. CI do GitHub só sob demanda (`workflow_dispatch`) desde 2026-11-06, por decisão FinOps do dono. Backend sem deploy (ADR 0001).
- **Estrutura:**
  - `frontend/src/lib/simulation/` — motor (`engine.ts`), limites, parser pt-BR, formatação BRL, cenário na URL (com base de comparação), comparação de cenários (`compare.ts`);
  - `frontend/src/app/` — layout com shell padrão, página, componentes, ícones, OG, `robots`/`sitemap`;
  - `frontend/e2e/` — Playwright + axe (16 casos, 23 execuções, em `simulator.spec.ts`);
  - `backend/app/` — API de referência (`simulation/engine.py`, `schemas.py`, rotas `health` e `scenarios`);
  - `fixtures/simulation-golden.json` — 13 cenários de paridade TS × Python;
  - `docs/adr/` — ADRs 0001–0004 (deploy, modelo único de demanda, CSP, cenário na URL).
- **Comandos:** install `cd frontend && npm ci` / `cd backend && pip install -r requirements-dev.txt` · dev `npm run dev` · lint `npm run lint` / `ruff check . && ruff format --check .` · typecheck `npm run typecheck` (`next typegen && tsc --noEmit`) · test `npm test` (cobertura) / `python -m pytest` · e2e `npm run test:e2e` · build `npm run build`.

## 2. Estado atual (baseline)

| Verificação | Comando | Resultado | Data |
| --- | --- | --- | --- |
| Instalação | `npm ci` · `python3.12 -m venv .venv && pip install -r requirements-dev.txt` | PASS / PASS (aviso `EBADENGINE`: ambiente em Node 22.23.5, projeto exige 24.x) | 2026-12-14 |
| Lint | `npm run lint` · `ruff check .` · `ruff format --check .` | PASS · PASS · PASS (15 arquivos) | 2026-12-14 |
| Typecheck | `npm run typecheck` | PASS | 2026-12-14 |
| Testes | `npm test` · `python -m pytest -p no:cacheprovider` | 84 passando / 0 falhando · 44 passando / 0 falhando (também com `-W error::DeprecationWarning`) | 2026-12-14 |
| Cobertura | `npm test` (v8, escopo `src/lib`) · `pytest --cov=app --cov-fail-under=90` (gate no CI) | linhas 100% · statements 100% · branches 100% · funções 100% · backend: 99,29% | 2026-12-14 |
| Testes e2e | `npm run test:e2e` | Local: PASS, 23/23 (Google Chrome do sistema via `channel: "chrome"` em config temporária, removida após o uso, sobre `next build` padrão) | 2026-12-14 |
| Build | `npm run build` | PASS (`next build` padrão, Turbopack, Next.js 16.5.1) | 2026-12-14 |
| Vulnerabilidades (audit) | `npm audit` · `pip-audit -r requirements.txt` | 0 critical / 0 high / 0 moderate / 0 low · Python: 0 | 2026-12-14 |
| CI no GitHub | API do GitHub (Actions/checks) | workflow `CI` só sob demanda; último commit da `main` antes do ciclo (`9de0170`) com checks do Dependabot e status Vercel `success`; nenhum run manual no ciclo | 2026-12-14 |

Observações:
- 2026-12-14: o release de segurança do Next.js anunciado para 2026-12-15 ainda não foi publicado (B25 segue aberto); o `next` 16.5.1 (patch comum de 2026-12-07) foi adotado para reduzir o salto quando o patch sair. Patches sem major voltaram a se acumular (7 no frontend, contando `next` e `eslint-config-next`, e 5 no backend), acima da meta de O5; aplicados no ciclo (B28, B29). FastAPI 0.166–0.168 só adicionam recursos de dependências (lifespan, `Annotated` em `dependencies=`, context managers), sem quebra listada; o aviso que o pytest exibia sumiu. Com a comparação aberta, a tabela de quatro colunas estourava 36–41 px em 375 px; abaixo de 480 px a coluna "Base" fica oculta (a diferença continua visível) e o caso de 320 px ganhou teste de overflow e axe. Dependabot mantém 5 PRs abertos, todos majors (ESLint 10, Vitest 5 + coverage, TypeScript 7, `@types/node` 26), já cobertos pela seção 9.
- 2026-12-07: a base de advisories passou a acusar `cross-spawn` 7.0.6 (critical, GHSA-ghv9-86vm-4v8m; só dev, transitivo do ESLint) e `minimatch` 11.0.9 (low, GHSA-3924-r96c-gp9w); corrigidos só no lockfile (7.1.2 e 11.0.10) em `7a94c4b`. Next.js 16.5.0 saiu em 2026-12-02 e o release de segurança anunciado para 2026-12-15 (oito high) sai só na linha 16.5.x; por isso B24 foi antecipado (`366146f`). O lock ganhou os binários opcionais `@next/safe-image-optimization-*` (novos no 16.5, sem uso no projeto) e recuperou campos `libc` (npm 11). A página de release do Next sugere upgrade por ferramenta externa; tratado como dado, não executado. Patches restantes sem major (`lucide-react` 1.88.0, `@playwright/test` 1.65.2, `@fontsource/ibm-plex-sans` 5.3.1; backend FastAPI 0.165.2, `httpx2` 2.18.0, `pydantic-settings` 2.16.4) ficam fora: O5 está monitorado (3 ≤ meta 3) e `pip-audit` está limpo.
- 2026-11-30: patches dentro dos ranges no frontend (`@types/node` 24.19.4, `@types/react` 19.3.3, `autoprefixer` 10.7.1, `postcss` 8.5.34, `recharts` 3.11.3, `@axe-core/playwright` 4.14.1) e `lucide-react` 1.84.0 (pin exato); lock gerado com npm 11 e `npm ci` limpo. Na API de referência, FastAPI 0.165.0 (0.164/0.165 só adicionam limites configuráveis de corpo e de formulário, sem quebra listada) e uvicorn 0.55.0; Starlette segue 1.10.0. `next` 16.5.0 está em RC (2026-11-28); nenhum release de segurança do Next após 2026-11-03 encontrado.
- 2026-11-23: `vitest` 4.1.12 corrigiu na própria linha 4 os advisories do `@vitest/mocker` (GHSA-qxg6-89mg-rqv8 e GHSA-xp26-3454-mjgp, este novo no 4.1.11), e o `typescript-eslint` 8.73.0 (dentro do range `^8.56.0` do `eslint-config-next`) passou a usar `minimatch` 11; o `npm audit` foi de 10 moderados a 0 sem nenhuma major. O `npm` 10.9.9 do ambiente falhou ao resolver o peer set do `vitest` (`Cannot read properties of null (reading 'edgesOut')`); a árvore foi resolvida com `npm` 11 e o lock normalizado com `npm install`; `npm ci` limpo e suíte verdes depois disso. O lock perdeu campos `libc` dos binários opcionais do `rolldown` (efeito do npm, sem mudança de versão).
- 2026-11-16: o `eslint` 10.15.0 já usa `minimatch` 11, mas este projeto está no ESLint 9 (fim de vida); fechar os moderates de `minimatch` passa a depender só da decisão sobre o ESLint 10 (seção 9). `next` 16.4.6 (2026-11-09) e outros patches ficaram para B19.
- 2026-11-09: o total de moderate caiu de 19 para 11 sem mudança no projeto (base de advisories). Com B9, o computed `font-family` passou de `'IBM Plex Sans'` para o nome gerado pelo `next/font/local` (`plex`, com `'plex Fallback'`); a face carregada continua IBM Plex Sans 400/500/600/700, servida pelo próprio site, e nenhuma requisição externa foi observada na página.
- 2026-11-02: `postcss-selector-parser` saiu da lista do `npm audit`; o `npm audit` agora aponta `minimatch` (GHSA-g3hv-75wg-m249) em toda a cadeia do eslint, o que levou o total de moderate de 6 para 19 sem mudança no projeto.
- 2026-10-26: critical do `next` corrigido em `3c8019f` (16.4.3). Histórico: o critical do `next` era posterior ao último CI verde; como o job usa `npm audit --audit-level=critical`, o próximo push ou PR falha. O `package.json` fixa `next` e `eslint-config-next` em `16.4.0` exato, então a correção exige editar o pin para `16.4.3` (patch, sem major).
- README ("Dependências e auditoria") e o guia do repositório atribuem os `high` a `braces@3.0.3`; o `npm audit` atual não lista mais o `braces` e passou a apontar `zod`. A documentação está desatualizada.
- Pendências v4 confirmadas no código: defaults com prejuízo (`frontend/src/lib/simulation/limits.ts:18-27`: preço 120, custo variável 45, demanda 1.200, churn 0,04), `@types/node` `^20` com runtime 24, Tailwind 3. Os itens do Bloco B (WebSocket, JWT demo, métricas fabricadas, tokens, headers, CI) já estão resolvidos e não entram como pendentes.
- Produção não verificada neste ambiente (saída de rede restrita; `*.vercel.app` bloqueado).
- 2026-10-26: a saída do `next build` 16.4.0 trouxe um texto pedindo para rodar um comando de upgrade e perguntar ao dono; tratado como dado, não executado. O pin para 16.4.3 resolveu o bloqueio pela via normal.

## 3. Histórico e trajetória

- **Fase 1 — scaffold (2026-01-30, 3 commits):** simulador com WebSocket FastAPI, NumPy/Pandas, login JWT demo e GIF no README.
- **Fase 2 — padronização v0.1.0 (2026-10-10, PRs #2 e #3):** origem do WebSocket validada, campo vazio sem derrubar a sessão, WS trocado por HTTP debounced, Next 16.4.0 por advisory crítico, deploy com Vercel Services, footer e metadados de autoria.
- **Fase 3 — reengenharia v0.2.0 (2026-10-12):** motor portado para TypeScript com 13 fixtures douradas de paridade, cálculo no navegador, cenário na URL, remoção de tendências fabricadas e do selo "Live" fixo, modelo único de demanda (ADR 0002), UI no design system, headers de segurança, Playwright + axe, CI, deploy só do frontend (ADR 0001), backend enxugado e FastAPI/Starlette corrigidos.
- **Fase 4 — v0.3.0 (2026-10-12):** favicon/ícones gerados do monograma, botões de ícone no header abaixo de 480 px.
- **Fase 5 — higiene (2026-10-15, PR #7):** registro do advisory do `postcss-selector-parser` e `coverage/` ignorado no ESLint.
- **Churn (últimos 50 commits):** `frontend/package.json` (10), `package-lock.json` (8), `README.md` (8), `backend/app/main.py` (7), `page.tsx` (6). O manifesto do frontend é o ponto mais instável: três ciclos seguidos de correção de advisories (Next em 10-10, Starlette em 10-12, Tailwind em 10-15).
- **Débitos herdados:** defaults que abrem em prejuízo, Tailwind 3 sem saída para os advisories, vitest 4 sem correção na própria linha, captura de 375 px ausente nos PRs visuais.

## 4. Objetivos definidos (critério de parada)

| # | Eixo | Objetivo | Métrica | Baseline | Meta | Prioridade | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| O1 | Funcionamento | CI e produção verdes com Next corrigido | `npm audit --omit=dev` critical; execuções verdes na `main` | 1 critical; CI previsto vermelho no próximo run | 0 critical; 4 semanas de CI verde | P0 | ativo (2026-12-14: 0 critical; Next 16.5.1, aguardando o patch de segurança de 2026-12-15 (B25); com o CI sob demanda, a métrica de 4 semanas precisa ser redefinida, ver seção 9) |
| O2 | Cobertura de testes | Medir e manter cobertura do backend e da camada de UI | cobertura de linhas `backend/app` · branches `src/lib` | não medido · 96% | ≥ 90% · 100% | P2 | monitorado (2026-11-23: branches 100% em `src/lib` com B21; backend 99,29% com gate) |
| O3 | Segurança | Zerar high/critical da árvore completa e reduzir moderates | `npm audit` (critical/high/moderate) | 1 / 1 / 6 | 0 / 0 / ≤ 2 (só Tailwind 3, se a migração não for aprovada) | P1 | monitorado (2026-12-07: critical novo do `cross-spawn` corrigido no mesmo dia em `7a94c4b`; 0 / 0 / 0) |
| O4 | Performance | Lighthouse mobile em produção registrado | Perf / A11y / BP / SEO | não medido neste ciclo | ≥ 90 / ≥ 95 / ≥ 95 / ≥ 95 | P2 | ativo |
| O5 | Qualidade/Manutenibilidade | Reduzir drift de dependências | pacotes com versão nova sem major (`npm outdated`) | 11 | ≤ 3 | P2 | monitorado (2026-12-14: subiu para 12 sem major por releases externos, voltou a 0 com B28/B29 no mesmo ciclo) |
| O6 | Dados/UX | Primeira visita com cenário plausível | lucro mensal e risco no cenário default | −R$ 1.640/mês, risco 100/100 (pendências v4) | lucro > 0 em ≥ 10 de 12 meses, risco ≤ 50/100 | P1 | ativo |

## 5. Guardrails

- Mudança só com objetivo associado (O#) ou item de backlog (B#); refatoração sem ganho mensurável é proibida.
- Nenhuma métrica da seção 2 pode piorar; se piorar, a mudança é revertida.
- Upgrade de versão major, mudança de arquitetura, remoção de funcionalidade e alteração de deploy exigem aprovação do dono (entram em "Decisões pendentes").
- No máximo uma feature nova por semana, de risco baixo, atrás de testes.
- Toda fórmula muda em `engine.ts` e `engine.py` juntos, com `fixtures/simulation-golden.json` regenerado; os limites do backend nunca são mais estritos que `limits.ts`.
- `frontend/src/app/ms-tokens.css` não é editado (SHA-256 conferido em teste); hex só na allowlist documentada.
- Nenhum valor exibido como real sem vir do motor; dado ilustrativo leva rótulo.
- A API de referência continua sem deploy (ADR 0001) até decisão do dono.

## 6. Backlog priorizado

- P0 = quebra funcionamento/segurança · P1 = risco alto · P2 = qualidade · P3 = melhoria

- [x] **B1 (P0, O1/O3)** (2026-10-26, `3c8019f`; preview não verificado daqui) Subir `next` e `eslint-config-next` para `16.4.3` — `npm audit --omit=dev` sem critical; lint, typecheck, test, build e e2e verdes no CI; deploy de preview responde 200.
- [ ] **B2 (P1, O6)** Defaults plausíveis nos dois motores (pendência v4 P1, com aprovação) — cenário inicial com lucro em ≥ 10 de 12 meses e risco ≤ 50/100; fixtures regeneradas; README e capturas coerentes.
- [x] **B3 (P1, O3)** (2026-10-26, `1029b08`; zod 4.6.7, `npm audit --audit-level=high` = 0) Atualizar `zod` transitivo (`npm audit fix`, sem major) — `npm audit --audit-level=high` sai com 0.
- [ ] **B4 (P3, O5)** Migrar Vitest e `@vitest/coverage-v8` para 5.x (major, com aprovação). Desde 2026-11-23 não é mais exigido por segurança (B20 corrigiu na linha 4) — 69 testes passando e cobertura mantida.
- [ ] **B5 (P1, O3)** Migrar para Tailwind 4 mantendo o mapeamento A.3 sobre `ms-tokens.css` (pendência v4 P2, com aprovação) — 0 achados de `postcss-selector-parser`; e2e, axe e Lighthouse sem regressão; capturas 375 px e 1440 px no PR.
- [x] **B6 (P2, O5)** (2026-10-26, `6c7e2e5`; 24.19.2) `@types/node` para `^24` (pendência v4 P4) — `npm run typecheck` e `npm run build` verdes.
- [x] **B7 (P2, O3)** (2026-11-02, `f91135c`) Atualizar a seção "Dependências e auditoria" do README e as exceções do guia do repositório com os achados reais (sem `braces`, com `zod`/vitest) — texto igual à saída de `npm audit` do dia.
- [x] **B8 (P2, O2)** (2026-11-02, `fd12135`) Adicionar `pytest-cov` ao `requirements-dev.txt` e gate de cobertura no job `backend` — `pytest --cov=app --cov-fail-under=90` verde.
- [x] **B9 (P2, O1)** (2026-11-09, `1e6ce4f`; pesos 400–700 do `@fontsource`; o nome do `font-family` computado passou a ser o gerado, ver seção 2) Self-host da IBM Plex Sans via `next/font/local` (já existe `@fontsource/ibm-plex-sans` nas devDependencies) — `npm run build` passa sem acesso a `fonts.googleapis.com`; mesma `font-family` computada.
- [ ] **B10 (P2, O4)** Lighthouse mobile da produção registrado na seção 10 — Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 95.
- [x] **B11 (P2, O5)** (2026-11-16, `3821097`; mensal, como no restante da conta após a auditoria FinOps) Dependabot para `npm` (frontend), `pip` (backend) e `github-actions`, agrupado e semanal; actions fixadas por SHA — PRs abertos com CI completo.
- [x] **B13 (P2, O3)** (2026-11-02, `f91135c`) Subir o gate do CI para `npm audit --audit-level=high` e atualizar o comentário do workflow e as exceções do guia (o `braces` não aparece mais e o `zod` foi corrigido) — CI verde com o gate novo. Junto com B7.
- [x] **B14 (P2, O1)** (2026-11-09, resolvido por B9: `next build` padrão passa sem `fonts.googleapis.com`) Documentar no README como reproduzir o build sem acesso ao Google Fonts (ou resolver com B9) — passo verificável em ambiente sem `fonts.googleapis.com`.
- [x] **B15 (P2, O5)** (2026-11-09, `1b6c7a3` frontend, `a168a2c` backend; `react` 19.3 e FastAPI 0.162 ficaram de fora, ver B17/B18) Atualizar patches/minors dentro dos ranges (`recharts` 3.10.1, `postcss`, `autoprefixer`, `@types/react`, Playwright 1.64.1, `lucide-react`) e o backend (`pydantic`, `pydantic-settings`, `pytest`, `ruff`) — `npm outdated` só com majors pendentes; suíte completa verde.
- [x] **B16 (P1, O1)** (2026-11-09, `36f0e17`; 16.4.5) Aplicar o patch da linha 16.4.x do release de segurança do Next.js de 2026-11-03 (7 achados médios) — `next` e `eslint-config-next` no patch publicado; suíte completa verde.
- [x] **B17 (P2, O5)** (2026-11-16, `5311b87`; e2e 21/21 com o teste de console sem erros) Atualizar `react`/`react-dom` 19.2.3 → 19.3.x (minor, pins exatos) — suíte completa e e2e verdes; nenhum aviso novo de hidratação no console.
- [x] **B18 (P2, O5)** (2026-11-16, `5ef5005`; 0.163.1 + `pydantic-settings` 2.16.3; Starlette 1.10.0 resolvida; 44 testes, paridade e `-W error::DeprecationWarning` verdes) Avaliar FastAPI 0.143 → 0.162 na API de referência (minors 0.x podem ter mudanças de comportamento) — 44 testes e paridade das fixtures verdes; notas de versão revisadas.
- [x] **B19 (P2, O5)** (2026-11-23, `50b6109` frontend com `lucide-react` 1.77.0, `recharts` 3.11.0 e `autoprefixer` 10.7.0, `4d04166` backend com `pydantic` 2.14.4, `httpx2` 2.16.2 e `ruff` 0.17.6; e2e 21/21) Patches/minors dentro dos ranges: `next`/`eslint-config-next` 16.4.6, `@playwright/test` 1.65.1, `lucide-react` 1.73.0, `postcss` 8.5.33 (frontend); `httpx2` 2.16.0, `ruff` 0.17.5 (backend) — `npm outdated` só com majors; suíte completa e e2e verdes.
- [x] **B20 (P1, O3)** (2026-11-23, `8272a88`; README e guia atualizados) `vitest`/`@vitest/coverage-v8` 4.1.12 e `typescript-eslint` 8.73.0 no lock para fechar os moderados sem major — `npm audit` 0 / 0 / 0.
- [x] **B21 (P2, O2)** (2026-11-23, `75ade58`) Cobrir o ramo não finito de `parseDecimal` (estouro para `Infinity`) — branches 100% em `src/lib`.
- [x] **B22 (P3, O1)** (2026-11-30, `463de65`; junto: uvicorn 0.55.0) Avaliar FastAPI 0.163.1 → 0.165.x na API de referência (minors 0.x) — 44 testes, paridade e `-W error::DeprecationWarning` verdes; notas de versão revisadas.
- [x] **B23 (P2, O5)** (2026-11-30, `f1c0152`; e2e 21/21) Patches/minors dentro dos ranges no frontend (`@types/node`, `@types/react`, `autoprefixer`, `postcss`, `recharts`, `@axe-core/playwright` 4.14.1, `lucide-react` 1.84.0) — `npm outdated` só com majors; suíte completa e e2e verdes.
- [x] **B24 (P3 → P1, O1)** (2026-12-07, `366146f`; 16.5.0 estável de 2026-12-02; e2e 21/21; antecipado porque o patch de segurança de 2026-12-15 só sai na 16.5.x) Avaliar Next.js 16.5 quando sair a versão estável (RC em 2026-11-28) — lint, typecheck, test, build e e2e verdes; notas de versão revisadas; `eslint-config-next` no mesmo pin.
- [x] **B26 (P0, O3)** (2026-12-07, `7a94c4b`) Atualizar `cross-spawn` (GHSA-ghv9-86vm-4v8m, critical, só dev) e `minimatch` (GHSA-3924-r96c-gp9w, low) no lockfile — `npm audit` 0.
- [ ] **B25 (P1, O1/O3)** Aplicar o patch do release de segurança do Next.js previsto para 2026-12-15 (linha 16.5.x; 8 high, 1 medium, 1 low anunciados) em `next` e `eslint-config-next` — `npm audit` sem achados do `next`; suíte completa e e2e verdes.
- [x] **B12 (P3, O6)** (2026-12-14, `6a624a4`; F1) Comparar dois cenários lado a lado — diferença de lucro/risco calculada pelo mesmo motor; teste unitário e e2e; URL compartilhável com os dois cenários.
- [x] **B27 (P2, O1)** (2026-12-14, `3bab163`) `next` e `eslint-config-next` 16.5.0 → 16.5.1 (patch comum de 2026-12-07) antes do release de segurança — lint, typecheck, test, build e e2e verdes.
- [x] **B28 (P2, O5)** (2026-12-14, `0ebd6e8`) Patches dentro dos ranges no frontend (`lucide-react` 1.91.0, `@playwright/test` 1.66.0, `@fontsource/ibm-plex-sans` 5.3.1, `postcss` 8.5.35, `@types/node` 24.19.5) — `npm outdated` só com majors; suíte completa e e2e verdes.
- [x] **B29 (P2, O5)** (2026-12-14, `21faeb7`) API de referência: FastAPI 0.168.0, uvicorn 0.56.0, `pydantic-settings` 2.16.4, `httpx2` 2.18.1, `ruff` 0.17.7 — 44 testes, paridade e `-W error::DeprecationWarning` verdes; `pip-audit` limpo; notas de versão revisadas.
- [ ] **B30 (P3, O6)** Registrar a comparação de cenários nas capturas do portfólio (`docs/demo.png` ou captura extra em 375 px e 1440 px) depois da decisão sobre os defaults (B2) — capturas reais do build com a tabela aberta.

## 7. Radar técnico

| Data | Item | Fonte | Veredito (adotar / avaliar / descartar) | Motivo |
| --- | --- | --- | --- | --- |
| 2026-12-14 | Release de segurança do Next.js de 2026-12-15 (linha 16.5.x) | https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026 | adotar (B25) | Ainda não publicado nesta revisão; aplicar no ciclo seguinte (O1). |
| 2026-12-14 | Next.js 16.5.1 (patch de 2026-12-07) | https://nextjs.org/blog/next-16-5 | adotado (`3bab163`) | Patch da mesma minor; aproxima o projeto do patch de segurança (O1). |
| 2026-12-14 | FastAPI 0.166–0.168 (dependências de lifespan, `Annotated` em `dependencies=`, dependências com context manager) | https://fastapi.tiangolo.com/release-notes/ | adotado (`21faeb7`) | Só recursos, sem quebra listada; drift fora da meta de O5. |
| 2026-12-14 | Playwright 1.66.0 / `lucide-react` 1.91.0 | https://www.npmjs.com/package/@playwright/test | adotado (`0ebd6e8`) | Minor/patch com pins exatos; e2e 23/23 (O5). |
| 2026-12-14 | TypeScript 7.0.2 e `@types/node` 26 (PRs do Dependabot) | https://www.npmjs.com/package/typescript | avaliar (major, seção 9) | Sem objetivo ativo que exija; `next typegen` + plugin precisam ser validados antes. |
| 2026-12-07 | Next.js 16.5.0 (builds Turbopack mais rápidos, GC do cache em disco ligado por padrão, `imgOptSafeMode` experimental) | https://nextjs.org/blog/next-16-5 | adotado (`366146f`) | Minor sem quebra para o app estático; pré-requisito do patch de segurança de dezembro (O1). |
| 2026-12-07 | Release de segurança do Next.js agendado para 2026-12-15 (8 high, 1 medium, 1 low), só na linha 16.5.x | https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026 | adotar (B25) | Aplicar o patch no ciclo seguinte à publicação. |
| 2026-12-07 | `cross-spawn` 7.1.x (GHSA-ghv9-86vm-4v8m e correlatos) / `minimatch` 11.0.10 (GHSA-3924-r96c-gp9w) | https://github.com/advisories/GHSA-ghv9-86vm-4v8m | adotado (`7a94c4b`) | Critical novo na árvore de dev; correção só no lockfile (O3). |
| 2026-12-07 | FastAPI 0.165.2 / `httpx2` 2.18.0 / `pydantic-settings` 2.16.4 | https://fastapi.tiangolo.com/release-notes/ | monitorar | `pip-audit` limpo; sem objetivo ativo que justifique a troca. |
| 2026-11-30 | FastAPI 0.165.0 / 0.164.0 (limites configuráveis de corpo e formulário) | https://fastapi.tiangolo.com/release-notes/ | adotado (`463de65`) | Só features, sem quebra listada; 44 testes e paridade verdes. |
| 2026-11-30 | Next.js 16.5.0-rc.0 | https://www.npmjs.com/package/next?activeTab=versions | avaliar (B24) | Ainda RC; aguardar estável. |
| 2026-11-30 | Release de segurança do Next.js de novembro (último: 2026-11-03) | https://nextjs.org/blog/november-2026-security-release | monitorar | Projeto já em 16.4.6, posterior ao patch 16.4.5. |
| 2026-11-30 | `lucide-react` 1.84.0 / Recharts 3.11.3 | https://www.npmjs.com/package/lucide-react | adotado (`f1c0152`) | Minor/patch; build e e2e verdes. |
| 2026-11-23 | Vitest 4.1.12 (GHSA-qxg6-89mg-rqv8 e GHSA-xp26-3454-mjgp corrigidos na linha 4) | https://github.com/advisories/GHSA-xp26-3454-mjgp | adotado (`8272a88`) | Fecha O3 sem a major 5; B4 deixa de ser exigido por segurança. |
| 2026-11-23 | `typescript-eslint` 8.73.0 com `minimatch` ^11.0.1 | https://releasebot.io/updates/typescript-eslint | adotado (`8272a88`) | Fecha GHSA-g3hv-75wg-m249 no ESLint 9, dentro do range do `eslint-config-next`. |
| 2026-11-23 | Next.js 16.4.6 | https://nextjs.org/blog | adotado (`50b6109`) | Patch da 16.4; nenhum release de segurança novo após 2026-11-03 encontrado. |
| 2026-11-23 | FastAPI 0.165.0 | https://fastapi.tiangolo.com/release-notes/ | avaliar (B22) | Dois minors 0.x à frente; `pip-audit` limpo, sem urgência. |
| 2026-11-23 | ESLint 9 em fim de vida (2026-08-06) | https://eslint.org/blog/2026/02/eslint-v10.0.0-released/ | avaliar (major, seção 9) | Motivo de segurança dos moderados saiu; segue o EOL da linha 9. |
| 2026-11-16 | React 19.3.1 | https://react.dev/blog | adotado (`5311b87`) | Minor da linha 19 publicado em 2026-10-14; sem erro de console no e2e. |
| 2026-11-16 | FastAPI 0.163.1 (Starlette 1.10) | https://fastapi.tiangolo.com/release-notes/ | adotado (`5ef5005`) | 20 minors sem quebra para as rotas usadas; `pip-audit` limpo. |
| 2026-11-16 | Next.js 16.4.6 (patch de 2026-11-09, fora do release de segurança) | https://nextjs.org/blog | adotar (B19) | Patch na mesma minor; entra no próximo ciclo pelo limite de 3 itens. |
| 2026-11-16 | ESLint 10.15.0 com `minimatch` 11 | https://www.npmjs.com/package/eslint/v/10.15.0 | avaliar (major, seção 9) | Fecharia GHSA-g3hv-75wg-m249; exige ESLint 10. |
| 2026-11-09 | Release de segurança do Next.js de 2026-11-03: linha 16.4.x corrigida em 16.4.5 | https://www.netlify.com/changelog/2026-11-03-nextjs-security-vulnerabilities/ | adotado (`36f0e17`) | Fecha os 7 achados do release; `next` e `eslint-config-next` fixados em 16.4.5. |
| 2026-11-09 | `next/font/local` (fontes locais resolvidas em tempo de compilação) | https://nextjs.org/docs/app/api-reference/components/font | adotado (`1e6ce4f`) | Remove a dependência de rede do build (O1); exige caminhos literais. |
| 2026-11-09 | FastAPI 0.162.x | https://fastapi.tiangolo.com/release-notes/ | avaliar (B18) | 19 minors à frente; `pip-audit` sem achados. |
| 2026-11-02 | Release de segurança do Next.js anunciado para 2026-11-03 (7 achados médios) | https://nextjs.org/blog/upcoming-nextjs-security-release-november-2026 | adotar (B16) | Ainda não publicado nesta revisão; aplicar no próximo ciclo. |
| 2026-11-02 | GHSA-g3hv-75wg-m249 (`minimatch` < 11.0.1, só dev) | https://github.com/advisories/GHSA-g3hv-75wg-m249 | avaliar | Sem correção compatível com ESLint 9/10; decisão na seção 9. |
| 2026-10-26 | Atualização de segurança do Next.js de 14/10/2026 (linha 16.4.x corrigida em 16.4.3, adotada) | https://nextjs.org/blog/nextjs-security-update-october-14-2026 | adotado (`3c8019f`) | Fecha o critical do runtime; acompanhar novos patches 16.4.x. |
| 2026-10-26 | ESLint 9.x em fim de vida desde 2026-08-06 (projeto em `eslint` ^9) | https://eslint.org/blog/2026/03/eslint-v10.1.0-released/ | avaliar (major, decisão do dono) | Sem patches de segurança na linha 9; depende de `eslint-config-next` suportar ESLint 10. |
| 2026-10-26 | FastAPI (notas de versão) | https://fastapi.tiangolo.com/release-notes/ | monitorar | `pip-audit` sem achados; sem mudança necessária. |
| 2026-10-23 | Next.js 16.4.3 (RCE no Image Optimization com SVG, RCE em `use cache`, DoS em Server Actions) | https://github.com/advisories/GHSA-2464-fhr4-w9xw | adotar | Patch na mesma minor; bloqueia o CI por `--audit-level=critical`. |
| 2026-10-23 | Tailwind CSS 4 (engine nova, config em CSS) | https://tailwindcss.com/docs/upgrade-guide | avaliar | Única saída para `postcss-selector-parser` < 7.1.6; exige refazer o mapeamento A.3. |
| 2026-10-23 | Vitest 5 | https://vitest.dev/blog | adotar (com aprovação) | Corrige GHSA-qxg6-89mg-rqv8; outros repositórios do portfólio já usam 5.0.x. |
| 2026-10-23 | TypeScript 7 (compilador nativo) | https://infoq.com/news/2026/08/typescript-7-released/ | avaliar | `next typegen` + `tsc` mais rápidos; validar compatibilidade com o plugin de tipos do Next antes. |
| 2026-10-23 | Recharts 3.10 | https://github.com/recharts/recharts/releases | adotar | Minor dentro do range `^3.7.0`; atualizar com o lockfile e rodar e2e do gráfico. |
| 2026-10-23 | `zod` ≥ 4.6.6 (exaustão de memória) | https://github.com/advisories/GHSA-mrhx-c7xc-m3w5 | adotar | Transitivo de lint; correção sem major. |

## 8. Ideias de features

| # | Feature | Valor para o usuário/portfólio | Risco | Status (proposta / aprovada / implementada / descartada) |
| --- | --- | --- | --- | --- |
| F1 | Comparação A/B de cenários | Mostra impacto de uma decisão contra a base; demonstra estado derivado e URL com dois cenários | baixo | implementada (2026-12-14, `6a624a4`) |
| F2 | Análise de sensibilidade (tornado) por variável | Mostra quais alavancas mais movem o lucro; demonstra raciocínio financeiro | médio (novo cálculo nos dois motores + fixtures) | proposta |
| F3 | Exportar projeção em CSV | Reuso dos números em planilha; demonstra formatação pt-BR consistente | baixo | implementada (2026-11-02, `ae6fe6d`) |
| F4 | Premissas fixas como entradas avançadas (salário, dívida, capital de giro) | Transparência do modelo; responde à pergunta do Bloco B sobre premissas | médio (amplia limites e paridade) | proposta |
| F5 | Simulação de Monte Carlo da demanda com semente fixa | Risco como distribuição, não ponto; demonstra estatística | alto (custo de CPU no cliente, novo modelo) | proposta |

## 9. Decisões pendentes do dono

- Aprovar os novos defaults do simulador (ex.: `price=135`, `variable_cost=40`, `demand=2600`, `churn_rate=0.02`, usados nas capturas do portfólio)?
- Aprovar TypeScript 7 e `@types/node` 26 (majors; PRs #16 e #17 do Dependabot abertos)? Sem motivo de segurança; o runtime é Node 24.
- Aprovar Vitest 5 (major)? Desde 2026-11-23 é só evolução (os advisories foram corrigidos no 4.1.12). Tailwind 4 (major) também é evolução opcional.
- Com o CI só sob demanda, redefinir a meta de O1 ("4 semanas de CI verde"), por exemplo um run manual verde antes de cada divulgação?
- Aprovar ESLint 10 (major; a linha 9 está em fim de vida desde 2026-08-06)? Os moderados de `minimatch` já foram fechados pelo `typescript-eslint` 8.73 (B20); o motivo restante é o fim de vida.
- Manter a API Python apenas como referência local ou publicá-la (Vercel Services ou segundo projeto)?
- Locale: só pt-BR/BRL ou pt-BR + EN?
- Domínio: manter `simulacao-estrategica-decisao.vercel.app` ou subdomínio de `matheussiqueira.dev`?

## 10. Registro semanal

| Data | Auditoria | Mudanças (commits) | Métricas | Próximo foco |
| --- | --- | --- | --- | --- |
| 2026-10-23 | Documento inicial e baseline | — | ver seção 2 | B1 (O1), B3 (O3) |
| 2026-10-26 | CI da `main` vermelho (critical do `next`) | `3c8019f` fix (next 16.4.3), `1029b08` fix (zod), `6c7e2e5` chore (`@types/node` ^24); docs | audit 1 critical / 1 high / 6 moderate → 0 / 0 / 6; e2e não verificado → 20/20; build não verificado → PASS com webpack e fontes simuladas; backend 99% de linhas (medição); outdated 11 → 16 | B13 + B7, B9, B8; B2/B4/B5 aguardam o dono. Nenhuma feature neste ciclo (F1 continua proposta) |
| 2026-11-02 | CI verde; 13 moderate novos por `minimatch` (sem correção sem major); release do Next previsto para 2026-11-03 | `fd12135` ci (gate de cobertura, B8), `f91135c` ci (audit high + notas, B7/B13), `ae6fe6d` feat (F3); docs | testes 65 → 68; e2e 20 → 21 no CI (local 20/21, ver seção 2); backend 99% com gate; audit 0 / 0 / 6 → 0 / 0 / 19 (achado externo) | B16, B9, B15; B2/B4/B5 aguardam o dono |
| 2026-11-09 | CI virou sob demanda (`50ef104`), sem run nos pushes; release de segurança do Next (16.4.5) publicado; moderates 19 → 11 por mudança externa | `36f0e17` fix (next 16.4.5, B16), `1e6ce4f` fix (fonte local, B9/B14), `1b6c7a3` chore (deps frontend), `a168a2c` chore (deps backend) (B15); docs | testes 68 + 44 mantidos; e2e local 20/21 → 21/21; build só com webpack e fontes simuladas → `next build` padrão PASS; outdated 16 → 8; audit 0 / 0 / 19 → 0 / 0 / 11 | B17, B18; B2/B4/B5 aguardam o dono. Nenhuma feature neste ciclo (F1 segue proposta) |
| 2026-11-16 | Suíte verde; CI sob demanda, sem run; Dependabot de segurança para `minimatch` falhou (exige ESLint 10); nenhuma feature aprovada, F1 exige UI nova e segue proposta | `3821097` ci (SHA + Dependabot, B11), `5311b87` chore (react 19.3.1, B17), `5ef5005` chore (FastAPI 0.163.1, B18); docs | testes 68 + 44 mantidos; cobertura 96% branches / 99,29% backend mantida; e2e 21/21; audit 0 / 0 / 11 mantido; outdated 8 → 14 (novas versões externas) | B19; ESLint 10 e B2/B4/B5 aguardam o dono |
| 2026-11-23 | Suíte verde; CI sob demanda, sem run (Dependabot `success`); vitest 4.1.12 e `typescript-eslint` 8.73 permitiram fechar os moderados sem major; npm 10.9.9 falhou no peer set do vitest (resolvido com npm 11); nenhuma feature aprovada, F1 segue proposta | `8272a88` fix (audit 0, B20), `50b6109` chore (next 16.4.6, B19), `4d04166` chore (patches backend, B19), `75ade58` test (B21); docs | testes 68 → 69 + 44; branches `src/lib` 96% → 100%; backend 99,29% mantido; e2e 21/21; audit 0 / 0 / 10 (medido hoje; 11 na revisão anterior) → 0 / 0 / 0; outdated 14 → 7 (só majors); O2, O3 e O5 → monitorado | B22; ESLint 10, B2/B4/B5 e meta de O1 aguardam o dono |
| 2026-11-30 | Suíte igual à baseline; CI sob demanda, sem run manual; nenhum release de segurança novo do Next; nenhuma feature aprovada, F1 segue proposta | `463de65` chore (FastAPI 0.165.0, B22), `f1c0152` chore (patches frontend, B23); docs | testes 69 + 44 mantidos; cobertura 100% / 99,29% mantida; e2e 21/21; audit 0 / 0 / 0 mantido; outdated sem major 6 → 0 | B24 (Next 16.5 estável); ESLint 10, B2/B4/B5 e meta de O1 aguardam o dono |
| 2026-12-07 | Suíte igual à baseline; 1 critical + 1 low novos na árvore de dev (base de advisories); Next 16.5.0 estável e release de segurança de 2026-12-15 anunciado só para a 16.5.x; CI sob demanda, sem run manual (Dependabot `success`); nenhuma feature aprovada, F1 segue proposta (UI nova, fora do limite deste ciclo) | `7a94c4b` fix (cross-spawn/minimatch, B26), `366146f` chore (next 16.5.0, B24); docs | testes 69 + 44 mantidos; cobertura 100% / 99,29% mantida; e2e 21/21; audit 1 critical / 1 low → 0; outdated sem major 3 (meta ≤ 3) | B25 (patch de segurança do Next em 2026-12-15); ESLint 10, B2/B4/B5 e meta de O1 aguardam o dono |
| 2026-12-14 | Suíte igual à baseline; CI sob demanda, sem run manual (checks do Dependabot e Vercel `success`); release de segurança do Next de 2026-12-15 ainda não publicado; 12 pacotes com versão nova sem major por releases externos; nenhuma feature aprovada, F1 (risco baixo) implementada atrás de testes | `3bab163` chore (next 16.5.1, B27), `0ebd6e8` chore (patches frontend, B28), `21faeb7` chore (patches backend, B29), `6a624a4` feat (comparação de cenários, F1/B12); docs | testes 69 → 84 + 44; cobertura 100% / 99,29% mantida; e2e 21 → 23/23; audit 0 / 0 / 0 mantido; outdated sem major 12 → 0 | B25 (patch de segurança do Next); ESLint 10, TS 7, B2/B4/B5 e meta de O1 aguardam o dono |
