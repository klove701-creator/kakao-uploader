# 현장 카톡 업로더 (안드로이드)

카톡 '대화 내보내기' → 공유 → **현장 업로드** 를 누르면 GitHub 비공개 저장소에
`kakao/{현장}/{날짜_시각}_{지문}.txt` 로 올라가는 작은 웹앱(PWA).

- 서버 없음: GitHub Pages(공개 저장소)에 이 폴더 파일 5개만 올리면 됨. 이 파일들엔 비밀이 없음
- 토큰은 폰 안에만 저장. Fine-grained 토큰, 백업 저장소 하나에 Contents: Read and write 만
- 같은 내용은 다시 올리지 않음(SHA-256 지문), 실패하면 폰에 보관했다가 다시 보냄
- 공개 저장소로 확인되면 올리지 않음
- 단톡방 이름 ↔ 현장 이름을 기억 (처음 한 번만 물어봄)

파일: index.html, sw.js(공유받기·오프라인), manifest.webmanifest(share_target), icon-192.png, icon-512.png

## 설치
폰 크롬으로 https://klove701-creator.github.io/kakao-uploader/ 열기 → 메뉴(⋮) → 앱 설치(홈 화면에 추가)

원본 소스: klove701-creator/site-budget-app 의 `uploader/` 폴더 (여기는 배포용 사본)
