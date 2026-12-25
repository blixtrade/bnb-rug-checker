# BNB Smart Chain (BSC) Rug Checker & MCP Server

Zero-dependency, zero-API-key rug pull & honeypot scanner + **native MCP server** for **BNB Smart Chain (Chain ID `56`)** — BEP-20, **PancakeSwap**, and **Four.meme** tokens. Combines Honeypot.is round-trip buy/sell simulation, GoPlus contract & holder analysis, DexScreener liquidity, named BSC LP locker detection (`PinkLock`, `UNCX / Unicrypt`, `Mudra`, `TeamFinance`, `Burn`), and multi-RPC bytecode/proxy inspection.

[![GitHub stars](https://img.shields.io/github/stars/blixtrade/bnb-rug-checker?style=flat&color=f3ba2f)](https://github.com/blixtrade/bnb-rug-checker/stargazers) ![Node 22+](https://img.shields.io/badge/node-%E2%89%A522-5FA04E?logo=node.js&logoColor=white) ![Dependencies: 0](https://img.shields.io/badge/dependencies-0-2ea44f) ![MCP Ready](https://img.shields.io/badge/MCP-ready-7c3aed) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![CI](https://github.com/blixtrade/bnb-rug-checker/actions/workflows/test.yml/badge.svg)](https://github.com/blixtrade/bnb-rug-checker/actions/workflows/test.yml)

<p align="center">
  <img src="assets/demo.svg" alt="bnb-rug-checker terminal demo" width="820">
</p>

## What it catches on BSC

- **Live buy/sell honeypot simulation** + gas-griefing anomaly detection (`sellGas > 2.5× buyGas`) and zero-sell 24h trap detection
- **Four.meme & PancakeSwap awareness** — flags pre-graduation Four.meme bonding curves and named LP lockers (`PinkLock V1/V2`, `UNCX BSC`, `Mudra`, `TeamFinance`, burn addresses)
- **BEP-20 contract traps** — hidden owner, `owner_change_balance`, reclaimable ownership, modifiable taxes, modifiable anti-whale/max-tx limits, external calls on transfer, `SELFDESTRUCT`
- **Multi-RPC failover & proxy slots** — inspects EIP-1967 implementation/beacon, EIP-1822 UUPS, and EIP-1167 minimal proxy clones across 3 fallback BSC RPCs
- **CI, batch & team workflows** — `--batch-file`, `--concurrency`, `--json`, `--csv`, `--md`, standalone dark `--html report.html`, Discord `--webhook`, `--fail-on <n>`, and `--mcp`

## Quick start (CLI)

Requires **Node.js 22+**. Zero dependencies, zero API keys.

```bash
# Run directly without cloning
npx -y github:blixtrade/bnb-rug-checker 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82

# Save a standalone shareable dark HTML audit report
npx -y github:blixtrade/bnb-rug-checker 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82 --html bsc-audit.html

# Batch scan a watchlist, emit Markdown, and alert Discord if any token >= 60
npx -y github:blixtrade/bnb-rug-checker --batch-file bsc-tokens.txt --md --fail-on 60 \
  --webhook https://discord.com/api/webhooks/YOUR_ID/YOUR_TOKEN
```

## Use as an MCP Server (Claude Desktop / Cursor / Claude Code)

```json
{
  "mcpServers": {
    "bnb-rug-checker": {
      "command": "npx",
      "args": ["-y", "github:blixtrade/bnb-rug-checker", "--mcp"]
    }
  }
}
```

Tools exposed: `check_bnb_token` and `batch_check_bnb_tokens`.

## Programmatic API

```js
import { check, toHtml, toMarkdown } from "bnb-rug-checker";

const report = await check("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82");
console.log(report.score, report.verdict, report.taxes);
```

## CLI options

| Flag | Description |
|---|---|
| `--batch-file <path>` | Read BSC contract addresses from file (one per line, `#` comments ignored) |
| `--concurrency <1-10>` | Parallel scans in batch mode (default `3`) |
| `--rpc <url>` | Custom BSC RPC URL (overrides built-in 3-RPC failover pool; or `BSC_RPC_URL`) |
| `--json` / `--csv` / `--md` | Structured JSON, RFC 4180 CSV, or Markdown report |
| `--html <path>` | Write standalone dark HTML audit report (`-` for stdout) |
| `--webhook <url>` | POST Discord embed or JSON alert when any token scores `>= --fail-on` |
| `--fail-on <0-100>` | Exit code `2` if risk score `>= n` (default `60`) |
| `--mcp` | Start zero-key MCP stdio server |

## Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**multichain-rug-checker**](https://github.com/blixtrade/multichain-rug-checker) | Universal 16-chain rug scanner & MCP server (ETH, BNB, Base, Arb, Robinhood, Solana, Sui, TON & more) |
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| **bnb-rug-checker** *(this repo)* | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot & rug scanner + MCP |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Virtuals, Aerodrome & Uniswap rug scanner + MCP |
| [**eth-rug-checker**](https://github.com/blixtrade/eth-rug-checker) | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner + MCP |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner + MCP |

## Contributing & License

Run offline tests with `npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). MIT Licensed.
