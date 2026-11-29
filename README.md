# 🧰 p_skills

[![npm](https://img.shields.io/npm/v/skills-cloud.svg)](https://www.npmjs.com/package/skills-cloud)
[![skills](https://img.shields.io/badge/skills-47-blue.svg)](skills/README.md)

**Mi colección personal de skills, reglas y estándares reutilizables para desarrollo de software.**

```bash
npx skills-cloud
```

Este repositorio centraliza las skills de agentes de programación que utilizo, las reglas que definen mi forma de trabajar y las configuraciones que puedo reutilizar al iniciar nuevos proyectos.

La idea es evitar repetir instrucciones, mantener una calidad consistente y adaptar las herramientas a cada tecnología sin mezclar arquitecturas ni convenciones incompatibles.

Aunque el repositorio es público, su propósito principal es servirme como biblioteca personal de desarrollo.

---

## 🎯 Objetivos

- Centralizar las skills recopiladas de [skills.sh](https://skills.sh/).
- Organizar las skills por tecnología, especialidad y tipo de proyecto.
- Mantener reglas propias para backend, frontend, móvil, seguridad y testing.
- Reutilizar configuraciones entre proyectos sin duplicar trabajo.
- Documentar cómo instalar, actualizar y utilizar las skills.
- Registrar las herramientas, convenciones y decisiones que funcionan en mis proyectos.
- Mantener un catálogo organizado, fácil de consultar y ampliar.

## 🧱 Estructura del repositorio

```text
p_skills/
├── README.md
├── package.json               # CLI instalable con npx (bin: pskills)
├── bin/
│   └── pskills.js             # CLI: install, list, status, upgrade, remove
├── lib/                       # catálogo, lockfile, prompts, agentes, hashing
├── scripts/
│   ├── sources.txt            # origen de cada skill (repo@skill de skills.sh)
│   └── generate-catalog.js    # regenera skills/catalog.json y skills/README.md
└── skills/
    ├── README.md              # catálogo legible con fuentes y versiones
    ├── catalog.json           # índice máquina-legible (hash + versión por skill)
    ├── languages/             # python, javascript, typescript, dart
    ├── backend/               # django, fastapi, express, nestjs
    ├── frontend/              # react, nextjs, tailwind
    ├── mobile/                # react-native, expo, flutter
    ├── database/              # postgresql, sqlite, sqlalchemy, prisma
    ├── api/                   # rest-api, graphql, authentication
    ├── testing/               # pytest, vitest, playwright
    └── architecture/          # clean-architecture, simple-architecture
```

Cada skill vive en su propia carpeta con un `SKILL.md`:

```text
skills/<categoría>/<tecnología>/<skill>/
├── SKILL.md
└── references/   (opcional)
```

El catálogo detallado (descripción, autoría y origen de cada skill) está en [`skills/README.md`](skills/README.md).

## 🚀 Instalador propio (`skills-cloud`)

El repositorio incluye una CLI sin dependencias que instala las skills en el agente que elijas, guarda un lockfile y permite actualizar solo lo que cambió.

```bash
npx skills-cloud
```

### Interfaz interactiva

Sin argumentos abre un menú con: **Instalar skills**, **Actualizar skills**, **Ver skills instaladas**, **Eliminar skills** y **Salir**.

El flujo de instalación es:

1. **Alcance**: Global (todos los proyectos) o Proyecto actual.
2. **Agentes**: Pi, OpenCode, Codex, Claude Code y Antigravity (multiselección).
3. **Categorías**: Backend, Frontend, Mobile, Languages, Database, Testing, Architecture, API.
4. **Skills**: las tecnologías de las categorías elegidas (Django, FastAPI, Express, NestJS, …) con búsqueda por texto.
5. **Resumen**: alcance, agentes, skills y total; confirmación `Sí, instalar` / `Cancelar`.
6. **Resultado**: `✔ Django instalado`, total instalado y `Ejecuta: npx skills-cloud status`.

Cada pantalla se dibuja en el buffer alternativo de la terminal y se limpia al confirmar, así que no se acumulan preguntas ni quedan restos al navegar con las flechas o filtrar.

### Uso directo (sin menú)

```bash
# Instalación directa
npx skills-cloud add fastapi vercel-react-best-practices -a pi,codex

# Ver el catálogo y el estado de lo instalado
npx skills-cloud list
npx skills-cloud status

# Actualizar (detecta cambios por hash, no por fecha)
npx skills-cloud upgrade --check
npx skills-cloud upgrade

# Desinstalar
npx skills-cloud remove vitest -g
```

### Agentes soportados

| Agente | Proyecto | Global |
|---|---|---|
| `pi` | `.pi/skills/` | `~/.pi/agent/skills/` |
| `opencode` | `.opencode/skills/` | `~/.config/opencode/skills/` |
| `codex` | `.agents/skills/` | `~/.agents/skills/` |
| `antigravity` (`agy`) | `.agents/skills/` | `~/.gemini/config/skills/` |
| `claude` | `.claude/skills/` | `~/.claude/skills/` |

### Publicación (para que `npx skills-cloud` funcione)

`npx skills-cloud` solo funciona si el paquete existe en el registro de npm. El paquete **`skills-cloud`** ya está publicado (v1.0.2). Para publicar una versión nueva:

```bash
npm login
npm publish          # publica "skills-cloud" (publishConfig ya es public)
```

Después de publicar, `npx skills-cloud` funciona en cualquier máquina. Para nuevas versiones:

```bash
npm version patch     # o minor / major
npm publish
```

#### Error 403 al publicar (2FA)

Si tu cuenta tiene doble factor activado, npm exige un OTP o un token con bypass de 2FA:

```bash
# Opción A: código del autenticador (30 s)
npm publish --otp=123456

# Opción B: token granular con "Bypass two-factor authentication" activado
export NODE_AUTH_TOKEN=npm_xxxxxxxxxxxxxxxx
npm publish
```

El token se crea en npmjs.com → Access Tokens → Granular Access Token (permiso *Read and write*, alcance *All packages* si el paquete aún no existe). No lo guardes en el repo ni lo compartas.

Mientras no esté publicado, estas alternativas no usan GitHub:

```bash
# Instalar la CLI globalmente desde el repo local
npm install -g .
skills-cloud

# O ejecutar el tarball empaquetado
npm pack
npm exec --package=./skills-cloud-1.0.0.tgz -- skills-cloud
```

### Control de versiones

- `skills/catalog.json` guarda la versión declarada y un **hash SHA-256 del contenido** de cada skill.
- Al instalar se escribe `.pskills-lock.json` (o `~/.pskills-lock.json` con `-g`) con el hash, la versión y las rutas por agente.
- `upgrade` compara el hash del catálogo con el del lockfile y actualiza solo las skills que cambiaron, respetando las que tengan modificaciones locales (`--force` para restaurarlas).
- `upgrade --check` no escribe nada y sale con código `1` si hay actualizaciones, ideal para CI.

La CLI no tiene dependencias externas: solo Node.js 18+.

La carpeta `skills/` contiene las skills organizadas y gestionadas en el repositorio. Su estructura interna puede evolucionar conforme incorpore nuevas tecnologías.

Las reglas generales y específicas de cada stack se irán documentando y organizando progresivamente.

## 🛠️ Tecnologías y perfiles

### Backend

| Perfil | Tecnologías | Uso |
|---|---|---|
| Django monolítico | Python, Django, Templates | Aplicaciones web tradicionales |
| Django + Vue CDN | Django, Vue 3, JavaScript | Monolito con interactividad progresiva |
| Django REST | Django REST Framework | APIs REST |
| FastAPI | Python, FastAPI, Pydantic | APIs y servicios |
| Express | Node.js, Express, TypeScript | APIs ligeras |
| NestJS | Node.js, NestJS, TypeScript | Backends modulares |

### Frontend

| Perfil | Tecnologías | Uso |
|---|---|---|
| React | React, JavaScript | Aplicaciones interactivas |
| React + TypeScript | React, TypeScript | Aplicaciones con tipado estático |
| Next.js | React, TypeScript, Next.js | Aplicaciones web full stack |
| Astro | Astro, HTML, CSS, JavaScript | Sitios de contenido y páginas rápidas |

### Desarrollo móvil

| Perfil | Tecnologías | Uso |
|---|---|---|
| Dart | Dart | Lenguaje y herramientas del ecosistema |
| Flutter | Flutter, Dart | Aplicaciones multiplataforma |

Los perfiles son independientes y se pueden combinar cuando la arquitectura lo requiera. No todas las skills deben instalarse en todos los proyectos.

## 📚 Categorías de skills

La colección está organizada en las siguientes categorías:

- **Languages:** Python, JavaScript, TypeScript y Dart.
- **Backend:** Django, FastAPI, Express y NestJS.
- **Frontend:** React, Next.js y Tailwind CSS.
- **Mobile:** React Native, Expo y Flutter.
- **Database:** PostgreSQL, SQLite, SQLAlchemy y Prisma.
- **API:** REST, GraphQL y autenticación.
- **Testing:** pytest, Vitest y Playwright.
- **Architecture:** `clean-architecture` y `simple-architecture` (propia, por defecto).

## 📏 Mis principios de desarrollo

1. **Entender antes de modificar.** Revisar la estructura y las convenciones existentes antes de cambiar código.
2. **Simplicidad primero.** Evitar complejidad y abstracciones innecesarias.
3. **Separar responsabilidades.** Mantener clara la relación entre presentación, lógica de negocio y acceso a datos.
4. **Reutilizar con criterio.** Buscar implementaciones existentes antes de crear otras y evitar duplicación.
5. **Seguridad por defecto.** Validar entradas, verificar permisos y proteger credenciales y datos sensibles.
6. **Probar los cambios.** Ejecutar las comprobaciones disponibles y no asumir que el código funciona sin verificarlo.
7. **Documentar lo necesario.** Mantener instrucciones reproducibles para instalar, ejecutar y mantener los proyectos.
8. **Respetar el contexto.** No imponer una arquitectura, dependencia o tecnología que el proyecto no necesite.
9. **Mantener compatibilidad.** Revisar las versiones y las dependencias antes de proponer cambios.
10. **Entregar con transparencia.** Informar de los cambios realizados, las pruebas ejecutadas y las limitaciones pendientes.

## ⚙️ Uso de skills.sh

[skills.sh](https://skills.sh/) es la fuente de las skills de terceros de este repositorio. La CLI de skills.sh sirve para buscar e inspeccionar antes de incorporar una skill al catálogo.

### Consultar skills disponibles

```bash
npx skills find django
npx skills find react
npx skills find fastapi
npx skills find flutter
```

### Consultar un repositorio antes de instalar

```bash
npx skills add <repositorio> --list
```

### Instalar una skill para un proyecto

```bash
npx skills add <repositorio> --skill <nombre-skill>
```

### Instalar una skill globalmente

```bash
npx skills add <repositorio> --skill <nombre-skill> -g
```

### Consultar las skills instaladas

```bash
npx skills list
```

### Actualizar las skills

```bash
npx skills update
```

Los nombres de las skills y los repositorios deben comprobarse en el catálogo antes de instalarlos. No todas las skills están disponibles para todos los agentes.

Para instalar en los proyectos se usa la CLI propia (`pskills`), que copia desde este repositorio y mantiene el lockfile.

Catálogo: https://skills.sh/

Documentación de la CLI: https://github.com/vercel-labs/skills

## 🔄 Flujo de trabajo para nuevos proyectos

1. Identificar el stack y el objetivo del proyecto.
2. Seleccionar las skills generales necesarias.
3. Añadir las skills específicas del framework.
4. Revisar las instrucciones de cada skill antes de utilizarla.
5. Incorporar las reglas generales y las específicas del proyecto.
6. Verificar que no existan instrucciones contradictorias.
7. Implementar y probar las funcionalidades.
8. Actualizar las reglas cuando se identifiquen mejoras reutilizables.

### Ejemplo

Para iniciar una aplicación monolítica con Django y Vue por CDN:

- Skills generales de Python y seguridad.
- Skills específicas de Django.
- Skills de Vue adaptadas al uso de CDN.
- Reglas para templates, formularios, CSRF y separación de lógica.
- Pruebas de modelos, vistas, permisos y funcionalidades críticas.

No es necesario instalar skills de React, Next.js o Flutter para este perfil.

## 🔐 Seguridad y mantenimiento

Antes de incorporar una skill:

- Revisar su documentación e instrucciones.
- Comprobar los scripts, comandos y dependencias que incluya.
- Evitar ejecutar código desconocido sin revisarlo.
- No incluir tokens, claves privadas, contraseñas ni archivos `.env` reales.
- Comprobar las licencias y condiciones de redistribución antes de publicar contenido de terceros.
- Mantener identificadas las skills originales y las reglas creadas personalmente.

Las skills pueden cambiar con el tiempo. Conviene revisar las actualizaciones y comprobar que sigan siendo compatibles con las herramientas utilizadas.

## 🌱 Mejoras futuras

- [ ] Crear un archivo `AGENTS.md` con mis reglas generales.
- [ ] Definir reglas reutilizables para backend, frontend y móvil.
- [x] Organizar las skills por perfiles de proyecto.
- [x] Documentar los comandos de instalación de cada perfil.
- [ ] Crear plantillas para nuevos proyectos.
- [x] Añadir convenciones de nombres y estructura de carpetas.
- [x] Crear un instalador interactivo con lockfile y upgrades (`pskills`).
- [ ] Publicar el paquete `skills-cloud` en npm para usar `npx skills-cloud`.
- [ ] Evaluar un instalador alternativo con `curl` para entornos sin Node.js.
- [ ] Definir estándares de testing, seguridad y documentación.
- [ ] Registrar las skills verificadas y las que requieren revisión.
- [ ] Automatizar las comprobaciones de calidad cuando sea conveniente.

## 📌 Filosofía

Este repositorio no busca acumular skills indiscriminadamente, sino construir una biblioteca útil, mantenible y coherente.

**Menos instrucciones repetidas, más reutilización, mejores proyectos y una forma de trabajar consistente.**

---

Repositorio personal de desarrollo. Abierto para consulta, aprendizaje y colaboración.