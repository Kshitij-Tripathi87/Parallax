import ts from 'typescript';

/** Classify a candidate already selected by an adapter. Names alone never constitute evidence. */
export function inspectSdkCall(call: ts.CallExpression, checker: ts.TypeChecker,
  declarationFiles: ReadonlySet<string>, installedVersion: string | null) {
  if (!installedVersion || !/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/u.test(installedVersion)) {
    return { state: 'unsupported', reason: 'SDK_VERSION_UNRESOLVED' } as const;
  }
  let expression = call.expression;
  while (ts.isPropertyAccessExpression(expression) || ts.isElementAccessExpression(expression)) {
    if (ts.isElementAccessExpression(expression) && !ts.isStringLiteral(expression.argumentExpression)) {
      return { state: 'unsupported', reason: 'DYNAMIC_CALLEE' } as const;
    }
    expression = expression.expression;
  }
  const declaration = checker.getResolvedSignature(call)?.getDeclaration();
  if (!declaration) return { state: 'uncertain', reason: 'SYMBOL_UNRESOLVED' } as const;
  if (!declarationFiles.has(declaration.getSourceFile().fileName) ||
      !ts.isMethodDeclaration(declaration) && !ts.isMethodSignature(declaration)) {
    return { state: 'unsupported', reason: 'UNSUPPORTED_WRAPPER_OR_DECLARATION' } as const;
  }
  return { state: 'resolved', declaration } as const;
}
