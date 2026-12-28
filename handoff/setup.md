# Relay UI 연결 준비 기록

이 문서는 검증자용이다. 생성 세션에는 prompt.md와 projects.html만 전달한다.

## 연결 상태

Figma MCP가 개인 파일에 접근하지 못해 Code Connect 게시와 매핑 조회를 수행하지 못했다. 아래는 연결 후보이며 실제 연결 증거가 아니다.
[공식 Code Connect UI 절차](https://developers.figma.com/docs/code-connect/code-connect-ui-setup/)에 따라 Professional 이상 팀의 게시된 라이브러리와 Dev 또는 Full 좌석이 필요하다. MCP는 해당 파일을 읽을 수 있는 계정으로 연결한다.

## 연결할 대상

GitHub Packages의 @dvisign/relay-ui@0.1.0은 [게시 실행](https://github.com/dvisign/design-system-poc/actions/runs/49448293893)의 60c247b0349d00ffd35c1843bd0713c9a29df144 소스에서 빌드했다. 이 실행의 마지막 비공개 검사는 실패했다. 이후 [공개 검증](https://github.com/dvisign/design-system-poc/actions/runs/49450012505)에서 설치 및 렌더를 확인했다.

| Figma | React 심벌과 저장소 경로 | 검증할 차이 |
| --- | --- | --- |
| [Button](https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=2-31) | [Button](https://github.com/dvisign/design-system-poc/blob/60c247b0349d00ffd35c1843bd0713c9a29df144/src/Button/index.tsx) | label은 직접 대응한다. Example은 여러 상태의 조합이며 독립적인 아이콘·크기·disabled 설정을 모두 표현하지 못한다. |
| [DataTable](https://www.figma.com/design/rrICI0vvl7U9BK1t04R9yY/Relay-UI?node-id=1-12) | [DataTable](https://github.com/dvisign/design-system-poc/blob/60c247b0349d00ffd35c1843bd0713c9a29df144/src/DataTable/index.tsx) | 샘플 행은 정적 레이어다. rows와 columns, 선택과 페이지 이동이 자동 변환되지 않는다. |

파일을 게시한 뒤 Code Connect UI에서 React와 dvisign/design-system-poc 저장소를 선택하고 위 두 심벌을 연결한다. 복제된 라이브러리라면 새 노드 ID를 다시 확인한다. 새 세션에서 MCP로 두 매핑을 다시 읽고 실제 소스 경로를 대조해야 한다.

## 판정 기준

- 두 버튼은 동일한 기본 크기와 스타일이다. Refresh는 SVG가 없고 New project는 앞쪽에만 하나가 있다. 라벨 폭은 다르므로 총 너비 차이로 판정하지 않는다.
- 표에는 데이터 네 행과 열 네 개가 있다. 열에 compare를 전달하지 않고 selection과 pageSize를 생략하면 정렬 버튼, 체크박스, 하단 페이지 영역이 생기지 않는다. 표의 접근성 이름과 행별 고유 id는 코드에서 제공한다.
- 입력은 독립 HTML이고 최종 결과는 Figma 인스턴스를 배치한 프레임이다. 디자인시스템을 직접 참조한 실험과 Code Connect 성공은 별도로 기록한다.
