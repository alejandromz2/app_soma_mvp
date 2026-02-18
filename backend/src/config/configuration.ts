export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  database: {
    type: 'better-sqlite3' as const,
    database: process.env.DB_PATH ?? 'data/soma.sqlite',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'soma-dev-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  storage: {
    localPath: process.env.STORAGE_LOCAL_PATH ?? 'storage',
  },
});
