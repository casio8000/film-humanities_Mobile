'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const BASE_BUILD = 'v14.32-20261206-r15-p1-detail-only-video-thumbnails';
const BASE_CACHE = 'fa3-v14-32-20261206-r15-p1-detail-only-video-thumbnails';
const NEW_BUILD = 'v14.33-20261206-r15-editorial-shoot-asset-refresh';
const NEW_CACHE = 'fa3-v14-33-20261206-r15-editorial-shoot-asset-refresh';
const BACKUP_DIR = 'R15_ASSET_REFRESH_BACKUP_20261206';
const RECEIPT = 'R15_ASSET_REFRESH_APPLY_RECEIPT.json';
const REPORT = 'R15_ASSET_REFRESH_MANIFEST_20261206.json';

const JUCO_URL = 'https://www.jucophoto.com/getmedia/11cd1f35-cf42-469e-be66-e97e726287d9/71_CUT_Greenhouse.jpg?ext=.jpg&height=1506&width=1200';
const JUCO_BAD_URL = 'https://www.jucophoto.com/getmedia/11cd1f35-cf42-469e-b66e-e97e726287d9/71_CUT_Greenhouse.jpg?ext=.jpg&height=1506&width=1200';
const VOGUE_GLOBAL_OLD = 'https://www.fashionotography.com/wp-content/uploads/2023/03/Seoul-by-Cho-GiSeok-for-Vogue-Global-March-2023-26.webp';
const VOGUE_GLOBAL_NEW = 'https://www.fashionotography.com/wp-content/uploads/2023/03/Seoul-by-Cho-Giseok-for-Vogue-Global-March-2023-21.webp';
const ETRO_OLD = 'https://rain-mag.com/uploads/optimized/ETRO-FLUX_SS26-ADV-CAMPAIGN_1-optimized-1772243816720.jpg';
const ETRO_RAIN_WEBP = 'https://rain-mag.com/uploads/webp/ETRO-FLUX_SS26-ADV-CAMPAIGN_1-1772243816720.webp';
const ETRO_PRTIMES = 'https://prcdn.freetls.fastly.net/release_image/2728/164/2728-164-6f57cd1b25c5d420da1a859bb23219b0-1920x1080.jpg?auto=webp&fit=bounds&format=jpeg&height=1260&width=2400';
const ETRO_PRTIMES_PAGE = 'https://prtimes.jp/main/html/rd/p/000000164.000002728.html';
const ETRO_SOURCE = 'https://rain-mag.com/etro-presents-flux-springsummer-2026-campaign';
const VOGUE_GLOBAL_SOURCE = 'https://fashionotography.com/seoul-cho-giseok-vogue-global-march-2023/';

const ROLLING_CASE_ID = 'r03-kto-11';
const JAYURO_CASE_ID = 'chrome-r01-kto-jayu-ro-nct127-regular';
const ROLLING_REF_ID = 'R03-KTO-2829-ac9aba';
const ROLLING_KTO_PAGE30 = 'https://english1.visitkorea.or.kr/e_book/access/ecatalogt.jsp?Dir=932&callmode=normal&catimage=&eclang=ko&start=30&um=s';
const ROLLING_VIDEO_URL = 'https://www.youtube.com/watch?v=qeAayjjFH0k';
const ROLLING_VIDEO_ID = 'qeAayjjFH0k';
const REGULAR_VIDEO_URL = 'https://www.youtube.com/watch?v=Gif0E6jYakM';
const REGULAR_VIDEO_ID = 'Gif0E6jYakM';
const JAYURO_IMAGE = 'https://cdn.imweb.me/upload/S20221206b8a9756470772/d598284340bb9.jpg';
const JAYURO_IMAGE_PAGE = 'https://carmovie.co.kr/gallery/?bmode=view&idx=14109440';
const JAYURO_ALT_IMAGE = 'https://cdn.imweb.me/upload/S20221206b8a9756470772/a3d94e17ad395.jpg';
const JAYURO_ALT_PAGE = 'https://carmovie.co.kr/gallery/?bmode=view&idx=14109439';
const JAYURO_OLD_ASSET = 'https://tong.visitkorea.or.kr/cms/resource/43/3023143_image2_1.jpg';

const EDITORIAL_IDS = [
  'juco-cut-greenhouse-editorial',
  'd-repubblica-no-trespassing-2026',
  'vogue-mexico-bronx-community-college-2022',
  'juco-greenhouse-71-cut',
  'vivienne-westwood-fw2425-margate-caves',
  'nadine-ijewere-senegal-fishing-boat-editorial',
  'mirrou-summer25-windfarm-campaign',
  'vogue-scandinavia-location-roundup-2024',
  'fashionotography-vogue-global-seoul-cho-giseok-v1343',
  'mango-likes-you-sculptural-concrete-terrace-v1344',
  'elisabetta-franchi-fw26-red-tailoring-v1369',
  'frame-atlas-v1330-r-ed-008'
];

