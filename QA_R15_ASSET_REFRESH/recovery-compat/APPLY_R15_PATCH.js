#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

// Exact file-hash profile for the ZIP-based /dev workspace inspected on 2026-12-06.
// Ten source files match upstream R14 e2de2805; these three intentionally preserve
// previously reviewed workspace improvements and therefore use their /dev hashes.
const BASE = {
  profile: 'STAGE24_A_R14_DEV_WORKSPACE_3_PRESERVED_OVERLAYS_20261206',
  commit: 'e2de28055feb4fb7a9b1b917da09ca7f3a11189c', // upstream reference commit; /dev itself has no .git
  build: 'v14.30-20261206-r14-comprehensive-redesign',
  cache: 'fa3-v14-30-20261206-r14-comprehensive-redesign',
  blobs: {
    'index.html': 'b8ff0ffe55c0e2a0b0c39e2e79adad8f8d2a2645',
    'shoot-case-library.html': '4eff5367ae255301ae12a1cf7613bf9671d5be1e',
    'editorial-reference-gallery.html': 'c2f84488b3544a825173ee19235762da25bfb3c2',
    'sw.js': '3a9a83034b4cfed8426b7e9332dae43d480ad422',
    'DEPLOYMENT_BUILD.json': '75c062c228bdc2db041d14c5d3b6be5ce3edf0f3',
    'assets/place-image-r14-fixes.js': 'b421b473173b23a7902c3635663aeada1ccd44ab',
    'assets/actual-shoot-cases.js': '424a69feb75b69e41b0351bafa7d89b1fe3adccd',
    'assets/shoot-location-references.js': '6147b19ebd08de35f3fc8e91e2e8ceb30df0daa2',
    'assets/shoot-case-library.js': '17db46712b4a27f518c766c33f39dfde484f2f41',
    'assets/shoot-location-reference-library.js': 'e6710a6fa0568351217615f52531584b0c0fb119',
    'assets/editorial-gallery-data-loader-v14.20.js': '70fb52ded8916c528588075cf2da3d803cbe6e64',
    'places-200.js': 'f4c8749c0497b9db6aa45ee4ca40183a1d793a87',
    'places-additions.js': '83de0802bc9625f69aa6e6397844eeb3cf1c4598'
  }
};
const NEXT_BUILD = 'v14.31-20261206-r15-image-recovery';
const NEXT_CACHE = 'fa3-v14-31-20261206-r15-image-recovery';
const PATCH_ASSET = path.join(__dirname, 'assets', 'r15-image-recovery.js');
const VALIDATION_REPORT = path.join(__dirname, 'R15_VALIDATION_REPORT_20261206.json');

function gitBlobSha(buffer) {
  const header = Buffer.from(`blob ${buffer.length}\0`, 'utf8');
  return crypto.createHash('sha1').update(Buffer.concat([header, buffer])).digest('hex');
}
function readBuffer(root, relative) {
  return fs.readFileSync(path.join(root, relative));
}
function readText(root, relative) {
  return readBuffer(root, relative).toString('utf8');
}
function countOf(text, needle) {
  return text.split(needle).length - 1;
}
function insertAfterOnce(text, anchor, addition, relative) {
  if (text.includes('assets/r15-image-recovery.js')) return text;
  const count = countOf(text, anchor);
  if (count !== 1) throw new Error(`${relative}: 삽입 기준 문자열이 정확히 1개가 아닙니다 (count=${count})`);
  return text.replace(anchor, anchor + addition);
}
function insertWithinCollection(text, startMarker, endMarker, anchor, assetPath, label) {
  if (countOf(text, startMarker) !== 1) throw new Error(`sw.js: ${label} 선언을 정확히 1개 찾지 못했습니다.`);
  const start = text.indexOf(startMarker) + startMarker.length;
  const end = text.indexOf(endMarker, start);
  if (end < 0) throw new Error(`sw.js: ${label} 종료 구분자를 찾지 못했습니다.`);
  let body = text.slice(start, end);
  if (countOf(body, assetPath) !== 0) throw new Error(`sw.js: ${label}에 R15 리소스가 이미 있어 중단합니다.`);
  if (countOf(body, anchor) !== 1) throw new Error(`sw.js: ${label} 삽입 기준이 정확히 1개가 아닙니다.`);
  body = body.replace(anchor, anchor + `\n  "${assetPath}",`);
  return text.slice(0, start) + body + text.slice(end);
}
function buildSwForR15(sw, base = BASE) {
  if (countOf(sw, base.cache) !== 1) throw new Error('sw.js: 기존 cache key 개수가 예상과 다릅니다.');
  let updated = sw.replace(base.cache, NEXT_CACHE);
  const anchor = '"assets/place-image-r14-fixes.js",';
  const asset = 'assets/r15-image-recovery.js';
  updated = insertWithinCollection(updated, 'const SHELL=[', '];', anchor, asset, 'SHELL');
  updated = insertWithinCollection(updated, 'const COHORT=new Set([', ']);', anchor, asset, 'COHORT');
  const shellStart = updated.indexOf('const SHELL=[') + 'const SHELL=['.length;
  const shellEnd = updated.indexOf('];', shellStart);
  const cohortStart = updated.indexOf('const COHORT=new Set([') + 'const COHORT=new Set(['.length;
  const cohortEnd = updated.indexOf(']);', cohortStart);
  if (countOf(updated.slice(shellStart, shellEnd), asset) !== 1) throw new Error('sw.js: SHELL R15 등록 사후 검증 실패.');
  if (countOf(updated.slice(cohortStart, cohortEnd), asset) !== 1) throw new Error('sw.js: COHORT R15 등록 사후 검증 실패.');
  if (countOf(updated, NEXT_CACHE) !== 1) throw new Error('sw.js: 새 cache key 사후 검증 실패.');
  return updated;
}
function atomicWrite(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = filePath + `.r15-tmp-${process.pid}`;
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, filePath);
}
function backup(root, relative, backupRoot) {
  const source = path.join(root, relative);
  const destination = path.join(backupRoot, relative + '.bak');
  if (fs.existsSync(destination)) throw new Error(`백업 파일이 이미 있습니다. 덮어쓰지 않습니다: ${destination}`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination, fs.constants.COPYFILE_EXCL);
  return destination;
}

