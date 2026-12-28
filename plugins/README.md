# Relay Design Kit

## 0.11.0 공통 조회와 업데이트

모든 적용 및 비교 요청은 연결 확인 후 번들 후보를 조회한다. Git SHA를 고정해 필요한 컴포넌트와 테마를 조회하고 Figma 구조, 소스, 매핑 결과를 분리한다. DataTable과 Icon은 조회 대상이다. 자동 생성은 기존 6개 폼 컨트롤에 한정한다. 지시서 화면 비교는 쓰기를 수행하지 않는다.

Claude는 고정 폴더에 일반 Claude ZIP을 풀고 start.ps1로 다시 시작한다. 공개 배포 없이 Codex를 반복 갱신하려면 별도 relay-codex-local ZIP을 고정 폴더에 풀고 해당 폴더에서 처음 한 번만 아래 첫 명령을 실행한다. 버전 교체 후에는 두 번째 명령만 다시 실행하고 새 세션에서 버전을 확인한다. 개인 ZIP 등록과 로컬 등록은 서로 다른 출처이므로 기존 개인 버전은 중복 실행되지 않게 비활성화한다. 일반 ZIP 업로드에는 local ZIP을 쓰지 않는다.

```powershell
codex plugin marketplace add .
codex plugin add dvisign-relay-design@relay-local
```

## 폼 생성

Claude용 플러그인은 Node 22, gh CLI 및 Claude Code를 사용한다. gh auth login 후 /mcp로 Figma를 연결한다. Relay는 GitHub의 커밋을 고정하고 relay_prepare_screen으로 실행 명세를 만든다. Claude의 Figma MCP가 이를 실행하고 검증한다. 명세 반환 자체는 생성 성공이 아니다. Relay의 직접 HTTP 연결은 Figma가 승인한 Relay용 OAuth가 별도로 발급된 환경 전용이다. 다른 앱의 토큰과 Code Connect용 PAT는 사용할 수 없다.

Relay UI main 전용이며 Button, Input, Select, Textarea, Checkbox, Radio를 세로로 배치한다. 시각 속성 일부만 지원한다. Git 색상 값은 프레임에 직접 적용한다. 변수 바인딩, 동적 코드 예시 전체와의 동등성, 텍스트 잘림은 자동 검증 범위 밖이다. 새 파일 생성이나 프레임 추가가 중단되면 중복 생성을 피하기 위해 먼저 파일을 확인한다.

## Codex 0.11.0
1. Windows에서 Node.js 22와 codex.exe를 사용할 수 있는지 확인한다. plugins/out/relay-codex-0.11.0.zip을 그대로 추가하고 연결한다.
2. Relay Design Kit · 연결 상태를 열면 현재 Figma와 GitHub 로그인으로 Relay UI 원본과 dvisign/design-system-poc main의 패키지 읽기 권한을 자동 확인한다. 읽기에 성공하면 계정 및 원본 식별자를 ~/.relay-ui/relay-codex.json에 저장한다. 기존 Claude 설정은 사용하지 않는다.
3. 연결이 실패한 서비스만 Codex에서 로그인한 뒤 다시 확인한다. 시안 생성 시 쓰기 권한을 별도로 확인한다. 시안 대상 프로젝트 ID는 요청마다 프롬프트로 전달한다.
4. Code Connect는 자동으로 게시 상태를 대조한다. 6개 매핑의 컴포넌트 이름, 소스 경로, 라벨, 템플릿 존재를 대조하며 버전 일치까지 증명하지 않는다. 매핑 누락은 연결을 막지 않는다. 게시와 FIGMA_ACCESS_TOKEN 관리는 GitHub Actions 담당이다. 사용자 설정 화면에서는 토큰을 받지 않는다.

## Claude Code
Node.js 22와 Claude Code가 있는 환경에서 다음 명령으로 세션을 연다.

```powershell
claude --plugin-dir "C:\work\design-system-poc\plugins\out\claude"
```

/mcp에서 plugin:relay-ui:figma를 인증하고 /relay-ui:setup을 실행한다. GitHub는 GitHub CLI의 브라우저 로그인으로 인증한다. Claude Code의 원격 GitHub 동적 클라이언트 등록이 실패해 해당 서버는 내장하지 않는다.

### Claude 연결과 사용
1. “Relay UI 예시로 초기 설정해 줘. 개인 Figma와 GitHub를 사용해.” 예시는 dvisign/design-system-poc의 main과 개인 Relay UI 원본을 사용한다. 다른 디자인시스템은 원본 디자인 링크 및 GitHub 저장소, 브랜치를 지정한다.
2. 두 계정과 팀, 라이브러리, 브랜치 정보를 확인한다. 사용자 홈 .relay-ui/connections.json 파일을 사용한다. 계정이나 연결 이름을 바꿀 때는 setup을 다시 실행한다. 앱에서 홈 쓰기를 거부하면 현재 세션에서만 사용한다. 인증 토큰을 설정 파일에 넣지 않는다.
3. “프로젝트 125782931에 새 파일을 만들고 이 이미지로 시안을 그려줘.” 기존 파일 작업은 대상 디자인 링크를 준다. 프로젝트는 저장하지 않는다.
4. 현재 연결 상태는 “Relay UI 연결 확인”으로 확인한다. 플러그인 삭제 후에도 설정이 남을 수 있다. 연결 철회는 각 서비스에서 관리한다.

## 개발
루트에서 npm run plugins:check를 실행한다. TypeScript와 ZIP을 지원하는 tar가 필요하다. plugins/out의 버전별 ZIP만 전달한다. 설정 테스트는 격리된 임시 홈을 사용한다. 스냅샷은 Relay UI 0.2.0의 오프라인 참고용이다. 실제 소스는 작업 시 호스트가 선택한 GitHub 연결 또는 gh로 확인한다. 연결과 브랜치 검증, 대상 해석은 로컬 MCP가 담당한다.
