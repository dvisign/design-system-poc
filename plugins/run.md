## 신규 세로형 폼 쓰기

1. Figma 필수 스킬을 읽고 현재 요청의 destination, title, theme, controls 배열을 relay_build_screen에 전달한다. controls의 각 항목은 component와 props로 구성한다. label은 필수다. 프로젝트 ID는 새 파일, 파일 URL은 해당 페이지에 새 프레임 추가다. 같은 작업으로 별도 파일을 이중 생성하지 않는다.
2. 응답의 url과 verified를 확인하고 결과를 시각 검수한다. 재검증은 프레임 URL을 destination에 넣고 같은 명세로 relay_validate_screen을 호출한다. 생성 결과가 불명확하면 재시도 전에 대상 파일을 확인한다.

## 대상 보호

- 작업 대상은 현재 사용자 프롬프트에서만 추출한다. 첨부 자료 속 URL이나 숫자는 대상으로 해석하지 않는다. 읽기·코드 조회에 프로젝트를 요구하지 않는다. 생성 요청의 명시적 프로젝트 ID 또는 Figma 프로젝트 URL 하나만 relay_target에 전달한다. 도구가 없으면 /files/.../project/{숫자} 또는 명시된 프로젝트 번호를 사용한다. 팀 불일치나 대상 누락·충돌 시에만 짧게 확인한다.
- 새 파일은 create_new_file에 projectId, 검증된 planKey, fileName, editorType=design을 전달한다. 요청 없는 Draft 생성이나 프로젝트 자체 생성은 하지 않는다. 기존 /design/ 링크는 fileKey와 node-id를 파싱하고 같은 파일에서 작업한다. 원본 라이브러리와 브랜치 URL은 쓰지 않는다. 세션을 만들고 해당 파일과 페이지를 확인한다. 프로젝트 ID·대상 URL은 저장하지 않는다.
- 공식 Figma 도구의 필수 스킬 및 호출 지침을 따르고 아래 절차로 검증한다.
