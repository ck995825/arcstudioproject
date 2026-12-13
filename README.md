# Tip Jar

A one-page tip jar where visitors connect a wallet and send USDC tips with an optional short message. Tips go straight to the creator's wallet, and the latest tips are listed on the page. It runs on Arc Testnet, so tips use test USDC with no real value.

Built with [Arc Studio](https://studio.arc.io)

## Tech stack

- React, Vite, TypeScript, Tailwind CSS
- wagmi, viem, ConnectKit
- Solidity (Foundry) tip jar contract on Arc Testnet, with USDC

## Development

Prerequisites: [Bun](https://bun.sh) and [Foundry](https://book.getfoundry.sh) (only for the contract).

Install and run:

```bash
bun install
bun run dev
```

Check lint and types:

```bash
bun run check
```

Build and test the contract:

```bash
bun run contracts:build
bun run contracts:test
```

### Environment variables

- `VITE_TIPJAR_ADDRESS`: address of the deployed tip jar contract.
- `VITE_TIPJAR_DEPLOY_BLOCK`: block the contract was deployed at, used to look up recent tips.

### Customizing

Open `src/App.tsx` to edit the creator name and bio. The wallet that receives tips is the owner of the tip jar contract.
