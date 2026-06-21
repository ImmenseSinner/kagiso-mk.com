/**
 * Lightweight logger with ISO timestamps.
 */
type Meta = Record<string, unknown>;

function fmt(level: string, message: string, meta?: Meta): string {
  const ts = new Date().toISOString();
  const base = `[${ts}] ${level}: ${message}`;
  if (meta && Object.keys(meta).length) return `${base} ${JSON.stringify(meta)}`;
  return base;
}

export const logger = {
  info: (msg: string, meta?: Meta) => console.log(fmt('INFO', msg, meta)),
  warn: (msg: string, meta?: Meta) => console.warn(fmt('WARN', msg, meta)),
  error: (msg: string, meta?: Meta) => console.error(fmt('ERROR', msg, meta)),
  debug: (msg: string, meta?: Meta) => {
    if (process.env.NODE_ENV !== 'production') console.log(fmt('DEBUG', msg, meta));
  },
};

export default logger;
