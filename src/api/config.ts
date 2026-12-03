// Where the Cone backend lives. Edit this file when the backend address changes.
// Settings from environment variables (VITE_API_BASE_URL, VITE_USE_MOCK) win when they are set,
// but this file works even when the build tool ignores environment variables.
const TEST_BACKEND = 'https://crispy-goldfish-q44v4g95g7rc69p9-3000.app.github.dev/api/v1';

// true = fake data only (no backend needed); false = talk to the real backend.
const MOCK_BY_DEFAULT = true; // demo mode; set VITE_USE_MOCK=false to use the real backend

const envUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
const envMock = (import.meta.env.VITE_USE_MOCK as string | undefined)?.trim();

// An address that points at the developer's own machine (or the retired previous codespace) cannot work.
const envUrlUsable =
  !!envUrl &&
  !/localhost|127\.0\.0\.1|super-space-computing-machine-vrrpr7gjq75hxjxp/.test(envUrl);

// The backend only answers under /api/v1, so add it when a setting leaves it out.
function withApiPrefix(url: string): string {
  const normalized = url.replace(/([^:]\/)\/+/g, '$1').replace(/\/+$/, '');
  return /\/api\/v1$/.test(normalized) ? normalized : `${normalized}/api/v1`;
}

export const API_BASE_URL = withApiPrefix(envUrlUsable ? envUrl! : TEST_BACKEND);
// Real-backend switch for testing the deployed demo without rebuilding:
//   open the site with ?live=1 to use the real backend (remembered in this browser),
//   open it with ?live=0 to go back to sample data.
function liveRequested(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('live');
    if (q === '1') localStorage.setItem('cone_live', '1');
    if (q === '0') localStorage.removeItem('cone_live');
    return localStorage.getItem('cone_live') === '1';
  } catch {
    return false;
  }
}

// ?live=1 wins over everything else, so the demo site can always be switched to the real server.
export const USE_MOCK = liveRequested()
  ? false
  : envMock === 'true'
    ? true
    : envMock === 'false'
      ? false
      : MOCK_BY_DEFAULT;
