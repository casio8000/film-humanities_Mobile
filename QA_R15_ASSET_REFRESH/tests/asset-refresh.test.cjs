'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { apply, BASE_BUILD, NEW_BUILD, EDITORIAL_IDS } = require('../APPLY_R15_ASSET_REFRESH.js');

const JUCO_BAD='https://www.jucophoto.com/getmedia/11cd1f35-cf42-469e-b66e-e97e726287d9/71_CUT_Greenhouse.jpg?ext=.jpg&height=1506&width=1200';
const VOGUE_OLD='https://www.fashionotography.com/wp-content/uploads/2023/03/Seoul-by-Cho-GiSeok-for-Vogue-Global-March-2023-26.webp';
const ETRO_OLD='https://rain-mag.com/uploads/optimized/ETRO-FLUX_SS26-ADV-CAMPAIGN_1-optimized-1772243816720.jpg';
const JAYURO_OLD='https://tong.visitkorea.or.kr/cms/resource/43/3023143_image2_1.jpg';

function writeJson(p,v){fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');}
function globalAssign(name,value){return `window.${name} = ${JSON.stringify(value)};\n`;}
function fixture() {
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'fa-r15-asset-refresh-'));
 fs.mkdirSync(path.join(root,'assets'),{recursive:true});
 const editorialRecords=EDITORIAL_IDS.map(id=>({
  id,title:id,publication:'source',imageUrl:id==='juco-greenhouse-71-cut'?JUCO_BAD:id==='fashionotography-vogue-global-seoul-cho-giseok-v1343'?VOGUE_OLD:id==='frame-atlas-v1330-r-ed-008'?ETRO_OLD:'https://example.test/'+id+'.jpg',
  imageUrls:[id==='juco-greenhouse-71-cut'?JUCO_BAD:id==='fashionotography-vogue-global-seoul-cho-giseok-v1343'?VOGUE_OLD:id==='frame-atlas-v1330-r-ed-008'?ETRO_OLD:'https://example.test/'+id+'.jpg'],
  imageSources:[{url:id==='juco-greenhouse-71-cut'?JUCO_BAD:id==='fashionotography-vogue-global-seoul-cho-giseok-v1343'?VOGUE_OLD:id==='frame-atlas-v1330-r-ed-008'?ETRO_OLD:'https://example.test/'+id+'.jpg',pageUrl:'https://example.test/source'}],
  rightsNote:'Reuse rights not granted',sourceAuditNotes:'old note',imageLoadStatus:'not-tested-in-target-browser'
 }));
 const master={schemaVersion:'1.0',galleryData:{references:editorialRecords},policies:{}};
 const lib=Object.fromEntries(editorialRecords.map(r=>[r.id,JSON.parse(JSON.stringify(r))]));
 writeJson(path.join(root,'assets/editorial-reference-master.json'),master);
 fs.writeFileSync(path.join(root,'assets/editorial-reference-library.js'),globalAssign('FRAME_ATLAS_EDITORIAL_REFERENCES',lib));
 const rolling={id:'r03-kto-11',title:'NCT 127 — NEO SEOUL VIDEO / 2 Baddies 연계',sourceUrl:'https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=191910',
  locationEvidence:'KTO guide linked',placeImageAssets:[{assetId:'ASSET-r03-kto-11',imageUrl:'https://www.motorcycle-story.com/uploads/editor/2023/08/0ac2465ef31f069e3c18ec20446bbbd8.jpg',imageType:'PLACE_REFERENCE_IMAGE'}]};
 const jayuro={id:'chrome-r01-kto-jayu-ro-nct127-regular',title:'NCT 127 — Regular Korean Version (Group Dance Scene)',
  placeImageUrl:'',placeImageSourceUrl:'',placeImageAssets:[{assetId:'ASSET-CHROME-KTO-JAYURO-PLACE-001',imageUrl:JAYURO_OLD,imageType:'PLACE_REFERENCE_IMAGE',sourceUrl:'https://example.test/kto'}]};
 fs.writeFileSync(path.join(root,'assets/actual-shoot-cases.js'),globalAssign('FRAME_ATLAS_ACTUAL_SHOOT_CASES',[rolling,jayuro]));
 const rollingRef={refId:'R03-KTO-2829-ac9aba',name:'용인 롤링트라이브',linkedCaseIds:['r03-kto-11'],sourceUrls:['https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=191910'],evidenceLocator:'pp.28-29',evidenceSummary:'old',verificationLimit:'old',referenceImageUrl:rolling.placeImageAssets[0].imageUrl,referenceImageType:'PLACE_REFERENCE_IMAGE'};
 writeJson(path.join(root,'assets/shoot-location-references.json'),{meta:{totalRecords:179},records:[rollingRef]});
 fs.writeFileSync(path.join(root,'assets/shoot-location-references.js'),globalAssign('FRAME_ATLAS_SHOOT_LOCATION_REFERENCES',[JSON.parse(JSON.stringify(rollingRef))]));
 fs.writeFileSync(path.join(root,'assets/r15-image-recovery.js'),"// fixture\nvar q='videoThumbnailAssets'; var s='.case-detail-view[data-case-id]';\n");
 fs.writeFileSync(path.join(root,'sw.js'),`'use strict';\nconst V=\"fa3-v14-32-20261206-r15-p1-detail-only-video-thumbnails\";\nconst SHELL=[];\n`);
 writeJson(path.join(root,'DEPLOYMENT_BUILD.json'),{build:BASE_BUILD,cacheKey:'fa3-v14-32-20261206-r15-p1-detail-only-video-thumbnails',programBuildId:BASE_BUILD,serviceWorkerCacheKey:'fa3-v14-32-20261206-r15-p1-detail-only-video-thumbnails',version:'v14.32',status:'REVIEW_CANDIDATE_NOT_PUBLISHED',releaseNotes:[]});
 return root;
}

