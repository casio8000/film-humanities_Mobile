# FRAME ATLAS R15 — Editorial / NCT 127 자산 참조 갱신 패치

## 1. 적용 대상

- 기준 복제본 빌드: `v14.32-20261206-r15-p1-detail-only-video-thumbnails`
- 기준 캐시 키: `fa3-v14-32-20261206-r15-p1-detail-only-video-thumbnails`
- 적용 후 후보 빌드: `v14.33-20261206-r15-editorial-shoot-asset-refresh`
- 적용 후 캐시 키: `fa3-v14-33-20261206-r15-editorial-shoot-asset-refresh`
- 대상: 기존 R15 P1 패치가 적용된 `dev_R15_VERIFY_20261206` 복제본만

이 패치는 기준 빌드, 캐시 키, 대상 ID, 기존 이미지 URL과 역할을 검사합니다. 확인되지 않는 데이터 구조 또는 URL 변형이 있으면 수정 전에 중단합니다. 강제 적용이나 자동 병합은 하지 않습니다.

## 2. 적용되는 이미지·자산 변경

### Editorial

사용자 요청 목록의 ETRO 항목은 중복 표기를 하나의 기존 Editorial 레코드로 처리합니다. Green House Editorial for The Cut와 71_CUT Greenhouse는 기존 데이터의 서로 다른 두 ID를 유지합니다.

실제 변경되는 Editorial 레코드 3건:

1. `juco-greenhouse-71-cut`: JUCO 71_CUT 이미지 URL의 잘못된 GUID `b66e`를 이미 기록된 올바른 `be66` GUID로 교정합니다. 별도 레코드 `juco-cut-greenhouse-editorial`은 병합하지 않습니다.
2. `fashionotography-vogue-global-seoul-cho-giseok-v1343`: 같은 Vogue Global / Cho Gi-seok 화보의 대체 프레임 `-21.webp`를 우선 연결하고 기존 `-26.webp`는 대체 URL로 보존합니다.
3. `frame-atlas-v1330-r-ed-008`: ETRO Flux SS26 보도 이미지 후보를 주 이미지로 연결하고 기존 Rain Magazine WEBP/JPG 이미지는 대체 URL로 유지합니다.

나머지 기존 Editorial 레코드들은 현재 이미지 URL과 출처를 그대로 유지합니다. 기존 이미지 URL의 직접 미리보기 확인은 앱·Edge `naturalWidth` 또는 최종 앱 화면 표시를 의미하지 않습니다. 상세 목록은 `R15_ASSET_REFRESH_AUDIT_KO.md`를 확인하세요.

### NCT 127 촬영사례

- `r03-kto-11` — NEO SEOUL VIDEO / 2 Baddies / 용인 롤링트라이브
  - 기존 장소 외관 이미지는 기존 Asset ID `ASSET-r03-kto-11` 및 `PLACE_REFERENCE_IMAGE` 역할을 유지합니다.
  - 공식 NEO SEOUL VIDEO 썸네일을 별도의 `VIDEO_THUMBNAIL` 자산으로 추가합니다.
  - KTO 안내서 p.30의 작품-장소 관계 근거를 supporting source와 장소 참고 레코드에 추가합니다. 기존 사례의 기본 `sourceUrl`은 덮어쓰지 않습니다.
- `chrome-r01-kto-jayu-ro-nct127-regular` — Regular Korean Version (Group Dance Scene) / 자유로자동차극장
  - 기존 장소 사진의 Asset ID `ASSET-CHROME-KTO-JAYURO-PLACE-001`과 `PLACE_REFERENCE_IMAGE` 역할을 유지하면서 Carmovie 운영사 갤러리 사진으로 URL을 갱신합니다.
  - 별도 `VIDEO_THUMBNAIL`로 공식 Regular MV 썸네일을 추가합니다.

영상 썸네일은 실제 촬영 현장 사진이나 MV의 특정 장면 스틸로 분류하지 않습니다. 기존 R15 P1 렌더러 규칙에 따라 상세 화면에서만 표시되며 3열 요약 카드에는 삽입되지 않습니다.

