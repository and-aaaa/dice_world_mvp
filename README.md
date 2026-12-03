# DICE World — Living Paper World (MVP)

살아 움직이는 작은 종이 섬에 주사위를 떨어뜨리면, 주민들이 즉시 반응하고 사건이 이어지는 실시간 인터랙티브 아트 MVP.

## 실행
```
cd app
npm install
npm run dev   # http://127.0.0.1:5173/  (?seed=12 로 재현 가능)
```
버튼 / 화면 클릭 / Space = 주사위 굴리기.

## 구성
- `app/` — Three.js MVP (섬, 주민 4명, 주사위, 즉각 반응, 오프라인 사건 라이브러리 `src/events.js`)
- `PRD.md`, `SPEC.md`, `task.md`, `CLAUDE.md` — 기획·명세·진행·작업 규칙
- `.claude/agents/director.md` — 사건/콘티 창작 연출 에이전트
- `episodes/` — 스토리 예시와 이전 콘티 기록
