#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const CURRENT_BUILD = 'v14.31-20261206-r15-image-recovery';
const CURRENT_CACHE = 'fa3-v14-31-20261206-r15-image-recovery';
const NEXT_BUILD = 'v14.32-20261206-r15-p1-detail-only-video-thumbnails';
const NEXT_CACHE = 'fa3-v14-32-20261206-r15-p1-detail-only-video-thumbnails';
const EXPECTED_ASSET_SHA256 = '3db6b18bd3c5fdee3ec35fb762c8354ef59e697dbdeb8c32ddd1715c503b5a15';
const PATCH_ASSET = path.join(__dirname, 'assets', 'r15-image-recovery.js');
const REPORT = path.join(__dirname, 'R15_P1_VALIDATION_REPORT_20261206.json');
const BACKUP_DIR = 'R15_P1_BACKUP_20261206';

function sha256(buffer) { return crypto.createHash('sha256').update(buffer).digest('hex'); }
function readBuffer(root, rel) { return fs.readFileSync(path.join(root, rel)); }
function readText(root, rel) { return readBuffer(root, rel).toString('utf8'); }
function countOf(value, token) { return value.split(token).length - 1; }
function atomicWrite(target, content) {
  const tmp = target + `.r15p1-tmp-${process.pid}`;
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, target);
}
function getCollectionBody(sw, startToken, endToken, label) {
  if (countOf(sw, startToken) !== 1) throw new Error(`sw.js: ${label} 선언을 정확히 1개 찾지 못했습니다.`);
  const start = sw.indexOf(startToken) + startToken.length;
  const end = sw.indexOf(endToken, start);
  if (end < 0) throw new Error(`sw.js: ${label} 종료 구분자를 찾지 못했습니다.`);
  return sw.slice(start, end);
}
function buildSw(sw) {
  if (countOf(sw, CURRENT_CACHE) !== 1) throw new Error('sw.js: 현재 R15 캐시 키가 정확히 1개가 아닙니다.');
  const shell = getCollectionBody(sw, 'const SHELL=[', '];', 'SHELL');
  const cohort = getCollectionBody(sw, 'const COHORT=new Set([', ']);', 'COHORT');
  const assetPath = 'assets/r15-image-recovery.js';
  if (countOf(shell, assetPath) !== 1) throw new Error('sw.js: SHELL의 R15 모듈 등록이 정확히 1개가 아닙니다.');
  if (countOf(cohort, assetPath) !== 1) throw new Error('sw.js: COHORT의 R15 모듈 등록이 정확히 1개가 아닙니다.');
  const updated = sw.replace(CURRENT_CACHE, NEXT_CACHE);
  if (countOf(updated, NEXT_CACHE) !== 1 || countOf(updated, CURRENT_CACHE) !== 0) throw new Error('sw.js: P1 캐시 키 갱신 사후 검증 실패.');
  return updated;
}
function applyToRoot(root, options = {}) {
  const assetPath = options.patchAsset || PATCH_ASSET;
  const reportPath = options.report || REPORT;
  const expectedHash = options.expectedAssetSha256 || EXPECTED_ASSET_SHA256;
  const rels = ['assets/r15-image-recovery.js', 'sw.js', 'DEPLOYMENT_BUILD.json'];
  const manifestPath = path.join(root, 'DEPLOYMENT_BUILD.json');
  if (!fs.existsSync(manifestPath)) throw new Error('대상 폴더에 DEPLOYMENT_BUILD.json이 없습니다.');
  if (!fs.existsSync(assetPath)) throw new Error('P1 런타임 파일이 없습니다: ' + assetPath);
  if (fs.existsSync(path.join(root, BACKUP_DIR))) throw new Error(`${BACKUP_DIR}가 이미 있습니다. 기존 백업을 덮어쓰지 않습니다.`);
  if (fs.existsSync(path.join(root, 'R15_P1_APPLY_RECEIPT.json'))) throw new Error('R15_P1_APPLY_RECEIPT.json이 이미 있습니다.');
  if (fs.existsSync(path.join(root, 'R15_P1_VALIDATION_REPORT_20261206.json'))) throw new Error('P1 검증 보고서가 이미 있습니다.');

  const manifestBuffer = readBuffer(root, 'DEPLOYMENT_BUILD.json');
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  if (manifest.build !== CURRENT_BUILD) throw new Error(`기준 빌드 불일치: ${manifest.build} (예상 ${CURRENT_BUILD})`);
  const manifestCache = manifest.cacheKey || manifest.serviceWorkerCacheKey;
  if (manifestCache !== CURRENT_CACHE) throw new Error(`DEPLOYMENT_BUILD.json 캐시 키 불일치: ${manifestCache} (예상 ${CURRENT_CACHE})`);
  if (manifest.status && manifest.status !== 'REVIEW_CANDIDATE_NOT_PUBLISHED') throw new Error(`검토 후보가 아닌 상태여서 중단합니다: ${manifest.status}`);

  const currentAsset = readBuffer(root, 'assets/r15-image-recovery.js');
  const actualAssetHash = sha256(currentAsset);
  if (actualAssetHash !== expectedHash) throw new Error(`assets/r15-image-recovery.js 원본 SHA-256 불일치\nactual=${actualAssetHash}\nexpected=${expectedHash}\n수정하지 않았습니다.`);
  const patchAsset = fs.readFileSync(assetPath);
  const patchedSource = patchAsset.toString('utf8');
  if (!patchedSource.includes("querySelectorAll('.case-detail-view[data-case-id]')")) throw new Error('P1 파일에 상세 화면 전용 선택자가 없습니다.');
  if (patchedSource.includes("querySelectorAll('.case[data-case-id]')")) throw new Error('P1 파일에 전체 사례 선택자가 남아 있습니다.');
  if (!patchedSource.includes("videoThumbnailsPlacement: 'case-detail-view-only; inside .copy after .case-credit'")) throw new Error('P1 런타임 상태 표식이 없습니다.');
  const swBefore = readText(root, 'sw.js');
  const swAfter = buildSw(swBefore);

  const nextManifest = Object.assign({}, manifest, {
    build: NEXT_BUILD,
    cacheKey: NEXT_CACHE,
    programBuildId: NEXT_BUILD,
    serviceWorkerCacheKey: NEXT_CACHE,
    version: 'v14.32',
    buildDate: '2026-12-06',
    status: 'REVIEW_CANDIDATE_NOT_PUBLISHED',
    parentBuild: CURRENT_BUILD,
    releaseName: 'FRAME ATLAS v14.32 · R15 P1 video previews only in case detail',
    validationReport: 'R15_P1_VALIDATION_REPORT_20261206.json'
  });
  nextManifest.releaseNotes = (Array.isArray(manifest.releaseNotes) ? manifest.releaseNotes : []).concat([
    'R15 P1: official VIDEO_THUMBNAIL preview blocks are rendered only inside .case-detail-view articles, within .copy after .case-credit. Three-column .case-summary cards are not modified.',
    'R15 P1: original actual-shoot images, place-reference photos, case IDs, data records, and all user personal storage remain unchanged.',
    'R15 P1: service-worker cache key is bumped to invalidate the prior R15 runtime overlay. Review candidate only; no publication or deployment is performed.'
  ]);
  nextManifest.staticValidation = Object.assign({}, nextManifest.staticValidation || {}, {
    edgeIphoneVisualTested: false,
    externalImageDisplayVerified: false,
    publicDeploymentCompleted: false,
    r15P1AutomatedChecks: 'See R15_P1_VALIDATION_REPORT_20261206.json'
  });

  const newFiles = {
    'assets/r15-image-recovery.js': patchAsset,
    'sw.js': Buffer.from(swAfter, 'utf8'),
    'DEPLOYMENT_BUILD.json': Buffer.from(JSON.stringify(nextManifest, null, 2) + '\n', 'utf8')
  };
  const backupRoot = path.join(root, BACKUP_DIR);
  const originals = {};
  for (const rel of rels) originals[rel] = readBuffer(root, rel);
  const backupReport = {};
  fs.mkdirSync(backupRoot, { recursive: false });
  try {
    for (const rel of rels) {
      const dest = path.join(backupRoot, rel + '.bak');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(path.join(root, rel), dest, fs.constants.COPYFILE_EXCL);
      backupReport[rel] = { backup: path.relative(root, dest), sha256: sha256(originals[rel]) };
    }
    for (const rel of rels) atomicWrite(path.join(root, rel), newFiles[rel]);
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    fs.writeFileSync(path.join(root, 'R15_P1_VALIDATION_REPORT_20261206.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
    const receipt = {
      appliedAt: new Date().toISOString(),
      profile: 'R15_INSTALLED_CLONE_P1_UPGRADE_20261206',
      previousBuild: CURRENT_BUILD,
      newBuild: NEXT_BUILD,
      previousCacheKey: CURRENT_CACHE,
      newCacheKey: NEXT_CACHE,
      assetSha256Before: actualAssetHash,
      assetSha256After: sha256(newFiles['assets/r15-image-recovery.js']),
      files: Object.fromEntries(rels.map(rel => [rel, { beforeSha256: sha256(originals[rel]), afterSha256: sha256(newFiles[rel]) }])),
      backups: backupReport,
      summaryCardsMutated: false,
      detailViewOnly: true,
      userPersonalDataReadOrChanged: false,
      githubCommitOrDeploymentPerformed: false,
      edgeIphoneVisualTestPerformed: false
    };
    fs.writeFileSync(path.join(root, 'R15_P1_APPLY_RECEIPT.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
    return receipt;
  } catch (error) {
    // Best-effort rollback from exact backups if any post-backup write fails.
    for (const rel of rels) {
      const backup = path.join(backupRoot, rel + '.bak');
      if (fs.existsSync(backup)) {
        try { atomicWrite(path.join(root, rel), fs.readFileSync(backup)); } catch (_) {}
      }
    }
    const reportTarget = path.join(root, 'R15_P1_VALIDATION_REPORT_20261206.json');
    const receiptTarget = path.join(root, 'R15_P1_APPLY_RECEIPT.json');
    try { if (fs.existsSync(reportTarget)) fs.unlinkSync(reportTarget); } catch (_) {}
    try { if (fs.existsSync(receiptTarget)) fs.unlinkSync(receiptTarget); } catch (_) {}
    throw error;
  }
}

function main() {
  const target = process.argv[2];
  if (!target) throw new Error('사용법: node APPLY_R15_P1_FIX.js "<dev_R15_VERIFY_20261206 경로>"');
  const receipt = applyToRoot(path.resolve(target));
  console.log('R15 P1 적용 완료:', receipt.newBuild);
  console.log('백업:', BACKUP_DIR);
  console.log('요약 카드:', receipt.summaryCardsMutated ? '변경됨' : '변경 없음');
  console.log('상세 모달 영상 썸네일:', receipt.detailViewOnly ? '상세 화면에만 표시' : '검증 필요');
  console.log('개인 데이터 변경:', receipt.userPersonalDataReadOrChanged ? '있음' : '없음');
}
if (require.main === module) {
  try { main(); } catch (error) {
    console.error('R15 P1 패치 중단:', error.message);
    process.exitCode = 1;
  }
}
module.exports = { CURRENT_BUILD, CURRENT_CACHE, NEXT_BUILD, NEXT_CACHE, EXPECTED_ASSET_SHA256, gitSha256: sha256, buildSw, applyToRoot, BACKUP_DIR };
