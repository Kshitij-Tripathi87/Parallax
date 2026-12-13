#!/usr/bin/env node
import { mkdirSync, writeFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import type { ValidateFunction } from 'ajv';
import { CliError, readBounded } from './files.ts';
import { diffContracts } from './diff.ts';
import { fingerprint, readSnapshot, validationError } from './openapi.ts';
import { gitContext, inventoryRepository } from './repository.ts';
import { buildCustomerReport, uploadCustomerReport } from './report.ts';

const require = createRequire(import.meta.url);
const { version } = require('../package.json');
const Draft2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
type Config = {
  project: { repositoryRoot: string };
  contracts: Array<{ id: string; baseline: string; candidate: string; adapterId: string }>;
  policy?: Record<string, unknown>;
  output: { format: 'json' | 'markdown' | 'sarif' };
  analysis: { maxFiles: number; maxFileBytes: number; includeTests: boolean; exclude?: string[] };
};
const validateConfig: ValidateFunction<Config> = addFormats(new Draft2020()).compile(
  require('../../parallax-web-redesign/contracts/parallax.config.schema.json'),
);
const configName = 'parallax.config.json';

const help = `Parallax local contract analysis
  parallax --version
  parallax doctor
  parallax init
  parallax config validate [CONFIG]
  parallax contract validate FILE
  parallax contract diff BASELINE CANDIDATE
  parallax scan --repo DIRECTORY [--config CONFIG]
  parallax analyze [CONFIG]
`;

function print(data: unknown): void {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}

function compareFiles(baselinePath: string, candidatePath: string, root?: string, sourceId?: string) {
  const baseline = readSnapshot(baselinePath, root);
  const candidate = readSnapshot(candidatePath, root);
  return {
    ...diffContracts(baseline.document, candidate.document, sourceId),
    baselineRawHash: baseline.rawHash,
    candidateRawHash: candidate.rawHash,
  };
}

function loadConfig(path: string): { config: Config; root: string } {
  let input: unknown;
  try {
    input = JSON.parse(readBounded(path, 128 * 1024));
  } catch {
    throw new CliError('Could not read configuration as bounded UTF-8 JSON.', 2);
  }
  if (!validateConfig(input)) throw new CliError(validationError(validateConfig.errors), 2);
  if (input.contracts.length === 0 || input.contracts.length > 20) {
    throw new CliError('Configure between one and 20 contract pairs.', 2);
  }
  if (new Set(input.contracts.map(pair => pair.id)).size !== input.contracts.length) {
    throw new CliError('Contract IDs must be unique.', 2);
  }
  try {
    const root = realpathSync(resolve(dirname(realpathSync(path)), input.project.repositoryRoot));
    if (!statSync(root).isDirectory()) throw new Error();
    return { config: input, root };
  } catch {
    throw new CliError('The configured repository root must be an existing directory.', 2);
  }
}

function init(): void {
  const config = {
    schemaVersion: 1,
    project: { name: 'my-project', repositoryRoot: '.' },
    contracts: [{
      id: 'provider-api', provider: 'example',
      baseline: 'baseline.openapi.json', candidate: 'candidate.openapi.json',
      adapterId: 'unconfigured',
    }],
    analysis: { includeTests: true, allowExternalRefs: false, maxFiles: 20000, maxFileBytes: 2097152 },
    output: { directory: '.parallax/reports', format: 'json', redactAbsolutePaths: true },
  };
  try {
    writeFileSync(configName, `${JSON.stringify(config, null, 2)}\n`, { flag: 'wx' });
    process.stdout.write(`Created ${configName}. Set the two local contract paths before running analyze.\n`);
  } catch {
    throw new CliError('Could not create configuration. Existing files are preserved.', 2);
  }
}

async function main(args: string[]): Promise<void> {
  const [command, action, first, second] = args;
  if (!command || (command === '--help' && args.length === 1)) {
    process.stdout.write(help);
  } else if (command === '--version' && args.length === 1) {
    process.stdout.write(`${version}\n`);
  } else if (command === 'doctor' && args.length === 1) {
    const git = gitContext(process.cwd());
    print({ cli: version, runtime: process.version, mode: 'offline', gitWorkingTree: git !== null, observedHead: git?.head ?? null, sourceAnalysis: 'inventory_only' });
  } else if (command === 'init' && args.length === 1) {
    init();
  } else if (command === 'config' && action === 'validate' && args.length <= 3) {
    const { config } = loadConfig(first ?? configName);
    print({ valid: true, schemaVersion: 1, contractPairs: config.contracts.length });
  } else if (command === 'contract' && action === 'validate' && first && args.length === 3) {
    const contract = readSnapshot(first);
    print({
      valid: true, openapi: contract.document.openapi, canonicalizerVersion: 1,
      rawHash: contract.rawHash, canonicalHash: fingerprint(contract.document),
    });
  } else if (command === 'contract' && action === 'diff' && first && second && args.length === 4) {
    print(compareFiles(first, second));
  } else if (command === 'scan' && action === '--repo' && first &&
    (args.length === 3 || (args.length === 5 && second === '--config'))) {
    const limits = args[4] ? loadConfig(args[4]).config.analysis
      : { maxFiles: 20_000, maxFileBytes: 2 * 1024 * 1024, includeTests: true };
    print(inventoryRepository(first, limits));
  } else if (command === 'analyze' && args.length <= 2) {
    const { config, root } = loadConfig(action ?? configName);
    if ((config.policy && Object.keys(config.policy).length) || config.output.format !== 'json') {
      throw new CliError('Policy evaluation and non-JSON output are unavailable in this build.', 4);
    }
    print({
      schemaVersion: 1,
      analysisKind: 'local_contract_comparison',
      contractPairs: config.contracts.map(pair => ({
        id: pair.id,
        comparison: compareFiles(pair.baseline, pair.candidate, root, pair.id),
      })),
    });
  } else if (command === 'report' && action === 'build') {
    let configPath = configName;
    let outputPath: string | undefined;
    let configSeen = false;
    for (let index = 2; index < args.length; index++) {
      const value = args[index];
      if (value === '--output' && args[index + 1]) {
        if (outputPath) throw new CliError('Specify --output only once.', 2);
        outputPath = args[++index];
      } else if (value.startsWith('--') || configSeen) {
        throw new CliError('Invalid report build arguments.', 2);
      } else {
        configPath = value;
        configSeen = true;
      }
    }
    const { config, root } = loadConfig(configPath);
    if ((config.policy && Object.keys(config.policy).length) || config.output.format !== 'json') {
      throw new CliError('Hosted report build currently requires no policy block and JSON output.', 4);
    }
    const artifact = buildCustomerReport(config, root);
    const target = resolve(root, outputPath ?? `.parallax/reports/${artifact.reportId}.json`);
    const location = relative(root, target);
    if (!location || location === '..' || location.startsWith(`..${sep}`) || location.startsWith(sep)) {
      throw new CliError('Report output must remain inside the configured repository.', 2);
    }
    try {
      mkdirSync(dirname(target), { recursive: true });
      const directory = realpathSync(dirname(target));
      const directoryRelative = relative(root, directory);
      if (directoryRelative === '..' || directoryRelative.startsWith(`..${sep}`) || directoryRelative.startsWith(sep)) {
        throw new Error('Output directory escaped the repository.');
      }
      writeFileSync(target, `${JSON.stringify(artifact, null, 2)}\\n`, { flag: 'wx', mode: 0o600 });
    } catch {
      throw new CliError('Could not create the report artifact without overwriting an existing file.', 2);
    }
    print({
      created: true,
      reportId: artifact.reportId,
      file: location.split(sep).join('/'),
      graphDigest: artifact.snapshot.digest,
      changes: artifact.contractPair.changeCount,
      sourceImpact: 'not_analyzed',
      testCoverage: 'not_analyzed',
      limitations: artifact.limitations,
    });
  } else if (command === 'report' && action === 'upload' && first === '--file' && second && args.length === 4) {
    print(await uploadCustomerReport(second));
  } else if (['report', 'upload', 'verify'].includes(command)) {
    throw new CliError('Invalid or unavailable report command. Run parallax --help for supported usage.', 4);
  } else {
    throw new CliError('Invalid arguments. Run parallax --help for usage.', 2);
  }
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`Parallax: ${error instanceof CliError ? error.message : 'Unexpected internal error.'}\n`);
  process.exitCode = error instanceof CliError ? error.exitCode : 70;
}
