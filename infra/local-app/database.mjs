export const localRoles = {
  admin: 'parallax_local_admin',
  api: 'parallax_local_api',
  worker: 'parallax_local_worker',
};

export function localConnection(role, passwordVariable) {
  const host = process.env.PARALLAX_LOCAL_DB_HOST ?? 'postgres';
  const port = Number(process.env.PARALLAX_LOCAL_DB_PORT ?? '5432');
  const password = process.env[passwordVariable];
  if (!['postgres', 'localhost', '127.0.0.1'].includes(host) || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Local PostgreSQL must be reached through the Compose service or loopback');
  }
  if (!password || /[\x00\r\n]/u.test(password)) throw new Error(`Set ${passwordVariable} to a local database password`);
  return { host, port, database: 'parallax_app_local', user: localRoles[role], password, connectionTimeoutMillis: 5000 };
}
