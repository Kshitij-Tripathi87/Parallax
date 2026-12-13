#!/usr/bin/env node
import { mkdirSync, writeFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import type { ValidateFunction } from 'ajv';
import { CliError, readBounded } from './files.ts';
import { diffContracts } from './diff.ts';
import { fingerprint, readSnapshot, validationError } from './openapi.ts';
import { gitContext, inventoryRepository } from './repository.ts';
import { buildHostedReport, uploadHostedReport, type HostedConfig } from './hosted-report.ts';

const require = createRequire(import.meta.url);
const { version } = require('../package.json');
const Draft2020 = require('ajv/dist/2020');
const addFormats = require('ajv-formats');
type Config = HostedConfig & {
  project: { repositoryRoot: string };
  contracts: Array<{ id: string; baseline: string; candidate: string; adapterId: string }>;
  policy?: Record<string, unknown>;
  output: { directory: string; format: 'json' | 'markdown' | 'sarif'; redactAbsolutePaths?: boolean };
  analysis: HostedConfig['analysis'] & { includeTests: boolean; exclude?: string[] };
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
  parallax report build [CONFIG] [--output FILE]
  parallax report upload --file FILE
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
    analysis: {
      includeTests: true, allowExternalRefs: false, maxFiles: 20000, maxFileBytes: 2097152,
      includeRoots: ['.'], excludeRoots: [], maxTotalBytes: 67108864,
    },
    output: { directory: '.parallax/reports', format: 'json', redactAbsolutePaths: true },
  };
  try {
    writeFileSync(configName, `${JSON.stringify(config, null, 2)}\n`, { flag: 'wx' });
    process.stdout.write(`Created ${configName}. Set the contract paths and adapter ID before running analyze or report build.\n`);
  } catch {
    throw new CliError('Could not create configuration. Existing files are preserved.', 2);
  }
}


function parseReportBuildArgs(args: string[]): { configPath: string; outputPath?: string } {
  let configPath = configName;
  let configSeen = false;
  let outputPath: string | undefined;
  for (let index = 0; index < args.length; index++) {
    const value = args[index];
    if (value === '--output') {
      if (outputPath || !args[index + 1] || args[index + 1].startsWith('--')) {
        throw new CliError('report build accepts one --output FILE option.', 2);
      }
      outputPath = args[++index];
    } else if (value.startsWith('--')) {
      throw new CliError('Invalid report build option.', 2);
    } else if (!configSeen) {
      configPath = value;
      configSeen = true;
    } else {
      throw new CliError('report build accepts one configuration path.', 2);
    }
  }
  return { configPath, outputPath };
}

function parseReportUploadArgs(args: string[]): string {
  if (args.length !== 2 || args[0] !== '--file' || !args[1] || args[1].startsWith('--')) {
    throw new CliError('Usage: parallax report upload --file FILE', 2);
  }
  return args[1];
}

function writeHostedReport(root: string, config: Config, report: ReturnType<typeof buildHostedReport>, requested?: string): string {
  const fileName = requested ?? resolve(config.output.directory, `${report.reportId.replaceAll(':', '-')}.json`);
  const target = resolve(root, fileName);
  const location = relative(root, target);
  if (!location || location === '..' || location.startsWith(`..${sep}`) || isAbsolute(location)) {
    throw new CliError('Report output must remain inside the configured repository.', 2);
  }
  try {
    mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
    const content = `${JSON.stringify(report, null, 2)}\\n`;
    if (Buffer.byteLength(content) > 512 * 1024) throw new CliError('Hosted report exceeds the 512 KiB API limit.', 3);
    writeFileSync(target, content, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error instanceof CliError) throw error;
    throw new CliError('Could not create the report file. Existing files are preserved.', 2);
  }
  return location.split(sep).join('/');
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
  } else if (command === 'report' && action === 'build') {
    const options = parseReportBuildArgs(args.slice(2));
    const { config, root } = loadConfig(options.configPath);
    if (config.output.format !== 'json' || (config.policy && Object.keys(config.policy).length)) {
      throw new CliError('Hosted contract reports require JSON output and do not evaluate local policy in this build.', 4);
    }
    const report = buildHostedReport(config, root, version);
    const file = writeHostedReport(root, config, report, options.outputPath);
    print({
      status: 'built',
      reportId: report.reportId,
      graphDigest: report.snapshot.digest,
      nodes: report.snapshot.nodes.length,
      edges: report.snapshot.edges.length,
      output: file,
      limitations: report.snapshot.context.scope.limitations,
    });
  } else if (command === 'report' && action === 'upload') {
    const file = parseReportUploadArgs(args.slice(2));
    print(await uploadHostedReport(file));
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
  } else if (['upload', 'verify'].includes(command) || command === 'report') {
    throw new CliError('Command unavailable in this local contract analysis build.', 4);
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
