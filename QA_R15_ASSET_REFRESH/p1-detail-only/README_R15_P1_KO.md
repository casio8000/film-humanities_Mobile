# FRAME ATLAS R15 P1 — 상세 화면 전용 영상 썸네일

## 목적

R15에서 공식 MV 썸네일이 `#caseResults`의 3열 `.case-summary` 카드 높이까지 늘리던 문제를 해결합니다.

- 영상 썸네일은 `.case-detail-view[data-case-id]`에서만 생성합니다.
- 상세 화면 `.copy` 내부의 `.case-credit` 바로 다음에 표시합니다.
- 3열 `.case-summary` 카드는 선택하거나 수정하지 않습니다.
- NCT 127 / aespa의 기존 `VIDEO_THUMBNAIL` 역할 및 실제 촬영사진·장소 참고사진 구분은 유지합니다.

## 대상

- 이전 빌드: `v14.31-20261206-r15-image-recovery`
- 이전 캐시 키: `fa3-v14-31-20261206-r15-image-recovery`
- 새 후보 빌드: `v14.32-20261206-r15-p1-detail-only-video-thumbnails`
- 대상: 기존 R15가 적용된 `dev_R15_VERIFY_20261206` 복제본만

## 실행

ZIP을 풀고 Task 환경에서 다음 명령을 실행합니다.

```bash
node APPLY_R15_P1_FIX.js /working_dir/c_0fc9cd35bfdfe58b/dev_R15_VERIFY_20261206
```

설치기는 현재 R15 런타임 파일 SHA-256, `DEPLOYMENT_BUILD.json` 빌드·캐시 키, Service Worker의 SHELL·COHORT 등록을 확인합니다. 하나라도 다르면 파일을 수정하기 전에 중단합니다.

적용 성공 시 `R15_P1_BACKUP_20261206/`, `R15_P1_APPLY_RECEIPT.json`, `R15_P1_VALIDATION_REPORT_20261206.json`이 만들어집니다. 기존 R15 백업은 건드리지 않습니다.

## 검증

```bash
node --check APPLY_R15_P1_FIX.js
node --check assets/r15-image-recovery.js
node --check tests/r15-p1-detail-only.test.cjs
node --test tests/r15-p1-detail-only.test.cjs
```

이 패키지의 로컬 테스트는 임시 DOM 및 복제 fixture 기반입니다. 사용자의 실제 `dev_R15_VERIFY_20261206` 폴더, Windows Edge, iPhone Safari, 외부 CDN 자연 크기 로딩은 이 실행 환경에서 직접 검사한 것이 아닙니다.

GitHub 커밋·게시·배포는 수행하지 않습니다.
