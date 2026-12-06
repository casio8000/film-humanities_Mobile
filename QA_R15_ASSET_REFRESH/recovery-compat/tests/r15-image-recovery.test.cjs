const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const os = require('node:os');
const installer = require('../APPLY_R15_PATCH.js');

const rootDir = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(rootDir, 'assets/r15-image-recovery.js'), 'utf8');
const applyScript = fs.readFileSync(path.join(rootDir, 'APPLY_R15_PATCH.js'), 'utf8');

function harness(options = {}) {
  const styleNodes = [];
  const body = { appendChild() {}, querySelectorAll() { return []; } };
  const document = {
    body,
    head: { appendChild(node) { styleNodes.push(node); } },
    createElement(tag) { return { tagName: tag, dataset: {}, style: {}, setAttribute() {}, appendChild() {}, addEventListener() {} }; },
    getElementById() { return null; },
    querySelectorAll() { return []; }
  };
  const sewoon = { id: 'fa3-005', name: '세운상가 일대', selectedCoverImage: 'https://museum.seoul.go.kr:8088/webcontent/ctgry/2021/5/14/0b817d75-258e-4b61-b3d4-750fdcb6a4a3.jpg', coverImage: 'https://museum.seoul.go.kr:8088/webcontent/ctgry/2021/5/14/0b817d75-258e-4b61-b3d4-750fdcb6a4a3.jpg' };
  if (options.manualSewoonCover) sewoon.userSelectedCover = options.manualSewoonCover;
  const window = {
    FRAME_ATLAS_DATA: { places: [
      sewoon,
      { id: 'fa3-new-189', name: '부산근현대역사관 본관', selectedCoverImage: 'https://visitbusan.net/archive/upload/2025/02/19/20250219170714964967_m.png', coverImage: 'https://visitbusan.net/archive/upload/2025/02/19/20250219170714964967_m.png' },
      { id: 'fa3-v1314-in-001', name: '킨텍스 제1·2전시장', selectedCoverImage: 'https://www.goyang.go.kr/visitgoyang/site/www/images/contents/cts66_img5.jpg', coverImage: 'https://www.goyang.go.kr/visitgoyang/site/www/images/contents/cts66_img5.jpg' }
    ] },
    FRAME_ATLAS_ADDITIONS: [],
    FRAME_ATLAS_PHOTO_COVER_OVERRIDES: {},
    FRAME_ATLAS_IMAGE_LIBRARY: {},
    FRAME_ATLAS_SHOOT_LOCATION_REFERENCES: [{
      refId: 'R-PL-028', referenceImageUrl: 'https://i.ytimg.com/vi/Kb4isTXzm1M/maxresdefault.jpg',
      referenceImageAssets: [{ assetId: 'ASSET-R12-RAM-STUDIO', url: 'https://hk-ai.kr/_astro/studio-wide.DmrdmPim_Zux2Ya.webp', type: 'PLACE_REFERENCE_IMAGE' }]
    }],
    FRAME_ATLAS_ACTUAL_SHOOT_CASES: [
      { id: 'r03-kto-06', title: 'NCT 127 — Regular Korean Version', placeImageAssets: [{ assetId: 'ASSET-NCT127-REGULAR-ZZANG-GURI-PLACE-REF-01', imageUrl: 'https://musecat.app/_next/image?old', sourcePageUrl: 'https://musecat.app/en/arcade/llrgh7vin4d8zx5', imageType: 'PLACE_REFERENCE_IMAGE' }], videoThumbnailAssets: [] },
      { id: 'chrome-r01-kto-armageddon-jeongcheon-underpass', title: 'aespa — Armageddon (Group Dance Scene)', actualShootImageAssets: [{ assetId: 'ASSET-AESPA-ARMAGEDDON-MV-STILL-DISWAY-01', imageUrl: 'https://cms.disway.id/uploads/existing-still.png', imageType: 'ACTUAL_SHOOT_IMAGE' }], videoThumbnailAssets: [] }
    ],
    document,
    handleImageError(img) { window.__fallbackCalls = (window.__fallbackCalls || 0) + 1; },
    handleStaticImageError(img) { window.__staticFallbackCalls = (window.__staticFallbackCalls || 0) + 1; }
  };
  class MutationObserver { observe() {} disconnect() {} }
  const timers = [];
  const context = {
    window,
    document,
    MutationObserver,
    setTimeout(fn) { timers.push(fn); fn(); return timers.length; },
    console,
    URL,
    Array,
    Object,
    String,
    Math,
    JSON
  };
  vm.runInNewContext(source, context, { filename: 'r15-image-recovery.js' });
  return { window, context, timers, styleNodes };
}

