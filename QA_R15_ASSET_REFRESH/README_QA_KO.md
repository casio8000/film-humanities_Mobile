# v14.33 QA 재실행 안내

이 디렉터리는 A v14.33 수정 후보의 테스트 근거 및 재현용 스크립트 보관용입니다.

## 테스트 실행

각 패치 폴더에서 다음 명령을 실행합니다.

```bash
# R15 이미지 복구 호환성 (16 tests)
cd QA_R15_ASSET_REFRESH/recovery-compat
node --test tests/r15-image-recovery.test.cjs

# R15 P1 상세 화면 전용 썸네일 (4 tests)
cd ../p1-detail-only
node --test tests/r15-p1-detail-only.test.cjs

# Editorial / 촬영사례 자산 갱신 (12 tests)
cd ..
node --test tests/asset-refresh.test.cjs
```

각 테스트는 별도의 fixture/임시 디렉터리에서 구조·설치 가드를 확인합니다. 사용자 개인 저장소를 열거나 수정하지 않습니다. 실제 브라우저 표시 검증을 대체하지 않습니다.
