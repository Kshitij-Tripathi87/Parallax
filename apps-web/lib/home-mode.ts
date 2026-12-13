export type HomeMode = 'evidence' | 'demo' | 'unconfigured';

export function getHomeMode(
  apiUrl: string | undefined,
  demoFlag: string | undefined,
  nodeEnv?: string,
): HomeMode {
  if (apiUrl?.trim()) return 'evidence';
  // Illustrative data must never be served by a production deployment, even
  // when an operator accidentally carries the demo flag into staging.
  if (demoFlag === 'enabled' && nodeEnv !== 'production') return 'demo';
  return 'unconfigured';
}
