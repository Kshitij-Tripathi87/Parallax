import { createHash } from 'node:crypto';
import { lstatSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { normalizeRepositoryPath } from '../../packages/evidence-graph/src/identity.ts';
import { CliError, readBounded } from './files.ts';
import { inspectSdkCall } from './sdk-call.ts';
import { inventoryRepository } from './repository.ts';

const supportedVersion = '14.25.0' as const;
const adapterName = 'stripe-node' as const;
const adapterVersion: typeof supportedVersion = supportedVersion;
const normalized = (path: string) => resolve(path).split(sep).join('/');
const sha256 = (value: string): `sha256:${string}` => `sha256:${createHash('sha256').update(value).digest('hex')}`;

const routes = [
  {
    declaration: 'types/Checkout/SessionsResource.d.ts',
    implementation: 'cjs/resources/Checkout/Sessions.js',
    endpoint: 'POST /v1/checkout/sessions',
    symbol: 'Stripe.checkout.sessions.create',
  },
  {
    declaration: 'types/BillingPortal/SessionsResource.d.ts',
    implementation: 'cjs/resources/BillingPortal/Sessions.js',
    endpoint: 'POST /v1/billing_portal/sessions',
    symbol: 'Stripe.billingPortal.sessions.create',
  },
] as const;

export type StripeSdkOperationMapping = {
  operation: string;
  packageName: 'stripe';
  packageVersion: typeof supportedVersion;
  packageIntegrity: string;
  symbol: string;
  adapterName: typeof adapterName;
  adapterVersion: typeof adapterVersion;
};
export type StripeSdkCallSite = {
  operation: string;
  path: string;
  contentDigest: `sha256:${string}`;
  location: {
    path: string;
    startLine: number;
    startColumn: number;
    endLine: number;
    endColumn: number;
    symbol: string;
    contentDigest: `sha256:${string}`;
  };
  symbol: string;
};
export type StripeNodeAnalysis = {
  adapterName: typeof adapterName;
  adapterVersion: typeof adapterVersion;
  packageIntegrity: string;
  filesScanned: number;
  sourceBytes: number;
  languages: string[];
  mappings: StripeSdkOperationMapping[];
  calls: StripeSdkCallSite[];
  limitations: string[];
};

type Limits = {
  includeRoots: readonly string[];
  excludeRoots: readonly string[];
  maxFiles: number;
  maxFileBytes: number;
  maxTotalBytes: number;
  includeTests: boolean;
  excludePatterns?: readonly string[];
};

function inside(root: string, target: string): boolean {
  const path = relative(root, target);
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path));
}

function withinRoot(path: string, roots: readonly string[]): boolean {
  return roots.some(root => root === '.' || path === root || path.startsWith(`${root}/`));
}

