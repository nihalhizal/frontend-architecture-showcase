# Frontend Architecture Showcase — Procura Console

A contract-driven, modular React + TypeScript frontend. **Procura** is a fictional procurement
console for the fictional company _Kestrel Supply Co._; every brand and data point is synthetic.

> Status: work in progress. Project scaffold (phase 0) is in place; feature modules are being added.

## Requirements

- Node.js 22.12+ (the repo pins Node 24 in `.nvmrc`)
- npm 10+

## Getting started

```bash
nvm use
npm install
npm run dev
```

## Scripts

| Command             | What it does                                            |
| ------------------- | ------------------------------------------------------- |
| `npm run dev`       | Start the shell app with Vite                           |
| `npm run build`     | Production build of the shell                           |
| `npm run lint`      | ESLint (type-aware) with zero warnings allowed          |
| `npm run typecheck` | `tsc --noEmit` for every workspace                      |
| `npm test`          | Vitest across all workspaces                            |
| `npm run check`     | Format check, lint, typecheck, test and build, in order |

## Repository layout

```
apps/shell/        application shell (Vite + React)
packages/          shared contracts, platform services and UI (coming next)
modules/           feature modules: catalog, requests, admin (coming next)
```

## License

[MIT](./LICENSE)