test('refresh patches the 3 known editorial references without deleting their records',()=>{
 const root=fixture();
 const result=apply(root);
 assert.equal(result.toBuild,NEW_BUILD);
 const master=JSON.parse(fs.readFileSync(path.join(root,'assets/editorial-reference-master.json')));
 assert.equal(master.galleryData.references.length,12);
 const byId=Object.fromEntries(master.galleryData.references.map(x=>[x.id,x]));
 assert.equal(byId['juco-greenhouse-71-cut'].imageUrl.includes('-be66-'),true);
 assert.equal(byId['fashionotography-vogue-global-seoul-cho-giseok-v1343'].imageUrls.length,2);
 assert.equal(byId['frame-atlas-v1330-r-ed-008'].imageUrl.includes('prcdn.freetls.fastly.net'),true);
});

test('the duplicate JUCO editorial IDs remain separate and unmerged',()=>{
 const root=fixture(); apply(root);
 const master=JSON.parse(fs.readFileSync(path.join(root,'assets/editorial-reference-master.json')));
 const ids=master.galleryData.references.map(x=>x.id);
 assert.ok(ids.includes('juco-cut-greenhouse-editorial'));
 assert.ok(ids.includes('juco-greenhouse-71-cut'));
 assert.equal(ids.length,new Set(ids).size);
});

test('Rolling Tribe stays a place reference; official NEO SEOUL thumbnail is a separate VIDEO_THUMBNAIL',()=>{
 const root=fixture(); apply(root);
 const txt=fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js'),'utf8');
 const obj=JSON.parse(txt.match(/window\.FRAME_ATLAS_ACTUAL_SHOOT_CASES = (\[.*\]);/s)[1]);
 const c=obj.find(x=>x.id==='r03-kto-11');
 assert.equal(c.placeImageAssets[0].assetId,'ASSET-r03-kto-11');
 assert.equal(c.placeImageAssets[0].imageType,'PLACE_REFERENCE_IMAGE');
 assert.equal(c.videoThumbnailAssets[0].imageType,'VIDEO_THUMBNAIL');
 assert.equal(c.videoThumbnailAssets[0].sourcePageUrl,'https://www.youtube.com/watch?v=qeAayjjFH0k');
 assert.equal(c.sourceUrl,'https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=191910');
 assert.equal(c.supportingSources.some(s=>s.url.includes('start=30')),true);
});

test('Jayu-ro existing asset ID and PLACE_REFERENCE_IMAGE role survive source correction',()=>{
 const root=fixture(); apply(root);
 const txt=fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js'),'utf8');
 const obj=JSON.parse(txt.match(/window\.FRAME_ATLAS_ACTUAL_SHOOT_CASES = (\[.*\]);/s)[1]);
 const c=obj.find(x=>x.id==='chrome-r01-kto-jayu-ro-nct127-regular');
 assert.equal(c.placeImageAssets[0].assetId,'ASSET-CHROME-KTO-JAYURO-PLACE-001');
 assert.equal(c.placeImageAssets[0].imageType,'PLACE_REFERENCE_IMAGE');
 assert.equal(c.placeImageAssets[0].imageUrl.includes('cdn.imweb.me'),true);
 assert.equal(c.videoThumbnailAssets[0].imageType,'VIDEO_THUMBNAIL');
});

test('Rolling Tribe reference page locator corrected to KTO p.30 in JSON and runtime files',()=>{
 const root=fixture(); apply(root);
 const json=JSON.parse(fs.readFileSync(path.join(root,'assets/shoot-location-references.json')));
 assert.equal(json.records[0].evidenceLocator,'p.30');
 const text=fs.readFileSync(path.join(root,'assets/shoot-location-references.js'),'utf8');
 const rows=JSON.parse(text.match(/window\.FRAME_ATLAS_SHOOT_LOCATION_REFERENCES = (\[.*\]);/s)[1]);
 assert.equal(rows[0].evidenceLocator,'p.30');
});

