/**
 * Centralised error handling.
 * - notFound : 404 handler
 * - errorHandler : catches errors passed via next(err)
 */
const env = require('../config/env');

function notFound(req, res, next) {
  res.status(404);
  if (req.accepts('html')) {
    return res.render('pages/error', {
      title: 'Page not found',
      statusCode: 404,
      message: "Sorry, we couldn't find the page you were looking for.",
    });
  }
  return res.status(404).json({ error: 'Not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  // eslint-disable-next-line no-console
  console.error(`[ERROR ${status}] ${err.message}`);
  if (!env.isProd) console.error(err.stack);

  if (req.accepts('json')) {
    return res.status(status).json({ error: err.message || 'Server error' });
  }
  res.status(status).render('pages/error', {
    title: 'Something went wrong',
    statusCode: status,
    message: env.isProd
      ? 'An unexpected error occurred. Please try again later.'
      : err.message || 'Server error',
  });
}

module.exports = { notFound, errorHandler };
