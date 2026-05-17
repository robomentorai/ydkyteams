/**
 * Custom Hooks Index
 * Provides the appropriate authentication hook based on Clerk configuration
 */

// Check if Clerk is configured
const isClerkConfigured = Boolean(process.env.REACT_APP_CLERK_PUBLISHABLE_KEY);

// Export the hooks based on configuration
// When Clerk is configured: export the real Clerk-connected hook
// When not configured: export a fallback that returns static empty state
export { useBackendUser, useBackendUserFallback, useClerkAvailability } from './useBackendUser';

// Re-export the config flag for convenience
export { isClerkConfigured };
