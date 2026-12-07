/** Send a standardized JSON success envelope. */
export function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    data,
  });
}

/** Send a standardized JSON error envelope with optional details. */
export function sendError(res, message, statusCode = 400, details = undefined) {
  return res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
    },
  });
}