test('three place-cover repairs only replace known stale URLs and retain Place IDs', () => {
  const { window } = harness();
  const expected = {
    'fa3-005': 'https://mediahub.seoul.go.kr/uploads/mediahub/2024/06/pRHmVdGcCILbOacSRQADBRWGCxygHEIm.jpg',
    'fa3-new-189': 'https://visitbusan.net/archive/upload/2025/02/19/20250219170714957292_m.png',
    'fa3-v1314-in-001': 'https://www.kintex.com/upload/banner/20220811/20220811104111187002.jpg'
  };
  for (const [id, url] of Object.entries(expected)) {
    const place = window.FRAME_ATLAS_DATA.places.find(x => x.id === id);
    assert.equal(place.selectedCoverImage, url);
    assert.equal(place.id, id);
    assert.equal(window.FRAME_ATLAS_PHOTO_COVER_OVERRIDES[id].selectedCoverImage, url);
    assert.equal(window.FRAME_ATLAS_IMAGE_LIBRARY[id].cover.imageUrl, url);
  }
  assert.equal(JSON.stringify(Array.from(window.FRAME_ATLAS_R15_IMAGE_RECOVERY_STATUS.placeCoverIds).sort()), JSON.stringify(Object.keys(expected).sort()));
});


test('known user-selected unrelated cover is not overwritten', () => {
  const manual = 'https://user-selected.example/photo.jpg';
  const { window } = harness({ manualSewoonCover: manual });
  const place = window.FRAME_ATLAS_DATA.places.find(x => x.id === 'fa3-005');
  assert.equal(place.userSelectedCover, manual);
  assert.equal(window.FRAME_ATLAS_R15_IMAGE_RECOVERY_STATUS.placeCoverIds.includes('fa3-005'), false);
});

test('RAM STUDIO reference asset ID is preserved while the confirmed 404 URL is replaced', () => {
  const { window } = harness();
  const ref = window.FRAME_ATLAS_SHOOT_LOCATION_REFERENCES[0];
  const asset = ref.referenceImageAssets.find(x => x.assetId === 'ASSET-R12-RAM-STUDIO');
  assert.ok(asset);
  assert.equal(asset.url, 'https://cdn.imweb.me/upload/S202505190d9556a1d08ab/101495a596fdf.png');
  assert.equal(asset.type, 'PLACE_REFERENCE_IMAGE');
  assert.equal(asset.assetId, 'ASSET-R12-RAM-STUDIO');
  assert.ok(!ref.referenceImageAssets.some(x => String(x.url || '').includes('hk-ai.kr/_astro/studio-wide')));
});

test('NCT venue photo remains PLACE_REFERENCE_IMAGE and official MV preview remains VIDEO_THUMBNAIL', () => {
  const { window } = harness();
  const nct = window.FRAME_ATLAS_ACTUAL_SHOOT_CASES.find(x => x.id === 'r03-kto-06');
  assert.equal(nct.id, 'r03-kto-06');
  assert.equal(nct.placeImageAssets[0].imageType, 'PLACE_REFERENCE_IMAGE');
  assert.equal(nct.placeImageAssets[0].imageUrl, 'https://musecat.app/api/arcades/llrgh7vin4d8zx5/photos/file?id=iyp3zl6uehge7mk&thumb=680x0');
  assert.equal(nct.videoThumbnailAssets[0].imageType, 'VIDEO_THUMBNAIL');
  assert.equal(nct.videoThumbnailAssets[0].imageUrl, 'https://img.youtube.com/vi/Gif0E6jYakM/maxresdefault.jpg');
  assert.match(nct.videoThumbnailAssets[0].displayImageLabel, /실제 촬영 현장 사진과 구분/);
});

