# FRAME ATLAS R15 이미지 복구 패치 — 현재 dev 작업본 호환판

## 대상 작업본

- 대상 폴더: `/working_dir/c_0fc9cd35bfdfe58b/dev`
- 기준 빌드: `v14.30-20261206-r14-comprehensive-redesign`
- 상위 기준 저장소 참조: `casio8000/frame-atlas-stage24-a` / `e2de28055feb4fb7a9b1b917da09ca7f3a11189c`
- 적용 후 후보 빌드: `v14.31-20261206-r15-image-recovery`
- 검증 프로필: `STAGE24_A_R14_DEV_WORKSPACE_3_PRESERVED_OVERLAYS_20261206`

중요: 대상 `dev`는 ZIP 기반 작업 폴더이며 `.git` 저장소가 아닙니다. 따라서 upstream 커밋을 실제 HEAD로 간주하지 않습니다. 대신 읽기 전용 점검에서 확인한 13개 파일의 Git blob SHA-1을 모두 정확히 비교합니다.

## 이전 설치 중단에 대한 수정

이전 설치기는 다음 세 파일의 R14 개선사항을 기준 해시와 다르다는 이유로 차단했습니다. 이번 호환판에서는 해당 개선이 유지된 현재 `dev`의 정확한 해시를 기준값으로 기록했습니다. 해시 검사 자체를 끄거나 느슨하게 하지 않았습니다.

| 파일 | 현재 dev 허용 해시 |
|---|---|
| `assets/shoot-case-library.js` | `17db46712b4a27f518c766c33f39dfde484f2f41` |
| `assets/shoot-location-reference-library.js` | `e6710a6fa0568351217615f52531584b0c0fb119` |
| `assets/editorial-gallery-data-loader-v14.20.js` | `70fb52ded8916c528588075cf2da3d803cbe6e64` |

나머지 10개 파일도 기존에 확인된 정확한 R14 해시를 계속 검사합니다. 13개 중 하나라도 다르면 파일을 변경하기 전에 중단합니다.

## Service Worker 수정

`sw.js`의 `assets/place-image-r14-fixes.js`는 `SHELL`과 `COHORT` 두 목록에 각각 존재합니다. 이전 설치기는 파일 전체에서 한 번만 등장할 것으로 잘못 가정했습니다.

이번 설치기는 두 목록을 독립적으로 찾아 R15 overlay를 각각 한 번씩 삽입하고, 각 목록에 등록되었는지 별도 검증합니다. 캐시 키도 `fa3-v14-31-20261206-r15-image-recovery`로 갱신합니다.

## 보존되는 기존 R14 개선사항

- `shoot-case-library.js`: `summaryMedia` 단일 대표사진 요약 카드, `HOLD_LEAD_VISUALS` 개선 URL
- `shoot-location-reference-library.js`: 현재 `dev` 버전 그대로 유지
- `editorial-gallery-data-loader-v14.20.js`: `file://` 환경의 번들 동기 폴백 로직
- 장소·촬영사례·참고자료 ID, 수동 대표사진 선택, 사용자 개인 기록은 R15 설치기가 직접 수정하지 않습니다.

## 적용 전후 실행 방법

Task 작업 환경에서 아래 명령을 실행합니다.

```bash
node /working_dir/c_0fc9cd35bfdfe58b/r15_patch/FRAME_ATLAS_R15_IMAGE_RECOVERY/APPLY_R15_PATCH.js /working_dir/c_0fc9cd35bfdfe58b/dev
```

이 명령은 정확한 13개 해시를 모두 확인한 후에만 적용합니다. 적용 성공 시 `dev` 안에 다음 결과가 생성됩니다.

- `R15_BACKUP_20261206/` — 변경 파일 원본 백업
- `assets/r15-image-recovery.js` — R15 런타임 보정 모듈
- `R15_VALIDATION_REPORT_20261206.json` — 검증 범위 보고서
- `R15_APPLY_RECEIPT.json` — 확인된 해시 및 적용 파일 영수증

기존 백업·패치 파일·보고서·영수증과 이름이 겹치면 덮어쓰지 않고 중단합니다. 해시 불일치, 스크립트 삽입 기준 불일치 또는 SW 컬렉션 구조 불일치 시에도 중단합니다.

## 테스트

패치 패키지 폴더에서:

```bash
node --check APPLY_R15_PATCH.js
node --check assets/r15-image-recovery.js
node --test tests/r15-image-recovery.test.cjs
```

이번 패키지에서 16개 테스트가 통과했습니다. 포함 범위는 R15 이미지·데이터 역할 보존, 13개 해시 프로필, SHELL/COHORT 각각의 삽입, 복제 fixture에 대한 설치 smoke test, 한 바이트 변경 시 사전 중단입니다.

실제 `dev`에 적용한 다음에는 Task 환경의 기존 R14 전체 회귀 테스트도 실행해야 합니다. 예:

```bash
node --test /working_dir/c_0fc9cd35bfdfe58b/dev/tests/r14-comprehensive-improvements.test.cjs
```

해당 테스트 파일이 존재하지 않으면 임의로 대체하거나 통과로 보고하지 말고, 실제 파일 목록과 기존 R14 테스트 명령을 확인해 결과를 보고합니다.

## 아직 수행하지 않은 항목

이 ChatGPT 실행 환경에는 사용자의 `/working_dir/.../dev` 폴더가 마운트되어 있지 않아 실제 작업본에 패치를 적용하지 않았습니다. 따라서 실제 dev 폴더에 대한 전체 R14 회귀검사도 아직 실행되지 않았습니다. 여기서 수행한 설치 smoke test는 분리된 임시 fixture 복제본에서만 진행했습니다.

Windows Edge·iPhone Safari 실기기 테스트, GitHub 커밋, Pages 게시 및 배포도 수행하지 않았습니다. Task에서 패키지를 적용하고 실제 R14 회귀검사까지 통과해야 다음 단계로 넘어갈 수 있습니다.

부산관광아카이브 사진은 출처 페이지의 공공누리 제1유형 조건에 따라 출처 표시가 필요합니다. 나머지 외부 이미지의 재사용 권리는 별도 확인 대상으로 남깁니다.
