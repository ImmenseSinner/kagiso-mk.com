/**
 * Auth middleware — session based.
 * Exposes res.locals.currentUser to all views, and provides route guards.
 */
const env = require('../config/env');

/** Attach the logged-in user to res.locals so every EJS view can use it. */
function attachUser(req, res, next) {
  res.locals.currentUser = req.session.user || null;
  res.locals.appName = env.appName;
  res.locals.business = env.business;
  res.locals.defaultDescription =
    "KG's Computer Services — typing, printing, CVs, computer repairs, tutoring, courses with certificates, company registrations and more in Rustenburg.";
  res.locals.paypalClientId = env.paypal.clientId;
  res.locals.paypalEnabled = env.paypal.enabled;
  res.locals.currency = env.paypal.currency;
  res.locals.baseUrl = env.baseUrl;
  next();
}

/** Require login. Redirects to /login with a return path. */
function requireAuth(req, res, next) {
  if (req.session.user) return next();
  req.session.returnTo = req.originalUrl;
  req.flash('error', 'Please log in or register to continue.');
  return res.redirect('/login');
}

/** Redirect logged-in users away from auth pages. */
function redirectIfAuthed(req, res, next) {
  if (req.session.user) return res.redirect('/dashboard');
  next();
}

module.exports = { attachUser, requireAuth, redirectIfAuthed };
