import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import * as mod from "../index.js";
import { run } from "../bin/bnb-rug-check.js";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const bin = join(root, "bin/bnb-rug-check.js");

test("public exports are defined", () => {
  for (const name of ["CHAIN", "gather", "assess", "check", "isEvmAddress", "toCsv"]) {
    assert.ok(name in mod, `missing export ${name}`);
  }
});

test("CLI --version and --help work offline", () => {
  const ver = execFileSync(process.execPath, [bin, "--version"], { encoding: "utf8" }).trim();
  assert.match(ver, /^\d+\.\d+\.\d+$/);
  const help = execFileSync(process.execPath, [bin, "--help"], { encoding: "utf8" });
  assert.ok(help.includes("bnb-rug-checker"));
});

test("CLI rejects invalid address before network calls", () => {
  assert.throws(() => execFileSync(process.execPath, [bin, "not-an-address"], { stdio: "pipe" }));
});

const address = "0x" + "1".repeat(40);

for (const [flag, invalid] of [
  ["fail-on", ["", "  ", "oops", "-1", "101"]],
  ["concurrency", ["", "  ", "oops", "0", "1.5", "11"]],
]) {
  test(`CLI rejects invalid --${flag} before gathering data`, async () => {
    const gatherData = async () => assert.fail("unexpected data request");
    const options = [
      [`--${flag}`],
      [`--${flag}`, "--json"],
      [`--no-${flag}`],
      ...invalid.map((v) => [`--${flag}=${v}`]),
    ];
    for (const args of options) {
      await assert.rejects(run([address, ...args], { gatherData }), new RegExp(`--${flag}`), args.join(" "));
    }
  });
}

test("CLI accepts inclusive numeric limits and fractional thresholds", async () => {
  for (const [limit, threshold] of [["1", "0"], ["10", "100"], ["3", "12.5"]]) {
    const records = await run([address, "--json", "--concurrency", limit, `--fail-on=${threshold}`], {
      gatherData: async () => ({ address, unavailable: [] }),
      log: () => {},
      setExitCode: () => {},
    });
    assert.equal(records.length, 1);
  }
});
