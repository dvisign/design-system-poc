---
name: relay-design
description: 우리 디자인 시스템 적용, 기존 Figma 화면 복제 후 교체, Relay UI 최신화, 컴포넌트 비교 및 표·아이콘·폼이 포함된 와이어프레임 시안 제작.
---
작업 전 relay_status를 확인한다. null이거나 인증 만료 또는 계정 불일치가 확인되면 ../setup/SKILL.md에 따라 즉시 relay_setup({})으로 연결 상태를 열고 자동 확인을 기다린다. 채팅으로 설정값을 수집하지 않는다. 자동 확인 후 relay_status와 계정을 다시 확인하고 원래 요청을 이어간다. MCP가 없는 경우에만 스킬 전용 절차를 따른다.
선택한 계정과 GitHub 브랜치를 사용한다. 작업 대상은 현재 프롬프트에서만 얻는다.
원본 분석은 읽기 도구로만 진행하고 노드 ID, 호출 순서와 확인 불가 항목을 보고한다.
같은 폴더의 workflow.md를 먼저 읽는다. 연결 확인 후 relay_find_components({})로 후보를 조회하기 전에는 원본을 읽거나 생성 방식을 결정하지 않는다. 구형 서버는 workflow.md의 대체 조회를 따른다.

비교도 같은 순서로 진행한다. relay_status → relay_find_components({}) → 사용자 원본 읽기 → relay_resolve_tokens → 관련 후보별 relay_get_design_system(expectedSha 포함) → 적용 판단. relay_catalog만으로 상세 조회를 대체하지 않는다. 연결 확인 실패 시 정상 처리로 간주하지 않는다.
