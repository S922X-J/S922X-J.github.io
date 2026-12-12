// Policy shared by the browser adapter and offline regression checks.
export const ORIGIN = 'https://s922x-j.github.io';
export const TTL = 90 * 86400000;
export const IDLE = 30 * 60000;

const pages = ['/', '/index.html', '/architecture.html', '/parity-matrix.html'];
const channels = [
  'direct', 'github', 'reddit', 'hackernews', 'lobsters', 'forum',
  'google', 'duckduckgo', 'bing', 'kagi', 'x', 'mastodon', 'bluesky',
  'youtube', 'other-referral',
];
const campaigns = ['none', 'release', 'upstream', 'docs'];
const events = ['$pageview', '$pageleave', 'outbound_click', 'engagement', 'matrix_filter'];
const sections = [
  'ecosystem', 'distros', 'silicon-results', 'architecture', 'upstream',
  'patch-series', 'sideband-bridge', 'userspace-contract', 'usb-boot', 'open-spec',
  'matrix', 'blobs', 'verification-split', 'panfrost-analysis', 'gaps-backlog',
];
const destinations = [
  'apt-repo', 'nightly-armbian', 'nightly-libreelec', 'nightly-buildroot', 'nightly-mesa',
  'github-org', 'github-linux', 'github-dovi-core', 'github-linux-ugoos-am6b',
  'github-mesa', 'github-armbian', 'github-libreelec', 'github-buildroot',
  'github-ffmpeg', 'github-alsa-ucm', 'github-apt', 'github-site', 'github-other',
  'other-external',
];
const placements = ['header', 'hero', 'content', 'footer'];
const filterValues = {
  status: ['all', 'complete', 'partial', 'missing', 'hw-gated'],
  blob: ['all', 'blob-free', 'reversed', 'linux-firmware', 'vendor-rom'],
  redist: ['all', 'full', 'linux-fw', 'vendor-nonredist'],
  gate: ['all', 'hw-verified', 'offline', 'hw'],
};

const uuid = /^[\da-f]{8}-[\da-f]{4}-[47][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/;
const day = time => new Date(time).toISOString().slice(0, 10);
const validSource = s => Boolean(s && channels.includes(s.source) && campaigns.includes(s.campaign));
const hostMatches = (host, domain) => host === domain || host.endsWith('.' + domain);

export function pageURL(value) {
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN || !pages.includes(url.pathname)) return null;
    return ORIGIN + (url.pathname === '/index.html' ? '/' : url.pathname);
  } catch { return null; }
}

export function sourceFor(href, referrer) {
  let source = 'direct', campaign = 'none';
  try {
    const url = new URL(href, ORIGIN);
    const supplied = url.searchParams.get('utm_source');
    if (channels.includes(supplied)) source = supplied;
    else if (referrer) {
      const ref = new URL(referrer);
      if (ref.origin !== ORIGIN) {
        const host = ref.hostname.toLowerCase();
        if (hostMatches(host, 'github.com') || hostMatches(host, 'github.io')) source = 'github';
        else if (hostMatches(host, 'reddit.com') || hostMatches(host, 'redd.it')) source = 'reddit';
        else if (host === 'news.ycombinator.com') source = 'hackernews';
        else if (hostMatches(host, 'lobste.rs')) source = 'lobsters';
        else if (
          hostMatches(host, 'coreelec.org') || hostMatches(host, 'libreelec.tv') ||
          hostMatches(host, 'armbian.com') || hostMatches(host, 'kodi.tv') ||
          hostMatches(host, 'avforums.com') || hostMatches(host, 'avsforum.com') ||
          hostMatches(host, 'doom9.org') || hostMatches(host, 'kernel.org') ||
          hostMatches(host, 'lkml.org')
        ) source = 'forum';
        else if (hostMatches(host, 'google.com')) source = 'google';
        else if (hostMatches(host, 'duckduckgo.com')) source = 'duckduckgo';
        else if (hostMatches(host, 'bing.com')) source = 'bing';
        else if (hostMatches(host, 'kagi.com')) source = 'kagi';
        else if (hostMatches(host, 'x.com') || hostMatches(host, 'twitter.com') || host === 't.co') source = 'x';
        else if (hostMatches(host, 'bsky.app')) source = 'bluesky';
        else if (hostMatches(host, 'youtube.com') || hostMatches(host, 'youtu.be')) source = 'youtube';
        else source = 'other-referral';
      }
    }
    const suppliedCampaign = url.searchParams.get('utm_campaign');
    if (campaigns.includes(suppliedCampaign)) campaign = suppliedCampaign;
  } catch { /* Malformed or unavailable referrer is direct/unknown. */ }
  return { source, campaign };
}

