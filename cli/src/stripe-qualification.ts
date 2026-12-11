// Reproducible, static qualification for the selected public sample and exact SDK pin.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { parse } from 'yaml';
import { readBounded } from './files.ts';
import { inspectSdkCall } from './sdk-call.ts';

const sampleCommit = 'bdd0813206e47e6b218d42f15a7976c8a0d3c3eb';
const sdkVersion = '14.25.0';
const entry = 'utils/stripe/server.ts';
const config = 'utils/stripe/config.ts';
const routes = [
  { declaration: 'types/Checkout/SessionsResource.d.ts', implementation: 'cjs/resources/Checkout/Sessions.js', endpoint: '/v1/checkout/sessions' },
  { declaration: 'types/BillingPortal/SessionsResource.d.ts', implementation: 'cjs/resources/BillingPortal/Sessions.js', endpoint: '/v1/billing_portal/sessions' },
] as const;
const contracts = [
  { commit: '65c242ffebe06c85775347d407782cdcd95a63da', version: '2023-10-16',
    sha: '7ff0083e2376e24ddecbd71eaf35184f317465a04d8d7a2cb3282268003940a6' },
  { commit: '5a4948f39925a22468ad4d4b617d5247f39bad30', version: '2024-04-10',
    sha: '7260cb83cfa538da791b76e629424438dcfc5793799e9953029ff53a9f748c35' },
] as const;

const normalized = (value: string) => value.split(sep).join('/');
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

function comparePublicContracts(paths: [string, string]) {
  const snapshots = contracts.map((pin, index) => {
    const raw = readBounded(paths[index], 8 * 1024 * 1024);
    if (sha256(raw) !== pin.sha) throw new Error('Pinned contract digest did not match');
    const input = JSON.parse(raw);
    if (input.info?.version !== pin.version) throw new Error('Pinned contract version did not match');
    const operations = routes.map(route => {
      const operation = input.paths?.[route.endpoint]?.post;
      const request = operation?.requestBody?.content?.['application/x-www-form-urlencoded']?.schema;
      if (typeof operation?.operationId !== 'string' || !request?.properties) {
        throw new Error('Pinned contract is missing a qualified operation shape');
      }
      return { operationId: operation.operationId as string, properties: Object.keys(request.properties).sort() };
    });
    return { ...pin, operations };
  });
  return {
    snapshots: snapshots.map(({ operations: _operations, ...identity }) => identity),
    operationEvidence: routes.map((route, index) => {
      const baseline = snapshots[0].operations[index];
      const candidate = snapshots[1].operations[index];
      return {
        operation: `POST ${route.endpoint}`,
        pointer: `/paths/${route.endpoint.replaceAll('/', '~1')}/post`,
        baselineOperationId: baseline.operationId,
        candidateOperationId: candidate.operationId,
        addedTopLevelRequestProperties: candidate.properties.filter(property => !baseline.properties.includes(property)),
        removedTopLevelRequestProperties: baseline.properties.filter(property => !candidate.properties.includes(property)),
      };
    }),
  };
}

