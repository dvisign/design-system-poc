---
name: setup
description: Relay UI의 Figma MCP와 GitHub 접근 권한 및 Code Connect 게시 상태 확인
---
relay_setup({})으로 연결 상태를 연다. 고정 원본과 main 브랜치를 사용한다. 토큰, 저장소, 팀, 프로젝트 입력을 요청하지 않는다.
relay_status로 확인된 연결을 읽는다. Figma와 GitHub 접근에 성공하면 작업할 수 있다. Code Connect 누락은 보고하되 매핑 게시와 토큰 등록은 CI 관리자에게 맡긴다.
