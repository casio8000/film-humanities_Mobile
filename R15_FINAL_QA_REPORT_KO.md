# FRAME ATLAS 3.0 v14.33 — A 수정본 최종 점검

- 결과물: `FRAME_ATLAS_A_v14.33_R15_ASSET_REFRESH_20261206.zip`
- 기준 저장소: `casio8000/frame-atlas-stage24-a` / `main`
- 기준 커밋: `8e23024a8be08101a141c2a2f36044e2c1e40351`
- 원본 Pages 빌드: workflow `47641443520`, artifact `15984560674`
- 후보 빌드: `v14.33-20261206-r15-editorial-shoot-asset-refresh`
- 상태: **검토 후보 / 미배포**

## 적용한 수정

1. v14.32 HTML과 서비스워커가 참조하던 `assets/r15-image-recovery.js` 누락을 복구했습니다. 복구된 파일 SHA-256은 `c4439b73668342adb7e764e9b0b03088f892b34684e6a1e4a57331fd6c04383c`입니다.
2. `index.html`, `shoot-case-library.html`, `editorial-reference-gallery.html`, `sw.js`, `DEPLOYMENT_BUILD.json`의 빌드 및 캐시 표식을 v14.33으로 정렬했습니다.
3. Editorial 기존 레코드 중 3건의 이미지 참조를 갱신했습니다: JUCO 71_CUT GUID 교정, Vogue Global 대체 프레임 우선 적용(기존 URL은 fallback 유지), ETRO Flux 보도 이미지 우선 적용(기존 Rain 이미지 fallback 유지).
4. NCT 127 `r03-kto-11`과 `chrome-r01-kto-jayu-ro-nct127-regular`의 공식 영상 썸네일을 별도 `VIDEO_THUMBNAIL`로 등록했습니다. 장소 사진은 `PLACE_REFERENCE_IMAGE`로 구분해 유지했습니다.
5. Vogue Scandinavia 워터마크 이미지 등 확실히 확인되지 않은 항목은 유지/보류했습니다.

## 보존 확인

- Editorial: 412개 레코드 / 기존 ID 보존
- ShootCase: 92개 / 기존 Case ID 및 순서 보존
- 촬영 장소 참고자료: 179개 / 기존 reference ID 보존
- JUCO The Cut과 71_CUT는 별도 ID로 유지, 병합하지 않았습니다.
- 기존 실제 촬영사진과 장소 참고사진의 역할을 바꾸지 않았습니다.
- 개인 메모, 즐겨찾기, 프로젝트, localStorage, IndexedDB, G6 개인 원본 보관 데이터는 읽거나 변경하지 않았습니다.

## 자동 검증

| 검사 | 결과 |
|---|---:|
| R15 recovery compatibility | 16/16 PASS |
| R15 P1 detail-only video thumbnails | 4/4 PASS |
| R15 editorial / shoot asset refresh | 12/12 PASS |
| 자동 회귀 테스트 합계 | **32/32 PASS** |
| 외부 JavaScript 구문 검사 | 57/57 PASS |
| HTML 인라인 JavaScript 구문 검사 | 28/28 PASS |
| 기본 HTML이 참조하는 로컬 리소스 | 전체 존재 |
| 서비스워커 SHELL / COHORT의 R15 등록 | 각 1회 확인 |

## 미완료 및 검증 경계

- 이 패치는 외부 이미지 URL과 자산 메타데이터를 갱신합니다. **원본 화보/촬영 이미지 바이너리를 로컬 파일로 복원한 것은 아닙니다.** 접근 가능한 보관 ZIP에서 해당 바이너리나 G6 원본 JSON 내보내기를 찾지 못했습니다.
- 외부 이미지 URL의 현재 HTTP 상태/MIME 및 앱 내 `naturalWidth`는 실시간 확인하지 못했습니다.
- Windows Edge와 iPhone Safari의 실제 화면 테스트는 수행하지 않았습니다.
- 이미지의 앱 내 재사용/공개/상업 이용 권리는 별도 확인이 필요합니다.
- GitHub `main`에 커밋하지 않았고 Pages 공개 배포도 수행하지 않았습니다.

## 파일 구성

ZIP에는 전체 A 웹 앱 소스, v14.33 수정 파일, 적용 영수증·매니페스트, 재현 가능한 QA 테스트 3종과 작업 안내가 포함됩니다. 수정 전 스냅샷 백업은 별도 작업 폴더에 생성해 보존했으며, 배포 후보 ZIP에서는 공개 경로로 노출되지 않도록 제외했습니다. 기존 GitHub 저장소와 사용자 백업본은 변경하지 않았습니다.


후보 패키지의 파일별 체크섬은 루트 `SHA256SUMS.txt`에 기록했습니다. 체크섬 목록은 자체 파일과 로컬 전용 백업 폴더를 제외한 ZIP 수록 파일 전체를 대상으로 합니다.
