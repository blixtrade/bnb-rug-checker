# BNB Rug Checker (BSC / BEP-20)

Zero-dependency rug pull and honeypot scanner for **BNB Smart Chain (BSC / Chain ID 56)**, PancakeSwap, and Four.meme tokens. Runs live buy/sell tax simulation, contract security audits, LP lock verification, and direct BSC RPC bytecode checks to produce a **0–100 risk score**.

[![GitHub stars](https://img.shields.io/github/stars/blixtrade/bnb-rug-checker?style=flat&color=f0b90b)](https://github.com/blixtrade/bnb-rug-checker/stargazers) ![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-5FA04E?logo=node.js&logoColor=white) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![CI](https://github.com/blixtrade/bnb-rug-checker/actions/workflows/test.yml/badge.svg)](https://github.com/blixtrade/bnb-rug-checker/actions/workflows/test.yml)

<p align="center">
  <img src="assets/demo.svg" alt="bnb-rug-checker terminal demo" width="820">
</p>

> Part of the free open-source **[Blix Trade](https://github.com/blixtrade)** toolkit. Need live multi-chain alerts, wallet tracking, and 0% fee trading? Check out **[BLIX](https://blixvip.com/rug-pull-scanner?utm_source=github&utm_medium=readme&utm_campaign=bnb-rug-checker)**.

## What it checks (no API keys needed)

- **Live Honeypot Simulation** (Honeypot.is v2 + GoPlus BSC): simulates an actual buy and sell to catch sell blocks, hidden fees, and high slippage traps.
- **Buy / Sell / Modifiable Taxes**: flags >3% / >=10% / >=25% sell taxes and owner-modifiable tax functions.
- **Contract Backdoors**: unverified source code, upgradeable proxies (EIP-1967 + GoPlus), mint functions, `owner_change_balance`, ownership reclaim, hidden owners, blacklist, transfer pause, and `SELFDESTRUCT` opcode scanning directly on BSC RPC bytecode.
- **Holder & LP Lock Health**: top-10 wallet concentration (excluding contracts/burn), creator allocation, and LP lock/burn percentage.
- **Liquidity & Four.meme Detection**: deepest PancakeSwap / Four.meme pool USD liquidity, pool age, and 24h zero-sell honeypot detection.
- **Bot/CI Exit Gating**: exits with code `2` whenever a token scores `>= --fail-on` (default `60`), plus `--json` and `--csv` output.

## Quick start

Requires **Node.js 22+**. Zero dependencies, zero API keys.

```bash
git clone https://github.com/blixtrade/bnb-rug-checker.git
cd bnb-rug-checker
node bin/bnb-rug-check.js 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82
```

Batch scan multiple BEP-20 contracts and export CSV or JSON:

```bash
node bin/bnb-rug-check.js 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82 0x55d398326f99059fF775485246999027B3197955 --csv
node bin/bnb-rug-check.js 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82 --json --fail-on 40
```

## Programmatic API (JS / TypeScript)

```js
import { check } from "bnb-rug-checker";

const report = await check("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82");
console.log(report.score, report.verdict, report.taxes, report.findings);
```

## CLI options

| Flag | Description |
|---|---|
| `--json` | Output full structured JSON report |
| `--csv` | Output RFC 4180 CSV summary |
| `--fail-on <n>` | Exit with code `2` if score `>= n` (default `60`) |
| `--rpc <url>` | Custom BSC JSON-RPC URL (or set `BSC_RPC_URL`) |
| `--version`, `-v` | Print package version |

## Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| **bnb-rug-checker** *(this repo)* | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot and rug scanner |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Aerodrome & Uniswap rug scanner |
| [**eth-rug-checker**](https://github.com/blixtrade/eth-rug-checker) | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner |
| [**multichain-rug-checker**](https://github.com/blixtrade/multichain-rug-checker) | Universal 15-chain rug scanner (ETH, BNB, Base, Arbitrum, Polygon, Avalanche, Robinhood, Solana, Sui, TON & more) |

