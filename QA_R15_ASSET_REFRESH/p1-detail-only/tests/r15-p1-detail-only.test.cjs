const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const os = require('node:os');
const crypto = require('node:crypto');
const installer = require('../APPLY_R15_P1_FIX.js');

const rootDir = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(rootDir, 'assets/r15-image-recovery.js'), 'utf8');

class Node {
  constructor(tag, className = '') { this.tagName = tag.toUpperCase(); this.className = className; this.dataset = {}; this.style = {}; this.attrs = {}; this.childNodes = []; this.parentNode = null; this.listeners = {}; this.textContent = ''; }
  appendChild(child) { if (child.parentNode) child.parentNode.removeChild(child); child.parentNode = this; this.childNodes.push(child); return child; }
  insertBefore(child, before) { if (child.parentNode) child.parentNode.removeChild(child); child.parentNode = this; const i = before ? this.childNodes.indexOf(before) : -1; if (i < 0) this.childNodes.push(child); else this.childNodes.splice(i, 0, child); return child; }
  removeChild(child) { const i = this.childNodes.indexOf(child); if (i >= 0) this.childNodes.splice(i, 1); child.parentNode = null; return child; }
  setAttribute(k,v) { this.attrs[k] = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { return this.attrs[k] ?? (k === 'data-case-id' ? this.dataset.caseId : null); }
  addEventListener(k,fn) { (this.listeners[k] ||= []).push(fn); }
  matches(selector) { if (selector === '.case-detail-view[data-case-id]') return this.className.split(/\s+/).includes('case-detail-view') && !!this.dataset.caseId; return false; }
  querySelector(selector) {
    const className = selector.startsWith('.') ? selector.slice(1) : '';
    const walk = node => { for (const child of node.childNodes) { if (selector === '.fa-r15-video-preview' && child.className.split(/\s+/).includes('fa-r15-video-preview')) return child; if (selector === '.media-wrap' && child.className.split(/\s+/).includes('media-wrap')) return child; if (selector === '.copy' && child.className.split(/\s+/).includes('copy')) return child; if (selector === '.case-credit' && child.className.split(/\s+/).includes('case-credit')) return child; const found = walk(child); if (found) return found; } return null; };
    return walk(this);
  }
}
function makeCard(type, id) {
  const isDetail = type === 'detail';
  const card = new Node('article', isDetail ? 'case case-detail-view' : 'case case-summary');
  card.dataset.caseId = id;
  const media = new Node('div', 'media-wrap'); card.appendChild(media);
  const copy = new Node('div', 'copy'); card.appendChild(copy);
  copy.appendChild(new Node('small', 'case-credit'));
  return card;
}
function runRuntime() {
  const summary = makeCard('summary', 'r03-kto-06');
  const detail = makeCard('detail', 'r03-kto-06');
  const allSelectors = [];
  const document = {
    body: { appendChild() {}, querySelectorAll() { return []; } },
    head: { appendChild() {} },
    createElement(tag) { return new Node(tag); },
    getElementById() { return null; },
    querySelectorAll(selector) {
      allSelectors.push(selector);
      if (selector === '.visual img, .static-visual img') return [];
      if (selector === '.case-detail-view[data-case-id]') return [detail];
      if (selector === '.case[data-case-id]') return [summary, detail];
      return [];
    }
  };
  const window = {
    document,
    FRAME_ATLAS_DATA: { places: [] }, FRAME_ATLAS_ADDITIONS: [],
    FRAME_ATLAS_SHOOT_LOCATION_REFERENCES: [],
    FRAME_ATLAS_ACTUAL_SHOOT_CASES: [{ id:'r03-kto-06', videoThumbnailAssets:[
      { imageUrl:'https://img.youtube.com/vi/Gif0E6jYakM/maxresdefault.jpg', sourcePageUrl:'https://www.youtube.com/watch?v=Gif0E6jYakM', displayImageLabel:'NCT 127 공식 MV 썸네일 · 실제 촬영과 구분', alternateImageUrls:[] }
    ] }],
    handleImageError() {}, handleStaticImageError() {}
  };
  class MutationObserver { observe() {} }
  const context = { window, document, MutationObserver, setTimeout(fn){ fn(); return 1; }, console, Array, Object, String, Math, JSON };
  vm.runInNewContext(source, context);
  return { summary, detail, allSelectors, window };
}

test('P1 renderer targets only .case-detail-view and never scans summary cards', () => {
  const { summary, detail, allSelectors, window } = runRuntime();
  assert.equal(summary.querySelector('.fa-r15-video-preview'), null, 'summary card has no video preview');
  const preview = detail.querySelector('.fa-r15-video-preview');
  assert.ok(preview, 'detail view gets the video preview');
  assert.ok(detail.querySelector('.copy').childNodes.includes(preview), 'preview stays inside .copy');
  const copyChildren = detail.querySelector('.copy').childNodes;
  assert.ok(copyChildren.indexOf(preview) > copyChildren.findIndex(x => x.className === 'case-credit'), 'preview is placed after .case-credit');
  assert.ok(allSelectors.includes('.case-detail-view[data-case-id]'));
  assert.ok(!allSelectors.includes('.case[data-case-id]'));
  assert.equal(window.FRAME_ATLAS_R15_IMAGE_RECOVERY_STATUS.summaryCardsMutated, false);
  assert.equal(window.FRAME_ATLAS_R15_IMAGE_RECOVERY_STATUS.videoThumbnailsPlacement, 'case-detail-view-only; inside .copy after .case-credit');
});

test('P1 runtime retains the distinct thumbnail role and original media/ID repair logic', () => {
  assert.match(source, /VIDEO_THUMBNAIL/);
  assert.match(source, /ASSET-R15-NCT127-REGULAR-OFFICIAL-MV-THUMB/);
  assert.match(source, /ASSET-R15-AESPA-ARMAGEDDON-OFFICIAL-MV-THUMB/);
  assert.match(source, /querySelectorAll\('\.case-detail-view\[data-case-id\]'\)/);
  assert.doesNotMatch(source, /querySelectorAll\('\.case\[data-case-id\]'\)/);
});

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fa-r15-p1-fixture-'));
  const originalAsset = fs.readFileSync(path.join(rootDir, 'fixtures/r15-image-recovery-v1.js'));
  const sw = [
    "'use strict';",
    `const V="${installer.CURRENT_CACHE}";`,
    'const SHELL=[', '  "assets/r15-image-recovery.js",', '];',
    'const COHORT=new Set([', '  "assets/r15-image-recovery.js",', ']);'
  ].join('\n');
  const manifest = { build: installer.CURRENT_BUILD, cacheKey: installer.CURRENT_CACHE, serviceWorkerCacheKey: installer.CURRENT_CACHE, status:'REVIEW_CANDIDATE_NOT_PUBLISHED', releaseNotes:[] };
  fs.mkdirSync(path.join(root, 'assets'), {recursive:true});
  fs.writeFileSync(path.join(root, 'assets/r15-image-recovery.js'), originalAsset);
  fs.writeFileSync(path.join(root, 'sw.js'), sw);
  fs.writeFileSync(path.join(root, 'DEPLOYMENT_BUILD.json'), JSON.stringify(manifest, null, 2)+'\n');
  return { root, originalAsset, sw, manifest };
}