function qualify(checkoutPath: string, sdkInstallPath: string, contractPaths?: [string, string]) {
  const checkout = realpathSync(checkoutPath);
  const install = realpathSync(sdkInstallPath);
  const stripe = realpathSync(resolve(install, 'node_modules/stripe'));
  if (relative(install, stripe) !== ['node_modules', 'stripe'].join(sep)) throw new Error('Unexpected SDK package location');
  const sdkRead = (path: string) => readBounded(path, 2 * 1024 * 1024, stripe);

  const gitEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/iu.test(key)));
  function fromCommit(path: string): string {
    // Only the pinned public sample's named blobs are read. Trust applies to this invocation only.
    return execFileSync('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-c',
      `safe.directory=${normalized(checkout)}`, '-C', checkout, 'cat-file', 'blob', `${sampleCommit}:${path}`],
    { encoding: 'utf8', timeout: 5_000, maxBuffer: 1024 * 1024, windowsHide: true, env: gitEnv, stdio: ['ignore', 'pipe', 'ignore'] });
  }
  const lockfile = fromCommit('pnpm-lock.yaml');
  const sampleLock = parse(lockfile, { maxAliasCount: 0 });
  const packageLock = JSON.parse(readBounded('package-lock.json', 1024 * 1024, install));
  const manifest = JSON.parse(sdkRead('package.json'));
  const locked = sampleLock?.packages?.[`/stripe@${sdkVersion}`]?.resolution?.integrity;
  if (manifest.name !== 'stripe' || manifest.version !== sdkVersion ||
    typeof locked !== 'string' || !locked.startsWith('sha512-') ||
    packageLock?.packages?.['node_modules/stripe']?.version !== sdkVersion ||
    packageLock?.packages?.['node_modules/stripe']?.integrity !== locked) throw new Error('SDK provenance mismatch');

  const files = new Map([
    [normalized(resolve(checkout, entry)), fromCommit(entry)],
    [normalized(resolve(checkout, config)), fromCommit(config)],
    [normalized(resolve(checkout, 'negative.ts')),
      'const stripe = { checkout: { sessions: { create: () => 0 } } }; stripe.checkout.sessions.create();'],
  ]);
  let declarationBytes = 0;
  const declarations = new Map<string, string>();
  function getDeclaration(name: string): string | undefined {
    if (declarations.has(name)) return declarations.get(name);
    const path = relative(stripe, name);
    if (isAbsolute(path) || path.startsWith('..') || !normalized(path).startsWith('types/') || !path.endsWith('.d.ts')) return undefined;
    let text: string;
    try {
      text = sdkRead(path);
    } catch {
      return undefined;
    }
    declarationBytes += Buffer.byteLength(text);
    if (declarations.size >= 512 || declarationBytes > 16 * 1024 * 1024) throw new Error('SDK declaration budget exceeded');
    declarations.set(name, text);
    return text;
  }
  const readFile = (path: string) => {
    const posixPath = normalized(path);
    return files.get(posixPath) ?? getDeclaration(posixPath);
  };
  const options: ts.CompilerOptions = { noLib: true, noEmit: true, strict: true, skipLibCheck: true,
    target: ts.ScriptTarget.ES2024, module: ts.ModuleKind.ESNext };
  const host: ts.CompilerHost = {
    getSourceFile: (path, language) => {
      const text = readFile(path);
      return text === undefined ? undefined : ts.createSourceFile(path, text, language, true);
    },
    getDefaultLibFileName: () => '',
    writeFile: () => { throw new Error('Emit is prohibited'); },
    getCurrentDirectory: () => normalized(checkout),
    getCanonicalFileName: path => normalized(path),
    getNewLine: () => '\n',
    useCaseSensitiveFileNames: () => true,
    fileExists: path => readFile(path) !== undefined,
    readFile,
    resolveModuleNames: names => names.map(specifier => {
      if (specifier === 'stripe') return {
        resolvedFileName: normalized(resolve(stripe, 'types/index.d.ts')), isExternalLibraryImport: true,
      };
      if (specifier === '@/utils/stripe/config') return { resolvedFileName: normalized(resolve(checkout, config)) };
      return undefined;
    }),
  };
  const program = ts.createProgram([...files.keys()], options, host);
  const checker = program.getTypeChecker();
  const supported = new Set(routes.map(route => normalized(resolve(stripe, route.declaration))));
  const findings: Array<{ path: string; line: number; column: number; sourceSha256: string; sdkDeclaration: string;
    sdkDeclarationLine: number; sdkDeclarationSha256: string; operation: string }> = [];
  for (const file of program.getSourceFiles()) {
    if (!files.has(file.fileName) || file.fileName.endsWith('/config.ts')) continue;
    function visit(node: ts.Node): void {
      if (ts.isCallExpression(node)) {
        const evidence = inspectSdkCall(node, checker, supported, manifest.version);
        const declaration = evidence.state === 'resolved' ? evidence.declaration : undefined;
        if (declaration && ts.isMethodDeclaration(declaration) && ts.isIdentifier(declaration.name) && declaration.name.text === 'create') {
          const declarationFile = declaration.getSourceFile();
          const declarationPath = normalized(relative(stripe, declarationFile.fileName));
          const mapping = routes.find(route => route.declaration === declarationPath);
          if (mapping) {
            const source = sdkRead(mapping.implementation);
            const method = /\bcreate:\s*stripeMethod\(\{\s*method:\s*'POST',\s*fullPath:\s*'([^']+)',?\s*\}\)/u.exec(source);
            if (method?.[1] !== mapping.endpoint) {
              throw new Error('Pinned SDK implementation contradicts its adapter mapping');
            }
            const start = file.getLineAndCharacterOfPosition(node.expression.getStart(file));
            const sdkStart = declarationFile.getLineAndCharacterOfPosition(declaration.name.getStart(declarationFile));
            findings.push({ path: normalized(relative(checkout, file.fileName)), line: start.line + 1, column: start.character + 1,
              sourceSha256: sha256(file.text), sdkDeclaration: declarationPath, sdkDeclarationLine: sdkStart.line + 1,
              sdkDeclarationSha256: sha256(declarationFile.text), operation: `POST ${mapping.endpoint}` });
          }
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  }
  if (findings.length !== routes.length ||
    routes.some(route => findings.filter(item => item.path === entry && item.operation === `POST ${route.endpoint}`).length !== 1)) {
    throw new Error('Public sample did not match both adjudicated labels exactly once');
  }
  return {
    qualification: 'public_static_sample',
    repository: 'vercel/nextjs-subscription-payments',
    commit: sampleCommit,
    lockfileSha256: sha256(lockfile),
    package: 'stripe', version: sdkVersion, integrity: locked, compiler: ts.version,
    findings,
    ...(contractPaths ? { publicContractEvidence: comparePublicContracts(contractPaths) } : {}),
    corpus: { publicPositiveLabels: routes.length, unrelatedSyntheticLookalikes: 1, matchingPublicLabels: findings.length },
    limitations: ['Restricted to two committed source files and two create operations.',
      contractPaths ? 'Contract comparison covers top-level form request field presence.' : 'Provider OpenAPI snapshot pair was omitted.',
      'Property-flow proof, runtime checks, and customer evidence remain pending.'],
  };
}

const [checkout, sdk, baseline, candidate] = process.argv.slice(2);
if (!checkout || !sdk || (process.argv.length !== 4 && process.argv.length !== 6) || Boolean(baseline) !== Boolean(candidate)) {
  process.stderr.write('Usage: node cli/src/stripe-qualification.ts CHECKOUT SDK_INSTALL_ROOT [BASELINE_JSON CANDIDATE_JSON]\n');
  process.exitCode = 2;
} else {
  try {
    process.stdout.write(`${JSON.stringify(qualify(checkout, sdk, baseline && candidate ? [baseline, candidate] : undefined), null, 2)}\n`);
  } catch (error) {
    const details = error instanceof Error && !(error as NodeJS.ErrnoException).code && !('status' in error) ? error.message : 'Qualification evidence could not be read';
    process.stderr.write(`Stripe qualification: ${details}\n`);
    process.exitCode = 3;
  }
}
