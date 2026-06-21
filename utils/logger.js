/**
 * Lightweight logger. Falls back to console, can be swapped for a real
 * transport in production. Keeps a consistent format.
 */

function fmt(level, message, meta) {
  const ts = new Date().toISOString();
  const base = `[${ts}] ${level}: ${message}`;
  if (meta && Object.keys(meta).length) {
    return `${base} ${JSON.stringify(meta)}`;
  }
  return base;
}

module.exports = {
  info: (msg, meta) => console.log(fmt('INFO', msg, meta)),
  warn: (msg, meta) => console.warn(fmt('WARN', msg, meta)),
  error: (msg, meta) => console.error(fmt('ERROR', msg, meta)),
  debug: (msg, meta) => {
    if (process.env.NODE_ENV !== 'production') console.log(fmt('DEBUG', msg, meta));
  },
};
