import { DEAD_ADDRS, getJson, identifyLocker, inspectEvmOnChain, isEvmAddress } from "./core.js";

export const CHAIN = {
  key: "bsc",
  id: 56,
  name: "BNB Smart Chain",
  dexChainId: "bsc",
  defaultRpc: "https://bsc-dataseed.binance.org",
  fallbackRpcs: [
    "https://bsc-dataseed.binance.org",
    "https://bsc-rpc.publicnode.com",
    "https://bsc.drpc.org",
  ],
  rpcEnvVar: "BSC_RPC_URL",
};

/** Fetch GoPlus Security, Honeypot.is simulation, DexScreener pairs, and multi-RPC BSC on-chain data. */
export async function gather(address, { rpcUrl } = {}) {
  if (!isEvmAddress(address)) throw new Error(`"${address}" is not a valid EVM contract address (expected 0x + 40 hex chars).`);
  const lower = address.toLowerCase();
  const explicitRpc = rpcUrl || process.env.BSC_RPC_URL;
  const rpcs = explicitRpc ? [explicitRpc] : CHAIN.fallbackRpcs;

  const tasks = [
    getJson(`https://api.gopluslabs.io/api/v1/token_security/${CHAIN.id}?contract_addresses=${lower}`, { retries: 2 }),
    getJson(`https://api.honeypot.is/v2/IsHoneypot?address=${lower}&chainID=${CHAIN.id}`, { retries: 2 }),
    getJson(`https://api.dexscreener.com/tokens/v1/${CHAIN.dexChainId}/${lower}`, { retries: 2 }),
    inspectEvmOnChain(rpcs, lower),
  ];

  const [gpRes, hpRes, dsRes, rpcRes] = await Promise.allSettled(tasks);

  const gpRoot = gpRes.status === "fulfilled" && gpRes.value?.result ? Object.values(gpRes.value.result)[0] || null : null;
  const honeypot = hpRes.status === "fulfilled" ? hpRes.value : null;
  const pairList = dsRes.status === "fulfilled" && Array.isArray(dsRes.value) ? dsRes.value : [];
  const pair = pairList.sort((a, b) => (Number(b.liquidity?.usd) || 0) - (Number(a.liquidity?.usd) || 0))[0] || null;
  const onChain = rpcRes.status === "fulfilled" ? rpcRes.value : null;

  if (onChain && !onChain.isContract && !gpRoot && !pair) {
    throw new Error(`${address} has no deployed contract bytecode on ${CHAIN.name}. Paste a BEP-20 contract address, not an EOA wallet.`);
  }

  return {
    chain: CHAIN.key,
    chainId: CHAIN.id,
    address: lower,
    goplus: gpRoot,
    honeypot,
    pair,
    onChain,
    unavailable: [
      gpRes.status !== "fulfilled" && "GoPlus",
      hpRes.status !== "fulfilled" && "Honeypot.is",
      dsRes.status !== "fulfilled" && "DexScreener",
      rpcRes.status !== "fulfilled" && "BNB Smart Chain RPC",
    ].filter(Boolean),
  };
}

/**
 * Pure risk-scoring function (0-100) for BNB Smart Chain (BEP-20) & Four.meme tokens.
 * Deterministic and fully unit-testable offline.
 */
