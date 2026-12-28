## 지원되는 신규 세로형 폼 쓰기

relay_status의 figmaConnection이 claude-figma이면 아래 절차를 따른다. 필수 Figma 스킬을 먼저 읽는다. 기존 원본, 타인의 프레임, 권한, 게시 설정은 변경하지 않는다.

1. Claude의 plugin:relay-ui:figma whoami로 설정된 사용자와 팀을 대조한다. Figma MCP 세션을 만들고 모든 후속 요청에서 동일한 sessionId를 유지한다. 불일치 시 중단한다.
2. 명시한 작업 대상만 relay_target에 전달한다. projectId이면 Figma MCP create_new_file로 해당 프로젝트에 한 번만 design 파일을 만들고 그 URL을 사용한다. 기존 파일이면 입력 URL 그대로 사용한다.
3. 공통 조회 SHA를 expectedSha로 전달한다. 세로형 폼이면 relay_prepare_screen에 destination, title, theme, controls 배열을 전달한다. 각 항목은 component와 props(label 필수)다. Button, Input, Select, Textarea, Checkbox, Radio를 지원한다. 다른 화면은 Claude의 Figma MCP로 직접 조립하고 경로를 밝힌다.
4. 응답은 실행 전 명세다. libraryKey에서 mappings 각각의 get_code_connect_map(React) 결과로 이름, 소스, 템플릿 유무를 확인하고 원본 세트 키를 읽어 setKey와 대조한다. 불일치 시 중단한다. request.fileKey가 대상과 일치하는지 확인하고 Figma MCP use_figma에 request를 그대로 전달한다. 세션 ID 및 실제로 읽은 스킬 이름을 추가한다.
5. 생성 결과의 nodeId를 넣은 프레임 URL과 동일한 폼, verify=true로 relay_prepare_screen을 호출한다. SHA가 다르면 변경을 보고한다. 반환된 읽기 요청을 use_figma로 실행한 뒤 verified와 mismatches, get_screenshot을 확인한다. 결과가 불확실하면 재생성하지 않는다.
6. Relay 자체 승인 OAuth가 제공되어 figmaConnection=figma인 환경에서만 relay_build_screen 및 relay_validate_screen을 쓴다. 권한 오류는 다른 연결로 우회하지 않는다.

