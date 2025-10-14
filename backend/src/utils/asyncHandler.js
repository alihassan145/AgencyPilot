function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch((err) => {
      // Add logging to help diagnose unexpected 500s
      try {
        console.error("Async handler error:", {
          route: req.originalUrl,
          userId: req.user?.id,
          message: err?.message,
          stack: err?.stack,
        });
      } catch (logErr) {
        // Fallback in case logging throws
        console.error("Async handler logging failed:", logErr);
      }
      next(err);
    });
  };
}

module.exports = { asyncHandler };