function resolveLocalModule(specifier: string, containingFile: string, allowed: (path: string) => boolean): string | undefined {
  if (!specifier.startsWith('.')) return undefined;
  const base = resolve(dirname(containingFile), specifier);
  const candidates = [
    base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.jsx`,
    `${base}.d.ts`, resolve(base, 'index.ts'), resolve(base, 'index.tsx'),
    resolve(base, 'index.js'), resolve(base, 'index.d.ts'),
  ];
  return candidates.find(candidate => allowed(candidate));
}

/**
 * Static, version-pinned Stripe Node adapter.
 * Only calls whose TypeScript-resolved declaration is one of the two qualified
 * Stripe 14.25.0 resource methods are emitted as evidence. Names and lookalikes
 * alone never create a mapping. Source text is hashed in memory and is never
 * returned in the report.
 */
export function analyzeStripeNodeCalls(root: string, limits: Limits): StripeNodeAnalysis {
  const repositoryRoot = realpathSync(root);
  const requestedPackage = resolve(repositoryRoot, 'node_modules/stripe');
  let stripeRoot: string;
  try {
    stripeRoot = realpathSync(requestedPackage);
    if (!inside(repositoryRoot, stripeRoot) || !lstatSync(requestedPackage).isDirectory()) throw new Error();
  } catch {
    throw new CliError('The stripe-node adapter requires a repository-local node_modules/stripe installation.', 3);
  }

  let manifest: { name?: unknown; version?: unknown };
  let lock: { packages?: Record<string, { version?: unknown; integrity?: unknown }> };
  try {
    manifest = JSON.parse(readBounded('package.json', 512 * 1024, stripeRoot)) as typeof manifest;
    lock = JSON.parse(readBounded('package-lock.json', 2 * 1024 * 1024, repositoryRoot)) as typeof lock;
  } catch {
    throw new CliError('The stripe-node adapter requires a readable npm package-lock.json and installed Stripe manifest.', 3);
  }
  const locked = lock.packages?.['node_modules/stripe'];
  if (manifest.name !== 'stripe' || manifest.version !== supportedVersion ||
    locked?.version !== supportedVersion || typeof locked.integrity !== 'string' ||
    !/^sha512-[A-Za-z0-9+/]+={0,2}$/u.test(locked.integrity) || locked.integrity.length > 256) {
    throw new CliError(`The stripe-node adapter supports only stripe@${supportedVersion} with matching npm lock integrity.`, 3);
  }

  const declarationPaths = new Map<string, string>();
  const declarationFiles = new Set<string>();
  const implementationText = new Map<string, string>();
  for (const route of routes) {
    let declaration: string;
    try {
      declaration = realpathSync(resolve(stripeRoot, route.declaration));
      const implementation = realpathSync(resolve(stripeRoot, route.implementation));
      if (!inside(resolve(stripeRoot, 'types'), declaration) || !inside(stripeRoot, implementation)) throw new Error();
      const implementationSource = readBounded(route.implementation, 2 * 1024 * 1024, stripeRoot);
      const verified = /\bcreate:\s*stripeMethod\(\{\s*method:\s*'POST',\s*fullPath:\s*'([^']+)',?\s*\}\)/u.exec(implementationSource);
      if (verified?.[1] !== route.endpoint.slice('POST '.length)) throw new Error();
      declarationPaths.set(route.declaration, normalized(declaration));
      declarationFiles.add(normalized(declaration));
      implementationText.set(route.endpoint, implementationSource);
    } catch {
      throw new CliError('Installed Stripe declarations or endpoint implementations do not match the pinned adapter.', 3);
    }
  }

  const inventory = inventoryRepository(repositoryRoot, {
    includeTests: limits.includeTests,
    maxFiles: limits.maxFiles,
    maxFileBytes: limits.maxFileBytes,
    exclude: [...(limits.excludePatterns ?? [])],
  });
  const selected = inventory.files.filter(file => {
    const path = normalizeRepositoryPath(file.path);
    return withinRoot(path, limits.includeRoots) && !withinRoot(path, limits.excludeRoots);
  });
  if (selected.length > limits.maxFiles) throw new CliError('Stripe source scan exceeded the configured file limit.', 3);

  const sourceTexts = new Map<string, { path: string; text: string; digest: `sha256:${string}` }>();
  let sourceBytes = 0;
  const languages = new Set<string>(['openapi']);
  for (const file of selected) {
    const content = readBounded(file.path, limits.maxFileBytes, repositoryRoot);
    const size = Buffer.byteLength(content);
    sourceBytes += size;
    if (sourceBytes > limits.maxTotalBytes) throw new CliError('Stripe source scan exceeded the configured total byte limit.', 3);
    const absolute = normalized(resolve(repositoryRoot, file.path));
    sourceTexts.set(absolute, { path: normalizeRepositoryPath(file.path), text: content, digest: sha256(content) });
    if (/\.tsx?$/iu.test(file.path)) languages.add('typescript');
    else if (/\.[cm]?jsx?$/iu.test(file.path)) languages.add('javascript');
  }

  const indexDeclaration = realpathSync(resolve(stripeRoot, 'types/index.d.ts'));
  const declarationCache = new Map<string, string>();
  let declarationBytes = 0;
  function readDeclaration(fileName: string): string | undefined {
    const absolute = normalized(fileName);
    if (!inside(resolve(stripeRoot, 'types'), absolute) || !absolute.endsWith('.d.ts')) return undefined;
    const existing = declarationCache.get(absolute);
    if (existing !== undefined) return existing;
    const path = relative(stripeRoot, absolute);
    try {
      const text = readBounded(path, 2 * 1024 * 1024, stripeRoot);
      declarationBytes += Buffer.byteLength(text);
      if (declarationCache.size >= 512 || declarationBytes > 16 * 1024 * 1024) {
        throw new CliError('Stripe declaration scan exceeded its bounded SDK type budget.', 3);
      }
      declarationCache.set(absolute, text);
      return text;
    } catch (error) {
      if (error instanceof CliError) throw error;
      return undefined;
    }
  }
  function readAllowed(fileName: string): string | undefined {
    const absolute = normalized(fileName);
    const source = sourceTexts.get(absolute);
    if (source) return source.text;
    return readDeclaration(absolute);
  }
  function existsAllowed(fileName: string): boolean {
    return readAllowed(fileName) !== undefined;
  }

  const compilerOptions: ts.CompilerOptions = {
    noLib: true,
    noEmit: true,
    strict: true,
    skipLibCheck: true,
    allowJs: true,
    checkJs: false,
    allowSyntheticDefaultImports: true,
    esModuleInterop: true,
    target: ts.ScriptTarget.ES2024,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
  };
  const host = ts.createCompilerHost(compilerOptions, true);
  host.getSourceFile = (fileName, languageVersion) => {
    const content = readAllowed(fileName);
    return content === undefined ? undefined : ts.createSourceFile(fileName, content, languageVersion, true);
  };
  host.fileExists = existsAllowed;
  host.readFile = readAllowed;
  host.resolveModuleNames = (moduleNames, containingFile) => moduleNames.map(specifier => {
    if (specifier === 'stripe') {
      return { resolvedFileName: normalized(indexDeclaration), extension: ts.Extension.Dts, isExternalLibraryImport: true };
    }
    const resolved = resolveLocalModule(specifier, containingFile, existsAllowed);
    if (!resolved) return undefined;
    const extension = resolved.endsWith('.tsx') ? ts.Extension.Tsx
      : resolved.endsWith('.ts') || resolved.endsWith('.d.ts') ? ts.Extension.Ts
        : resolved.endsWith('.jsx') ? ts.Extension.Jsx : ts.Extension.Js;
    return { resolvedFileName: normalized(resolved), extension };
  });

  const rootNames = [...sourceTexts.keys()].sort();
  const program = ts.createProgram(rootNames, compilerOptions, host);
  const checker = program.getTypeChecker();
  const calls: StripeSdkCallSite[] = [];
  for (const file of program.getSourceFiles()) {
    const source = sourceTexts.get(normalized(file.fileName));
    if (!source) continue;
    function visit(node: ts.Node): void {
      if (ts.isCallExpression(node)) {
        const inspected = inspectSdkCall(node, checker, declarationFiles, String(manifest.version));
        if (inspected.state === 'resolved' &&
          (ts.isMethodDeclaration(inspected.declaration) || ts.isMethodSignature(inspected.declaration)) &&
          ts.isIdentifier(inspected.declaration.name) && inspected.declaration.name.text === 'create') {
          const declaration = normalized(inspected.declaration.getSourceFile().fileName);
          const route = routes.find(item => declarationPaths.get(item.declaration) === declaration);
          if (route && calls.length < 512) {
            const start = file.getLineAndCharacterOfPosition(node.expression.getStart(file));
            const end = file.getLineAndCharacterOfPosition(node.expression.getEnd());
            const expression = node.expression.getText(file);
            const symbol = expression.length <= 160 && /^[A-Za-z_$][A-Za-z0-9_$.[\]]*$/u.test(expression)
              ? expression : route.symbol;
            const location = {
              path: source!.path,
              startLine: start.line + 1,
              startColumn: start.character + 1,
              endLine: end.line + 1,
              endColumn: end.character + 1,
              symbol,
              contentDigest: source!.digest,
            };
            calls.push({
              operation: route.endpoint,
              path: source!.path,
              contentDigest: source!.digest,
              location,
              symbol,
            });
          }
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  }
  calls.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1
    : a.location.startLine - b.location.startLine || a.location.startColumn - b.location.startColumn);

  const mappings = routes.map(route => ({
    operation: route.endpoint,
    packageName: 'stripe' as const,
    packageVersion: supportedVersion,
    packageIntegrity: locked.integrity as string,
    symbol: route.symbol,
    adapterName,
    adapterVersion,
  } satisfies StripeSdkOperationMapping));
  const limitations = calls.length
    ? []
    : ['STRIPE_NODE_NO_SUPPORTED_CALLS'];
  return {
    adapterName,
    adapterVersion,
    packageIntegrity: locked.integrity,
    filesScanned: selected.length,
    sourceBytes,
    languages: [...languages].sort(),
    mappings,
    calls,
    limitations,
  };
}
