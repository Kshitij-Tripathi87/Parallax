export type HomeMode = 'evidence' | 'demo' | 'unconfigured';

export function getHomeMode(apiUrl: string | undefined, demoFlag: string | undefined): HomeMode {
  if (apiUrl?.trim()) return 'evidence';
  if (demoFlag === 'enabled') return 'demo';
  return 'unconfigured';
}
