# FRAME ATLAS R15 자산 갱신 감사표

대상: 사용자 요청 Editorial 13개 표기(ETRO 중복 포함), NCT 127 촬영사례 2건.
기존 Editorial 데이터는 12개의 고유 ID를 확인했습니다. 아래 표는 ID를 유지한 채 변경 여부를 구분합니다.

## Editorial 12개 고유 레코드

| 사용자 지정 항목 | 기존 ID | 패치 처리 | 근거·주의 |
|---|---|---|---|
| Green House Editorial for The Cut · 온실 프레임 | `juco-cut-greenhouse-editorial` | 기존 URL·ID 유지 | 아래 71_CUT JUCO 레코드와 별도 ID로 유지합니다. 두 레코드가 같은 JUCO 원본 이미지 URL을 참조하더라도 병합하지 않습니다. |
| D Repubblica · No Trespassing, Derelict Industrial Spaces | `d-repubblica-no-trespassing-2026` | 기존 URL·5개 이미지 후보 유지 | 기존 이미지 미리보기 확인 기록이 있으나 실제 대상 앱 로딩은 미검증입니다. |
| Vogue México · Bronx Community College Brutalist Facade | `vogue-mexico-bronx-community-college-2022` | 기존 URL 유지 | CUNY 원문과 연결된 기존 이미지 후보를 유지합니다. |
| 71_CUT Greenhouse · JUCO Photo | `juco-greenhouse-71-cut` | **GUID URL 교정** | `...-b66e-...` 오타를 JUCO 원본에서 확인된 `...-be66-...`로 교정합니다. 별도 ID 유지, 병합 없음. |
| Vivienne Westwood FW24/25 · Margate Caves | `vivienne-westwood-fw2425-margate-caves` | 기존 URL 유지 | 기존 The Face 캠페인 이미지 URL을 보존합니다. |
| Nadine Ijewere · Senegal Fishing Boats & Fashion Portrait | `nadine-ijewere-senegal-fishing-boat-editorial` | 기존 URL 유지 | 기존 Guardian 이미지 후보를 보존합니다. |
| Mirrou Summer 25 · 풍력발전지 화보 | `mirrou-summer25-windfarm-campaign` | 기존 URL 유지 | 기존 Mirrou 이미지 후보를 보존합니다. |
| Vogue Scandinavia · 화보 촬영지와 풍경의 활용 | `vogue-scandinavia-location-roundup-2024` | **보류, 변경 안 함** | 현재 워터마크 포함 이미지 유지. 미워터마크 후보는 정확한 이미지 엔드포인트 검증 전이므로 대체하지 않습니다. |
| Vogue Global · Seoul by Cho Gi-seok | `fashionotography-vogue-global-seoul-cho-giseok-v1343` | **대체 프레임 우선 연결** | 같은 화보의 `-21.webp`를 우선, 기존 `-26.webp`를 대체 URL로 유지합니다. |
| Mango Likes You · 조형 콘크리트 테라스 환경 인물 | `mango-likes-you-sculptural-concrete-terrace-v1344` | 기존 URL 유지 | 이미지 미리보기는 조형 콘크리트 테라스와 인물을 보여주지만, 기존 원문 URL은 Mango Likes You Club 안내 페이지입니다. 촬영 세트·캠페인 세부사항을 과장하지 않습니다. |
| ELISABETTA FRANCHI F/W 2026 · 레드 테일러링 | `elisabetta-franchi-fw26-red-tailoring-v1369` | 기존 URL 유지 | 기존 런웨이 룩 이미지 후보를 보존합니다. |
| ETRO Flux SS26 Campaign feature | `frame-atlas-v1330-r-ed-008` | **캠페인 보도 이미지 우선 연결** | PR Times 캠페인 보도 이미지 후보를 우선하고 기존 Rain Magazine WEBP/JPG를 대체 URL로 보존합니다. 사용자 요청 중복 표기는 동일 기존 레코드 1건으로 유지합니다. |

## NCT 127 촬영사례 2건

| 사례 | 기존 Case ID | 장소 이미지 처리 | 영상 썸네일 처리 |
|---|---|---|---|
| NEO SEOUL VIDEO / 2 Baddies · 용인 롤링트라이브 | `r03-kto-11` | `ASSET-r03-kto-11` 및 `PLACE_REFERENCE_IMAGE` 역할, 기존 이미지 URL 보존 | 공식 NEO SEOUL VIDEO 썸네일을 신규 `VIDEO_THUMBNAIL` 자산으로 추가. 실제 촬영 사진이 아님. |
| Regular Korean Version (Group Dance Scene) · 자유로자동차극장 | `chrome-r01-kto-jayu-ro-nct127-regular` | `ASSET-CHROME-KTO-JAYURO-PLACE-001` ID와 `PLACE_REFERENCE_IMAGE` 역할을 유지하고 Carmovie 시설 참고사진으로 URL 교체 | 공식 Regular MV 썸네일을 별도 `VIDEO_THUMBNAIL` 자산으로 추가. 해당 썸네일이 그룹 댄스 촬영 장소/특정 장면을 보여준다고 단정하지 않음. |

### 촬영사례 관계 주의

- 용인 롤링트라이브는 NEO SEOUL VIDEO / 2 Baddies 관계입니다. KTO 안내서 p.30에 작품·장소 관계가 기록되어 있습니다.
- 자유로자동차극장은 Regular Korean Version의 그룹 댄스 장면 관련 장소입니다. KTO 안내서 p.23의 장소 설명과 별도 Carmovie 시설 이미지를 구분합니다.
- 짱오락실 구리돌다리점의 별도 NCT 127 Regular 레코드(`r03-kto-06`)는 이번 요청 대상이 아니므로 변경하지 않습니다.

## 적용 산출물 범위

정상 적용 시 다음 7개 파일을 변경하고 각각 원본 백업을 만듭니다.

- `assets/editorial-reference-master.json`
- `assets/editorial-reference-library.js`
- `assets/actual-shoot-cases.js`
- `assets/shoot-location-references.js`
- `assets/shoot-location-references.json`
- `sw.js`
- `DEPLOYMENT_BUILD.json`

예상 ID 상태: Editorial 12개 고유 ID, 촬영사례 92개 전체 ID 및 장소 참고자료 refId 원장 보존. 이 패치는 새 사진 파일을 추가하지 않으며, 에디토리얼·촬영사례 바이너리 이미지 원본은 추가하지 않습니다.

## 상태 정의

- `기존 URL 유지`: 기존 데이터/ID를 바꾸지 않았습니다. 실제 브라우저 로딩 성공을 뜻하지 않습니다.
- `URL 교정/대체`: 소스 또는 이미지 미리보기에서 확인한 URL 참조를 수정합니다. 앱 화면 표시 성공을 뜻하지 않습니다.
- `보류`: 안전하게 검증되지 않은 후보를 primary로 승격하지 않았습니다.
- 모든 이미지의 현재 브라우저 HTTP 응답, MIME, `naturalWidth`, Edge/iPhone 실제 표시 및 재사용 권리는 별도 확인 대상입니다.
