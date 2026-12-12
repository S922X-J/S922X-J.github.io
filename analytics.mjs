import { ORIGIN, TTL, IDLE, pageURL, sourceFor, validState, nextVisit, outbound, activeMillis, sanitizeEvent } from './analytics-core.mjs';

const TOKEN = 'phc_DgigQnziKzSQJFnfjikG2rqFhruNARgFBG7pCRC4Yhjs';
const COOKIE = 's922xj_analytics';
const OPT_OUT = 's922xj_analytics_opt_out';

// Module caching plus this guard protects against duplicate script injection.
if (!window.__s922xjAnalyticsStarted) {
  window.__s922xjAnalyticsStarted = true;
  start().catch(() => {
    const status = document.querySelector('#analytics-status');
    if (status) status.textContent = 'PostHog analytics is unavailable. Documentation and repository links work normally.';
  });
}

async function start() {
  const button = document.querySelector('#analytics-opt-out');
  const status = document.querySelector('#analytics-status');
  let stopped = false, state, sent = 0;
  const transport = new AbortController();
  const setStatus = text => { if (status) status.textContent = text; };
  const erase = () => { document.cookie = `${COOKIE}=; Max-Age=0; Path=/; SameSite=Lax; Secure`; };
  const blocked = () => {
    if (
      stopped ||
      navigator.globalPrivacyControl === true ||
      navigator.doNotTrack === '1' ||
      window.doNotTrack === '1'
    ) return true;
    try { return localStorage.getItem(OPT_OUT) === '1'; } catch { return true; }
  };

  function stop() {
    stopped = true;
    transport.abort(); // Also prevents queued SDK retries from sending after opt-out.
    try { erase(); } catch { /* Cookie access can itself be denied. */ }
    if (button) button.disabled = true;
  }

  button?.addEventListener('click', () => {
    stop();
    try {
      localStorage.setItem(OPT_OUT, '1');
      setStatus('PostHog analytics is off for this browser. Earlier server records are not deleted.');
    } catch {
      setStatus('PostHog analytics is off on this page. Your browser could not save this choice; enable Global Privacy Control to stay opted out.');
    }
  });

  addEventListener('storage', event => {
    if (event.key === OPT_OUT && event.newValue === '1') {
      stop();
      setStatus('PostHog analytics is off for this browser.');
    }
  });

  if (new URLSearchParams(location.search).get('analytics') === 'off') {
    stop();
    try { localStorage.setItem(OPT_OUT, '1'); } catch { /* Current page still stops. */ }
  }

  // Check GPC/DNT/opt-out before reading any analytics cookie or loading the SDK.
  if (blocked()) {
    if (button) button.disabled = true;
    setStatus('PostHog analytics is off for this browser.');
    return;
  }

  if (
    location.origin !== ORIGIN ||
    !pageURL(location.href) ||
    window.top !== window ||
    !navigator.locks ||
    !/^phc_[\w-]+$/.test(TOKEN)
  ) {
    if (button) button.disabled = true;
    setStatus('PostHog analytics is inactive on non-production previews.');
    return;
  }

  function readState() {
    const value = document.cookie.split('; ').find(part => part.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
    try { return value ? JSON.parse(decodeURIComponent(value)) : null; } catch { return null; }
  }

  function writeState(value) {
    const encoded = encodeURIComponent(JSON.stringify(value));
    document.cookie = `${COOKIE}=${encoded}; Expires=${new Date(value.born + TTL).toUTCString()}; Path=/; SameSite=Lax; Secure`;
    if (readState()?.id !== value.id) throw new Error('Analytics cookie unavailable');
  }

  let sdk;
  const capture = (name, props = {}) => {
    if (sdk && !blocked()) sdk.capture(name, props);
  };

  let section = null, elapsed = 0, lastTick = performance.now(), activity = lastTick;
  let wasVisible = document.visibilityState === 'visible' && document.hasFocus();
  const visible = () => document.visibilityState === 'visible' && document.hasFocus();

  function measure() {
    const now = performance.now();
    if (section) elapsed += activeMillis(lastTick, now, activity, wasVisible);
    lastTick = now;
    wasVisible = visible();
  }

  function flush() {
    measure();
    if (section && elapsed >= 1000) {
      capture('engagement', { section, active_ms: Math.min(1800000, Math.round(elapsed)) });
    }
    elapsed = 0;
  }

  const update = async initial => navigator.locks.request(COOKIE, () => {
    if (blocked()) return false;
    const now = Date.now();
    const previous = readState();
    const next = nextVisit(
      previous,
      now,
      initial ? sourceFor(location.href, document.referrer) : { source: 'direct', campaign: 'none' },
    );
    const changed = state && state.visit !== next.visit;
    if (changed) flush();
    writeState(next);
    state = next;
    if (!initial && changed) capture('$pageview');
    return true;
  });

  // Vendored ES module: no remote SDK loader, remote flags/config, replay, or site apps.
  sdk = (await import('./vendor/posthog-1.438.1.mjs')).default;
  if (blocked() || !await update(true)) return;

  sdk.init(TOKEN, {
    api_host: 'https://us.i.posthog.com',
    ui_host: 'https://us.posthog.com',
    persistence: 'memory',
    disable_persistence: true,
    cross_subdomain_cookie: false,
    bootstrap: { distinctID: state.id, isIdentifiedID: false, sessionID: state.visit },
    person_profiles: 'never',
    cookieless_mode: 'never',
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    capture_heatmaps: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_performance: false,
    capture_exceptions: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_conversations: true,
    disable_product_tours: true,
    disable_web_experiments: true,
    opt_in_site_apps: false,
    advanced_disable_flags: true,
    advanced_disable_toolbar_metrics: true,
    disable_external_dependency_loading: true,
    disableDeviceModel: true,
    internal_or_test_user_hostname: null,
    save_campaign_params: false,
    save_referrer: false,
    mask_all_text: true,
    mask_all_element_attributes: true,
    disable_capture_url_hashes: true,
    get_current_url: () => pageURL(location.href),
    api_transport: 'fetch',
    disable_beacon: true,
    request_batching: false,
    disable_compression: true,
    fetch_options: { signal: transport.signal, credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true },
    before_send: event => {
      try {
        if (blocked()) { stop(); return null; }
        const current = readState(), now = Date.now();
        if (!validState(current, now) || now - current.last >= IDLE || sent >= 400) return null;
        const clean = sanitizeEvent(event, current, location.href, now);
        if (!clean) return null;
        clean.properties.token = TOKEN;
        sent++;
        return clean;
      } catch { stop(); return null; }
    },
  });

  setStatus('PostHog analytics is on for this browser. Click above to turn it off.');
  capture('$pageview');

  // Delegated trusted click handler: never prevents default or delays navigation.
  document.addEventListener('click', event => {
    if (!event.isTrusted) return;
    const filterBtn = event.target.closest?.('button[data-filter-status], button[data-filter-blob], button[data-filter-redist], button[data-filter-gate]');
    if (filterBtn) {
      const pair = [
        ['status', filterBtn.getAttribute('data-filter-status')],
        ['blob', filterBtn.getAttribute('data-filter-blob')],
        ['redist', filterBtn.getAttribute('data-filter-redist')],
        ['gate', filterBtn.getAttribute('data-filter-gate')],
      ].find(([, v]) => v !== null);
      if (pair) {
        update(false).then(ready => {
          if (ready) capture('matrix_filter', { filter_group: pair[0], filter_value: pair[1] });
        }).catch(stop);
      }
      return;
    }

    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const destination = outbound(link.href, location.href);
    if (!destination) return;
    const placement = link.closest('header')
      ? 'header'
      : link.closest('.hero')
        ? 'hero'
        : link.closest('footer')
          ? 'footer'
          : 'content';
    update(false).then(ready => {
      if (ready) capture('outbound_click', { destination, placement });
    }).catch(stop);
  });

  const trackedSections = [...document.querySelectorAll('main > section[id]')];
  const visibility = new Map();
  function pickSection() {
    measure();
    let bestId = null, bestRatio = 0;
    for (const node of trackedSections) {
      const ratio = visibility.get(node) || 0;
      if (ratio >= 0.25 && ratio > bestRatio) {
        bestRatio = ratio;
        bestId = node.id;
      }
    }
    if (bestId !== section) {
      flush();
      section = bestId;
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) visibility.set(entry.target, entry.intersectionRatio);
    pickSection();
  }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
  trackedSections.forEach(node => observer.observe(node));

  let lastWrite = 0;
  function interact(event) {
    if (!event.isTrusted || !visible()) return;
    measure();
    activity = performance.now();
    if (Date.now() - lastWrite >= 1000) {
      lastWrite = Date.now();
      update(false).catch(stop);
    }
  }

  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(name =>
    document.addEventListener(name, interact, { passive: true, capture: true }),
  );
  document.addEventListener('visibilitychange', () => {
    flush();
    if (visible()) activity = performance.now();
  });
  addEventListener('blur', flush);
  addEventListener('focus', () => {
    measure();
    activity = performance.now();
    update(false).catch(stop);
  });
  addEventListener('pagehide', () => {
    flush();
    capture('$pageleave');
  });
  addEventListener('pageshow', event => {
    if (event.persisted) {
      measure();
      activity = performance.now();
      update(false).catch(stop);
    }
  });

  const timer = setInterval(() => {
    if (blocked()) {
      stop();
      clearInterval(timer);
      observer.disconnect();
      return;
    }
    measure();
    if (performance.now() - activity >= 30000 && elapsed) flush();
  }, 1000); // Local timing only: no network heartbeat.

  pickSection();
}
