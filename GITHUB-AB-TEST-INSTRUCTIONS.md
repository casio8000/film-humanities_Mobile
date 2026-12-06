# FRAME ATLAS Stage24 A/B 시험 배포 안내

이 폴더는 기존 공개 후보 ZIP에서 만든 진단용 A/B 사본입니다. 기존 개발본·기준본·개인 브라우저 저장소는 포함하지 않습니다.

## 저장소

- A_STAGE24_ON: `frame-atlas-stage24-a` — Stage24 스크립트 실행
- B_STAGE24_OFF: `frame-atlas-stage24-b` — Stage24 스크립트 파일은 보존하되 `index.html`의 실행 연결만 제외

각 ZIP의 **압축을 푼 내용 전체**를 해당 GitHub 저장소의 `main` 브랜치 최상위에 올립니다. ZIP 파일 자체를 저장소에 올리는 것이 아닙니다.

## GitHub Pages

각 저장소에서 Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/(root)` → Save를 선택합니다.

배포 주소는 아래 형태입니다.

- A: `https://<GITHUB_USERNAME>.github.io/frame-atlas-stage24-a/`
- B: `https://<GITHUB_USERNAME>.github.io/frame-atlas-stage24-b/`

## Edge 비교 시 주의

1. A와 B는 동일한 Edge 버전·동일한 네트워크에서 비교합니다.
2. 두 URL은 같은 `GITHUB_USERNAME.github.io` 출처(origin)를 공유합니다. 앱의 `localStorage`도 경로별로 분리되지 않으므로, A와 B는 반드시 **서로 다른 Edge 프로필**에서 여세요. 기존에 사용하던 Edge 프로필의 개인 프로젝트·메모·즐겨찾기를 가져오거나 백업을 복원하지 마세요.
3. 두 사본의 Service Worker 캐시 이름은 등록 경로별로 분리되도록 공통 조정했습니다. A와 B가 서로의 캐시를 삭제하지 않게 하기 위한 동일한 시험환경 조정입니다.
4. Kakao JavaScript 브라우저 키는 공개용 키로 유지되어 있습니다. 현재 후보 문서상 허용 origin은 `http://127.0.0.1:63325`입니다. GitHub Pages에서 Kakao 지도를 확인하려면 Kakao Developers의 Web 플랫폼 허용 도메인에 실제 A/B HTTPS 주소를 소유자가 추가해야 합니다. 키를 교체하거나 REST/관리자 비밀키를 입력하지 마세요.
5. 지도 SDK 인증이 안 되어도 다른 앱 기능은 비교할 수 있습니다. 지도는 Leaflet fallback 상태일 수 있으므로 지도 정상 여부와 앱 멈춤 여부를 별도 기록하세요.

## 비교 범위

두 사본의 앱 파일 차이는 Stage24 script 태그 포함 여부뿐입니다. `PUBLIC-MANIFEST.json`은 각 사본의 실제 SHA-256을 반영하므로 두 파일의 해시 목록은 서로 다릅니다. 이 시험은 Stage24가 정지 원인인지 확인하는 진단용이며, 결과만으로 운영 배포 적합성을 뜻하지 않습니다.

## 공개 전 검토

- 이 공개 검토용 사본에서는 직접 개인 휴대전화 번호와 개인 이메일 계정을 비공개 처리했습니다. 기관·기업의 대표 문의 이메일과 공개 대표 유선번호는 유지했으며, 최신 여부는 원 출처에서 확인해야 합니다.
- GitHub Pages 웹사이트는 저장소를 Private으로 설정하더라도 일반적으로 공개 웹사이트가 됩니다. 공개 URL에 접속할 수 있는 사용자는 앱 코드와 포함된 장소 데이터를 볼 수 있으므로, 사용자 개인 데이터나 비밀정보를 추가하지 마세요.
- 프로젝트 전체 오픈소스 라이선스는 결정되지 않은 상태입니다. 공개 저장소에 올려도 재사용 허가가 자동 부여되는 것은 아닙니다.
- 이 패키지에는 개인 프로젝트/메모/즐겨찾기/체크리스트/JSON 백업, Edge 프로필, 테스트 로그, API 비밀키 및 개인키를 포함하지 않았습니다(공개용 Kakao JavaScript 브라우저 키는 별도 도메인 제한 대상).