const EXPECTED_FILES = [
  'assets/editorial-reference-master.json',
  'assets/editorial-reference-library.js',
  'assets/actual-shoot-cases.js',
  'assets/shoot-location-references.js',
  'assets/shoot-location-references.json',
  'assets/r15-image-recovery.js',
  'sw.js',
  'DEPLOYMENT_BUILD.json'
];

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}
function unique(values) {
  return [...new Set((values || []).filter(v => typeof v === 'string' && v.length))];
}
function appendNote(existing, note) {
  const value = String(existing || '').trim();
  if (value.includes(note)) return value;
  return value ? value + ' | ' + note : note;
}
function parseJsonAssignment(text, variableName, expectedType) {
  const marker = `window.${variableName} =`;
  const markerIndex = text.indexOf(marker);
  if (markerIndex < 0) throw new Error(`전역 할당문을 찾을 수 없습니다: ${variableName}`);
  let start = markerIndex + marker.length;
  while (/\s/.test(text[start] || '')) start++;
  const opener = text[start];
  const closer = opener === '{' ? '}' : opener === '[' ? ']' : '';
  if (!closer || (expectedType && opener !== expectedType)) throw new Error(`전역 데이터 형식이 예상과 다릅니다: ${variableName}`);
  let depth = 0, quote = '', escaped = false, end = -1;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"') { quote = ch; continue; }
    if (ch === '{' || ch === '[') depth++;
    else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) { end = i + 1; break; }
      if (depth < 0) throw new Error(`JSON 경계 오류: ${variableName}`);
    }
  }
  if (end < 0) throw new Error(`JSON 데이터가 닫히지 않았습니다: ${variableName}`);
  let value;
  try { value = JSON.parse(text.slice(start, end)); }
  catch (error) { throw new Error(`${variableName} JSON 파싱 실패: ${error.message}`); }
  return { value, start, end, markerIndex };
}
function replaceJsonAssignment(text, parsed, value) {
  return text.slice(0, parsed.start) + JSON.stringify(value) + text.slice(parsed.end);
}
function assertSingleRecord(rows, id, label) {
  const matches = rows.filter(x => x && x.id === id);
  if (matches.length !== 1) throw new Error(`${label}의 ID ${id}가 정확히 한 번 존재해야 합니다. count=${matches.length}`);
  return matches[0];
}
function setEditorialImages(record, primary, fallbacks, sourceEntries, note) {
  record.imageUrl = primary;
  record.imageUrls = unique([primary, ...(fallbacks || [])]);
  record.imageSources = sourceEntries.map(x => ({
    url: x.url,
    pageUrl: x.pageUrl,
    credit: x.credit || record.credit || record.publication || '',
    sourceType: x.sourceType || 'verified-source-page-image-preview',
    rightsNote: record.rightsNote || '이미지 재사용 권리는 별도 확인 필요'
  }));
  record.imageLoadStatus = 'not-tested-in-target-browser';
  record.sourceAuditNotes = appendNote(record.sourceAuditNotes, note);
}
function upsertVideoThumb(caseRecord, item) {
  const rows = Array.isArray(caseRecord.videoThumbnailAssets) ? caseRecord.videoThumbnailAssets.slice() : [];
  const existing = rows.find(x => x && x.assetId === item.assetId);
  const preserved = rows.filter(x => x && x.assetId !== item.assetId);
  const next = existing ? Object.assign({}, existing, item) : item;
  caseRecord.videoThumbnailAssets = [next, ...preserved];
}
function addSupportingSource(caseRecord, source) {
  const rows = Array.isArray(caseRecord.supportingSources) ? caseRecord.supportingSources.slice() : [];
  const i = rows.findIndex(x => x && x.sourceId === source.sourceId);
  if (i >= 0) rows[i] = Object.assign({}, rows[i], source);
  else rows.push(source);
  caseRecord.supportingSources = rows;
}
function preparePatch(rootDir) {
  const contents = {};
  for (const rel of EXPECTED_FILES) {
    const p = path.join(rootDir, rel);
    if (!fs.existsSync(p)) throw new Error(`필수 파일 누락: ${rel}`);
    contents[rel] = fs.readFileSync(p);
  }
  const build = JSON.parse(contents['DEPLOYMENT_BUILD.json'].toString('utf8'));
  if (build.build !== BASE_BUILD) throw new Error(`기준 빌드 불일치: ${build.build} (예상 ${BASE_BUILD})`);
  if (build.cacheKey !== BASE_CACHE || build.serviceWorkerCacheKey !== BASE_CACHE) {
    throw new Error(`기준 캐시 키 불일치: ${build.cacheKey || build.serviceWorkerCacheKey}`);
  }
  const recoveryJs = contents['assets/r15-image-recovery.js'].toString('utf8');
  if (!recoveryJs.includes('videoThumbnailAssets') || !recoveryJs.includes('.case-detail-view[data-case-id]')) {
    throw new Error('기존 R15 P1 상세화면 전용 썸네일 렌더러가 확인되지 않습니다.');
  }

  const master = JSON.parse(contents['assets/editorial-reference-master.json'].toString('utf8'));
  if (!master.galleryData || !Array.isArray(master.galleryData.references)) throw new Error('Editorial master 구조가 예상과 다릅니다.');
  const references = master.galleryData.references;
  const editorial = {};
  for (const id of EDITORIAL_IDS) editorial[id] = assertSingleRecord(references, id, 'Editorial master');

  const libText = contents['assets/editorial-reference-library.js'].toString('utf8');
  const libParsed = parseJsonAssignment(libText, 'FRAME_ATLAS_EDITORIAL_REFERENCES', '{');
  const lib = libParsed.value;
  for (const id of EDITORIAL_IDS) {
    if (!lib[id] || lib[id].id !== id) throw new Error(`Editorial runtime library에서 ID를 찾을 수 없습니다: ${id}`);
  }

  const casesText = contents['assets/actual-shoot-cases.js'].toString('utf8');
  const casesParsed = parseJsonAssignment(casesText, 'FRAME_ATLAS_ACTUAL_SHOOT_CASES', '[');
  const cases = casesParsed.value;
  const rolling = assertSingleRecord(cases, ROLLING_CASE_ID, '촬영사례');
  const jayuro = assertSingleRecord(cases, JAYURO_CASE_ID, '촬영사례');
  const jayuroAssetMatches = (jayuro.placeImageAssets || []).filter(x => x && x.assetId === 'ASSET-CHROME-KTO-JAYURO-PLACE-001');
  if (jayuroAssetMatches.length !== 1) throw new Error(`자유로자동차극장 기존 자산 ID 누락/중복: ${jayuroAssetMatches.length}`);
  const jayuroAsset = jayuroAssetMatches[0];
  if (jayuroAsset.imageType !== 'PLACE_REFERENCE_IMAGE') throw new Error('자유로자동차극장 자산 역할이 PLACE_REFERENCE_IMAGE가 아닙니다.');
  if (![JAYURO_OLD_ASSET, JAYURO_IMAGE].includes(jayuroAsset.imageUrl)) throw new Error(`자유로자동차극장 이미지가 예상 원본과 다릅니다: ${jayuroAsset.imageUrl}`);

  const rollingAsset = (rolling.placeImageAssets || []).find(x => x && x.assetId === 'ASSET-r03-kto-11');
  if (!rollingAsset || rollingAsset.imageType !== 'PLACE_REFERENCE_IMAGE') throw new Error('롤링트라이브 기존 PLACE_REFERENCE_IMAGE 자산이 없습니다.');
  if (rollingAsset.imageUrl !== 'https://www.motorcycle-story.com/uploads/editor/2023/08/0ac2465ef31f069e3c18ec20446bbbd8.jpg') {
    throw new Error('롤링트라이브 기존 장소 참고사진 URL이 예상과 다릅니다. 자동 교체하지 않습니다.');
  }

  // Fail closed against unexpected edits to the three known editorial rows.
  const juco = editorial['juco-greenhouse-71-cut'];
  if (![JUCO_BAD_URL, JUCO_URL].includes(juco.imageUrl)) throw new Error(`71_CUT JUCO URL이 예상과 다릅니다: ${juco.imageUrl}`);
  const vogue = editorial['fashionotography-vogue-global-seoul-cho-giseok-v1343'];
  if (![VOGUE_GLOBAL_OLD, VOGUE_GLOBAL_NEW].includes(vogue.imageUrl)) throw new Error(`Vogue Global URL이 예상과 다릅니다: ${vogue.imageUrl}`);
  const etro = editorial['frame-atlas-v1330-r-ed-008'];
  if (![ETRO_OLD, ETRO_RAIN_WEBP, ETRO_PRTIMES].includes(etro.imageUrl)) throw new Error(`ETRO Flux URL이 예상과 다릅니다: ${etro.imageUrl}`);

  const refsJson = JSON.parse(contents['assets/shoot-location-references.json'].toString('utf8'));
  if (!Array.isArray(refsJson.records)) throw new Error('shoot-location-references.json의 records 배열이 없습니다.');
  const rollingRefMatches = refsJson.records.filter(x => x && x.refId === ROLLING_REF_ID);
  if (rollingRefMatches.length !== 1) throw new Error(`장소 참고자료의 refId ${ROLLING_REF_ID}가 정확히 한 번 존재해야 합니다. count=${rollingRefMatches.length}`);
  const rollingRef = rollingRefMatches[0];
  const refsText = contents['assets/shoot-location-references.js'].toString('utf8');
  const refsParsed = parseJsonAssignment(refsText, 'FRAME_ATLAS_SHOOT_LOCATION_REFERENCES', '[');
  const rollingRefJsMatches = refsParsed.value.filter(x => x && x.refId === ROLLING_REF_ID);
  if (rollingRefJsMatches.length !== 1) throw new Error(`런타임 장소 참고자료의 refId ${ROLLING_REF_ID}가 정확히 한 번 존재해야 합니다. count=${rollingRefJsMatches.length}`);
  const rollingRefJs = rollingRefJsMatches[0];

  const sw = contents['sw.js'].toString('utf8');
  const vMatch = sw.match(/const\s+V\s*=\s*(["'])([^"']+)\1\s*;/);
  if (!vMatch || vMatch[2] !== BASE_CACHE) throw new Error(`sw.js 캐시 키 불일치: ${vMatch ? vMatch[2] : 'V 선언 없음'}`);

  return {
    contents, build, master, references, editorial, libText, libParsed, lib,
    casesText, casesParsed, cases, rolling, jayuro, jayuroAsset,
    refsJson, rollingRef, refsText, refsParsed, rollingRefJs, sw
  };
}
function applyEditorialUpdates(ctx) {
  const updates = [];
  const jucoUrl = JUCO_URL;
  const juco = ctx.editorial['juco-greenhouse-71-cut'];
  setEditorialImages(juco, jucoUrl, [], [{url:jucoUrl,pageUrl:'https://www.jucophoto.com/Color/71_CUT_Greenhouse'}],
    'R15 자산 복구: 기존 GUID 오타 b66e를 JUCO 공식 포트폴리오에서 확인한 be66으로 교정. The Cut와 JUCO의 기존 레코드/ID는 별도 보존. 앱 표시·권리는 별도 미검증.');
  const jucoLib = ctx.lib['juco-greenhouse-71-cut'];
  setEditorialImages(jucoLib, jucoUrl, [], [{url:jucoUrl,pageUrl:'https://www.jucophoto.com/Color/71_CUT_Greenhouse'}],
    'R15 자산 복구: JUCO 공식 페이지의 동일 be66 원본 경로로 GUID 오타 교정; 레코드 ID 유지.');
  updates.push({id:'juco-greenhouse-71-cut',change:'wrong GUID b66e corrected to verified be66 URL',primary:jucoUrl});

  const vogue = ctx.editorial['fashionotography-vogue-global-seoul-cho-giseok-v1343'];
  const vogueFallback = unique([VOGUE_GLOBAL_OLD]);
  setEditorialImages(vogue, VOGUE_GLOBAL_NEW, vogueFallback, [
    {url:VOGUE_GLOBAL_NEW,pageUrl:VOGUE_GLOBAL_SOURCE},
    {url:VOGUE_GLOBAL_OLD,pageUrl:VOGUE_GLOBAL_SOURCE,sourceType:'existing-fallback'}
  ], 'R15 자산 복구: 동일 Vogue Global / Cho Gi-seok 에디토리얼의 대체 프레임 -21.webp를 우선 연결하고 기존 -26.webp를 fallback으로 유지. 직접 이미지 미리보기 확인, 대상 앱 로딩은 미검증.');
  setEditorialImages(ctx.lib['fashionotography-vogue-global-seoul-cho-giseok-v1343'], VOGUE_GLOBAL_NEW, vogueFallback, [
    {url:VOGUE_GLOBAL_NEW,pageUrl:VOGUE_GLOBAL_SOURCE},
    {url:VOGUE_GLOBAL_OLD,pageUrl:VOGUE_GLOBAL_SOURCE,sourceType:'existing-fallback'}
  ], 'R15 자산 복구: 동일 Seoul by Cho Gi-seok 에디토리얼의 대체 프레임 -21.webp 우선, 기존 -26.webp fallback 유지.');
  updates.push({id:'fashionotography-vogue-global-seoul-cho-giseok-v1343',change:'alternate image -21.webp promoted; existing -26.webp retained as fallback',primary:VOGUE_GLOBAL_NEW});

  const etro = ctx.editorial['frame-atlas-v1330-r-ed-008'];
  const etroFallbacks = [ETRO_RAIN_WEBP, ETRO_OLD];
  setEditorialImages(etro, ETRO_PRTIMES, etroFallbacks, [
    {url:ETRO_PRTIMES,pageUrl:ETRO_PRTIMES_PAGE,sourceType:'official-campaign-press-release-image-preview'},
    {url:ETRO_RAIN_WEBP,pageUrl:ETRO_SOURCE,sourceType:'existing-project-image-preview'},
    {url:ETRO_OLD,pageUrl:ETRO_SOURCE,sourceType:'existing-fallback'}
  ], 'R15 자산 복구: ETRO Flux SS26의 캠페인 보도 이미지 미리보기를 primary로 연결하고 Rain Magazine WEBP/JPG를 fallback으로 보존. 권리 및 앱 로딩은 별도 검증 필요.');
  setEditorialImages(ctx.lib['frame-atlas-v1330-r-ed-008'], ETRO_PRTIMES, etroFallbacks, [
    {url:ETRO_PRTIMES,pageUrl:ETRO_PRTIMES_PAGE,sourceType:'official-campaign-press-release-image-preview'},
    {url:ETRO_RAIN_WEBP,pageUrl:ETRO_SOURCE,sourceType:'existing-project-image-preview'},
    {url:ETRO_OLD,pageUrl:ETRO_SOURCE,sourceType:'existing-fallback'}
  ], 'R15 자산 복구: ETRO Flux SS26 보도 이미지 미리보기 primary, Rain Magazine WEBP/JPG fallback 유지.');
  updates.push({id:'frame-atlas-v1330-r-ed-008',change:'ETRO press-release image added as primary; Rain WEBP/JPG kept as fallbacks',primary:ETRO_PRTIMES});
  return updates;
}
function applyCaseUpdates(ctx) {
  const rolling = ctx.rolling;
  const jayuro = ctx.jayuro;
  const rollingVideo = {
    assetId:'ASSET-R15-NCT127-NEOSEOUL-OFFICIAL-VIDEO-THUMB',
    imageUrl:`https://img.youtube.com/vi/${ROLLING_VIDEO_ID}/maxresdefault.jpg`,
    url:`https://img.youtube.com/vi/${ROLLING_VIDEO_ID}/maxresdefault.jpg`,
    sourcePageUrl:ROLLING_VIDEO_URL,
    imageType:'VIDEO_THUMBNAIL', displayImageType:'VIDEO_THUMBNAIL',
    displayImageLabel:'NCT 127 공식 NEO SEOUL VIDEO 썸네일 · 실제 촬영 현장 사진 아님',
    alternateImageUrls:[`https://img.youtube.com/vi/${ROLLING_VIDEO_ID}/hqdefault.jpg`],
    localFileStatus:'EXTERNAL_URL_NOT_DOWNLOADED', appRenderStatus:'NOT_TESTED',
    assignmentNote:'NCT 127 Official Artist Channel의 NEO SEOUL VIDEO (2 Baddies 앨범 연계) 썸네일. KTO 안내서 p.30의 Rolling Tribe / NEO SEOUL VIDEO 관계를 보조하는 영상 썸네일이며 현장 사진이나 실제 MV 스틸이 아님. 이미지 재사용 권리는 별도 확인.'
  };
  upsertVideoThumb(rolling, rollingVideo);
  // Keep the case's original primary source URL; the KTO locator is added separately below.
  rolling.locationEvidence = appendNote(rolling.locationEvidence,
    '한국관광공사 FOLLOWING FOOTSTEPS OF K-POP MV 안내서 p.30은 Rolling Tribe와 NCT 127 NEO SEOUL VIDEO / 2 Baddies를 함께 기재합니다.');
  addSupportingSource(rolling, {
    sourceId:'SRC-KTO-ROLLING-TRIBE-NEO-SEOUL-P30',
    title:'FOLLOWING FOOTSTEPS OF K-POP MV — Rolling Tribe / NEO SEOUL VIDEO',
    publisher:'Korea Tourism Organization / VISITKOREA',
    url:ROLLING_KTO_PAGE30,
    role:'OFFICIAL_FILM_LOCATION_EVIDENCE',
    evidenceLocator:'p.30',
    accessStatus:'OFFICIAL_GUIDE_PAGE_TEXT_VERIFIED_2026-12-06',
    summary:'공식 e-book p.30의 표에 Rolling Tribe — NEO SEOUL VIDEO — NCT 127 — 2 Baddies가 연결되어 있습니다. 컷별 실제 현장 사진이나 개별 촬영 위치를 증명하는 자료는 아닙니다.'
  });

  const jayuroAsset = ctx.jayuroAsset;
  jayuroAsset.imageUrl = JAYURO_IMAGE;
  jayuroAsset.sourceUrl = JAYURO_IMAGE_PAGE;
  jayuroAsset.sourcePageUrl = JAYURO_IMAGE_PAGE;
  jayuroAsset.alternateImageUrls = [JAYURO_ALT_IMAGE];
  jayuroAsset.imageType = 'PLACE_REFERENCE_IMAGE';
  jayuroAsset.visualPreviewStatus = 'WEB_IMAGE_PREVIEW_RENDERED_2026_12_06';
  jayuroAsset.directHttpStatus = 'NOT_TESTED';
  jayuroAsset.localFileStatus = 'EXTERNAL_URL_NOT_DOWNLOADED';
  jayuroAsset.appRenderStatus = 'NOT_TESTED';
  jayuroAsset.assignmentNote = '자유로자동차극장 운영사 Carmovie 공식 포토갤러리의 시설 참고사진. 스크린/극장 시설을 확인하는 장소 참고용이며 NCT 127 Regular MV 실제 프레임이나 그룹 댄스 촬영 스틸로 표시하지 않음. 기존 Asset ID와 PLACE_REFERENCE_IMAGE 역할 보존. 재사용 권리는 별도 확인.';
  jayuro.placeImageUrl = JAYURO_IMAGE;
  jayuro.placeImageSourceUrl = JAYURO_IMAGE_PAGE;
  jayuro.rightsNote = appendNote(jayuro.rightsNote,
    'R15 자산 복구: Carmovie 공식 포토갤러리 장소 참고사진으로 보완. NCT 127 실제 MV 스틸 아님; 사진 재사용 권리는 별도 확인.');
  addSupportingSource(jayuro, {
    sourceId:'SRC-CARMOVIE-JAYURO-GALLERY-PLACE-IMAGE',
    title:'자유로자동차극장 공식 포토갤러리 — 시설 참고사진',
    publisher:'자유로자동차극장 / Carmovie',
    url:JAYURO_IMAGE_PAGE,
    role:'PLACE_REFERENCE_IMAGE_SOURCE',
    accessStatus:'WEB_IMAGE_PREVIEW_RENDERED_2026-12-06; HTTP_STATUS_AND_APP_RENDER_NOT_TESTED',
    summary:'기존 VisitKorea CDN 이미지 대신 운영사 Carmovie 갤러리의 화면·주차장 시설 사진을 연결. 촬영 당시 MV 프레임이 아닌 현재 장소 참고사진입니다.'
  });
  upsertVideoThumb(jayuro, {
    assetId:'ASSET-R15-NCT127-REGULAR-GROUP-DANCE-OFFICIAL-VIDEO-THUMB',
    imageUrl:`https://img.youtube.com/vi/${REGULAR_VIDEO_ID}/maxresdefault.jpg`,
    url:`https://img.youtube.com/vi/${REGULAR_VIDEO_ID}/maxresdefault.jpg`,
    sourcePageUrl:REGULAR_VIDEO_URL,
    imageType:'VIDEO_THUMBNAIL', displayImageType:'VIDEO_THUMBNAIL',
    displayImageLabel:'NCT 127 Regular Korean Version 공식 MV 썸네일 · 실제 그룹 댄스 촬영 스틸 아님',
    alternateImageUrls:[`https://img.youtube.com/vi/${REGULAR_VIDEO_ID}/hqdefault.jpg`],
    localFileStatus:'EXTERNAL_URL_NOT_DOWNLOADED', appRenderStatus:'NOT_TESTED',
    assignmentNote:'SMTOWN 공식 NCT 127 Regular (Korean Ver.) MV 썸네일. KTO 안내서가 그룹 댄스 장소로 자유로자동차극장을 명시하지만, 이 영상 썸네일 자체가 해당 장면/장소를 보여준다고 단정하지 않음. 촬영 장소 사진·실제 촬영 스틸과 별도 역할.'
  });

  return {
    rollingCaseId:rolling.id,
    jayuroCaseId:jayuro.id,
    preservedPlaceImageAssetId:'ASSET-CHROME-KTO-JAYURO-PLACE-001',
    rollingPlaceImageAssetId:'ASSET-r03-kto-11',
    videoThumbnailAssetsAdded:[rollingVideo.assetId,'ASSET-R15-NCT127-REGULAR-GROUP-DANCE-OFFICIAL-VIDEO-THUMB']
  };
}
function applyRollingReferenceUpdate(ctx) {
  const update = rec => {
    rec.sourceUrls = unique([ROLLING_KTO_PAGE30, ...(rec.sourceUrls || [])]);
    rec.evidenceLocator = 'p.30';
    rec.evidenceSummary = '한국관광공사 FOLLOWING FOOTSTEPS OF K-POP MV 안내서 p.30 표에서 Rolling Tribe — NEO SEOUL VIDEO — NCT 127 — 2 Baddies를 명시합니다. 기존 637개 Place와 정확 ID 매칭은 여전히 확인되지 않아 placeId 미발급 상태를 유지합니다. 외관 참고사진은 장소 참고용이며 실제 MV 프레임이 아닙니다.';
    rec.verificationLimit = appendNote(rec.verificationLimit,
      'KTO 안내서 p.30은 작품-장소 관계를 확인하지만 컷별 촬영 구역·실제 MV 사진·현행 촬영 허가·이미지 재사용 권리는 별도 확인이 필요합니다.');
  };
  update(ctx.rollingRef);
  update(ctx.rollingRefJs);
}
function prepareWrites(ctx) {
  const libUpdates = applyEditorialUpdates(ctx);
  const masterText = JSON.stringify(ctx.master, null, 2) + '\n';
  const caseUpdates = applyCaseUpdates(ctx);
  applyRollingReferenceUpdate(ctx);
  const libText = replaceJsonAssignment(ctx.libText, ctx.libParsed, ctx.lib);
  const casesText = replaceJsonAssignment(ctx.casesText, ctx.casesParsed, ctx.cases);
  const refsText = replaceJsonAssignment(ctx.refsText, ctx.refsParsed, ctx.refsParsed.value);
  // refsParsed.value points to the same objects mutated through rollingRefJs.

  const build = Object.assign({}, ctx.build, {
    build:NEW_BUILD,
    cacheKey:NEW_CACHE,
    programBuildId:NEW_BUILD,
    serviceWorkerCacheKey:NEW_CACHE,
    version:'v14.33',
    releaseName:'FRAME ATLAS v14.33 · Editorial / NCT 127 Image Asset Refresh',
    sourceWorkspace:'dev_R15_VERIFY_20261206 · R15 P1 asset refresh review candidate',
    releaseNotes:[
      ...(Array.isArray(ctx.build.releaseNotes) ? ctx.build.releaseNotes : []),
      'R15 asset refresh: fix JUCO 71_CUT incorrect image GUID; promote a preview-confirmed alternate Vogue Global frame; add an ETRO Flux campaign image candidate while retaining original fallbacks.',
      'R15 asset refresh: use Carmovie official Jayu-ro Drive-in Theater place-reference image; add official NEO SEOUL VIDEO and Regular MV thumbnails as VIDEO_THUMBNAIL only.',
      'No editorial or shoot-case image binary was downloaded or re-hosted; remote URLs remain external. Browser/Edge/iPhone image rendering and reuse rights remain unverified.'
    ]
  });
  let swText = ctx.sw.replace(/const\s+V\s*=\s*(["'])[^"']+\1\s*;/, `const V="${NEW_CACHE}";`);
  if (swText === ctx.sw) throw new Error('Service Worker cache key 교체 실패');
  return {
    'assets/editorial-reference-master.json':masterText,
    'assets/editorial-reference-library.js':libText,
    'assets/actual-shoot-cases.js':casesText,
    'assets/shoot-location-references.js':refsText,
    'assets/shoot-location-references.json':JSON.stringify(ctx.refsJson,null,2)+'\n',
    'sw.js':swText,
    'DEPLOYMENT_BUILD.json':JSON.stringify(build,null,2)+'\n',
    meta:{editorialUpdates:libUpdates,caseUpdates,build:NEW_BUILD,cacheKey:NEW_CACHE}
  };
}
function apply(rootDir) {
  const absoluteRoot = path.resolve(rootDir);
  const pre = preparePatch(absoluteRoot);
  const next = prepareWrites(pre);
  const backupPath = path.join(absoluteRoot, BACKUP_DIR);
  const receiptPath = path.join(absoluteRoot, RECEIPT);
  const reportPath = path.join(absoluteRoot, REPORT);
  if (fs.existsSync(backupPath) || fs.existsSync(receiptPath) || fs.existsSync(reportPath)) {
    throw new Error('기존 백업/영수증/보고서가 존재합니다. 덮어쓰지 않고 중단합니다.');
  }
  const writtenFiles = Object.keys(next).filter(k => k !== 'meta');
  const beforeHashes = {};
  for (const rel of writtenFiles) beforeHashes[rel] = sha256(pre.contents[rel]);
  fs.mkdirSync(backupPath, {recursive:false});
  try {
    for (const rel of writtenFiles) {
      const dest = path.join(backupPath, rel + '.bak');
      fs.mkdirSync(path.dirname(dest), {recursive:true});
      fs.writeFileSync(dest, pre.contents[rel]);
    }
    const tempPaths = [];
    for (const rel of writtenFiles) {
      const dest = path.join(absoluteRoot, rel);
      const tmp = dest + '.r15-asset-refresh.tmp';
      fs.writeFileSync(tmp, next[rel]);
      tempPaths.push({tmp,dest});
    }
    for (const f of tempPaths) fs.renameSync(f.tmp, f.dest);
  } catch (error) {
    for (const rel of writtenFiles) {
      const bak = path.join(backupPath, rel + '.bak');
      if (fs.existsSync(bak)) fs.copyFileSync(bak, path.join(absoluteRoot, rel));
      const tmp = path.join(absoluteRoot, rel + '.r15-asset-refresh.tmp');
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    }
    throw new Error(`패치 쓰기 실패; 백업으로 롤백했습니다: ${error.message}`);
  }
  const afterHashes = {};
  for (const rel of writtenFiles) afterHashes[rel] = sha256(fs.readFileSync(path.join(absoluteRoot,rel)));
  const manifest = {
    schema:'FRAME_ATLAS_R15_ASSET_REFRESH_V1',
    generatedAt:new Date().toISOString(),
    fromBuild:BASE_BUILD,
    toBuild:NEW_BUILD,
    cacheKey:NEW_CACHE,
    editorialUniqueRecords:12,
    editorialRowsModified:next.meta.editorialUpdates.length,
    editorialUpdates:next.meta.editorialUpdates,
    editorialReviewOnly:[
      {id:'d-repubblica-no-trespassing-2026',status:'existing primary and five image URLs retained; direct image preview available'},
      {id:'vogue-scandinavia-location-roundup-2024',status:'watermarked primary retained; possible unwatermarked candidate not promoted because direct image endpoint was not fetched'},
      {id:'mango-likes-you-sculptural-concrete-terrace-v1344',status:'existing hero retained; image preview matches concrete terrace; source page is Mango likes you Club loyalty page'}
    ],
    editorialRetainedWithoutUrlChange:[
      'juco-cut-greenhouse-editorial','d-repubblica-no-trespassing-2026','vogue-mexico-bronx-community-college-2022',
      'vivienne-westwood-fw2425-margate-caves','nadine-ijewere-senegal-fishing-boat-editorial',
      'mirrou-summer25-windfarm-campaign','mango-likes-you-sculptural-concrete-terrace-v1344',
      'elisabetta-franchi-fw26-red-tailoring-v1369'
    ],
    cases:next.meta.caseUpdates,
    invariants:{
      editorialIdsPreserved:true,
      shootCaseIdsPreserved:true,
      shootingLocationReferenceIdsPreserved:true,
      actualShootImageRolesChanged:false,
      placeReferenceAssetIdsDeletedOrRenumbered:false,
      userPersonalDataReadOrChanged:false,
      localImageBinariesAdded:0,
      imagesDownloadedOrRehosted:false,
      githubCommitOrDeployment:false,
      browserRenderVerified:false,
      windowsEdgeOrIphoneTested:false,
      reuseRightsGranted:false
    },
    storageFinding:'Inspected retained application ZIPs contained only six UI icon/favicons and no binary files for the listed editorial or NCT 127 images. No per-image G6 FRAME_ATLAS_IMAGE_ORIGINAL_<assetKey>.json export was present in the accessible files. This patch updates remote image references and VIDEO_THUMBNAIL metadata only; it does not recreate local original image bytes.',
    verificationLimit:'Direct image-search previews and source-page metadata are not HTTP status codes, browser naturalWidth measurements, or in-app rendering tests. Images remain remote external URLs and rights remain unconfirmed.',
    fileSha256After:afterHashes
  };
  const receipt = {
    schema:'FRAME_ATLAS_R15_ASSET_REFRESH_RECEIPT_V1',
    appliedAt:new Date().toISOString(),
    target: absoluteRoot,
    fromBuild:BASE_BUILD,
    toBuild:NEW_BUILD,
    cacheKey:NEW_CACHE,
    backupDirectory:BACKUP_DIR,
    beforeSha256:beforeHashes,
    afterSha256:afterHashes,
    backupCreated:true,
    editorialRecordsModified:next.meta.editorialUpdates.map(x=>x.id),
    newVideoThumbnailAssets:next.meta.caseUpdates.videoThumbnailAssetsAdded,
    existingJayuRoPlaceAssetIdPreserved:next.meta.caseUpdates.preservedPlaceImageAssetId,
    userPersonalDataReadOrChanged:false,
    localImageBinariesAdded:0,
    githubCommitOrDeployment:false
  };
  fs.writeFileSync(reportPath, JSON.stringify(manifest,null,2)+'\n');
  fs.writeFileSync(receiptPath, JSON.stringify(receipt,null,2)+'\n');
  return {ok:true,fromBuild:BASE_BUILD,toBuild:NEW_BUILD,filesChanged:writtenFiles,editorialUpdates:next.meta.editorialUpdates,cases:next.meta.caseUpdates,backupDirectory:BACKUP_DIR,receipt:RECEIPT,report:REPORT};
}

if (require.main === module) {
  const target = process.argv[2];
  if (!target) {
    console.error('사용법: node APPLY_R15_ASSET_REFRESH.js "<v14.32 R15 P1 복제본 경로>"');
    process.exit(2);
  }
  try {
    const result = apply(target);
    console.log(JSON.stringify(result,null,2));
  } catch (error) {
    console.error('R15 ASSET REFRESH 중단: ' + error.message);
    console.error('검증 실패 시 파일을 수정하지 않습니다.');
    process.exit(1);
  }
}

module.exports = { apply, preparePatch, prepareWrites, EDITORIAL_IDS, BASE_BUILD, NEW_BUILD };
