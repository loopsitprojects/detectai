// Central API path helper.
// In production, the app is deployed under /detectai/, so API calls need that prefix.
// In dev, the Express server serves both the app and /api on port 3000 at the same root.
export const apiBase = import.meta.env.PROD ? '/detectai/api' : '/api';

/**
 * Helper to get the full URL for an asset (video/image).
 * If the path is already a full URL (starts with http), it returns it as is.
 * Otherwise, it prepends the correct base path for the environment.
 */
export const getAssetUrl = (path: string) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  
  const base = import.meta.env.PROD ? '/detectai/' : '/';
  // Ensure we don't have double slashes
  const cleanPath = path.startsWith('/') ? path.slice(1) : path;
  return base + cleanPath;
};
