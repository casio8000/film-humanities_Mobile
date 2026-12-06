/* Stage24: verified representative photos and deterministic image states. */
(function (root) {
  'use strict';
  if (!root) return;

  var museumUrl = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/MMCA_Seoul.jpg/960px-MMCA_Seoul.jpg';
  var museumPage = 'https://commons.wikimedia.org/wiki/File:MMCA_Seoul.jpg';
  var museumLicense = 'https://creativecommons.org/licenses/by/4.0/';
  var centreUrl = '';
  var centrePage = 'https://www.executivecentre.co.kr/office-space/seoul-seoul-finance-center/';

  var library = root.FRAME_ATLAS_IMAGE_LIBRARY || (root.FRAME_ATLAS_IMAGE_LIBRARY = {});
  var museumEntry = library['fa3-012'] || (library['fa3-012'] = { candidates: [], storage: 'external-url' });
  museumEntry.cover = {
    src: museumUrl,
    imageUrl: museumUrl,
    title: '국립현대미술관 서울관 전경',
    sourcePageUrl: museumPage,
    sourceName: '서울연구원 / Wikimedia Commons',
    author: '서울연구원',
    attributionText: '서울연구원, 「MMCA Seoul.jpg」, Wikimedia Commons, CC BY 4.0',
    rights: 'CC BY 4.0',
    rightsUrl: museumLicense,
    rightsLabel: 'CC BY 4.0 · 서울연구원 표기와 출처·라이선스 링크 필요',
    placeMatch: 'confirmed',
    role: 'selected_cover'
  };

  var centreEntry = library['fa3-v1404-rpl-077'] || (library['fa3-v1404-rpl-077'] = { candidates: [], storage: 'external-url' });
  centreEntry.cover = {
    src: centreUrl,
    imageUrl: centreUrl,
    title: '디이그제큐티브센터 서울파이낸스센터 코워킹 라운지',
    sourcePageUrl: centrePage,
    sourceName: '디이그제큐티브센터 서울파이낸스센터 공식 페이지',
    placeMatch: 'confirmed',
    rights: 'unknown',
    rightsLabel: '공식 지점 이미지 · 재사용 및 상업 이용 권리 미확인',
    role: 'representative_photo_candidate'
  };
  centreEntry.candidates = [{
    src: centreUrl,
    imageUrl: centreUrl,
    title: '서울파이낸스센터 코워킹 라운지',
    sourcePageUrl: centrePage,
    sourceName: '디이그제큐티브센터 서울파이낸스센터 공식 페이지',
    placeMatch: 'confirmed',
    status: 'candidate',
    role: 'representative_photo_candidate',
    rights: 'unknown',
    rightsLabel: '공식 지점 이미지 · 재사용 및 상업 이용 권리 미확인'
  }];

  var overrides = root.FRAME_ATLAS_PHOTO_COVER_OVERRIDES || (root.FRAME_ATLAS_PHOTO_COVER_OVERRIDES = {});
  overrides['fa3-012'] = Object.assign({}, overrides['fa3-012'] || {}, {
    photoSourceUrl: museumPage,
    photoMatchEvidence: museumPage,
    photoRightsStatus: 'CC BY 4.0',
    photoRightsLabel: '서울연구원 표기와 Wikimedia Commons 출처·라이선스 링크 필요',
    photoMatchStatus: '국립현대미술관 서울관 전경 확인 · CC BY 4.0',
    photoHold: false
  });
  overrides['fa3-v1404-rpl-077'] = Object.assign({}, overrides['fa3-v1404-rpl-077'] || {}, {
    photoSourceUrl: centrePage,
    photoMatchEvidence: centrePage,
    photoRightsStatus: 'unknown',
    photoRightsLabel: '공식 지점 페이지 및 사진 출처 기록 · 재사용 권리 미확인',
    photoMatchStatus: '서울파이낸스센터 공식 지점 사진 확인 · 사진 이용권 미확인',
    photoHold: false,
    imageCandidates: centreEntry.candidates
  });

  function fallbackFor(img) {
    if (typeof root.imageFallbackElement === 'function') return root.imageFallbackElement(img);
    var parent = img && img.parentElement;
    return parent && (parent.querySelector('.photo-fallback') || parent.querySelector('.recent-thumb-fallback'));
  }
  function updateRuntimeSummary() {
    var target = document.querySelector('[data-fa-photo-runtime-summary]');
    if (!target || typeof root.allPlaces !== 'function' || typeof root.imageUrlsFor !== 'function' || typeof root.imageRuntimeKey !== 'function') return;
    var status = root.FRAME_ATLAS_IMAGE_URL_STATUS || {};
    var places = root.allPlaces();
    var success = 0, failed = 0, unchecked = 0;
    places.forEach(function (place) {
      var urls = root.imageUrlsFor(place) || [];
      var states = urls.map(function (url) { return status[root.imageRuntimeKey(url)] || ''; });
      if (states.indexOf('loaded') >= 0) success++;
      else if (states.indexOf('failed') >= 0) failed++;
      else unchecked++;
    });
    var message = '이번 브라우저 세션 이미지 표시: 성공 ' + success + '곳 · 실패 ' + failed + '곳 · 미확인 ' + unchecked + '곳. URL 지정 건수와 별도 집계합니다.';
    if (target.textContent !== message) target.textContent = message;
  }
  function ensureRuntimeSummary() {
    var explainer = document.querySelector('.fa-home-metric-explainer');
    if (!explainer || explainer.parentElement.querySelector('[data-fa-photo-runtime-summary]')) return;
    var note = document.createElement('p');
    note.className = 'fa-photo-display-status';
    note.setAttribute('role', 'status');
    note.setAttribute('aria-live', 'polite');
    note.setAttribute('data-fa-photo-runtime-summary', '');
    explainer.insertAdjacentElement('afterend', note);
  }
  function showMissing(img) {
    if (img.dataset.faImageState === 'missing') return;
    img.dataset.faImageState = 'missing';
    img.style.display = 'none';
    var fallback = fallbackFor(img);
    if (fallback) {
      fallback.style.display = 'grid';
      fallback.classList.add('is-visible');
      if (fallback.classList.contains('recent-thumb-fallback')) fallback.textContent = '이미지 미확보 · 주소 미지정';
      else {
        var headline = fallback.querySelector('strong');
        var note = fallback.querySelector('.photo-fallback-note,[data-fallback-note],.detail-fallback-note');
        if (headline) headline.textContent = '이미지 미확보 · 주소 미지정';
        if (note) note.textContent = '표시할 이미지 URL이 연결되지 않았습니다. 무관한 사진으로 대체하지 않습니다.';
      }
    }
    updateRuntimeSummary();
  }
  function tryMissingSourceFallback(img) {
    if (img.dataset.faImageState === 'missing') return;
    var queue = [];
    try { queue = JSON.parse(img.dataset.fallbackUrls || '[]'); } catch (_e) {}
    var next = queue.find(function (url) { return typeof url === 'string' && url.trim(); });
    if (!next) { showMissing(img); return; }
    img.dataset.fallbackUrls = JSON.stringify(queue.filter(function (url) { return url !== next; }));
    img.dataset.faImageState = 'retrying';
    img.style.display = 'block';
    img.src = next;
    if (typeof root.scoutImageWatch === 'function') root.scoutImageWatch(img);
  }
  function addRetryControl(img) {
    var fallback = fallbackFor(img);
    if (!fallback || fallback.classList.contains('recent-thumb-fallback')) return;
    var actions = fallback.querySelector('.photo-fallback-actions');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'photo-fallback-actions';
      fallback.appendChild(actions);
    }
    var button = actions.querySelector('.photo-image-retry');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'photo-image-retry';
      button.textContent = '이미지 다시 시도 ↻';
      button.addEventListener('click', function () { retryScoutImage(button); });
      actions.appendChild(button);
    }
    button.hidden = false;
  }
  function retryScoutImage(button) {
    var fallback = button && button.closest('.photo-fallback');
    var parent = fallback && fallback.parentElement;
    var img = parent && parent.querySelector('img[data-fallback-mode]');
    if (!img) return;
    var original = String(img.dataset.scoutOriginalUrl || '').trim();
    var place = typeof root.placeById === 'function' ? root.placeById(img.dataset.placeId || '') : null;
    var urls = place && typeof root.imageFallbackQueueFor === 'function' ? root.imageFallbackQueueFor(place, original) : [];
    if (original) urls.unshift(original);
    try { urls = Array.from(new Set(urls.filter(Boolean))); } catch (_e) {}
    var cache = root.FRAME_ATLAS_IMAGE_URL_STATUS || {};
    if (typeof root.storeImageRuntimeStatus === 'function') urls.forEach(function (url) {
      var key = root.imageRuntimeKey(url);
      root.storeImageRuntimeStatus(url, 'loaded');
      delete cache[key];
    });
    img.dataset.fallbackUrls = JSON.stringify(urls.slice(original ? 1 : 0));
    img.dataset.scoutTried = '[]';
    img.dataset.scoutPolicyRetry = '';
    delete img.dataset.scoutStarted;
    delete img.dataset.scoutTimer;
    img.style.display = 'block';
    fallback.style.display = 'none';
    button.hidden = true;
    if (!original) { tryMissingSourceFallback(img); return; }
    img.dataset.faImageState = 'retrying';
    img.referrerPolicy = 'no-referrer';
    img.src = original;
    if (typeof root.scoutImageWatch === 'function') root.scoutImageWatch(img);
    updateRuntimeSummary();
  }
  root.retryScoutImage = retryScoutImage;

  function installRuntimeFixes() {
    if (root.__faStage24ImageFixesInstalled) return;
    root.__faStage24ImageFixesInstalled = true;
    ensureRuntimeSummary();
    var watch = root.scoutImageWatch;
    if (typeof watch === 'function') root.scoutImageWatch = function (img) {
      if (!img) return;
      var source = String(img.getAttribute('src') || '').trim();
      if (!source) { tryMissingSourceFallback(img); return; }
      img.dataset.faImageState = img.complete && img.naturalWidth > 0 ? 'loaded' : 'loading';
      return watch(img);
    };
    var loaded = root.scoutImageLoaded;
    if (typeof loaded === 'function') root.scoutImageLoaded = function (img) {
      if (img) img.dataset.faImageState = 'loaded';
      var result = loaded(img);
      var fallback = img && fallbackFor(img);
      var retry = fallback && fallback.querySelector('.photo-image-retry');
      if (retry) retry.hidden = true;
      ensureRuntimeSummary();
      updateRuntimeSummary();
      return result;
    };
    var failed = root.scoutImageError;
    if (typeof failed === 'function') root.scoutImageError = function (img) {
      if (img && !String(img.getAttribute('src') || '').trim()) { tryMissingSourceFallback(img); return; }
      var result = failed(img);
      if (img && img.style.display === 'none') {
        img.dataset.faImageState = 'failed';
        var fallback = fallbackFor(img);
        var headline = fallback && fallback.querySelector('strong');
        if (headline) headline.textContent = '이미지 불러오기 실패 · 다시 시도할 수 있습니다';
        addRetryControl(img);
      }
      ensureRuntimeSummary();
      updateRuntimeSummary();
      return result;
    };
    var rootNode = document.querySelector('#appContent') || document.body;
    if (rootNode && 'MutationObserver' in root) new MutationObserver(function () {
      ensureRuntimeSummary();
      updateRuntimeSummary();
      rootNode.querySelectorAll('img[data-fallback-mode]').forEach(function (img) { root.scoutImageWatch(img); });
    }).observe(rootNode, { childList: true, subtree: true });
    document.querySelectorAll('img[data-fallback-mode]').forEach(function (img) { root.scoutImageWatch(img); });
    updateRuntimeSummary();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installRuntimeFixes, { once: true });
  else installRuntimeFixes();
})(window);
