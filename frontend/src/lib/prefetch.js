const prefetched = new Set();

function runPrefetch(key, loader) {
  if (prefetched.has(key)) return;
  prefetched.add(key);
  try {
    Promise.resolve(loader()).catch(() => {
      prefetched.delete(key);
    });
  } catch {
    prefetched.delete(key);
  }
}

export const routeLoaders = {
  '/dashboard': () => import('../pages/OverviewPage'),
  '/readings': () => import('../pages/ReadingsPage'),
  '/reports': () => import('../pages/ReportsPage'),
  '/settings': () => import('../pages/SettingsPage'),
};

export function prefetchRoute(path) {
  const loader = routeLoaders[path];
  if (loader) runPrefetch(path, loader);
}
