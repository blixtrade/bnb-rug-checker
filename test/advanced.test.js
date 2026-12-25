import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assess } from "../lib/assess.js";
import { analyzeBytecode, identifyLocker } from "../lib/core.js";
import { buildWebhookPayload, toHtml, toMarkdown } from "../lib/format.js";
import { createMcpHandler } from "../lib/mcp.js";
import { buildMcpTools, run } from "../bin/bnb-rug-check.js";

const CAKE = "0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82";
const BAD = "0x1111111111111111111111111111111111111111";

test("BNB assess flags Four.meme bonding curve, gas anomaly, PinkLock, and thin float ratio", () => {
  const res = assess({
    goplus: {
      is_open_source: "1",
      is_honeypot: "0",
      is_mintable: "0",
      anti_whale_modifiable: "1",
      lp_holders: [{ address: "0x407993575c91ce7643a4d4ccacc9a98c36ee1bbe", percent: "0.92", is_locked: 1 }],
    },
    honeypot: {
      simulationSuccess: true,
      honeypotResult: { isHoneypot: false },
      simulationResult: { buyTax: 0, sellTax: 2, buyGas: 110000, sellGas: 520000 },
    },
    pair: { dexId: "four.meme", liquidity: { usd: 14000 }, fdv: 1200000, txns: { h24: { buys: 20, sells: 15 } } },
  });
  assert.ok(res.findings.some((f) => /Four\.meme/.test(f.title)));
  assert.ok(res.findings.some((f) => /PinkLock V2/.test(f.title)));
  assert.ok(res.findings.some((f) => /High sell gas anomaly/.test(f.title)));
  assert.ok(res.findings.some((f) => /Thin float ratio/.test(f.title)));
  assert.ok(res.findings.some((f) => /anti-whale/.test(f.title)));
});

test("BNB bytecode analyzer detects EIP-1167 minimal clone and identifies lockers", () => {
  const bc = analyzeBytecode("0x363d3d373d3d3d363d73aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa5af43d82803e903d91602b57fd5bf3");
  assert.equal(bc.isMinimalProxy, true);
  assert.equal(bc.minimalProxyTarget, "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
  assert.equal(identifyLocker("0xc765bddb93b0d1c1a88282ba0fa6b2d00e3e0c83"), "UNCX / Unicrypt BSC");
});

test("BNB CLI supports --batch-file, --md, --html, --webhook, and --mcp offline", async () => {
  const dir = mkdtempSync(join(tmpdir(), "bnb-rug-"));
  const file = join(dir, "bsc.txt");
  writeFileSync(file, `# bsc list\n${CAKE}\n${BAD}\n`, "utf8");
  const fakeGather = async (address) => ({
    chain: "bsc",
    chainId: 56,
    address: address.toLowerCase(),
    goplus: {
      token_name: address.toLowerCase() === BAD ? "Trap <img src=x>" : "PancakeSwap",
      token_symbol: address.toLowerCase() === BAD ? "TRAP" : "CAKE",
      is_open_source: "1",
      is_honeypot: address.toLowerCase() === BAD ? "1" : "0",
    },
    honeypot: null,
    pair: { dexId: "pancakeswap", priceUsd: "2.1", liquidity: { usd: 500000 }, fdv: 1000000 },
    onChain: null,
    unavailable: [],
  });
  try {
    let code = 0;
    let htmlOut = "";
    let hookCount = 0;
    const out = [];
    await run(["--batch-file", file, "--md", "--html", "bsc.html", "--webhook", "https://discord.com/api/webhooks/1/2"], {
      gatherData: fakeGather,
      log: (s) => out.push(s),
      setExitCode: (c) => { code = c; },
      writeFile: (_p, content) => { htmlOut = content; },
      webhookSender: async (_u, flagged) => { hookCount = flagged.length; },
    });
    assert.equal(code, 2);
    assert.equal(hookCount, 1);
    assert.ok(out.join("\n").includes("BNB Smart Chain Token Security Audit"));
    assert.ok(htmlOut.includes("&lt;img src=x&gt;"));

    const mcp = createMcpHandler({ serverInfo: { name: "bnb-rug-checker", version: "1.1.0" }, tools: buildMcpTools({ gatherData: fakeGather }) });
    const list = await mcp({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    assert.deepEqual(list.result.tools.map((t) => t.name), ["check_bnb_token", "batch_check_bnb_tokens"]);
    const call = await mcp({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "check_bnb_token", arguments: { address: CAKE } } });
    assert.equal(JSON.parse(call.result.content[0].text).symbol, "CAKE");
    assert.ok(toMarkdown(JSON.parse(call.result.content[0].text)).includes("CAKE"));
    assert.ok(toHtml(JSON.parse(call.result.content[0].text)).includes("<!doctype html>"));
    assert.equal(buildWebhookPayload("https://discord.com/api/webhooks/1/2", [JSON.parse(call.result.content[0].text)]).embeds.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
