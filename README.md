<p align="center">
  <img src="assets/hero.png" alt="BNB Smart Chain Rug Checker & MCP Server" width="100%">
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/bnb.png" alt="bnb" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/pancakeswap.png" alt="pancakeswap" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/claude.svg" alt="claude" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/cursor.svg" alt="cursor" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/discord.svg" alt="discord" height="26">&nbsp;&nbsp;<img src="https://raw.githubusercontent.com/blixtrade/.github/main/assets/icons/nodejs.svg" alt="nodejs" height="26">
</p>

<p align="center">
  <a href="https://github.com/blixtrade/bnb-rug-checker/stargazers"><img src="https://img.shields.io/github/stars/blixtrade/bnb-rug-checker?style=for-the-badge&logo=github&color=f3ba2f&labelColor=0b101b" alt="GitHub stars"></a>
  <a href="https://github.com/blixtrade/bnb-rug-checker/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/blixtrade/bnb-rug-checker/test.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=CI&labelColor=0b101b" alt="CI"></a>
  <img src="https://img.shields.io/badge/Dependencies-0-14f195?style=for-the-badge&logo=npm&logoColor=white&labelColor=0b101b" alt="0 Dependencies">
  <img src="https://img.shields.io/badge/MCP-Ready-8b5cf6?style=for-the-badge&logo=anthropic&logoColor=white&labelColor=0b101b" alt="MCP Ready">
  <img src="https://img.shields.io/badge/Chain-BNB%20(56)-f3ba2f?style=for-the-badge&logo=binance&logoColor=black&labelColor=0b101b" alt="BNB Chain">
  <img src="https://img.shields.io/badge/Node-%E2%89%A522-5FA04E?style=for-the-badge&logo=node.js&logoColor=white&labelColor=0b101b" alt="Node 22+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge&labelColor=0b101b" alt="MIT"></a>
</p>

<p align="center">
  <b><a href="#-quick-start">⚡ Quick Start</a></b> ·
  <b><a href="#-mcp-server">🤖 MCP Server</a></b> ·
  <b><a href="#-programmatic-api">📦 API</a></b> ·
  <b><a href="https://blixtrade.github.io">🌐 Live Web Scanner</a></b> ·  <b><a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=bnb-rug-checker">🔌 Memecoin API</a></b> ·

  <b><a href="https://github.com/blixtrade">🛠️ All 45+ Tools</a></b>
</p>

<p align="center">
  <img src="assets/demo.svg" alt="bnb-rug-checker live terminal demo" width="880">
</p>

<p align="center">
  <b>Building a bot, scanner, or AI agent?</b> <a href="https://memecoinapi.com/?utm_source=github&utm_medium=readme&utm_campaign=bnb-rug-checker"><b>memecoinapi.com</b></a> gives you 88 hosted Solana, pump.fun &amp; multi-chain endpoints + live WebSocket + hosted MCP. &nbsp;<a href="https://memecoinapi.com/keys?utm_source=github&utm_medium=readme&utm_campaign=bnb-rug-checker"><b>Get an API key &rarr;</b></a>
</p>

---

## 🛡️ What it catches on BSC

- **Live buy/sell honeypot simulation** + gas-griefing anomaly detection (`sellGas > 2.5× buyGas`) and zero-sell 24h trap detection
- **Four.meme & PancakeSwap awareness** — flags pre-graduation Four.meme bonding curves and named LP lockers (`PinkLock V1/V2`, `UNCX BSC`, `Mudra`, `TeamFinance`, burn addresses)
- **BEP-20 contract traps** — hidden owner, `owner_change_balance`, reclaimable ownership, modifiable taxes, modifiable anti-whale/max-tx limits, external calls on transfer, `SELFDESTRUCT`
- **Multi-RPC failover & proxy slots** — inspects EIP-1967 implementation/beacon, EIP-1822 UUPS, and EIP-1167 minimal proxy clones across 3 fallback BSC RPCs
- **CI, batch & team workflows** — `--batch-file`, `--concurrency`, `--json`, `--csv`, `--md`, standalone dark `--html report.html`, Discord `--webhook`, `--fail-on <n>`, and `--mcp`

## ⚡ Quick Start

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

## 🤖 MCP Server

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

## 📦 Programmatic API

```js
import { check, toHtml, toMarkdown } from "bnb-rug-checker";

const report = await check("0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82");
console.log(report.score, report.verdict, report.taxes);
```

## ⚙️ CLI Options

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

## 🔗 Blix Trade Rug Checker Suite

| Repo | Coverage |
|---|---|
| [**multichain-rug-checker**](https://github.com/blixtrade/multichain-rug-checker) | Universal 16-chain rug scanner & MCP server (ETH, BNB, Base, Arb, Robinhood, Solana, Sui, TON & more) |
| [**solana-rug-checker**](https://github.com/blixtrade/solana-rug-checker) | Solana & pump.fun rug checker (mint/freeze, Token-2022, RugCheck, DexScreener) |
| **bnb-rug-checker** *(this repo)* | BNB Smart Chain (BSC / BEP-20) & Four.meme honeypot & rug scanner + MCP |
| [**base-rug-checker**](https://github.com/blixtrade/base-rug-checker) | Base (Chain ID 8453) Clanker, Virtuals, Aerodrome & Uniswap rug scanner + MCP |
| [**eth-rug-checker**](https://github.com/blixtrade/eth-rug-checker) | Ethereum Mainnet (ERC-20) Uniswap honeypot & rug scanner + MCP |
| [**robinhood-rug-checker**](https://github.com/blixtrade/robinhood-rug-checker) | Robinhood Chain (Mainnet 4663 & Testnet 46630) on-chain bytecode & rug scanner + MCP |

## 🔌 Hosted API & Data Feeds

Building a trading bot, dashboard, or AI agent? **[memecoinapi.com](https://memecoinapi.com/?utm_source=github&utm_medium=readme-footer&utm_campaign=bnb-rug-checker)** provides 88 hosted Solana, pump.fun, and multi-chain endpoints (token metadata, rug/safety checks, holders, bundles, snipers, wallet PnL, trending, live WebSocket & hosted MCP). **[Get an API key →](https://memecoinapi.com/keys?utm_source=github&utm_medium=readme-footer&utm_campaign=bnb-rug-checker)**

## 🧪 Contributing & License

Run offline tests with `npm test`. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). MIT Licensed.