## 3. 실제 이미지 원본 파일에 관한 중요 제한

접근 가능한 저장 ZIP들을 검사했으나 해당 화보·촬영 이미지의 실제 이미지 바이트는 포함되어 있지 않았습니다. 현재 확인된 앱 ZIP 이미지 파일은 아이콘·파비콘뿐이며, G6 개별 원본 이미지 백업 JSON(`FRAME_ATLAS_IMAGE_ORIGINAL_<assetKey>.json`)도 제공된 파일에서 찾지 못했습니다.

따라서 이 패치는 **로컬 이미지 바이너리를 새로 저장하는 패치가 아닙니다.** 기존 Editorial 이미지 URL 및 촬영사례 이미지 자산 메타데이터를 갱신하고 외부 URL을 참조합니다. 이미지 다운로드·재호스팅·캐시 생성은 수행하지 않습니다. 실제 이미지 파일을 앱 내부 자산으로 재자산화하려면 사용자의 브라우저 G6 기능에서 해당 이미지 원본 JSON을 별도 내보내어 이 작업에 제공해야 합니다.

사진가·매체·운영사 사이트에 이미지가 공개되어 있다는 사실만으로 앱 내 복제, 공개 게시, 재배포 또는 상업 이용 권리가 자동으로 허용되지는 않습니다. 모든 권리 상태는 별도 확인 대상입니다.

## 4. 적용 방법

압축 해제 후 Task 작업 환경에서 다음 명령을 실행합니다.

```bash
node APPLY_R15_ASSET_REFRESH.js /working_dir/c_0fc9cd35bfdfe58b/dev_R15_VERIFY_20261206
```

정상 적용 시 대상 복제본에 다음 항목을 생성합니다.

- `R15_ASSET_REFRESH_BACKUP_20261206/` — 변경 전 7개 파일 백업
- `R15_ASSET_REFRESH_APPLY_RECEIPT.json` — 변경 전후 SHA-256 및 적용 내역
- `R15_ASSET_REFRESH_MANIFEST_20261206.json` — 적용 보고서 및 검증 한계

백업·영수증·보고서가 이미 존재하면 덮어쓰지 않고 중단합니다. 파일 쓰기에 실패하면 백업으로 롤백합니다.

## 5. 검증 명령

```bash
node --check APPLY_R15_ASSET_REFRESH.js
node --test tests/asset-refresh.test.cjs
```

패키지 제작 환경에서 12개 자동 테스트를 통과했습니다. 이 검증은 임시 메모리/파일 fixture에서 수행한 설치 및 데이터 구조 검사이며, 사용자의 실제 `dev_R15_VERIFY_20261206` 폴더에 적용했다는 뜻은 아닙니다.

## 6. 변경하지 않는 것

- 기존 Editorial ID, ShootCase ID, reference ID 삭제·병합·재발급 금지
- `r03-kto-11` 장소 사진은 장소 참고사진 역할 유지
- 자유로자동차극장 기존 사진 Asset ID와 `PLACE_REFERENCE_IMAGE` 역할 유지
- 실제 촬영사진을 영상 썸네일로 대체하지 않음
- 개인 메모, 즐겨찾기, 프로젝트, localStorage, IndexedDB, G6 원본 보관 DB에 접근하거나 수정하지 않음
- 원본 `dev`, GitHub 공개본, 게시 경로, 배포 설정에 직접 작업하지 않음

## 7. 아직 미검증

- 실제 대상 v14.32 복제본에 패치 실행
- 외부 이미지 URL의 최신 HTTP 응답 및 MIME
- 실제 앱/Edge에서 이미지 `naturalWidth > 0` 및 화면 표시
- iPhone Safari 실기기 표시
- 이미지 재사용·공개·상업 이용 권리
- 로컬 이미지 원본 바이트 복원

적용 성공 후에도 이 항목들은 통과로 간주하지 않습니다.