export function assess({ goplus, honeypot, pair, onChain, now = Date.now() }) {
  const findings = [];
  const add = (level, points, title, detail) => findings.push({ level, points, title, detail });

  // 1. Honeypot & sellability
  const simHp = honeypot?.honeypotResult?.isHoneypot === true;
  const gpHp = goplus?.is_honeypot === "1";
  if (simHp || gpHp) {
    add("danger", 100, "Honeypot detected", honeypot?.honeypotResult?.honeypotReason || "Simulated sell failed or contract blocks selling.");
  } else if (honeypot?.simulationSuccess === false) {
    add("danger", 45, "Trade simulation failed", "Honeypot.is could not simulate a round-trip buy and sell on BSC.");
  } else if (goplus?.cannot_sell_all === "1") {
    add("danger", 45, "Cannot sell full balance", "Contract restricts selling 100% of tokens in one transaction.");
  } else if (honeypot?.simulationSuccess || goplus) {
    add("ok", 0, "Not flagged as a honeypot", "Round-trip sell simulation and static honeypot checks passed.");
  }

  if (goplus?.honeypot_with_same_creator === "1") {
    add("danger", 35, "Creator previously deployed a honeypot", "GoPlus links this BSC deployer wallet to earlier honeypot tokens.");
  }

  const buyGas = Number(honeypot?.simulationResult?.buyGas);
  const sellGas = Number(honeypot?.simulationResult?.sellGas);
  if (Number.isFinite(buyGas) && buyGas > 0 && Number.isFinite(sellGas) && sellGas > buyGas * 2.5 && sellGas > 350000) {
    add("warn", 15, `High sell gas anomaly (${Math.round(sellGas).toLocaleString()} gas)`, `Sell uses ${(sellGas / buyGas).toFixed(1)}× more gas than buy — common BEP-20 anti-sell trap.`);
  }

  // 2. Buy / Sell taxes & BEP-20 anti-whale / reflection traps
  const buyTax = honeypot?.simulationResult?.buyTax != null
    ? Number(honeypot.simulationResult.buyTax)
    : (goplus?.buy_tax != null && goplus.buy_tax !== "" ? Number(goplus.buy_tax) * 100 : null);
  const sellTax = honeypot?.simulationResult?.sellTax != null
    ? Number(honeypot.simulationResult.sellTax)
    : (goplus?.sell_tax != null && goplus.sell_tax !== "" ? Number(goplus.sell_tax) * 100 : null);

  if (sellTax !== null && Number.isFinite(sellTax)) {
    if (sellTax >= 25) add("danger", 45, `Extreme sell tax (${sellTax.toFixed(1)}%)`, "Selling loses a quarter or more of proceeds to contract taxes.");
    else if (sellTax >= 10) add("danger", 25, `High sell tax (${sellTax.toFixed(1)}%)`, "Heavy exit tax hurts liquidity and traps buyers.");
    else if (sellTax > 3) add("warn", 10, `Moderate sell tax (${sellTax.toFixed(1)}%)`, "Non-trivial fee charged on sells.");
    else add("ok", 0, `Low sell tax (${sellTax.toFixed(1)}%)`, "Exit tax is within normal range.");
  }
  if (buyTax !== null && Number.isFinite(buyTax) && buyTax >= 10) {
    add(buyTax >= 25 ? "danger" : "warn", buyTax >= 25 ? 25 : 10, `High buy tax (${buyTax.toFixed(1)}%)`, "Large cut taken immediately on entry.");
  }
  if (goplus?.slippage_modifiable === "1" || goplus?.personal_slippage_modifiable === "1") {
    add("danger", 25, "Tax rate can be changed by owner", "Owner can raise buy or sell taxes after launch (soft-rug vector).");
  }
  if (goplus?.anti_whale_modifiable === "1") {
    add("warn", 12, "Modifiable anti-whale / max-tx limit", "Owner can lower max sell limits to effectively freeze exits.");
  }
  if (goplus?.external_call === "1") {
    add("warn", 10, "External contract call on transfer", "Token invokes external contracts during transfer execution.");
  }

  // 3. Contract privileges: source, proxy (EIP-1967/Beacon/UUPS/EIP-1167), mint, owner, blacklist, pause
  const openSource = goplus?.is_open_source === "1" || honeypot?.contractCode?.openSource === true;
  if (goplus?.is_open_source === "0" || honeypot?.contractCode?.openSource === false) {
    add("danger", 30, "Contract source code is not verified", "Unverified BSC bytecode hides mint, tax, or freeze backdoors.");
  } else if (openSource) {
    add("ok", 0, "Verified open-source contract", "Source code is verified on BscScan.");
  }

  const isProxy = goplus?.is_proxy === "1" || honeypot?.contractCode?.isProxy === true
    || Boolean(onChain?.proxyImplementation) || Boolean(onChain?.proxyBeacon) || Boolean(onChain?.bytecode?.isMinimalProxy);
  if (isProxy) {
    const label = onChain?.proxyType ? `Upgradeable proxy (${onChain.proxyType})` : "Upgradeable proxy contract";
    add("danger", 25, label, onChain?.proxyImplementation
      ? `Delegates execution to ${onChain.proxyImplementation}; logic can be swapped.`
      : "Implementation logic can be replaced by the proxy admin.");
  }

  if (goplus?.is_mintable === "1") add("danger", 30, "Mint function active", "Owner or minter can inflate supply and dump on PancakeSwap.");
  else if (goplus?.is_mintable === "0") add("ok", 0, "Not mintable", "No mint capability detected.");

  if (goplus?.owner_change_balance === "1") add("danger", 40, "Owner can modify wallet balances", "Privileged address can arbitrarily drain holder balances.");
  if (goplus?.can_take_back_ownership === "1") add("danger", 30, "Owner can reclaim ownership", "Contract contains a backdoor to restore privileges after renouncing.");
  if (goplus?.hidden_owner === "1") add("danger", 25, "Hidden owner detected", "Privileged control exists outside standard Ownable / BEP-20 getOwner().");
  if (goplus?.selfdestruct === "1" || onChain?.bytecode?.hasSelfDestruct) add("danger", 35, "Contract contains SELFDESTRUCT", "Deployer may be able to destroy the token contract.");

  const ownerAddr = (goplus?.owner_address || onChain?.owner || "").toLowerCase();
  const ownerSafelyRenounced = Boolean(ownerAddr && DEAD_ADDRS.has(ownerAddr) && goplus?.can_take_back_ownership !== "1" && goplus?.hidden_owner !== "1");

  if (goplus?.is_blacklisted === "1") {
    if (ownerSafelyRenounced) add("ok", 0, "Blacklist code unreachable (ownership renounced)", "Contract has blacklist code, but owner is burned and cannot reclaim ownership.");
    else add("warn", 15, "Blacklist function present", "Owner can block specific wallets from selling.");
  }
  if (goplus?.transfer_pausable === "1" || onChain?.paused === true) {
    if (onChain?.paused) add("danger", 35, "Transfers are currently paused", "Owner froze all trading on the token.");
    else if (ownerSafelyRenounced) add("ok", 0, "Pause code unreachable (ownership renounced)", "Contract has pause code, but owner is burned.");
    else add("warn", 15, "Transfers can be paused", "Owner can freeze all trading on the token.");
  }
  if (goplus?.trading_cooldown === "1") add("warn", 10, "Trading cooldown enabled", "Contract enforces delays between trades.");

  if (ownerAddr) {
    if (DEAD_ADDRS.has(ownerAddr)) add("ok", 0, "Ownership renounced", "Contract owner is the zero/burn address.");
    else if (goplus?.hidden_owner !== "1") add("warn", 8, "Active contract owner", `Owner ${ownerAddr.slice(0, 10)}…${ownerAddr.slice(-4)} still controls privileged functions.`);
  }

  // 4. Holders & BSC LP lockers (PinkLock, UNCX, Mudra, TeamFinance, Burn)
  if (Array.isArray(goplus?.holders) && goplus.holders.length) {
    const nonContract = goplus.holders.filter((h) => h.is_contract !== 1 && !DEAD_ADDRS.has((h.address || "").toLowerCase()));
    const top10Pct = nonContract.slice(0, 10).reduce((sum, h) => sum + (Number(h.percent) || 0) * 100, 0);
    const top1Pct = (Number(nonContract[0]?.percent) || 0) * 100;
    if (top10Pct > 50) add("danger", 25, `Top 10 wallets hold ${top10Pct.toFixed(1)}%`, "Concentrated supply allows a small group to dump the pool.");
    else if (top10Pct > 30) add("warn", 12, `Top 10 wallets hold ${top10Pct.toFixed(1)}%`, "Moderately concentrated holder distribution.");
    else add("ok", 0, `Top 10 wallets hold ${top10Pct.toFixed(1)}%`, "Non-contract holder distribution looks spread out.");

    if (top1Pct > 15) add("danger", 15, `Largest wallet holds ${top1Pct.toFixed(1)}%`, "Single non-contract wallet can crash price on exit.");
  }

  const creatorPct = goplus?.creator_percent != null ? Number(goplus.creator_percent) * 100 : null;
  if (creatorPct !== null && Number.isFinite(creatorPct)) {
    if (creatorPct >= 10) add("danger", 20, `Creator holds ${creatorPct.toFixed(1)}%`, "Deployer wallet still controls a large share of supply.");
    else if (creatorPct >= 3) add("warn", 8, `Creator holds ${creatorPct.toFixed(1)}%`, "Deployer retains a noticeable allocation.");
    else add("ok", 0, `Creator holds ${creatorPct.toFixed(1)}%`, "Deployer wallet holds little or no remaining supply.");
  }

  if (Array.isArray(goplus?.lp_holders) && goplus.lp_holders.length) {
    const lockers = new Set();
    let lockedPct = 0;
    for (const lp of goplus.lp_holders) {
      const locker = identifyLocker(lp.address, lp.tag);
      if (lp.is_locked === 1 || locker) {
        lockedPct += (Number(lp.percent) || 0) * 100;
        if (locker) lockers.add(locker);
      }
    }
    const via = lockers.size ? ` via ${[...lockers].join(", ")}` : "";
    if (lockedPct >= 80) add("ok", 0, `LP locked or burned (${lockedPct.toFixed(0)}%)${via}`, "Majority of PancakeSwap liquidity cannot be pulled.");
    else if (lockedPct >= 40) add("warn", 10, `Partial LP lock (${lockedPct.toFixed(0)}%)${via}`, "Unlocked LP share could still be withdrawn.");
    else add("danger", 20, `LP mostly unlocked (${lockedPct.toFixed(0)}% locked)`, "Liquidity provider can pull the pool at any time.");
  }

  // 5. Four.meme, PancakeSwap liquidity, FDV/liquidity thin-float, and zero-sell trap
  if (pair) {
    const dexId = String(pair.dexId || "");
    const liq = Number(pair.liquidity?.usd) || 0;
    const fdv = Number(pair.fdv ?? pair.marketCap) || 0;
    if (/four\.?meme/i.test(dexId)) add("warn", 8, "Still on Four.meme bonding curve", "Early BSC launchpad token — monitor graduation to PancakeSwap.");
    else if (/pancake/i.test(dexId)) add("ok", 0, `Active PancakeSwap pool (${dexId})`, "Trading on PancakeSwap DEX.");

    if (liq < 5000) add("danger", 20, `Liquidity is only $${Math.round(liq).toLocaleString()}`, "Very thin liquidity: severe slippage and high rug risk.");
    else if (liq < 25000) add("warn", 10, `Liquidity is $${Math.round(liq).toLocaleString()}`, "Thin pool liquidity — watch exit slippage.");
    else add("ok", 0, `Liquidity is $${Math.round(liq).toLocaleString()}`, `Deepest pool on ${dexId || CHAIN.name}.`);

    if (liq > 0 && liq < 100000 && fdv / liq >= 50) {
      add("warn", 10, `Thin float ratio (${Math.round(fdv / liq)}× FDV/liquidity)`, "Market cap far exceeds pool depth — small sells will crash price.");
    }
    if (pair.pairCreatedAt && now - pair.pairCreatedAt < 3600_000) {
      add("warn", 5, "Pool is under an hour old", "Brand-new pools carry elevated rug and volatility risk.");
    }
    const buys = Number(pair.txns?.h24?.buys) || 0;
    const sells = Number(pair.txns?.h24?.sells) || 0;
    if (buys >= 40 && sells === 0) add("danger", 40, "Nobody has sold in 24h", `${buys} buys and 0 sells — strong honeypot indicator.`);
  } else {
    add("warn", 15, "No active DEX pool found", `DexScreener reports no liquid trading pair on ${CHAIN.name}.`);
  }

  const score = Math.min(100, findings.reduce((s, f) => s + f.points, 0));
  const verdict = score >= 60 ? "HIGH RISK" : score >= 25 ? "CAUTION" : "LOW RISK";
  const order = { danger: 0, warn: 1, ok: 2 };
  findings.sort((a, b) => order[a.level] - order[b.level] || b.points - a.points);

  return {
    score,
    verdict,
    taxes: {
      buyPct: buyTax !== null && Number.isFinite(buyTax) ? Number(buyTax.toFixed(2)) : null,
      sellPct: sellTax !== null && Number.isFinite(sellTax) ? Number(sellTax.toFixed(2)) : null,
    },
    findings,
  };
}
