#!/usr/bin/env node
'use strict';

/*
 * env-probe volunteer kit — collect.js
 * ------------------------------------
 * Runs the benign research probe through its three lifecycle phases
 * (install / import / execute) inside a throwaway temp project, and
 * gathers the resulting JSON traces into ./trace/.
 *
 * It does NOT send anything anywhere. Everything is written to local
 * files you can open and read before deciding to share them.
 *
 * Usage:   npm run collect        (or: node collect.js)
 *          RUNS=5 npm run collect  to do more repetitions
 */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = __dirname;
const TARBALL = path.join(ROOT, 'npm-probing-package-0.2.0.tgz');
const TRACE_ROOT = path.join(ROOT, 'trace');
const RUNS = Math.max(1, parseInt(process.env.RUNS || '3', 10));
const NODE = process.execPath;

function die(msg) {
  console.error(`\n[error] ${msg}\n`);
  process.exit(1);
}

function runNode(args, cwd, env) {
  const res = spawnSync(NODE, args, { cwd, env, stdio: 'inherit' });
  if (res.error) die(`failed to run node: ${res.error.message}`);
  return res.status;
}

function runNpmInstall(cwd, env) {
  // npm is a shell script (.cmd on Windows); recent Node requires shell:true
  // to spawn a .cmd, so on Windows we go through the shell with the tarball
  // path quoted. Elsewhere we spawn npm directly with an args array.
  if (process.platform === 'win32') {
    const res = spawnSync(`npm install "${TARBALL}" --no-save`, {
      cwd, env, stdio: 'inherit', shell: true,
    });
    if (res.error) die(`failed to run npm: ${res.error.message}`);
    return res.status;
  }
  const res = spawnSync('npm', ['install', TARBALL, '--no-save'], {
    cwd, env, stdio: 'inherit',
  });
  if (res.error) die(`failed to run npm (is Node/npm installed and on PATH?): ${res.error.message}`);
  return res.status;
}

if (!fs.existsSync(TARBALL)) {
  die(`cannot find ${path.basename(TARBALL)} next to collect.js — did you download the whole folder?`);
}

// Fresh trace directory each time.
fs.rmSync(TRACE_ROOT, { recursive: true, force: true });
fs.mkdirSync(TRACE_ROOT, { recursive: true });

console.log(`\n=== env-probe volunteer kit ===`);
console.log(`Node ${process.version} on ${process.platform}/${process.arch}`);
console.log(`Running the probe ${RUNS} time(s). Nothing leaves your machine.\n`);

for (let i = 1; i <= RUNS; i++) {
  const outDir = path.join(TRACE_ROOT, `run-${i}`);
  fs.mkdirSync(outDir, { recursive: true });

  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'env-probe-'));
  fs.writeFileSync(
    path.join(work, 'package.json'),
    JSON.stringify({ name: 'env-probe-host', version: '1.0.0', private: true }, null, 2),
  );

  // Config passed to npm via environment so it behaves the same everywhere:
  // run the install (postinstall) script in the foreground, and skip audit/
  // fund/update chatter. The probe writes its JSON into our per-run folder.
  const childEnv = {
    ...process.env,
    NPM_PROBE_OUTPUT_DIR: outDir,
    npm_config_foreground_scripts: 'true',
    npm_config_ignore_scripts: 'false',
    npm_config_audit: 'false',
    npm_config_fund: 'false',
    npm_config_update_notifier: 'false',
  };

  console.log(`--- run ${i}/${RUNS} ---`);
  console.log(`[1/3] install phase  (npm install)`);
  runNpmInstall(work, childEnv);

  console.log(`[2/3] import phase   (import side-effect)`);
  runNode(['--input-type=module', '-e', "await import('npm-probing-package')"], work, childEnv);

  console.log(`[3/3] execute phase  (bin entry point)`);
  const bin = path.join(work, 'node_modules', 'npm-probing-package', 'bin', 'probe.js');
  if (fs.existsSync(bin)) {
    runNode([bin], work, childEnv);
  } else {
    console.warn('      (skipped: package did not install as expected)');
  }

  fs.rmSync(work, { recursive: true, force: true });

  const files = fs.readdirSync(outDir).filter((f) => f.endsWith('.json'));
  console.log(`      captured ${files.length} trace file(s) in trace/run-${i}/\n`);
}

// --- Summary + a peek at what was collected ---
let sample = null;
try {
  const firstRun = path.join(TRACE_ROOT, 'run-1');
  const f = fs.readdirSync(firstRun).find((x) => x.endsWith('.json'));
  if (f) sample = JSON.parse(fs.readFileSync(path.join(firstRun, f), 'utf8'));
} catch { /* ignore */ }

console.log('=== done ===');
if (sample) {
  const props = sample.properties ? Object.keys(sample.properties).length : '?';
  const osFam = sample.properties?.['Operating system family']?.value ?? '(see JSON)';
  console.log(`Each trace records ~${props} presence/length/pattern facts about this environment.`);
  console.log(`OS family seen: ${osFam} | schemaVersion ${sample.schemaVersion ?? '?'}`);
}
console.log(`\nYour traces are in:\n  ${TRACE_ROOT}`);
console.log(`\nPlease OPEN a file in there and look it over — it is plain JSON.`);

// Try to produce a single file to send back. tar is present on macOS,
// Linux, and Windows 10+. If it is not, just send the trace/ folder zipped.
const archive = path.join(ROOT, 'env-probe-trace.tgz');
const tarRes = spawnSync('tar', ['-czf', archive, '-C', ROOT, 'trace'], { stdio: 'ignore' });
if (tarRes.status === 0 && fs.existsSync(archive)) {
  console.log(`\nA single file to send back was created:\n  ${archive}`);
  console.log(`Email that one file to Gayathri. Thank you!`);
} else {
  console.log(`\nTo send back: compress the "trace" folder (right-click -> Compress / Send to -> Zip)`);
  console.log(`and email the resulting zip to Gayathri. Thank you!`);
}