test('P1 installer applies to an R15 clone, preserves backups, and bumps service-worker cache', () => {
  const f = fixture();
  try {
    const receipt = installer.applyToRoot(f.root);
    assert.equal(receipt.newBuild, installer.NEXT_BUILD);
    assert.equal(receipt.summaryCardsMutated, false);
    assert.equal(receipt.detailViewOnly, true);
    assert.equal(receipt.userPersonalDataReadOrChanged, false);
    const updated = fs.readFileSync(path.join(f.root, 'assets/r15-image-recovery.js'), 'utf8');
    assert.match(updated, /\.case-detail-view\[data-case-id\]/);
    assert.doesNotMatch(updated, /querySelectorAll\('\.case\[data-case-id\]'\)/);
    const sw = fs.readFileSync(path.join(f.root, 'sw.js'), 'utf8');
    assert.equal((sw.match(new RegExp(installer.NEXT_CACHE, 'g'))||[]).length, 1);
    assert.equal((sw.slice(sw.indexOf('const SHELL=['), sw.indexOf('];')).match(/assets\/r15-image-recovery\.js/g)||[]).length, 1);
    assert.equal((sw.slice(sw.indexOf('const COHORT=new Set(['), sw.indexOf(']);')).match(/assets\/r15-image-recovery\.js/g)||[]).length, 1);
    for (const rel of ['assets/r15-image-recovery.js','sw.js','DEPLOYMENT_BUILD.json']) {
      assert.ok(fs.existsSync(path.join(f.root, installer.BACKUP_DIR, rel+'.bak')));
    }
    assert.deepEqual(fs.readFileSync(path.join(f.root, installer.BACKUP_DIR, 'assets/r15-image-recovery.js.bak')), f.originalAsset);
    assert.ok(fs.existsSync(path.join(f.root, 'R15_P1_APPLY_RECEIPT.json')));
    assert.ok(fs.existsSync(path.join(f.root, 'R15_P1_VALIDATION_REPORT_20261206.json')));
  } finally { fs.rmSync(f.root, {recursive:true, force:true}); }
});

test('P1 installer fails closed on changed R15 runtime hash before creating backup or writing files', () => {
  const f = fixture();
  try {
    fs.appendFileSync(path.join(f.root, 'assets/r15-image-recovery.js'), '\n// unexpected change\n');
    const beforeSw = fs.readFileSync(path.join(f.root, 'sw.js'));
    assert.throws(() => installer.applyToRoot(f.root), /원본 SHA-256 불일치/);
    assert.deepEqual(fs.readFileSync(path.join(f.root, 'sw.js')), beforeSw);
    assert.equal(fs.existsSync(path.join(f.root, installer.BACKUP_DIR)), false);
    assert.equal(fs.existsSync(path.join(f.root, 'R15_P1_APPLY_RECEIPT.json')), false);
  } finally { fs.rmSync(f.root, {recursive:true, force:true}); }
});
