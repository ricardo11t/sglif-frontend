# GEMINI.md — Instruções do Frontend SGLIF

Siga rigorosamente [AGENTS.md](./AGENTS.md) e [../AGENTS.md](../AGENTS.md).

## Regras Rápidas
- Toda alteração deve estar vinculada a uma `spec.md` aprovada em `../specs/`.
- Respeite estritamente a arquitetura FDD (`core/`, `shared/`, `features/`), o isolamento entre features e a separação Smart (`pages/`) vs. Dumb (`components/`).
- Utilize Angular 22+ moderno (Standalone, Signals, `inject()`, `@if`/`@for`, `OnPush`) e Tailwind CSS v4.
- Antes de construir UI ou componentes, consulte as skills em `../.agents/skills/` (`angular-developer`, `tailwind-design-system`) e as skills globais `frontend-ui-engineering` e `web-design-guidelines`.
