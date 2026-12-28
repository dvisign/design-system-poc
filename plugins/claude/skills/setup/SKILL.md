---
name: setup
description: 디자인시스템 초기 설정, Figma 계정과 원본 라이브러리 연결, GitHub 저장소와 브랜치 연결 및 재설정
---
Claude Code /mcp에서 plugin:relay-ui:figma를 인증한다. 토큰을 요청하거나 다른 앱의 설정을 복사하지 않는다.
Relay UI 기본 원본은 rrICI0vvl7U9BK1t04R9yY, 팀은 team::1304184307214263653이다.
1. figma whoami로 팀과 사용자 ID를 확인한다. create_session 후 get_metadata로 원본 접근을 확인한다. 계정 불일치 시 중단한다.
2. relay_git_probe로 repository=dvisign/design-system-poc, branch=main을 확인한다. GitHub CLI에 로그인이 필요하면 gh auth login --hostname github.com --web을 안내한다.
3. relay_configure에 figmaConnection=claude-figma, figmaUserId=확인한 ID 문자열, planKey와 libraryKey, githubConnection=gh, githubLogin=확인한 로그인명, repository와 branch를 전달한다. 대상 프로젝트를 저장하지 않는다.
4. relay_status로 확인한다. 관리자가 Relay 전용 OAuth를 별도 구성한 환경에서만 figmaConnection=figma를 사용한다.
