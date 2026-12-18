# film-humanities_Mobile 공개 사이트 복구 패치

## 확인된 원인

2026-12-06 `d5b452cf432bb06bb44f556b946bda4fd4c2ed0b` 커밋에서 기존 `index.html`이 영화/드라마 DB 진입 페이지(약 1.2KB)에서 FRAME ATLAS 3.0 페이지(약 1.5MB)로 변경되었습니다. 같은 커밋에서 FRAME ATLAS 전용 `sw.js`, `manifest.webmanifest`와 여러 FRAME ATLAS 파일이 추가되었습니다.

2026-12-16의 두 최신 커밋은 `images/movie_4/3522.jpg`와 `movie_list_complete.xlsx`만 변경했으며, 현재 잘못된 첫 화면의 직접 원인은 아닙니다.

## 패치 파일

저장소 루트에 있는 아래 두 파일만 교체합니다.

- `index.html`: 기존 main 진입 동작(영화/드라마 DB `movie_db_final.html`로 이동)을 복구합니다. 이동 전에 이 저장소 경로에 등록된 잘못된 서비스워커만 해제하고, FRAME ATLAS v14.33의 정확한 캐시 하나만 삭제합니다.
- `sw.js`: FRAME ATLAS v14.33 서비스워커를 업데이트하여 요청 가로채기 없이 기존 등록을 해제하고 정확히 일치하는 구 캐시만 제거하는 일회성 정리 코드입니다.

## 보존 원칙

- 기존 `movie_db_final.html`, `film_humanities_mobile_all.html`, `manifest.json`, 영화 목록, 이미지, 엑셀 파일은 변경하지 않습니다.
- `localStorage`, `IndexedDB`, 다른 GitHub Pages 경로의 서비스워커 및 캐시는 건드리지 않습니다.
- FRAME ATLAS로 잘못 올라간 나머지 파일은 이번 최소 복구에서 삭제하지 않습니다.

## 적용

1. GitHub 저장소 `casio8000/film-humanities_Mobile`의 `main`을 기준으로 새 복구 브랜치를 만듭니다.
2. 이 ZIP에서 `index.html`, `sw.js` 두 파일을 꺼내 저장소 루트의 동일한 경로에 각각 업로드/교체합니다.
3. 커밋 후 PR을 만들고 두 파일 외에 다른 파일이 변경되지 않았는지 확인합니다.
4. `main`에 병합한 뒤 Pages 배포 성공을 확인합니다.
5. 사이트를 강력 새로고침합니다. 첫 진입에서 기존 FRAME ATLAS 서비스워커를 해제하고 `movie_db_final.html`로 이동합니다.

참고: 이 패치는 GitHub에 직접 업로드하거나 게시하지 않았습니다. 사용자 데이터와 저장소의 나머지 파일을 보존하는 최소 교체 파일입니다.
