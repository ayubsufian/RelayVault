export const navigate = (path: string, replace = false) => {
  if (replace) window.history.replaceState({}, '', path);
  else window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'instant' });
};

export const currentLocation = () => window.location.pathname + window.location.search;
