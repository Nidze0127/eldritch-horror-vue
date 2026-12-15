// Run an existing command without a shell. Preserve failures and keep only a bounded diagnostic tail.
import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { stripVTControlCharacters } from "node:util";

const [command, ...args] = process.argv.slice(2);
if (!command)
  throw new Error("Usage: node scripts/check-summary.mjs <program> [args...]");
const started = performance.now();
const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
const tail = [];
const summary = [];
const errors = [];
for (const stream of [child.stdout, child.stderr]) {
  const lines = createInterface({ input: stream });
  lines.on("line", (raw) => {
    const line = stripVTControlCharacters(raw).trimEnd();
    if (!line) return;
    tail.push(line);
    if (tail.length > 60) tail.shift();
    if (
      /\b(?:Tests\s+\d|Test Files\s+\d|Duration\s+\d|\d+ (?:passing|failing|pending|passed$|failed$)|Tasks:\s+\d|Time:\s+\d)/.test(
        line,
      )
    ) {
      if (summary.length < 50) summary.push(line);
    }
    if (
      /\b(?:FAIL|ERROR|Error|TS\d{4}|AssertionError)\b/.test(line) &&
      errors.length < 25
    )
      errors.push(line);
  });
}
child.on("error", (error) => errors.push(error.message));
child.on("close", (code, signal) => {
  const status = code === 0 ? "PASS" : "FAIL";
  const duration = ((performance.now() - started) / 1000).toFixed(2);
  const output = [
    status + " " + command + " (" + duration + "s)",
    ...summary,
  ].join("\n");
  console.log(output);
  if (code !== 0)
    console.error([...new Set([...errors, ...tail])].join("\n"), signal ?? "");
  process.exitCode = code ?? 1;
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      "\n    " + output.replaceAll("\n", "\n    ") + "\n",
    );
});
