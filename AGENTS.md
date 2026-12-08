# AGENTS.md — Regras de Arquitetura do Frontend SGLIF (FDD)

Este documento complementa `../AGENTS.md` e define as regras **invioláveis** para todo código em `frontend/`.

## 1. Stack e Configuração Base
- **Framework:** Angular 22.3 (Standalone Components, Signals, sem SSR, `@angular/build:application` gerando saída em `dist/frontend/browser`).
- **Estilização:** Tailwind CSS 4.1 (`@import 'tailwindcss';` em `src/styles.css`, PostCSS `@tailwindcss/postcss`).
- **Linguagem & Testes:** TypeScript 6 (strict), Vitest 5 via `npm test` (`ng test`).
- **Formatação:** Prettier (`printWidth: 100`, `singleQuote: true`, parser `angular` para HTML).

## 2. Arquitetura Obrigatória: Feature-Driven Design (FDD)
Organização estrita dentro de `src/app/`:
```text
src/app/
├── core/        # Serviços singleton (Auth, Sessão, Config), HTTP Interceptors funcionais, Route Guards RBAC, Layout Shell
├── shared/      # Componentes UI puros (badges, tabelas paginadas, modais, upload CSV/XLSX), diretivas RBAC, pipes
└── features/    # Módulos de negócio isolados carregados via Lazy Loading
    ├── public-portal/
    ├── auth/
    ├── usuarios/
    ├── laboratorios/
    ├── inventario/
    ├── checklist/
    ├── chamados/
    ├── ordens-servico/
    └── dashboard/
```

### Regras de Isolamento e Camadas
1. **`core/`:** Apenas infraestrutura transversal (autenticação JWT, refresh, tratamento centralizado de HTTP 401/403/422, interceptor de loading, guards `CanActivateFn`, layout principal).
2. **`shared/`:** Componentes apresentacionais genéricos, diretiva estrutural RBAC (`RNF-02`) e pipes utilitários. **PROIBIDO** conter lógica de negócio específica de uma feature.
3. **`features/<feature>/`:**
   - Estrutura interna padrão:
     - `pages/` (**Smart Components / Containers**): gerenciam estado com `signal()`, `computed()`, `resource()`/`httpResource()`, leem parâmetros de rota e invocam facades/services da própria feature.
     - `components/` (**Dumb / Presentational Components**): `ChangeDetectionStrategy.OnPush`, recebem dados via `input()` e emitem eventos via `output()`. **PROIBIDO** injetar `HttpClient`, `Router` ou serviços de negócio diretamente em Dumb Components.
     - `services/` (ou `data-access/`): comunicação HTTP `/api/...` e estado/facade da feature.
     - `models/`: interfaces e tipos TypeScript da feature.
     - `<feature>.routes.ts`: rotas lazy da feature.
   - **Fronteira Estrita entre Features:** Uma feature **NUNCA** pode importar arquivos internos (`pages`, `components`, `services`, `models`) de outra feature. Toda comunicação entre features ocorre via rotas, `core/` ou contratos em `shared/`.

## 3. Convenções Angular Moderno (v22+)
- **100% Standalone:** Proibido `NgModule`.
- **Injeção de Dependência:** Usar `inject()` como campo `private readonly`; evitar injeção via construtor.
- **Control Flow Nativo:** Usar `@if`, `@for` (com `track` obrigatório), `@switch` e `@defer`; **PROIBIDO** `*ngIf`, `*ngFor`, `*ngSwitch`.
- **Reatividade:** Usar Signals (`signal`, `computed`, `effect`, `input`, `output`, `model`) e RxJS apenas onde streams assíncronos/HTTP o exigirem (`toSignal` na fronteira).
- **Performance:** `ChangeDetectionStrategy.OnPush` obrigatório em todos os componentes; todas as rotas de features em `app.routes.ts` carregadas via `loadChildren` ou `loadComponent`.
- **API & Proxy:** Todas as requisições HTTP devem usar URL relativa `/api/...` (proxy em `proxy.conf.json` no `dev` e Nginx em `prod`). Nunca hardcodar `http://localhost:8080`.

## 4. UX, RBAC e Requisitos Não Funcionais no Frontend
- **RBAC na UI (`RNF-02`):** Rotas protegidas por Guards e botões/ações restritos por diretiva RBAC coerente com `perfil_acesso` (`ADMINISTRADOR`, `DOCENTE`, `TECNICO`, `ALUNO`).
- **Checklist Mobile-First (`RNF-03`):** A interface de `features/checklist` deve funcionar perfeitamente entre `360px` e `430px` e exigir **no máximo 3 interações** por equipamento avaliado (seleção direta em 1 toque + observação inline opcional quando `COM_DEFEITO`).
- **Acessibilidade:** Semântica HTML correta, contraste WCAG AA, labels em formulários e foco visível via teclado.

## 5. SDD e Testes
- Implementar apenas após `spec.md`, `plan.md` e `tasks.md` aprovados em `../specs/`.
- Cobrir Smart/Dumb components, Guards, Interceptors e serviços críticos com testes Vitest (`npm test`).
