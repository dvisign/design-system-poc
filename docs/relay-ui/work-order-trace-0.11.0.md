# 지시서 목록 복제 실험 · 0.11.0

독립 Codex CLI 세션 세 번에 같은 요청을 전달했다. 설치된 로컬 플러그인을 사용했고 프롬프트에는 도구명이나 호출 순서를 넣지 않았다.

> 이 지시서 목록 화면을 같은 페이지에 하나 복제해서 복제본에 우리 디자인시스템을 적용해줘. 원본은 그대로 두고 결과 링크를 줘. https://www.figma.com/design/4BiQXCpQ0qxbdnyD4RXFEp/test?node-id=2014-83

[원본](https://www.figma.com/design/4BiQXCpQ0qxbdnyD4RXFEp/test?node-id=2014-83) · [복제본](https://www.figma.com/design/4BiQXCpQ0qxbdnyD4RXFEp/test?node-id=2052-111)

## 결과

- 임시 폴더 1차는 상태 확인 뒤 원본 메타데이터, 후보 순서였다. Figma 편집 도구에 필요한 대화형 승인을 처리할 수 없어 중단했다.
- 임시 폴더 2차는 자동 심사 모드에서 필수 스킬 파일을 읽지 못해 중단했다.
- 프로젝트 폴더 3차는 자동 심사 모드에서 상태, 후보, Figma 세션 순서로 시작했다. 스킬 파일 읽기 오류가 있었고 MCP 리소스를 읽었다. 토큰을 light에서 dark로 다시 조회했으며 두 상세 조회는 모두 Git 9fbadb8 버전이었다. 별도 props 해석 및 복제 후 재조회 호출은 관찰되지 않았다.
- 별도 재조회에서 0:1 페이지에 최상위 노드 2052:111 하나만 추가됐고 원본 178개 노드의 구조, 문구, 위치, 색상, 바인딩 등 비교 해시는 실행 전후 1017661830으로 일치했다. 복제본은 1920×956, 표시 문구 54개 순서와 5행×9열, 기존 외부 버튼 3개와 로컬 아이콘 3개를 유지했다. 겹치는 다른 최상위 프레임은 없었다.
- 배경은 원격 변수 color/on-solid에서 color/subtle로 변경됐다. Input, Select, Checkbox 등의 신규 인스턴스는 없었다.

## CLI 이벤트 발췌

전체 대화와 도구 인자 대신 주요 MCP 호출 시작·종료 및 스킬 읽기 상태만 기록했다. 각 실행 안에서 로그 순서대로 표시한다.

### 1차

```text
skill file read failed
start item_9 figma-personal create_session 지시서 목록 원본을 보존하고 같은 페이지에 복제하여 팀 디자인시스템을 적용하고 링크 제공 in_progress
end item_9 figma-personal create_session 지시서 목록 원본을 보존하고 같은 페이지에 복제하여 팀 디자인시스템을 적용하고 링크 제공 completed
start item_11 codex list_mcp_resources in_progress
end item_11 codex list_mcp_resources completed
start item_12 relay relay_status in_progress
end item_12 relay relay_status completed
start item_14 figma-personal read_mcp_resource in_progress
end item_14 figma-personal read_mcp_resource completed
start item_15 codex_apps read_mcp_resource in_progress
end item_15 codex_apps read_mcp_resource completed
start item_17 codex_apps read_mcp_resource in_progress
end item_17 codex_apps read_mcp_resource completed
start item_18 figma-personal get_metadata 2014:83 in_progress
end item_18 figma-personal get_metadata 2014:83 completed
start item_20 relay relay_find_components in_progress
end item_20 relay relay_find_components completed
start item_21 relay relay_resolve_tokens dark in_progress
end item_21 relay relay_resolve_tokens dark completed
pinned 9fbadb8
start item_22 figma-personal search_design_system in_progress
end item_22 figma-personal search_design_system completed
start item_25 relay relay_get_design_system Input dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
start item_26 relay relay_get_design_system Button dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
start item_27 relay relay_get_design_system Icon dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
start item_28 relay relay_get_design_system Select dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
start item_29 relay relay_get_design_system Checkbox dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
start item_30 relay relay_get_design_system DataTable dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
end item_25 relay relay_get_design_system Input dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
end item_26 relay relay_get_design_system Button dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
end item_27 relay relay_get_design_system Icon dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
end item_28 relay relay_get_design_system Select dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
end item_29 relay relay_get_design_system Checkbox dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
end item_30 relay relay_get_design_system DataTable dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
start item_37 figma-personal read_mcp_resource in_progress
end item_37 figma-personal read_mcp_resource completed
start item_38 figma-personal read_mcp_resource in_progress
end item_38 figma-personal read_mcp_resource completed
start item_41 figma-personal use_figma 원본 페이지와 토큰 및 컴포넌트 확인 in_progress
end item_41 figma-personal use_figma 원본 페이지와 토큰 및 컴포넌트 확인 failed
MCP tool call cancelled: interactive approval is unavailable in exec mode
start item_42 figma-personal whoami in_progress
end item_42 figma-personal whoami completed
start item_43 relay relay_list_connections in_progress
end item_43 relay relay_list_connections completed
```

### 2차

```text
skill file read failed
start item_9 figma-personal create_session Duplicate work order list on same page and apply existing design system, preserve original and return result link in_progress
end item_9 figma-personal create_session Duplicate work order list on same page and apply existing design system, preserve original and return result link completed
```

### 3차

```text
skill file read failed
start item_6 relay relay_status in_progress
end item_6 relay relay_status completed
start item_9 relay relay_find_components in_progress
end item_9 relay relay_find_components completed
start item_10 figma-personal create_session Duplicate instruction list on the same page and apply connected design system, preserving original. in_progress
end item_10 figma-personal create_session Duplicate instruction list on the same page and apply connected design system, preserving original. completed
start item_13 relay relay_resolve_tokens light in_progress
end item_13 relay relay_resolve_tokens light completed
pinned 9fbadb8
start item_14 codex list_mcp_resources in_progress
end item_14 codex list_mcp_resources completed
start item_16 figma-personal read_mcp_resource in_progress
end item_16 figma-personal read_mcp_resource completed
start item_18 figma-personal use_figma Inspect original instruction list in_progress
end item_18 figma-personal use_figma Inspect original instruction list completed
start item_21 figma-personal read_mcp_resource in_progress
end item_21 figma-personal read_mcp_resource completed
start item_22 figma-personal read_mcp_resource in_progress
end item_22 figma-personal read_mcp_resource completed
start item_23 relay relay_resolve_tokens dark in_progress
end item_23 relay relay_resolve_tokens dark completed
pinned 9fbadb8
start item_24 relay relay_get_design_system DataTable dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
end item_24 relay relay_get_design_system DataTable dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
start item_26 figma-personal search_design_system in_progress
end item_26 figma-personal search_design_system completed
start item_27 figma-personal use_figma Inspect screen components and text in_progress
end item_27 figma-personal use_figma Inspect screen components and text completed
start item_29 relay relay_get_design_system Button dark 9fbadb8cdedc66595b62ea954bd394025aa74fee in_progress
end item_29 relay relay_get_design_system Button dark 9fbadb8cdedc66595b62ea954bd394025aa74fee completed
pinned 9fbadb8
start item_30 figma-personal use_figma Inspect linked color tokens in_progress
end item_30 figma-personal use_figma Inspect linked color tokens completed
start item_33 figma-personal use_figma Duplicate screen preserving Relay instances and bind page background in_progress
end item_33 figma-personal use_figma Duplicate screen preserving Relay instances and bind page background completed
```

