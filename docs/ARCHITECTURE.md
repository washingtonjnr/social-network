```
app/                        ← Next.js — rotas, pages, Server Actions
  (auth)/
    login/
      page.tsx
      actions.ts            ← Server Action = controller
      components/
        login-form/
          index.tsx
          login-form.test.tsx
  (protected)/
    layout.tsx
    home/
      page.tsx
      loading.tsx
    settings/
      page.tsx
      actions.ts
  api/
    health/
      route.ts
  layout.tsx
  page.tsx                  ← redireciona baseado em sessão

components/
  ui/                       ← primitivos globais, sem lógica de negócio
    button/
      index.tsx
      styles.ts             ← cva variants
      button.test.tsx
    loader/
      index.tsx
      styles.ts
      loader.test.tsx
  forms/                    ← formulários globais reutilizáveis

hooks/                      ← hooks globais reutilizáveis
assets/                     ← imagens, fontes, SVGs
types/                      ← tipos TypeScript globais

config/
  env.ts                    ← envs validadas com Zod (falha se ausente)
  app.ts                    ← configurações globais (paginação, upload, etc)
  features.ts               ← feature flags

lib/
  domain/
    shared/
      either.ts
      action-result.ts
      try-catch.ts
      contracts/
        i-usecase.ts
      errors/
        app-error.ts
        not-found.error.ts
        unauthorized.error.ts
        validation.error.ts
    user/
      user.entity.ts
      user.types.ts
      contracts/
        i-user.repository.ts
        user.dto.ts
    post/
      post.entity.ts
      post.types.ts
      contracts/
        i-post.repository.ts
        post.dto.ts
    invite/
      invite.entity.ts
      invite.types.ts
      contracts/
        i-invite.repository.ts
        invite.dto.ts
    friendship/
      friendship.entity.ts
      friendship.types.ts
      contracts/
        i-friendship.repository.ts
        friendship.dto.ts

  infra/
    database/
      contracts/
        i-database.ts             ← interface agnóstica de banco
      prisma/
        client.ts
        prisma-database.ts        ← implementa IDatabase com Prisma
      repositories/
        user.repository.ts
        post.repository.ts
        invite.repository.ts
        friendship.repository.ts
    auth/
      jwt.service.ts
      password.service.ts
    logger/
      mask.ts
      logger.ts
      transports/
        console.ts
        cloudwatch.ts
    factories/
      user.factory.ts
      post.factory.ts
      invite.factory.ts
      friendship.factory.ts

  usecases/
    auth/
      login.usecase.ts
      logout.usecase.ts
      refresh-token.usecase.ts
      me.usecase.ts
    user/
      get-profile.usecase.ts
      update-profile.usecase.ts
    post/
      create-post.usecase.ts
      update-post.usecase.ts
      delete-post.usecase.ts
    invite/
      send-invite.usecase.ts
      accept-invite.usecase.ts
      decline-invite.usecase.ts
    friendship/
      get-friends.usecase.ts

middleware.ts               ← auth guard no edge (jose, sem Prisma)
prisma/
  schema.prisma
  migrations/
```