test('Service Worker and deployment build cache keys advance together',()=>{
 const root=fixture(); apply(root);
 const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
 const build=JSON.parse(fs.readFileSync(path.join(root,'DEPLOYMENT_BUILD.json')));
 assert.match(sw,/fa3-v14-33-20261206-r15-editorial-shoot-asset-refresh/);
 assert.equal(build.cacheKey,'fa3-v14-33-20261206-r15-editorial-shoot-asset-refresh');
 assert.equal(build.status,'REVIEW_CANDIDATE_NOT_PUBLISHED');
});

test('backups and receipt are created; source files are never modified in place before all guards pass',()=>{
 const root=fixture();
 const before=fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js'));
 apply(root);
 const backup=path.join(root,'R15_ASSET_REFRESH_BACKUP_20261206/assets/actual-shoot-cases.js.bak');
 assert.deepEqual(fs.readFileSync(backup),before);
 const receipt=JSON.parse(fs.readFileSync(path.join(root,'R15_ASSET_REFRESH_APPLY_RECEIPT.json')));
 assert.equal(receipt.userPersonalDataReadOrChanged,false);
});

test('wrong base build fails closed without modifying any source file',()=>{
 const root=fixture();
 const b=JSON.parse(fs.readFileSync(path.join(root,'DEPLOYMENT_BUILD.json'))); b.build='v14.29-test';
 writeJson(path.join(root,'DEPLOYMENT_BUILD.json'),b);
 const before=fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js'));
 assert.throws(()=>apply(root),/기준 빌드 불일치/);
 assert.deepEqual(fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js')),before);
 assert.equal(fs.existsSync(path.join(root,'R15_ASSET_REFRESH_BACKUP_20261206')),false);
});

test('unexpected target URL fails closed without source overwrite',()=>{
 const root=fixture();
 const p=path.join(root,'assets/editorial-reference-master.json');
 const master=JSON.parse(fs.readFileSync(p));
 master.galleryData.references.find(x=>x.id==='juco-greenhouse-71-cut').imageUrl='https://unexpected.invalid/image.jpg';
 writeJson(p,master);
 const before=fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js'));
 assert.throws(()=>apply(root),/71_CUT JUCO URL이 예상과 다릅니다/);
 assert.deepEqual(fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js')),before);
 assert.equal(fs.existsSync(path.join(root,'R15_ASSET_REFRESH_BACKUP_20261206')),false);
});


test('master JSON and runtime editorial map remain synchronized for changed image URLs',()=>{
 const root=fixture(); apply(root);
 const master=JSON.parse(fs.readFileSync(path.join(root,'assets/editorial-reference-master.json')));
 const js=fs.readFileSync(path.join(root,'assets/editorial-reference-library.js'),'utf8');
 const lib=JSON.parse(js.match(/window\.FRAME_ATLAS_EDITORIAL_REFERENCES = (\{.*\});/s)[1]);
 for (const id of ['juco-greenhouse-71-cut','fashionotography-vogue-global-seoul-cho-giseok-v1343','frame-atlas-v1330-r-ed-008']) {
  const source=master.galleryData.references.find(x=>x.id===id);
  assert.equal(lib[id].imageUrl,source.imageUrl);
  assert.deepEqual(lib[id].imageUrls,source.imageUrls);
 }
});

test('existing case and reference IDs remain present after source metadata refresh',()=>{
 const root=fixture(); apply(root);
 const casesText=fs.readFileSync(path.join(root,'assets/actual-shoot-cases.js'),'utf8');
 const cases=JSON.parse(casesText.match(/window\.FRAME_ATLAS_ACTUAL_SHOOT_CASES = (\[.*\]);/s)[1]);
 assert.deepEqual(cases.map(x=>x.id),['r03-kto-11','chrome-r01-kto-jayu-ro-nct127-regular']);
 const refs=JSON.parse(fs.readFileSync(path.join(root,'assets/shoot-location-references.json')));
 assert.deepEqual(refs.records.map(x=>x.refId),['R03-KTO-2829-ac9aba']);
 assert.equal(refs.meta.totalRecords,179);
});

test('manifest states that no local copyrighted image bytes were downloaded or rehosted',()=>{
 const root=fixture(); apply(root);
 const report=JSON.parse(fs.readFileSync(path.join(root,'R15_ASSET_REFRESH_MANIFEST_20261206.json')));
 assert.equal(report.invariants.localImageBinariesAdded,0);
 assert.equal(report.invariants.imagesDownloadedOrRehosted,false);
 assert.equal(report.invariants.userPersonalDataReadOrChanged,false);
});
