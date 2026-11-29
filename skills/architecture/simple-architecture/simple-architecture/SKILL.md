---
name: simple-architecture
description: 'Design and refactor applications with the simplest structure that satisfies the requirements: a single deployable, feature-oriented folders, and a thin three-layer flow (delivery -> business logic -> data access). Use when starting a new project, deciding folder layout, adding a module or endpoint, reviewing a codebase that feels over-engineered, or when someone proposes DDD, hexagonal ports, microservices, CQRS, event buses, generic repositories, or extra abstraction layers for a small or medium app. Also use when choosing between simple architecture and clean architecture, or when a simple app is growing and needs a controlled evolution path.'
license: MIT
metadata:
  author: RibinVF
  version: "1.0.0"
---

# Simple Architecture

The default architecture for small and medium applications: **one deployable, business logic in one place, no abstraction without a concrete need.**

This skill is the counterweight to `clean-architecture`. Most projects do not need ports, adapters, domain entities with identity, or a use-case class per action. They need code that a single developer can hold in their head.

## Core Rules

1. **One deployable unit** until there is a measured reason to split. No microservices, no separate "auth service", no message broker for internal calls.
2. **Feature-first folders.** Organize by what the app does (`users/`, `invoices/`, `auth/`), not by technical type (`controllers/`, `services/`, `repositories/` spread across the repo).
3. **Three layers, thin.**
   - *Delivery*: HTTP handlers, pages, CLI, UI components. Parses input, calls logic, formats output.
   - *Business logic*: functions/modules with the rules, validations, and orchestration.
   - *Data access*: the ORM/query layer used directly. No wrapper unless it adds real behavior.
4. **Depend on the framework, not on invented interfaces.** A service can accept the ORM session/model directly. Do not create `UserRepository` + `UserRepositoryImpl` for a single storage.
5. **No interface with exactly one implementation.** Introduce an abstraction when a second real implementation exists or a test genuinely needs a seam.
6. **Rules live outside the delivery layer.** Handlers and components must not contain business decisions, only translation and error mapping.
7. **Explicit over generic.** A 20-line function called `calculate_invoice_total` beats a generic `RuleEngine` with a registry.
8. **Delete before adding.** Check for existing helpers, endpoints, and components before creating new ones.

## Canonical Layout (adapt names to the stack)

```text
src/
├── core/            # cross-cutting: config, db session, logging, errors
├── features/
│   ├── users/
│   │   ├── routes.py        # or controller.ts / page.tsx
│   │   ├── service.py       # business rules
│   │   ├── schemas.py       # validation/serialization (Pydantic, Zod, DTOs)
│   │   ├── models.py        # persistence models
│   │   └── tests/
│   └── invoices/
└── main.py / main.ts        # wiring: app, routers, middleware
```

Rules for the layout:

- A feature owns its routes, logic, schemas, models, and tests. Deleting a feature deletes a folder.
- `core/` must not import from `features/`.
- Features may call another feature's **service**, never its routes or internals.
- Shared code goes to `core/` or `shared/` only after the second real use.

## Layer Responsibilities

| Layer | Owns | Must not |
|---|---|---|
| Delivery | Parsing, auth checks, status codes, UI state, rendering | Business rules, direct multi-step DB orchestration, SQL |
| Business logic | Validations, calculations, permissions, transactions, side effects | HTTP/UI concerns, provider SDK details, template strings |
| Data access | Queries, models, migrations, indexes | Business decisions, request context |

`POST /invoices` flow: validate payload in the schema -> call `create_invoice(...)` -> map domain errors to HTTP -> return the response. Nothing else.

## Per-Stack Recipes

**Django**: apps = features. Keep `views.py` thin; put rules in `services.py` or model methods; use DRF serializers for validation; querysets in `selectors.py` only when reused. Do not add a repository layer over the ORM.

**FastAPI**: `APIRouter` per feature; Pydantic schemas at the boundary; service functions/classes receive the session; SQLAlchemy models stay in the feature. Dependency injection for session and current user only.

**Express / NestJS**: route/controller -> service -> ORM. In NestJS, one module per feature, providers as services, DTOs with `class-validator`; skip custom repositories unless swapping storage.

**React / Next.js**: one folder per feature under `features/` (components, hooks, api client, schemas). Server state in the data layer (TanStack Query/SWR or server components), UI state local. No global state for what can be a prop or URL param.

**Flutter**: `features/<name>/{data,domain,presentation}` inside one app; a simple service/repository class per feature is enough. No separate packages per feature unless the app is very large.

## When to Add Complexity

Add a layer only when **one** of these is true, and state it in the PR/commit:

- A second implementation already exists (e.g., real payment + sandbox provider).
- A third-party dependency must be swappable or faked in tests.
- The module is deployed/scaled independently with measured traffic or failure isolation needs.
- A team owns the module and needs an enforced contract.
- Compliance requires an audit boundary.

If none applies, do not add it.

## Evolution Path

Keep the migration mechanical and incremental:

1. **Simple -> modular monolith**: enforce feature folders, remove cross-feature imports of internals.
2. **Modular monolith -> clean architecture boundaries**: extract domain logic from services for the modules that change most; introduce ports only around external systems (payments, email, storage).
3. **Split deployables**: only after a module has its own scaling profile, its own team, or a hard failure-isolation requirement.

Never do all three at once. Each step must keep the app deployable.

## Review Checklist

- [ ] Business rules are in one identifiable place per feature.
- [ ] No interfaces/abstract classes with a single implementation.
- [ ] No generic base repository/base service used by only one feature.
- [ ] No direct imports between features' internals.
- [ ] No `utils.py`/`helpers.ts` dumping ground with unrelated functions.
- [ ] No framework type leaking into UI/HTTP contracts where it matters.
- [ ] Tests cover business logic and the critical HTTP paths; no test doubles for the ORM without a reason.
- [ ] Adding a new endpoint touches: schema, service, route, test — nothing else.

## Anti-Patterns

- `BaseService[T]`, `GenericRepository`, `AbstractFactory` introduced "for the future".
- A `use-case` class per endpoint that only forwards arguments.
- Mapping DTO -> domain -> ORM -> DTO for a single-table CRUD.
- Events/queues for in-process calls.
- Microservices for a product with one team and one database.
- A `shared/` package that every feature imports.

## When to Switch to Clean Architecture

Use `clean-architecture` when several of these hold: multiple delivery mechanisms, long-lived domain logic with heavy rules, multiple interchangeable infrastructure providers, strict test isolation of domain rules, or many teams on one codebase. Otherwise, stay here and keep it boring.