export function validState(s, now) {
  return Boolean(
    s && uuid.test(s.id) && uuid.test(s.visit) && uuid.test(s.firstVisit) &&
    Number.isSafeInteger(s.born) && s.born > 0 && s.born <= now && now - s.born < TTL &&
    Number.isSafeInteger(s.last) && s.last >= s.born && s.last <= now &&
    validSource(s.acquisition) && validSource(s.current),
  );
}

export function nextVisit(previous, now, source) {
  source = validSource(source) ? { source: source.source, campaign: source.campaign } : { source: 'direct', campaign: 'none' };
  const valid = validState(previous, now);
  const fresh = !valid || now - previous.last >= IDLE;
  // UUIDv7 timestamp prefix lets PostHog's session reports recognize visit start.
  const hex = now.toString(16).padStart(12, '0');
  const visit = fresh ? `${hex.slice(0, 8)}-${hex.slice(8)}-7${crypto.randomUUID().slice(15)}` : previous.visit;
  return {
    id: valid ? previous.id : crypto.randomUUID(),
    born: valid ? previous.born : now,
    visit,
    firstVisit: valid ? previous.firstVisit : visit,
    last: now,
    acquisition: valid ? { source: previous.acquisition.source, campaign: previous.acquisition.campaign } : source,
    current: fresh ? source : { source: previous.current.source, campaign: previous.current.campaign },
  };
}

const repoMap = {
  linux: 'github-linux',
  'dovi-core': 'github-dovi-core',
  'linux-ugoos-am6b': 'github-linux-ugoos-am6b',
  mesa: 'github-mesa',
  'armbian-build': 'github-armbian',
  'libreelec.tv': 'github-libreelec',
  buildroot: 'github-buildroot',
  ffmpeg: 'github-ffmpeg',
  'alsa-ucm-conf': 'github-alsa-ucm',
  apt: 'github-apt',
  's922x-j.github.io': 'github-site',
};

const nightlyMap = {
  'armbian-build': 'nightly-armbian',
  'libreelec.tv': 'nightly-libreelec',
  buildroot: 'nightly-buildroot',
  mesa: 'nightly-mesa',
};

export function outbound(href, base) {
  try {
    const url = new URL(href, base);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const baseURL = new URL(base);
    if (url.origin === baseURL.origin) {
      if (url.pathname === '/apt' || url.pathname.startsWith('/apt/')) return 'apt-repo';
      return null;
    }
    const host = url.hostname.toLowerCase();
    if (hostMatches(host, 'github.com')) {
      const parts = url.pathname.toLowerCase().split('/').filter(Boolean);
      if (parts[0] === 's922x-j') {
        if (parts.length === 1) return 'github-org';
        const repo = parts[1];
        if (parts[2] === 'releases' && nightlyMap[repo]) return nightlyMap[repo];
        return repoMap[repo] || 'github-other';
      }
      return 'github-other';
    }
    return 'other-external';
  } catch { return null; }
}

export function activeMillis(start, end, lastActivity, visible) {
  return visible ? Math.max(0, Math.min(end, lastActivity + 30000) - start) : 0;
}

export function sanitizeEvent(event, state, href, now) {
  const url = pageURL(href);
  if (!url || !events.includes(event?.event) || !validState(state, now)) return null;
  const input = event.properties || {};
  const properties = {
    distinct_id: state.id,
    $session_id: state.visit,
    visit_id: state.visit,
    $current_url: url,
    $pathname: new URL(url).pathname,
    $process_person_profile: false,
    $is_identified: false,
    $geoip_disable: true, // Bypass built-in full GeoIP; project also discards client IP.
    source: state.current.source,
    campaign: state.current.campaign,
    acquisition_source: state.acquisition.source,
    acquisition_campaign: state.acquisition.campaign,
    returning_browser: state.visit !== state.firstVisit,
    later_day_return: state.visit !== state.firstVisit && day(now) !== day(state.born),
    device: ['Desktop', 'Mobile', 'Tablet'].includes(input.$device_type) ? input.$device_type : 'unknown',
  };
  if (sections.includes(input.section)) properties.section = input.section;
  if (Number.isInteger(input.active_ms) && input.active_ms >= 1000 && input.active_ms <= 1800000) {
    properties.active_ms = input.active_ms;
  }
  if (destinations.includes(input.destination)) properties.destination = input.destination;
  if (placements.includes(input.placement)) properties.placement = input.placement;
  if (
    Object.prototype.hasOwnProperty.call(filterValues, input.filter_group) &&
    filterValues[input.filter_group].includes(input.filter_value)
  ) {
    properties.filter_group = input.filter_group;
    properties.filter_value = input.filter_value;
  }
  return { event: event.event, timestamp: event.timestamp, properties };
}
