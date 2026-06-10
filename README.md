# 🔍 Register Helper

임베디드 시스템 **레지스터 약어 200+개**를 빠르게 검색할 수 있는 정적 웹페이지입니다.

> 작성 기준: ARM Cortex-A/M · Raspberry Pi (BCM) · STM32 · Linux Kernel

## 주요 기능

- ⚡ **즉시 검색** — 약어(`TTBR`), 영문 풀네임(`stack`), 한글 설명(`인터럽트`) 무엇으로든 타이핑 즉시 필터링
- 🏷️ **14개 카테고리 필터** — 일반 레지스터, ARM, 페리페럴, 통신(UART/SPI/I2C), 인터럽트(NVIC/GIC), MMU, 캐시, DMA, BCM, 커널 등
- 🎬 **CPU 동작 애니메이션** — PC → MAR → 메모리 → MDR → IR → 디코드 → 실행(ACC)으로 이어지는 명령어 사이클을 SVG 애니메이션으로 시각화. 다이어그램의 레지스터 박스를 클릭하면 바로 검색됩니다.
- ⌨️ **키보드 단축키** — `/` 키로 검색창 포커스, `Esc`로 검색어 지우기
- 🎯 **검색 랭킹** — 약어 정확 일치 > 약어 시작 > 약어 포함 > 풀네임 > 설명 순으로 정렬, 매칭 부분 하이라이트

## 실행 방법

빌드 과정 없는 순수 HTML/CSS/JS 정적 페이지입니다.

```bash
# 로컬에서 열기
python3 -m http.server 8000
# → http://localhost:8000
```

또는 `index.html`을 브라우저로 바로 열어도 됩니다.

## 배포

`.github/workflows/deploy-pages.yml` 워크플로우가 push 시 GitHub Pages로 자동 배포합니다.
(저장소 Settings → Pages → Source가 **GitHub Actions**로 설정되어 있어야 합니다.)

## 파일 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 페이지 구조 (검색 UI + CPU 다이어그램 SVG) |
| `style.css`  | 다크 테마 스타일 + 애니메이션 |
| `app.js`     | 검색/필터/하이라이트 로직 + 사이클 애니메이션 |
| `data.js`    | 레지스터 약어 데이터 (14개 카테고리, 200+ 항목) |
