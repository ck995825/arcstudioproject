# [App Name]

> Built with Arc Studio - money-powered apps in minutes

This is the **project memory** - what Arc Studio remembers about building this app. It helps future agents (or humans) understand and extend the project.

---

## What This App Does

A one-page USDC Tip Jar on Arc Testnet for Chanda Kumari. Visitors connect a wallet, approve the exact amount, then call `TipJar.tip(amount, message)`, which forwards USDC straight to the contract owner (0x3aA0A8E328ac0A56f98f4F194f8a8065cF5e408C) and emits `Tipped`. Recent tips are read from `Tipped` events. The UI text is in English.

## Deployed contracts

- `TipJar` on Arc Testnet: 0x6b8bFE4b287CfdBC7cc66880696cd568cB1D1e84 (deploy block 77132588, tx 0x16cde9eeb0d9c33384ca5165ad68e23a601267fefb4225c92c37b5d85e7c6501). Constructor: creator = 0x3aA0A8E328ac0A56f98f4F194f8a8065cF5e408C, usdc = 0x3600000000000000000000000000000000000000. Address and deploy block live in `.env` as `VITE_TIPJAR_ADDRESS` and `VITE_TIPJAR_DEPLOY_BLOCK`.

## Tech Stack

- Frontend: React 18, Vite, TypeScript, Tailwind CSS
- Web3: wagmi v2, viem v2, ConnectKit
- Contracts: Solidity 0.8.28 + Foundry. Sources in `contracts/`, unit tests in `contracts/test/*.t.sol`. Build with `bun run contracts:build` (`forge build`), test with `bun run contracts:test` (`forge test`).
- Wallet: injected (MetaMask, etc.)
- Chain: Arc Testnet (Chain ID: 5042002, imported from `viem/chains`)
- Token: USDC (6 decimals) (Address: 0x3600000000000000000000000000000000000000, Chain: Arc Testnet)
- Toasts: Sonner

## Key Files

- `src/App.tsx` - Main application logic
- `src/components/` - UI components
- `src/config.ts` - wagmi config (chains, connectors, transports)

## To Run

```bash
bun install
bun run dev
```
