(function initializeConsentMode(windowObject) {
  'use strict';

  if (windowObject.PBTConsent?.apiVersion === '2') return;

  const STORAGE_KEY = 'pbt_consent_choice_v2';
  const POLICY_VERSION = '2026-08-28';
  const VALID_CHOICES = new Set(['all', 'necessary']);
  const requestedTagManagerContainers = new Set();
  const loadedTagManagerContainers = new Set();

  windowObject.dataLayer = windowObject.dataLayer || [];
  const gtag = function gtag() {
    windowObject.dataLayer.push(arguments);
  };

  const consentStateFor = choice => ({
    ad_storage: choice === 'all' ? 'granted' : 'denied',
    analytics_storage: choice === 'all' ? 'granted' : 'denied',
    ad_user_data: choice === 'all' ? 'granted' : 'denied',
    ad_personalization: choice === 'all' ? 'granted' : 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted'
  });

  const readStoredChoice = () => {
    try {
      const stored = JSON.parse(windowObject.localStorage.getItem(STORAGE_KEY) || 'null');
      if (
        stored
        && stored.policyVersion === POLICY_VERSION
        && VALID_CHOICES.has(stored.choice)
      ) {
        return stored.choice;
      }
      if (stored) windowObject.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // A denied or unavailable storage API leaves the visitor unselected.
    }
    return null;
  };

  let currentChoice = readStoredChoice();

  const loadRequestedTagManagers = () => {
    if (currentChoice !== 'all' || !windowObject.document?.createElement) return false;

    requestedTagManagerContainers.forEach(containerId => {
      if (loadedTagManagerContainers.has(containerId)) return;

      loadedTagManagerContainers.add(containerId);
      windowObject.dataLayer.push({
        'gtm.start': new Date().getTime(),
        event: 'gtm.js'
      });

      const script = windowObject.document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
      script.dataset.pbtGtmContainer = containerId;
      (windowObject.document.head || windowObject.document.documentElement).appendChild(script);
    });

    return true;
  };

  const loadTagManager = containerId => {
    const normalized = String(containerId || '').trim();
    if (!/^GTM-[A-Z0-9]+$/i.test(normalized)) return false;
    requestedTagManagerContainers.add(normalized.toUpperCase());
    return loadRequestedTagManagers();
  };

  // This file is loaded synchronously before GTM on every HTML page.
  gtag('consent', 'default', consentStateFor('necessary'));
  gtag('set', 'ads_data_redaction', true);
  if (currentChoice) gtag('consent', 'update', consentStateFor(currentChoice));

  const setChoice = choice => {
    if (!VALID_CHOICES.has(choice)) return false;

    currentChoice = choice;
    try {
      windowObject.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        choice,
        policyVersion: POLICY_VERSION,
        updatedAt: new Date().toISOString()
      }));
    } catch {
      // The consent update still applies to the current page when storage fails.
    }

    gtag('consent', 'update', consentStateFor(choice));
    if (choice === 'all') loadRequestedTagManagers();
    windowObject.dataLayer.push({
      event: 'consent_choice_updated',
      consent_choice: choice,
      consent_policy_version: POLICY_VERSION
    });

    if (typeof windowObject.dispatchEvent === 'function' && typeof windowObject.CustomEvent === 'function') {
      windowObject.dispatchEvent(new windowObject.CustomEvent('pbt:consent-updated', {
        detail: { choice, policyVersion: POLICY_VERSION }
      }));
    }

    return true;
  };

  windowObject.PBTConsent = Object.freeze({
    apiVersion: '2',
    policyVersion: POLICY_VERSION,
    storageKey: STORAGE_KEY,
    getChoice: () => currentChoice,
    hasMeasurementConsent: () => currentChoice === 'all',
    loadTagManager,
    setChoice
  });
})(window);