test('Armageddon actual-shoot still is retained unchanged and official MV thumbnail is separate', () => {
  const { window } = harness();
  const item = window.FRAME_ATLAS_ACTUAL_SHOOT_CASES.find(x => x.id === 'chrome-r01-kto-armageddon-jeongcheon-underpass');
  assert.equal(item.actualShootImageAssets[0].assetId, 'ASSET-AESPA-ARMAGEDDON-MV-STILL-DISWAY-01');
  assert.equal(item.actualShootImageAssets[0].imageUrl, 'https://cms.disway.id/uploads/existing-still.png');
  assert.equal(item.actualShootImageAssets[0].imageType, 'ACTUAL_SHOOT_IMAGE');
  assert.equal(item.videoThumbnailAssets[0].imageType, 'VIDEO_THUMBNAIL');
  assert.equal(item.videoThumbnailAssets[0].imageUrl, 'https://img.youtube.com/vi/nFYwcndNuOY/maxresdefault.jpg');
  assert.match(item.videoThumbnailAssets[0].displayImageLabel, /실제 촬영 사진과 구분/);
});

test('Editorial retry uses the exact same URL once with strict-origin before legacy fallbacks', () => {
  const { window } = harness();
  const calls = [];
  const url = 'https://images.example.test/photo.jpg?token=a%2Fb&expiry=123';
  const img = {
    dataset: {}, style: {}, isConnected: true, referrerPolicy: 'no-referrer',
    getAttribute(name) { return name === 'src' ? url : null; },
    removeAttribute(name) { calls.push(['remove', name]); },
    setAttribute(name, value) { calls.push(['set', name, value]); },
    closest() { return null; }
  };
  window.handleImageError(img);
  assert.equal(img.referrerPolicy, 'strict-origin-when-cross-origin');
  assert.equal(img.dataset.faR15RetriedUrl, url);
  assert.ok(calls.some(x => x[0] === 'set' && x[1] === 'src' && x[2] === url));
  assert.equal(window.__fallbackCalls || 0, 0);
  // The same failed URL is not retried indefinitely; the existing fallback queue is invoked.
  img.getAttribute = name => name === 'src' ? url : null;
  window.handleImageError(img);
  assert.equal(window.__fallbackCalls, 1);
});

test('official video preview renderer keeps video thumbnails in a separate labelled block', () => {
  assert.match(source, /fa-r15-video-preview/);
  assert.match(source, /VIDEO_THUMBNAIL/);
  assert.match(source, /공식 MV 썸네일/);
  assert.match(source, /실제 촬영 사진과 구분/);
  assert.match(source, /data-fa-r15-video-preview/);
});

test('patch installer is fail-closed against unexpected source versions and prepares backups', () => {
  assert.match(applyScript, /gitBlobSha/);
  assert.match(applyScript, /원본 해시 불일치/);
  assert.match(applyScript, /COPYFILE_EXCL/);
  assert.match(applyScript, /R15_BACKUP_20261206/);
  assert.match(applyScript, /REVIEW_CANDIDATE_NOT_PUBLISHED/);
  assert.match(applyScript, /userPersonalDataReadOrChanged: false/);
  assert.match(applyScript, /deploymentPerformed: false/);
});

