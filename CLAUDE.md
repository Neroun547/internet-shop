# CLAUDE.md

API of the zolotar jewelry online shop. This is a standalone repository. The frontends live in their own repositories: the admin panel (`internet-shop-admin`) and the storefront (`internet-shop-client`). Both call this API at `http://localhost:3000/api`.

Stack: NestJS 11, Node.js 22, TypeScript, MariaDB, MikroORM 7.

## Important rules

- **Do not read or edit `.env` files.** Environment variable names can be found in the code via `process.env.*`.
- Communicate with the user in Russian.

## Commands

```bash
npm run start:dev        # run in development mode (watch)
npm run build            # build into dist/
npm run lint             # eslint --fix
npm run format           # prettier
npm test                 # unit tests (jest, test/ folder)
npm run test:e2e         # e2e tests
npm run migration:create # create a MikroORM migration
npm run migration:up     # apply migrations
npm run migration:down   # roll back a migration
```

## Overview

- Entry point: `src/main.ts`. The server listens on port `3000` with the global prefix `/api`. Static files are served from `static/` (product images in `static/images`, gallery in `static/gallery`).
- Enabled globally: `ValidationPipe` (DTOs use `class-validator`), `cookie-parser`, CORS.
- Root module: `src/main.module.ts`. It imports all modules, configures MikroORM (`MySqlDriver` for MariaDB) and routing via `RouterModule.register(...)`. **Route paths are defined in `RouterModule`, not in `@Controller()`**, so a new module with a controller must be added both to `imports` and to the `RouterModule` tree.
- MikroORM CLI config: `mikro-orm.config.js`. Entities are discovered by the glob `src/db/**/*.entity.ts` (`dist/db/**/*.entity.js` in the build), migrations live in `src/migrations`.
- Emails are sent via AWS SES (`src/mailer`).

## Contract with the frontends

- Admin panel (`internet-shop-admin`) uses `/api/admin/...`. Auth: JWT in the `Authorization` header (`Bearer ` prefix optional), checked by `src/admin/auth/guards/auth.guard.ts`. On 401/403 the admin panel logs the user out and redirects to the login page.
- Storefront (`internet-shop-client`) uses the public routes: `/api/products`, `/api/buy`, `/api/articles`, `/api/rubrics`, `/api/support`, `/api/video-photo-gallery`, `/api/translate`.
- Support chat has its own auth: JWT in a cookie (`src/support-chat/auth`).
- Language is passed in the `iso_code_shop` cookie.

Keep these paths and response shapes stable, or update the frontends at the same time.

## Modular architecture

The backend is split into modules of two levels.

**High-level modules** (business logic and HTTP):

- Public: `src/products`, `src/buy`, `src/articles`, `src/rubrics`, `src/support-chat`, `src/video-photo-gallery`, `src/translate`.
- Admin: `src/admin/*` (products, orders, articles, rubrics, partners, settings, statistics, support-chat, video-photo-gallery, auth). Available under `/api/admin/...`.
- Shared: `src/common`, `src/mailer`, `src/notifications`.

Typical high-level module layout:

```
src/<feature>/
  <feature>.module.ts           # imports the required *ModuleDb modules
  <feature>.controller.ts       # HTTP endpoints, only request handling/validation
  service/<feature>.service.ts  # business logic
  dto/                          # DTOs with class-validator decorators
  guards/, interceptors/, validators/, constants.ts  # when needed
```

Controllers never access the database directly: they call the module's service, and the service uses the services of the low-level DB modules.

**Low-level database modules** (`src/db/<entity>/`):

```
src/db/<entity>/
  <entity>.entity.ts    # data model (MikroORM entity)
  <entity>.mapper.ts    # mapper: toDomain(entity) -> interface, toPersist(interface) -> entity
  <entity>.service.ts   # data service, works through the repository (@InjectRepository)
  <entity>.module.ts    # MikroOrmModule.forFeature([Entity]), exports the service
  interfaces/           # domain interfaces returned to callers
```

Conventions:

- DB layer classes have the `Db` suffix: `ProductsModuleDb`, `ProductsServiceDb`. High-level modules have no suffix (`ProductsModule`), admin modules have the `Admin` suffix (`ProductsModuleAdmin`).
- A DB service returns domain interfaces from `interfaces/`, never entities. Conversion always goes through the mapper.
- Transactions are done in the DB service via `repository.getEntityManager().transactional(...)`.
- Existing DB modules: articles, orders, products, products-images, rubrics, rubrics-types, settings, statistics, support-chats, translate, users, video-photo-gallery, video-photo-gallery-files.

To add a new entity: create a module in `src/db/<entity>/` following the template above, generate a migration (`npm run migration:create`), and add `<Entity>ModuleDb` to the `imports` of the relevant high-level module.

## Misc

- `constants.ts` at the backend root: product types and order statuses.
- `error-filters/`: exception filters for the admin panel and the client chat.
- Translations are stored in the database (`src/db/translate`).
