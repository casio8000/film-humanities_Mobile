/* FRAME ATLAS v14.20 — failure-safe split data bootstrap.
 * Public editorial reference data only. Does not read or write personal records.
 * Candidate only; remote Cloudflare release is not published/configured yet.
 */
(function (window, document) {
  'use strict';
  const CONFIG = Object.freeze({
    release: 'v14.20',
    immutableReleasePath: '/frame-atlas/data/fa-data-14.20-r01-studio-sym-place-refs-20261121/',
    localAssetPath: 'assets/editorial-reference-runtime-v14.20-r01.json',
    fileName: 'assets/editorial-reference-runtime-v14.20-r01.json',
    sha256: '5c8acfe177302aaf7e121cbdb298980d82f9b3ba844bd59d2c5e1c69302b5d9e',
    expectedMajorCategories: 12,
    expectedReferenceRecords: 412,
    maxBytes: 5 * 1024 * 1024,
    requestTimeoutMs: 12000
  });
  const statusNode = document.getElementById('galleryDataStatus');
  const LKG_CACHE = 'fa3-public-editorial-reference-v14.20-r01';

  function setStatus(message, failed) {
    if (!statusNode) return;
    statusNode.textContent = message;
    statusNode.hidden = false;
    statusNode.classList.toggle('is-error', !!failed);
  }
  function toHex(buffer) {
    return Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2, '0')).join('');
  }
  function lkgRequest() {
    if (!window.location || !window.location.origin || window.location.origin === 'null') return null;
    return new Request(new URL('/__fa-public-data__/' + CONFIG.fileName, window.location.origin).href);
  }
  function primaryUrl() {
    const base = String(window.FRAME_ATLAS_DATA_BASE_URL || '').trim().replace(/\/+$/, '');
    const path = base ? base + CONFIG.immutableReleasePath + CONFIG.fileName : CONFIG.localAssetPath;
    const url = new URL(path, window.location.href);
    if (url.origin !== window.location.origin && url.protocol !== 'https:') {
      throw new Error('Cross-origin data origin must use HTTPS.');
    }
    return url.href;
  }
  function validatePayload(data) {
    if (!data || typeof data !== 'object') throw new Error('JSON root is not an object.');
    if (!Array.isArray(data.majorCategories) || data.majorCategories.length !== CONFIG.expectedMajorCategories) throw new Error('Major category schema/count mismatch.');
    if (!Array.isArray(data.subcategories) || !data.subcategories.length) throw new Error('Subcategory data is missing.');
    if (!data.facets || typeof data.facets !== 'object') throw new Error('Facet data is missing.');
    if (!Array.isArray(data.references) || data.references.length !== CONFIG.expectedReferenceRecords) throw new Error('Reference record count mismatch.');
    const ids = data.references.map(x => x && x.id).filter(Boolean);
    if (ids.length !== data.references.length || new Set(ids).size !== ids.length) throw new Error('Reference IDs are missing or duplicated.');
    if (!Array.isArray(data.frameAtlasCategoryMap)) throw new Error('FRAME ATLAS category map is missing.');
    return data;
  }
  async function decodeAndVerify(bytes, source) {
    if (!bytes || bytes.byteLength <= 0 || bytes.byteLength > CONFIG.maxBytes) throw new Error(source + ': data size outside accepted limit.');
    if (!window.crypto || !window.crypto.subtle || typeof window.crypto.subtle.digest !== 'function') throw new Error('SHA-256 verification unavailable in this browser context.');
    const actualHash = toHex(await window.crypto.subtle.digest('SHA-256', bytes));
    if (actualHash !== CONFIG.sha256) throw new Error(source + ': SHA-256 mismatch.');
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return validatePayload(JSON.parse(text));
  }
  async function fetchAndVerify(url) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    let timeoutId = 0;
    const request = (async function () {
      const response = await fetch(url, {
        method: 'GET', mode: 'cors', credentials: 'omit', cache: 'force-cache',
        headers: { 'Accept': 'application/json' },
        signal: controller ? controller.signal : undefined
      });
      if (!response || !response.ok) throw new Error('Editorial data request failed: ' + (response ? response.status : 'no response'));
      return response.arrayBuffer();
    })();
    const timeout = new Promise(function (_resolve, reject) {
      timeoutId = setTimeout(function () {
        reject(new Error('Editorial data request timed out after ' + CONFIG.requestTimeoutMs + 'ms.'));
        if (controller) { try { controller.abort(); } catch (_error) {} }
      }, CONFIG.requestTimeoutMs);
    });
    let bytes;
    try {
      bytes = await Promise.race([request, timeout]);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
    const data = await decodeAndVerify(bytes, 'network');
    await saveLastKnownGood(bytes);
    return data;
  }
  async function saveLastKnownGood(bytes) {
    try {
      if (!window.caches || typeof window.caches.open !== 'function') return;
      const key = lkgRequest();
      if (!key) return;
      const cache = await window.caches.open(LKG_CACHE);
      await cache.put(key, new Response(bytes.slice(0), {
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-FA-Release': CONFIG.release, 'X-FA-SHA256': CONFIG.sha256 }
      }));
    } catch (error) {
      // Public-data cache is best-effort; a valid network response remains usable.
    }
  }
  async function loadLastKnownGood() {
    if (!window.caches || typeof window.caches.open !== 'function') throw new Error('No last-known-good public-data cache available.');
    const key = lkgRequest();
    if (!key) throw new Error('No origin for last-known-good public-data cache.');
    const cache = await window.caches.open(LKG_CACHE);
    const response = await cache.match(key);
    if (!response) throw new Error('No last-known-good public-data entry.');
    return decodeAndVerify(await response.arrayBuffer(), 'last-known-good cache');
  }

  setStatus('분류·참고자료 데이터 연결 중입니다. 정적 미리보기는 먼저 표시됩니다.', false);
  window.FRAME_ATLAS_EDITORIAL_DATA_CONFIG = CONFIG;
  window.FRAME_ATLAS_EDITORIAL_DATA_READY = (async function () {
    let networkError;
    try {
      return await fetchAndVerify(primaryUrl());
    } catch (error) {
      networkError = error;
    }
    // If an immutable Cloudflare origin is configured but unreachable/CORS-blocked,
    // try the same-origin bundled copy before the last-known-good cache.
    if (window.FRAME_ATLAS_DATA_BASE_URL) {
      try { return await fetchAndVerify(new URL(CONFIG.localAssetPath, window.location.href).href); }
      catch (fallbackError) { networkError = new Error(String(networkError && networkError.message || networkError) + ' | bundled fallback: ' + String(fallbackError && fallbackError.message || fallbackError)); }
    }
    try { return await loadLastKnownGood(); }
    catch (cacheError) {
      throw new Error(String(networkError && networkError.message || networkError) + ' | cache fallback: ' + String(cacheError && cacheError.message || cacheError));
    }
  })().then(function (data) {
    if (statusNode) statusNode.hidden = true;
    return data;
  }).catch(function (error) {
    setStatus('분류 데이터 연결 또는 검증에 실패했습니다. 정적 미리보기와 원문 링크는 유지되며 검색·필터는 사용할 수 없습니다. (' + String(error && error.message || error) + ')', true);
    document.documentElement.classList.add('gallery-data-unavailable');
    throw error;
  });
})(window, document);
