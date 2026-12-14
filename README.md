# MK Ads · Sistema 2027 (versão independente)

Sistema de gestão da MK Ads, sem Base44.

- **Telas:** React + Vite, design system MK Ads 2027 (`src/theme-mk.css`, `src/components/mk/`)
- **Banco, login e arquivos:** Supabase (`supabase/migrations/`)
- **Site:** Vercel, publicado a cada atualização no `main`

## Rodar no PC
1. `cp .env.example .env` e preencha com os dados do Supabase
2. `npm install`
3. `npm run dev`

## Estrutura de dados
Cada entidade antiga do Base44 virou uma tabela (`src/entities/schema.generated.js`).
`src/entities/base.js` mantém a mesma interface (`list`, `filter`, `get`, `create`, `update`, `delete`),
e campos que não têm coluna própria vão para a coluna `extra`, então nada se perde.

O código original do Base44 (funções, agente, entidades) está em `docs/base44-original/` como referência.
