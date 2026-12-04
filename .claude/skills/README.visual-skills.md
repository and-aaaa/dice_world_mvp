# 재사용 가능한 3D 비주얼 스킬

| 스킬 | 사용할 때 | 독립 데모 |
| --- | --- | --- |
| [3d-visual-design](3d-visual-design/SKILL.md) | 여러 3D 화풍에 적용할 조형, 구도, 카메라, 조명과 접촉 모션을 구현하거나 검수할 때 | Kinetic Study · 금속 트림과 세라믹을 사용한 관절 장치 |
| [paper-world-design](paper-world-design/SKILL.md) | DICE World에 가까운 판지 디오라마와 종이 접힘을 구현할 때 | Paper World · 종이 마을과 펼쳐지는 꽃잎 |

각 스킬의 SKILL.md는 진입점이다. references에는 상세 가이드와 원본·데모 캡처가, assets/demo에는 독립 실행 코드와 잠금 파일이 있다.

## 설치

원하는 스킬 **폴더 전체**를 아래 위치 중 하나에 복사한다.

| 도구 | 사용자 범위 | 프로젝트 범위 | 호출 예 |
| --- | --- | --- | --- |
| Codex | ~/.agents/skills/ | .agents/skills/ | $3d-visual-design, $paper-world-design |
| Claude Code | ~/.claude/skills/ | .claude/skills/ | /3d-visual-design, /paper-world-design |

예를 들어 Codex 프로젝트에서 Paper World의 진입점은 .agents/skills/paper-world-design/SKILL.md다. 폴더째 복사하면 에이전트가 상대 경로로 데모와 참고 자료까지 읽을 수 있다. [Codex 설치 위치](https://developers.openai.com/codex/skills/) · [Claude Code 설치 위치](https://code.claude.com/docs/en/skills)

## 데모 실행

원하는 스킬의 assets/demo 폴더에서 아래 명령을 실행한다. Node.js와 WebGL 2 브라우저가 필요하다.

    npm.cmd ci
    npm.cmd start

macOS/Linux에서는 npm ci와 npm start를 사용한다. 콘솔에 표시된 로컬 주소를 열면 된다. 범용 데모의 기본 포트는 4173, Paper World의 기본 포트는 4174다. 다른 포트는 npm start -- 4181처럼 넘긴다. Three.js 설치 이후에는 네트워크 서비스나 API 키 없이 실행한다.

## 호출 예시

- **범용** · “3D Visual Design 스킬로 이 전시 장면의 구도와 접촉 모션을 구현하고, 넓은 화면과 좁은 화면에서 검수해줘.”
- **Paper World** · “Paper World Design 스킬의 데모를 출발점으로 종이 온실과 작은 관리인, 열리는 온실 지붕을 만들어줘.”
