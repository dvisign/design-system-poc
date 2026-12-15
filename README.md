# Relay UI

React와 TypeScript로 만든 디자인 시스템 PoC입니다. 소스와 Storybook을 로컬에서 실행할 수 있습니다.

## 로컬 실행

Node.js 22.13 이상과 npm을 사용합니다.

```sh
npm ci
npm run storybook
```

Storybook은 http://localhost:6006 에서 열립니다. 툴바에서 Light와 Dark를 전환할 수 있습니다.
`npm run dev`는 원본 와이어프레임 데모를, `npm run build`는 ESM과 선언 파일을, `npm run build-storybook`은 정적 문서를 생성합니다.

## 패키지 사용

소비 프로젝트의 .npmrc에 `@dvisign:registry=https://npm.pkg.github.com`을 지정합니다.
패키지 읽기 권한이 있는 계정으로 인증하고 설치합니다. 인증 정보는 저장소에 커밋하지 않습니다.

```sh
npm login --scope=@dvisign --registry=https://npm.pkg.github.com --auth-type=legacy
npm install @dvisign/relay-ui
```

```tsx
import '@dvisign/relay-ui/theme.css'
import { Button } from '@dvisign/relay-ui'

export function Example() {
  return <div data-theme="dark"><Button label="Create" leadingIcon="plus" /></div>
}
```

React와 React DOM 18.2 또는 19를 사용합니다. Inter 폰트는 소비 앱에서 로드합니다.
색상은 tokens 폴더의 두 JSON을 수정한 뒤 `npm run tokens`로 CSS를 재생성합니다.

## 컴포넌트

- Button은 label만 전달하면 primary, md, 활성 상태로 렌더링됩니다. 아이콘은 지정한 쪽에만 SVG를 추가합니다. 구현은 src/Button/index.tsx에서 확인합니다.
- Icon은 plus, arrowRight, check, close를 지원하며 장식용입니다.
- DataTable은 고유한 문자열 id가 있는 행을 받습니다. 각 열의 render와 선택적 compare를 호출합니다. selection을 전달하면 행 선택을, pageSize를 전달하면 페이지 이동을 제공합니다. 선택은 부모가, 정렬과 페이지는 표가 관리합니다. src/DataTable/DataTable.stories.tsx에 사용 예시가 있습니다.

## 배포

[GitHub Packages](https://github.com/dvisign/design-system-poc/pkgs/npm/relay-ui)에 공개 배포합니다.
새 버전을 main에 반영한 뒤 Actions의 **Publish Relay UI**를 main에서 수동 실행합니다.
이미 게시된 버전은 `verify_only`를 선택하면 재게시 없이 빌드, 설치, 렌더와 공개 상태를 검증할 수 있습니다.