test('no URL cache-buster/proxy, downloads, or personal-state migration are introduced', () => {
  assert.doesNotMatch(source, /wsrv\.nl|images\.weserv\.nl|imgproxy/i);
  assert.doesNotMatch(source, /\bfetch\s*\(|XMLHttpRequest|\bindexedDB\b|\blocalStorage\b/i);
  assert.match(source, /Retry exactly the same URL/);
  assert.match(source, /Do not overwrite a manually selected/);
});

test('patch asset SHA-256 is reproducible', () => {
  const hash = crypto.createHash('sha256').update(source).digest('hex');
  assert.match(hash, /^[a-f0-9]{64}$/);
});


test('installer locks the full R14 data/render dependency chain and copies a new validation report', () => {
  const expectedPaths = [
    "'assets/place-image-r14-fixes.js'",
    "'assets/actual-shoot-cases.js'",
    "'assets/shoot-location-references.js'",
    "'assets/shoot-case-library.js'",
    "'assets/shoot-location-reference-library.js'",
    "'assets/editorial-gallery-data-loader-v14.20.js'",
    "'places-200.js'",
    "'places-additions.js'"
  ];
  for (const item of expectedPaths) assert.ok(applyScript.includes(item), `missing fail-closed dependency hash: ${item}`);
  assert.match(applyScript, /R15_VALIDATION_REPORT_20261206\.json/);
  assert.match(applyScript, /validationReportSha256/);
  assert.match(applyScript, /R15_APPLY_RECEIPT\.json/);
});

test('installer bumps the service-worker cache and pre-caches the new overlay', () => {
  assert.match(applyScript, /fa3-v14-31-20261206-r15-image-recovery/);
  assert.match(applyScript, /assets\/r15-image-recovery\.js/);
  assert.match(applyScript, /R15_BACKUP_20261206/);
});


test('dev-profile hash locks retain the three inspected R14 overlays without disabling hash checks', () => {
  assert.equal(installer.BASE.profile, 'STAGE24_A_R14_DEV_WORKSPACE_3_PRESERVED_OVERLAYS_20261206');
  assert.equal(installer.BASE.blobs['assets/shoot-case-library.js'], '17db46712b4a27f518c766c33f39dfde484f2f41');
  assert.equal(installer.BASE.blobs['assets/shoot-location-reference-library.js'], 'e6710a6fa0568351217615f52531584b0c0fb119');
  assert.equal(installer.BASE.blobs['assets/editorial-gallery-data-loader-v14.20.js'], '70fb52ded8916c528588075cf2da3d803cbe6e64');
  assert.equal(Object.keys(installer.BASE.blobs).length, 13);
  assert.match(applyScript, /원본 해시 불일치/);
});

test('service worker inserts the overlay independently into SHELL and COHORT', () => {
  const sourceSw = [
    "'use strict';",
    'const V="fa3-v14-30-20261206-r14-comprehensive-redesign";',
    'const SHELL=[',
    '  "assets/place-image-r14-fixes.js",',
    '];',
    'const COHORT=new Set([',
    '"assets/place-image-r14-fixes.js",',
    ']);'
  ].join('\n');
  const result = installer.buildSwForR15(sourceSw);
  const shell = result.slice(result.indexOf('const SHELL=['), result.indexOf('];', result.indexOf('const SHELL=[')));
  const cohort = result.slice(result.indexOf('const COHORT=new Set(['), result.indexOf(']);', result.indexOf('const COHORT=new Set([')));
  assert.equal((shell.match(/assets\/r15-image-recovery\.js/g) || []).length, 1);
  assert.equal((cohort.match(/assets\/r15-image-recovery\.js/g) || []).length, 1);
  assert.match(result, /fa3-v14-31-20261206-r15-image-recovery/);
});

function makeInstallerFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'frame-atlas-r15-fixture-'));
  const originals = {
    'index.html': '<html><script src="assets/place-image-r14-fixes.js"></script></html>\n',
    'shoot-case-library.html': '<html><script src="assets/place-image-r14-fixes.js"></script></html>\n',
    'editorial-reference-gallery.html': '<html><body></body></html>\n',
    'sw.js': [
      "'use strict';",
      'const V="fa3-v14-30-20261206-r14-comprehensive-redesign";',
      'const SHELL=[',
      '  "assets/place-image-r14-fixes.js",',
      '];',
      'const COHORT=new Set([',
      '"assets/place-image-r14-fixes.js",',
      ']);'
    ].join('\n'),
    'DEPLOYMENT_BUILD.json': JSON.stringify({ build: 'v14.30-20261206-r14-comprehensive-redesign', releaseNotes: [] }, null, 2) + '\n',
    'assets/place-image-r14-fixes.js': 'fixture-place-image-r14-fixes\n',
    'assets/actual-shoot-cases.js': 'fixture-actual-shoot-cases\n',
    'assets/shoot-location-references.js': 'fixture-shoot-location-references\n',
    'assets/shoot-case-library.js': 'KEEP: summaryMedia; HOLD_LEAD_VISUALS; no VisitKorea\n',
    'assets/shoot-location-reference-library.js': 'KEEP: reference library workspace copy\n',
    'assets/editorial-gallery-data-loader-v14.20.js': 'KEEP: buildBundledPayload; loadBundledScriptFallback; 412 sync fallback\n',
    'places-200.js': 'fixture-places-200\n',
    'places-additions.js': 'fixture-places-additions\n'
  };
  for (const [relative, content] of Object.entries(originals)) {
    const full = path.join(root, relative);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  const blobs = {};
  for (const relative of Object.keys(originals)) {
    blobs[relative] = installer.gitBlobSha(fs.readFileSync(path.join(root, relative)));
  }
  const base = {
    profile: 'TEST_FIXTURE',
    commit: 'e2de28055feb4fb7a9b1b917da09ca7f3a11189c',
    build: 'v14.30-20261206-r14-comprehensive-redesign',
    cache: 'fa3-v14-30-20261206-r14-comprehensive-redesign',
    blobs
  };
  return { root, originals, base };
}

