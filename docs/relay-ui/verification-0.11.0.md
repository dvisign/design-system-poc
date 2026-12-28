# Relay Design Kit 0.11.0 검증 기록

## 배포와 업데이트

[Claude](../../plugins/out/relay-claude-0.11.0.zip) · [Codex 개인 ZIP](../../plugins/out/relay-codex-0.11.0.zip) · [Codex 로컬 갱신용](../../plugins/out/relay-codex-local-0.11.0.zip)

두 Codex 패키지 중 하나만 사용한다. 기존 개인 ZIP 설치본은 0.8.0이며 변경하지 않았다. 로컬 갱신용 ZIP은 개인 업로드와 별도 출처다. 전환한다면 기존 연결을 먼저 비활성화해 같은 서버가 중복으로 실행되지 않게 한다. 공개 게시나 저장소 푸시는 하지 않았다.

- 로컬 갱신용 압축을 고정 폴더에 풀고 해당 폴더에서 최초 한 번 `codex plugin marketplace add .`를 실행한다. 이 명령은 로컬 소스를 등록한다. 공개 마켓에 올리지 않는다.
- 최초 설치 및 후속 업데이트 시 `codex plugin add dvisign-relay-design@relay-local`를 실행한다. 다음 버전은 동일한 폴더에 새 내용을 풀고 두 번째 명령만 반복한다.
- 임시 CODEX_HOME에서 0.9.0 설치 → 새 ZIP 덮어쓰기 → add 재실행 → 0.11.0 한 개 활성 상태를 확인했다. 덮어쓰기만 했을 때 CLI 목록은 여전히 0.9.0이었다. 개인 업로드 덮어쓰기와 데스크톱 화면 노출은 별도로 검증하지 않았다.
- Claude는 압축 해제한 폴더의 start.ps1로 실행한다. 같은 경로에 새 버전을 풀고 세션을 다시 시작한다.

## 구현 범위

두 호스트의 공통 조회 절차는 plugins/discovery.md에 있다. 설치 ZIP에는 호스트별 workflow.md 앞에 포함된다. 검색과 상세 조회는 카탈로그 8개를 허용하고 자동 폼 작성과 검증은 Button, Input, Textarea, Select, Checkbox, Radio 6개로 제한한다. 검색의 supported는 폼 지원 여부다. 각 상세 응답에서 Git 소스, 테마 값, Figma 구조, Code Connect를 개별 확인한다. 색상 일치가 변수 바인딩의 증거가 되지는 않는다.

## 실제 지시서 목록 비교

대상은 [지시서 목록](https://www.figma.com/design/4BiQXCpQ0qxbdnyD4RXFEp/test?node-id=2014-83)이다. 원본과 복제본을 수정하지 않았다.

- 1920×956, 표시 텍스트 노드 54개, 헤더 포함 5행×9열을 읽었다.
- 버튼 3개는 외부 인스턴스로 확인됐다. primary, secondary, 비활성 danger 및 각각의 로컬 아이콘을 유지한다. 일반 폼 변환은 이 아이콘을 보존하지 못한다.
- [DataTable 원본](https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=1-12)은 단일 COMPONENT, 6행×4셀이다. 슬롯은 확인되지 않았다. Git 소스와 Figma 연결 경로는 있고 게시 템플릿은 없다. 9열 화면 전체를 이 인스턴스로 대체하지 않는다.
- Input, Checkbox, Select의 다크 테마 조회와 매핑은 검증됐다. 실제 교체 전 검색 아이콘, 레이블 표시, 크기와 상태를 추가 대조해야 한다. Icon은 Git 소스만 확인됐으며 카탈로그에 Figma 참조가 없다.
- 날짜 범위, 구분 탭, 진행률, 배지는 이번 카탈로그에서 전용 후보를 찾지 못했다. 라이브러리 전체에 없다는 뜻은 아니다.
- Git main 9fbadb8cdedc66595b62ea954bd394025aa74fee에서 폼 6개 매핑만 확인했다. DataTable과 Icon은 검증 수에서 제외했다.

## 검사와 한계

npm run plugins:check, Claude 매니페스트 검사, node plugins/check-direct.mjs --github가 통과했다. Claude 격리 테스트에서는 GitHub를 실제로 읽었고 SHA 변경 차단, DataTable과 Icon의 부분 응답, 생성 및 검증용 코드 준비를 확인했다. 별도 HTTP/SSE 검사는 모의 응답을 썼다. Claude 로그인이 만료되고 Figma가 인증 대기 상태여서 Claude의 새 세션 실행과 실제 Figma 호출은 검증하지 못했다.

자연어 대조 요청은 플러그인명 없이 “이 지시서 목록 화면 전체에 우리 디자인 시스템을 적용할 때 어떤 요소를 교체할 수 있는지 비교해줘. 수정은 하지 마.”와 대상 링크를 전달했다. Codex 앱 내장 CLI의 임시 세션에 빌드 폴더의 스킬과 MCP를 지정했다. 데스크톱 개인 ZIP 교체 테스트와는 구별한다.

최종 세션은 relay-design 스킬을 명시적으로 선택했다. relay_status 성공 → Figma 세션 생성 → 토큰과 후보 조회 → 화면 메타데이터·스크린샷 → SHA를 지정한 토큰 및 상세 조회 순서로 완료됐다. DataTable, Button, Checkbox, Select, Icon, Input, Radio에 동일한 expectedSha가 전달됐다. 쓰기 호출은 없었다. 스킬 파일 읽기 오류를 보고했고, 첫 토큰 조회가 후보 조회보다 먼저 완료됐다. relay_resolve_props 호출은 확인되지 않았다. 따라서 엄격한 순서와 모든 단계 준수까지 통과로 판정하지 않는다.

전체 경로를 재현하려면 설치된 버전과 도구 목록을 확인하고 새 세션에서 위 요청을 반복한다. 표가 포함된 비교에서는 새 파일이나 별도 폼이 생기면 안 된다. 후속 복제 실험은 별도로 지정한 쓰기 대상에서만 진행한다.
