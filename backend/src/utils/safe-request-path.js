const safeRequestPath = (req) => {
  const requestPath = String(req.originalUrl || req.path || '/').split('?', 1)[0];

  return requestPath
    .split('/')
    .map((segment) => (segment.length >= 40 ? ':redacted' : segment))
    .join('/')
    .slice(0, 512);
};

export { safeRequestPath };
