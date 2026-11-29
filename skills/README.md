# Skills

Catálogo personal de skills para agentes de programación, organizado por categoría y tecnología.
Cada carpeta contiene una skill instalada desde [skills.sh](https://skills.sh/) (o escrita localmente) con su `SKILL.md` y los archivos de referencia que necesite.

**47 skills · 8 categorías · 26 tecnologías**

> Índice legible por máquinas: [`catalog.json`](catalog.json) (nombre, ruta, versión, hash y fuente de cada skill).

## Estructura

```text
skills/
├── languages/
│   ├── dart/
│   │   ├── dart-run-static-analysis/
│   │   └── dart-use-pattern-matching/
│   ├── javascript/
│   │   └── modern-javascript-patterns/
│   ├── python/
│   │   ├── python-code-style/
│   │   ├── python-project-structure/
│   │   └── python-type-safety/
│   └── typescript/
│       ├── typescript-advanced-types/
│       └── typescript-best-practices/
│
├── backend/
│   ├── django/
│   │   ├── django-expert/
│   │   └── django-patterns/
│   ├── express/
│   │   ├── express-typescript/
│   │   └── nodejs-backend-patterns/
│   ├── fastapi/
│   │   └── fastapi/
│   └── nestjs/
│       ├── nestjs-best-practices/
│       └── nestjs-expert/
│
├── frontend/
│   ├── nextjs/
│   │   ├── next-dev-loop/
│   │   └── nextjs-app-router-patterns/
│   ├── react/
│   │   ├── vercel-composition-patterns/
│   │   └── vercel-react-best-practices/
│   └── tailwind/
│       ├── tailwind-4-docs/
│       └── tailwind-design-system/
│
├── mobile/
│   ├── expo/
│   │   ├── expo-router/
│   │   └── expo-ui/
│   ├── flutter/
│   │   ├── flutter-apply-architecture-best-practices/
│   │   └── flutter-build-responsive-layout/
│   └── react-native/
│       ├── react-native-best-practices/
│       └── vercel-react-native-skills/
│
├── database/
│   ├── postgresql/
│   │   ├── postgresql-optimization/
│   │   └── postgresql-table-design/
│   ├── prisma/
│   │   ├── prisma-client-api/
│   │   └── prisma-orm-setup/
│   ├── sqlalchemy/
│   │   ├── sqlalchemy/
│   │   └── sqlalchemy-alembic-expert-best-practices-code-review/
│   └── sqlite/
│       └── sqlite-database-expert/
│
├── api/
│   ├── authentication/
│   │   ├── better-auth-best-practices/
│   │   └── jwt-security-review/
│   ├── graphql/
│   │   ├── graphql-operations/
│   │   └── graphql-schema/
│   └── rest-api/
│       ├── api-and-interface-design/
│       └── api-design-principles/
│
├── testing/
│   ├── playwright/
│   │   ├── playwright-best-practices/
│   │   └── playwright-cli/
│   ├── pytest/
│   │   ├── pytest-coverage/
│   │   └── python-testing-patterns/
│   └── vitest/
│       └── vitest/
│
├── architecture/
│   ├── clean-architecture/
│   │   └── clean-architecture/
│   └── simple-architecture/
│       └── simple-architecture/
```

## Instalación

Sin argumentos se abre un menú interactivo (instalar, actualizar, ver y eliminar) que pregunta alcance, agentes, categorías y skills, y confirma antes de escribir.

Las skills también se instalan con la CLI del repositorio:

```bash
# Menú interactivo
npx skills-cloud

# O directamente
npx skills-cloud add fastapi vercel-react-best-practices --agents pi,codex

# Actualizar skills instaladas
npx skills-cloud upgrade
```

Agentes soportados: `pi`, `opencode`, `codex`, `antigravity` y `claude`.

| Agente | Proyecto | Global |
|---|---|---|
| pi | `.pi/skills/` | `~/.pi/agent/skills/` |
| opencode | `.opencode/skills/` | `~/.config/opencode/skills/` |
| codex | `.agents/skills/` | `~/.agents/skills/` |
| antigravity | `.agents/skills/` | `~/.gemini/config/skills/` |
| claude | `.claude/skills/` | `~/.claude/skills/` |

El estado de cada instalación se guarda en `.pskills-lock.json` (o `~/.pskills-lock.json` en modo global) con la versión y el hash del contenido, lo que permite detectar cambios y actualizar solo lo que cambió.

## Reglas del catálogo

1. Una skill por carpeta, con nombre en `kebab-case` y `SKILL.md` en la raíz.
2. La ruta refleja la tecnología: `skills/<categoría>/<tecnología>/<skill>/`.
3. Se prefieren skills oficiales del proyecto (`fastapi/fastapi`, `prisma/skills`, `expo/skills`, `flutter/agent-plugins`, `dart-lang/skills`, `apollographql/skills`, `vercel-labs/agent-skills`) y, si no existen, las de mayor adopción y mejor contenido.
4. En `architecture/` solo se usan dos enfoques: `clean-architecture` y `simple-architecture` (esta última es propia y actúa como opción por defecto).
5. No se duplican skills entre carpetas; si una skill sirve a dos tecnologías, se deja en la más específica y se referencia desde la otra.
6. Al añadir, quitar o editar una skill hay que regenerar el índice: `node scripts/generate-catalog.js`.

## Catálogo

### Lenguajes (`languages/`)

#### dart

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `dart-run-static-analysis` | Execute `dart analyze` to identify warnings and errors, and use `dart fix --apply` to automatically resolve mechanical lint issues. Use during development to ensure co... | — | [`dart-lang/skills@dart-run-static-analysis`](https://skills.sh/dart-lang/skills) |
| `dart-use-pattern-matching` | Applies Dart 3 pattern matching, switch expressions, and destructuring idiomatically to validate data schemas, handle algebraic data types, and decompose control flow.... | — | [`dart-lang/skills@dart-use-pattern-matching`](https://skills.sh/dart-lang/skills) |

#### javascript

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `modern-javascript-patterns` | Master ES6+ features including async/await, destructuring, spread operators, arrow functions, promises, modules, iterators, generators, and functional programming patt... | — | [`wshobson/agents@modern-javascript-patterns`](https://skills.sh/wshobson/agents) |

#### python

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `python-code-style` | Python code style, linting, formatting, naming conventions, and documentation standards. Use when writing new code, reviewing style, configuring linters, writing docst... | — | [`wshobson/agents@python-code-style`](https://skills.sh/wshobson/agents) |
| `python-project-structure` | Python project organization, module architecture, and public API design. Use when setting up new projects, organizing modules, defining public interfaces with __all__... | — | [`wshobson/agents@python-project-structure`](https://skills.sh/wshobson/agents) |
| `python-type-safety` | Python type safety with type hints, generics, protocols, and strict type checking. Use when adding type annotations, implementing generic classes, defining structural... | — | [`wshobson/agents@python-type-safety`](https://skills.sh/wshobson/agents) |

#### typescript

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `typescript-advanced-types` | Master TypeScript's advanced type system including generics, conditional types, mapped types, template literals, and utility types for building type-safe applications.... | — | [`wshobson/agents@typescript-advanced-types`](https://skills.sh/wshobson/agents) |
| `typescript-best-practices` | TypeScript best practices. Use when reading or editing any .ts or .tsx file. | — | [`cursor/plugins@typescript-best-practices`](https://skills.sh/cursor/plugins) |

### Backend (`backend/`)

#### django

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `django-expert` | Expert Django backend development guidance. Use when creating Django models, views, serializers, or APIs; debugging ORM queries or migrations; optimizing database perf... | — | [`vintasoftware/django-ai-plugins@django-expert`](https://skills.sh/vintasoftware/django-ai-plugins) |
| `django-patterns` | Django architecture patterns, REST API design with DRF, ORM best practices, caching, signals, middleware, and production-grade Django apps. Use when building or review... | — | [`affaan-m/ecc@django-patterns`](https://skills.sh/affaan-m/ecc) |

#### express

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `express-typescript` | Guidelines for building robust APIs with Express.js and TypeScript, covering middleware patterns, routing, and security best practices | — | [`mindrally/skills@express-typescript`](https://skills.sh/mindrally/skills) |
| `nodejs-backend-patterns` | Build production-ready Node.js backend services with Express/Fastify, implementing middleware patterns, error handling, authentication, database integration, and API d... | — | [`wshobson/agents@nodejs-backend-patterns`](https://skills.sh/wshobson/agents) |

#### fastapi

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `fastapi` | FastAPI best practices and conventions. Use when working with FastAPI APIs, Pydantic models, dependencies, streaming responses including Server-Sent Events (SSE), and... | — | [`fastapi/fastapi@fastapi`](https://skills.sh/fastapi/fastapi) |

#### nestjs

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `nestjs-best-practices` | NestJS best practices and architecture patterns for building production-ready applications. This skill should be used when writing, reviewing, or refactoring NestJS co... | 1.2.0 | [`kadajett/agent-nestjs-skills@nestjs-best-practices`](https://skills.sh/kadajett/agent-nestjs-skills) |
| `nestjs-expert` | Creates and configures NestJS modules, controllers, services, DTOs, guards, and interceptors for enterprise-grade TypeScript backend applications. Use when building Ne... | 1.1.0 | [`jeffallan/claude-skills@nestjs-expert`](https://skills.sh/jeffallan/claude-skills) |

### Frontend (`frontend/`)

#### nextjs

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `next-dev-loop` | Verify Next.js runtime behavior after editing app code. Use this skill to confirm a change actually works in a running app — not just that it compiles or type-checks.... | — | [`vercel/next.js@next-dev-loop`](https://skills.sh/vercel/next.js) |
| `nextjs-app-router-patterns` | Master Next.js 14+ App Router with Server Components, streaming, parallel routes, and advanced data fetching. Use when building Next.js applications, implementing SSR/... | — | [`wshobson/agents@nextjs-app-router-patterns`](https://skills.sh/wshobson/agents) |

#### react

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `vercel-composition-patterns` | React composition patterns that scale. Use when refactoring components with boolean prop proliferation, building flexible component libraries, or designing reusable AP... | 1.0.0 | [`vercel-labs/agent-skills@vercel-composition-patterns`](https://skills.sh/vercel-labs/agent-skills) |
| `vercel-react-best-practices` | React and Next.js performance optimization guidelines from Vercel Engineering. This skill should be used when writing, reviewing, or refactoring React/Next.js code to... | 1.0.0 | [`vercel-labs/agent-skills@vercel-react-best-practices`](https://skills.sh/vercel-labs/agent-skills) |

#### tailwind

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `tailwind-4-docs` | Comprehensive Tailwind CSS v4 documentation snapshot and workflow guidance. Use when answering Tailwind v4 questions, selecting utilities/variants, configuring Tailwin... | — | [`lombiq/tailwind-agent-skills@tailwind-4-docs`](https://skills.sh/lombiq/tailwind-agent-skills) |
| `tailwind-design-system` | Build scalable design systems with Tailwind CSS v4, design tokens, component libraries, and responsive patterns. Use when creating component libraries, implementing de... | — | [`wshobson/agents@tailwind-design-system`](https://skills.sh/wshobson/agents) |

### Móvil (`mobile/`)

#### expo

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `expo-router` | Navigation and routing for Expo Router. Covers file-based routes, groups and dynamic routes, folder organization, Link with previews and context menus, native Stack, p... | — | [`expo/skills@expo-router`](https://skills.sh/expo/skills) |
| `expo-ui` | Build native UI with the @expo/ui package: real SwiftUI on iOS and Jetpack Compose on Android. Default to @expo/ui for sheets (BottomSheet), pickers, sliders, toggles... | — | [`expo/skills@expo-ui`](https://skills.sh/expo/skills) |

#### flutter

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `flutter-apply-architecture-best-practices` | Architects a Flutter application using the recommended layered approach (UI, Logic, Data). Use when structuring a new project or refactoring for scalability. | — | [`flutter/agent-plugins@flutter-apply-architecture-best-practices`](https://skills.sh/flutter/agent-plugins) |
| `flutter-build-responsive-layout` | Use `LayoutBuilder`, `MediaQuery`, or `Expanded/Flexible` to create a layout that adapts to different screen sizes. Use when you need the UI to look good on both mobil... | — | [`flutter/agent-plugins@flutter-build-responsive-layout`](https://skills.sh/flutter/agent-plugins) |

#### react-native

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `react-native-best-practices` | Provides React Native performance optimization guidelines for FPS, TTI, bundle size, memory leaks, re-renders, and animations. Applies to tasks involving Hermes optimi... | — | [`callstackincubator/agent-skills@react-native-best-practices`](https://skills.sh/callstackincubator/agent-skills) |
| `vercel-react-native-skills` | React Native and Expo best practices for building performant mobile apps. Use when building React Native components, optimizing list performance, implementing animatio... | 1.0.0 | [`vercel-labs/agent-skills@vercel-react-native-skills`](https://skills.sh/vercel-labs/agent-skills) |

### Base de datos (`database/`)

#### postgresql

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `postgresql-optimization` | PostgreSQL-specific development assistant focusing on unique PostgreSQL features, advanced data types, and PostgreSQL-exclusive capabilities. Covers JSONB operations... | — | [`github/awesome-copilot@postgresql-optimization`](https://skills.sh/github/awesome-copilot) |
| `postgresql-table-design` | Use this skill when designing or reviewing a PostgreSQL-specific schema. Covers best-practices, data types, indexing, constraints, performance patterns, and advanced f... | — | [`wshobson/agents@postgresql-table-design`](https://skills.sh/wshobson/agents) |

#### prisma

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `prisma-client-api` | Prisma Client API reference covering model queries, filters, operators, and client methods. Use when writing database queries, using CRUD operations, filtering data, o... | 7.9.1 | [`prisma/skills@prisma-client-api`](https://skills.sh/prisma/skills) |
| `prisma-orm-setup` | Set up Prisma ORM in an application, connect its database, or troubleshoot the connection of an existing Prisma 6, 7, or 8 app. Defaults new applications to Prisma ORM... | 1.0.0 | [`prisma/skills@prisma-orm-setup`](https://skills.sh/prisma/skills) |

#### sqlalchemy

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `sqlalchemy` | SQLAlchemy Python SQL toolkit and ORM with powerful query builder, relationship mapping, and database migrations via Alembic | 1.1.0 | [`bobmatnyc/claude-mpm-skills@sqlalchemy`](https://skills.sh/bobmatnyc/claude-mpm-skills) |
| `sqlalchemy-alembic-expert-best-practices-code-review` | SQLAlchemy ORM and Alembic migration best practices for building safe, performant database schemas. This skill should be used when writing, reviewing, or refactoring S... | 1.0.0 | [`wispbit-ai/skills@sqlalchemy-alembic-expert-best-practices-code-review`](https://skills.sh/wispbit-ai/skills) |

#### sqlite

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `sqlite-database-expert` | Expert in SQLite embedded database development for Tauri/desktop applications with focus on SQL injection prevention, migrations, FTS search, and secure data handling | 1.0.0 | [`martinholovsky/claude-skills-generator@sqlite-database-expert`](https://skills.sh/martinholovsky/claude-skills-generator) |

### API (`api/`)

#### authentication

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `better-auth-best-practices` | Configure Better Auth server and client, set up database adapters, manage sessions, add plugins, and handle environment variables. Use when users mention Better Auth... | — | [`better-auth/skills@better-auth-best-practices`](https://skills.sh/better-auth/skills) |
| `jwt-security-review` | Audit JSON Web Token implementations for algorithm confusion, weak secrets, missing validation, and token lifecycle flaws. Use when a codebase or API uses JWTs for auth. | — | [`securityskills/skills@jwt-security-review`](https://skills.sh/securityskills/skills) |

#### graphql

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `graphql-operations` | Guide for writing GraphQL operations (queries, mutations, fragments) following best practices. Use this skill when: (1) writing GraphQL queries or mutations, (2) organ... | 1.0.1 | [`apollographql/skills@graphql-operations`](https://skills.sh/apollographql/skills) |
| `graphql-schema` | Guide for designing and changing GraphQL schemas following industry best practices. Use this skill whenever you create or edit GraphQL SDL, such as a `schema.graphql`... | 1.0.2 | [`apollographql/skills@graphql-schema`](https://skills.sh/apollographql/skills) |

#### rest-api

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `api-and-interface-design` | Guides stable API and interface design. Use when designing APIs, module boundaries, or any public interface. Use when creating REST or GraphQL endpoints, defining type... | — | [`addyosmani/agent-skills@api-and-interface-design`](https://skills.sh/addyosmani/agent-skills) |
| `api-design-principles` | Master REST and GraphQL API design principles to build intuitive, scalable, and maintainable APIs that delight developers. Use when designing new APIs, reviewing API s... | — | [`wshobson/agents@api-design-principles`](https://skills.sh/wshobson/agents) |

### Testing (`testing/`)

#### playwright

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `playwright-best-practices` | Use when writing Playwright tests, fixing flaky tests, debugging failures, implementing Page Object Model, configuring CI/CD, optimizing performance, mocking APIs, han... | 1.2 | [`currents-dev/playwright-best-practices-skill@playwright-best-practices`](https://skills.sh/currents-dev/playwright-best-practices-skill) |
| `playwright-cli` | Automate browser interactions, test web pages and work with Playwright tests. | — | [`microsoft/playwright-cli@playwright-cli`](https://skills.sh/microsoft/playwright-cli) |

#### pytest

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `pytest-coverage` | Run pytest tests with coverage, discover lines missing coverage, and increase coverage to 100%. | — | [`github/awesome-copilot@pytest-coverage`](https://skills.sh/github/awesome-copilot) |
| `python-testing-patterns` | Implement comprehensive testing strategies with pytest, fixtures, mocking, and test-driven development. Use when writing Python tests, setting up test suites, or imple... | — | [`wshobson/agents@python-testing-patterns`](https://skills.sh/wshobson/agents) |

#### vitest

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `vitest` | Vitest fast unit testing framework powered by Vite with Jest-compatible API. Use when writing tests, mocking, configuring coverage, or working with test filtering and... | 2026.10.23 | [`antfu/skills@vitest`](https://skills.sh/antfu/skills) |

### Arquitectura (`architecture/`)

#### clean-architecture

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `clean-architecture` | Structure software around the Dependency Rule: source code dependencies point inward from frameworks to use cases to entities. Use when the user mentions "architecture... | 1.4.0 | [`wondelai/skills@clean-architecture`](https://skills.sh/wondelai/skills) |

#### simple-architecture

| Skill | Qué aporta | Versión | Fuente |
|---|---|---|---|
| `simple-architecture` | Design and refactor applications with the simplest structure that satisfies the requirements: a single deployable, feature-oriented folders, and a thin three-layer flo... | 1.0.0 | Local (propia) |

---

Generado con `scripts/generate-catalog.js`. Las skills de terceros conservan su licencia y autoría originales.