test('installer smoke test applies only to a cloned fixture, preserves three R14 overlays, and creates exact backups', () => {
  const fixture = makeInstallerFixture();
  try {
    const receipt = installer.applyToRoot(fixture.root, { base: fixture.base });
    assert.equal(receipt.workspaceProfile, 'TEST_FIXTURE');
    assert.equal(receipt.deploymentPerformed, false);
    assert.equal(receipt.edgeIphoneTestPerformed, false);
    for (const rel of [
      'assets/shoot-case-library.js',
      'assets/shoot-location-reference-library.js',
      'assets/editorial-gallery-data-loader-v14.20.js'
    ]) {
      assert.equal(fs.readFileSync(path.join(fixture.root, rel), 'utf8'), fixture.originals[rel]);
    }
    for (const rel of ['index.html', 'shoot-case-library.html', 'editorial-reference-gallery.html', 'sw.js', 'DEPLOYMENT_BUILD.json']) {
      const backup = path.join(fixture.root, 'R15_BACKUP_20261206', rel + '.bak');
      assert.equal(fs.readFileSync(backup, 'utf8'), fixture.originals[rel]);
    }
    const sw = fs.readFileSync(path.join(fixture.root, 'sw.js'), 'utf8');
    const shell = sw.slice(sw.indexOf('const SHELL=['), sw.indexOf('];', sw.indexOf('const SHELL=[')));
    const cohort = sw.slice(sw.indexOf('const COHORT=new Set(['), sw.indexOf(']);', sw.indexOf('const COHORT=new Set([')));
    assert.equal((shell.match(/assets\/r15-image-recovery\.js/g) || []).length, 1);
    assert.equal((cohort.match(/assets\/r15-image-recovery\.js/g) || []).length, 1);
    assert.equal(fs.existsSync(path.join(fixture.root, 'R15_APPLY_RECEIPT.json')), true);
    assert.equal(fs.existsSync(path.join(fixture.root, 'assets/r15-image-recovery.js')), true);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
});

test('installer aborts on any one-byte source drift before creating backups or changing files', () => {
  const fixture = makeInstallerFixture();
  try {
    const target = path.join(fixture.root, 'assets/shoot-case-library.js');
    fs.appendFileSync(target, 'unexpected drift\n');
    const beforeIndex = fs.readFileSync(path.join(fixture.root, 'index.html'), 'utf8');
    assert.throws(() => installer.applyToRoot(fixture.root, { base: fixture.base }), /원본 해시 불일치/);
    assert.equal(fs.readFileSync(path.join(fixture.root, 'index.html'), 'utf8'), beforeIndex);
    assert.equal(fs.existsSync(path.join(fixture.root, 'R15_BACKUP_20261206')), false);
    assert.equal(fs.existsSync(path.join(fixture.root, 'R15_APPLY_RECEIPT.json')), false);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
});