function applyToRoot(root, options = {}) {
  const base = options.base || BASE;
  const patchAssetPath = options.patchAsset || PATCH_ASSET;
  const validationReportPath = options.validationReport || VALIDATION_REPORT;
  if (!fs.existsSync(path.join(root, 'DEPLOYMENT_BUILD.json'))) throw new Error('대상 폴더에 DEPLOYMENT_BUILD.json이 없습니다.');
  if (!fs.existsSync(patchAssetPath)) throw new Error('패치 파일이 없습니다: ' + patchAssetPath);

  const manifestBuffer = readBuffer(root, 'DEPLOYMENT_BUILD.json');
  const manifest = JSON.parse(manifestBuffer.toString('utf8'));
  if (manifest.build !== base.build) throw new Error(`기준 버전 불일치: ${manifest.build} (예상 ${base.build})`);

  // Fail closed: all 13 required files must match the inspected /dev workspace byte-for-byte.
  const verified = {};
  Object.entries(base.blobs).forEach(([relative, expected]) => {
    const buffer = readBuffer(root, relative);
    const actual = gitBlobSha(buffer);
    if (actual !== expected) throw new Error(`${relative}: 원본 해시 불일치\nactual=${actual}\nexpected=${expected}\n수정하지 않았습니다.`);
    verified[relative] = actual;
  });

  const r15Asset = fs.readFileSync(patchAssetPath);
  const r15AssetSha256 = crypto.createHash('sha256').update(r15Asset).digest('hex');
  const files = {};

  files['index.html'] = insertAfterOnce(
    readText(root, 'index.html'),
    '<script src="assets/place-image-r14-fixes.js"></script>',
    '<script src="assets/r15-image-recovery.js"></script>',
    'index.html'
  );
  files['shoot-case-library.html'] = insertAfterOnce(
    readText(root, 'shoot-case-library.html'),
    '<script src="assets/place-image-r14-fixes.js"></script>',
    '<script src="assets/r15-image-recovery.js"></script>',
    'shoot-case-library.html'
  );
  let editorial = readText(root, 'editorial-reference-gallery.html');
  if (!editorial.includes('assets/r15-image-recovery.js')) {
    const closeBody = '</body>';
    if (countOf(editorial, closeBody) !== 1) throw new Error('editorial-reference-gallery.html: </body> 기준이 정확히 1개가 아닙니다.');
    editorial = editorial.replace(closeBody, '<script src="assets/r15-image-recovery.js"></script>\n' + closeBody);
  }
  files['editorial-reference-gallery.html'] = editorial;
  files['sw.js'] = buildSwForR15(readText(root, 'sw.js'), base);

  manifest.build = NEXT_BUILD;
  manifest.cacheKey = NEXT_CACHE;
  manifest.programBuildId = NEXT_BUILD;
  manifest.serviceWorkerCacheKey = NEXT_CACHE;
  manifest.version = 'v14.31';
  manifest.buildDate = '2026-12-06';
  manifest.status = 'REVIEW_CANDIDATE_NOT_PUBLISHED';
  manifest.parentBuild = base.build;
  manifest.releaseName = 'FRAME ATLAS v14.31 · Image Recovery';
  manifest.sourceGitCommit = base.commit;
  manifest.sourceWorkspaceProfile = base.profile;
  manifest.validationReport = 'R15_VALIDATION_REPORT_20261206.json';
  manifest.releaseNotes = (Array.isArray(manifest.releaseNotes) ? manifest.releaseNotes : []).concat([
    'R15: retry the same Editorial image URL once with strict-origin-when-cross-origin before the existing curated fallback queue; no cache-buster or URL mutation is used.',
    'R15: replace three known failed/legacy place-cover URLs with directly rendered source images for Sewoon Sangga, Busan Modern and Contemporary History Museum Main Building, and KINTEX. Known unrelated manual cover selections are not overwritten.',
    'R15: repair RAM STUDIO R-PL-028 secondary reference image URL while preserving the existing reference asset ID and PLACE_REFERENCE_IMAGE role.',
    'R15: repair NCT 127 Regular venue-reference image URL and show official NCT 127 Regular / aespa Armageddon MV thumbnails in a separate VIDEO_THUMBNAIL presentation. Actual-shoot images and place-reference photos remain separate.',
    'R15: the service worker pre-caches the overlay in SHELL and classifies it in COHORT; both collections are checked independently.',
    'R15 does not download, archive, proxy, mirror, or rehost remote images. Reuse rights remain unknown unless the source explicitly grants a stated license.',
    'R15 remains a review candidate; no Edge/iPhone visual test or public deployment is claimed.'
  ]);
  manifest.staticValidation = Object.assign({}, manifest.staticValidation || {}, {
    externalImageDisplayVerified: false,
    edgeIphoneVisualTested: false,
    publicDeploymentCompleted: false,
    r15AutomatedChecks: 'See R15_VALIDATION_REPORT_20261206.json'
  });
  files['DEPLOYMENT_BUILD.json'] = JSON.stringify(manifest, null, 2) + '\n';

  const backupRoot = path.join(root, 'R15_BACKUP_20261206');
  const newFiles = ['assets/r15-image-recovery.js', 'R15_VALIDATION_REPORT_20261206.json', 'R15_APPLY_RECEIPT.json'];
  newFiles.forEach(relative => { if (fs.existsSync(path.join(root, relative))) throw new Error(`${relative} 파일이 이미 있습니다. 자동 덮어쓰기를 중단합니다.`); });
  if (fs.existsSync(backupRoot)) throw new Error('R15_BACKUP_20261206 폴더가 이미 있습니다. 기존 백업을 보존하기 위해 중단합니다.');
  if (!fs.existsSync(validationReportPath)) throw new Error('R15_VALIDATION_REPORT_20261206.json이 패치 폴더에 없습니다.');
  const reportBuffer = fs.readFileSync(validationReportPath);
  JSON.parse(reportBuffer.toString('utf8'));
  const backups = [];
  const written = [];
  let receipt = null;
  try {
    Object.keys(files).forEach(relative => backups.push({ relative, backup: backup(root, relative, backupRoot) }));
    atomicWrite(path.join(root, 'assets/r15-image-recovery.js'), r15Asset);
    written.push('assets/r15-image-recovery.js');
    atomicWrite(path.join(root, 'R15_VALIDATION_REPORT_20261206.json'), reportBuffer);
    written.push('R15_VALIDATION_REPORT_20261206.json');
    Object.keys(files).forEach(relative => {
      atomicWrite(path.join(root, relative), files[relative]);
      written.push(relative);
    });

    receipt = {
      patch: 'FRAME_ATLAS_R15_IMAGE_RECOVERY',
      workspaceProfile: base.profile,
      parentBuild: base.build,
      upstreamReferenceCommit: base.commit,
      newBuild: NEXT_BUILD,
      newCacheKey: NEXT_CACHE,
      verifiedOriginalGitBlobShas: verified,
      addedAssetSha256: r15AssetSha256,
      validationReportSha256: crypto.createHash('sha256').update(reportBuffer).digest('hex'),
      writtenFiles: written,
      backups: backups.map(x => ({ file: x.relative, path: path.relative(root, x.backup) })),
      userPersonalDataReadOrChanged: false,
      externalAssetsDownloadedOrRehosted: false,
      edgeIphoneTestPerformed: false,
      deploymentPerformed: false
    };
    atomicWrite(path.join(root, 'R15_APPLY_RECEIPT.json'), JSON.stringify(receipt, null, 2) + '\n');
  } catch (error) {
    backups.forEach(item => {
      try { atomicWrite(path.join(root, item.relative), fs.readFileSync(item.backup)); } catch (_restoreError) {}
    });
    newFiles.forEach(relative => {
      try { fs.unlinkSync(path.join(root, relative)); } catch (_removeError) {}
    });
    throw error;
  }
  return receipt;
}

function main(argv = process.argv) {
  const targetArg = argv[2];
  if (!targetArg || targetArg === '--help' || targetArg === '-h') {
    console.log('사용법: node APPLY_R15_PATCH.js "<FRAME_ATLAS Stage24-A dev 폴더>"');
    console.log('대상 기준: 2026-12-06 읽기 전용 감사에서 확인한 R14 dev 작업본 13개 파일 해시.');
    if (!targetArg) process.exitCode = 2;
    return null;
  }
  const root = path.resolve(targetArg);
  const receipt = applyToRoot(root);
  console.log(JSON.stringify(receipt, null, 2));
  return receipt;
}

if (require.main === module) {
  try { main(); } catch (error) {
    console.error('R15 패치 중단:', error.message);
    process.exitCode = 1;
  }
}

module.exports = { BASE, NEXT_BUILD, NEXT_CACHE, gitBlobSha, buildSwForR15, applyToRoot };
