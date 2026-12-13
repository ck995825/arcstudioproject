# Tip Jar: project facts

Plain facts about this project, collected in one place. Everything here is taken from the project itself. Fields marked "yours" are personal details only you can fill in.

## Project

- **Project name:** Tip Jar
- **Short description (factual):** A one-page tip jar where visitors connect a wallet and send USDC tips with an optional short message. Tips go straight to the creator's wallet, and recent tips are listed on the page.
- **Creator name shown in the app:** Chanda Kumari
- **Built with:** Arc Studio, no hand-written code

## Links

- **Live app:** https://earnest-madeleine-57538b.netlify.app
- **Contract on explorer (source verified):** https://explorer.testnet.arc.io/address/0x6b8bFE4b287CfdBC7cc66880696cd568cB1D1e84
- **GitHub / docs / video / deck:** none yet (yours, if you create them)
- **Custom domain:** none. The app is on a `netlify.app` address. The form says a real domain name is needed to come on stage.

## Deployed contract (Arc Testnet)

| Contract name | Address | What it does |
| --- | --- | --- |
| TipJar | 0x6b8bFE4b287CfdBC7cc66880696cd568cB1D1e84 | Takes a USDC tip with a short message, sends the USDC straight to the creator's wallet (it never holds funds), and records the tip onchain. |

- **Chain:** Arc Testnet (chain ID 5042002)
- **Deploy transaction:** 0x16cde9eeb0d9c33384ca5165ad68e23a601267fefb4225c92c37b5d85e7c6501
- **Creator / owner wallet (receives tips):** 0x3aA0A8E328ac0A56f98f4F194f8a8065cF5e408C
- **Verified:** yes, on explorer.testnet.arc.io. The form's `testnet.arcscan.app` address redirects there.
- **Shared contracts NOT to list:** USDC (0x3600000000000000000000000000000000000000) is shared infrastructure. The form says not to submit it.

## Stage and tech

- **Stage:** testnet / working prototype. The app and contract run on Arc Testnet with test USDC.
- **Circle and Arc products used:** Arc (Arc Testnet), USDC.
- **Not used:** CCTP, Gateway, Circle Wallets, Paymaster, StableFX, or other Circle products. Visitors use their own wallet.
- **Category that fits:** Payments (tipping with USDC).
- **Token launch:** none planned in the project.

## Checks done

- Security review of the contract: no findings from two separate reviews and a static analysis.
- Contract tests on a local copy of Arc Testnet: 20 of 20 passed. These tests ran on a fork, not on the live chain.
- A real tip through the live page from a second wallet: not yet done.

## Yours to fill in

Email, first and last name, company or team name, location, Discord handle, X profile, Arc House email, socials, feedback you want, whether you plan mainnet, whether you can present live, grant and Circle relationship answers.
