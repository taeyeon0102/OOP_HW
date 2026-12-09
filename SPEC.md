# 클래스별 전체 멤버 명세서 (Reference)

`README.md`에서 분리한 4개 클래스 및 Composition Root(`main.js`)의 Private/Public 필드·메서드 상세 목록입니다.

## 1. `PortfolioItem` (`js/PortfolioItem.js`)
> **역할:** 포트폴리오 카드 한 장의 데이터와 도메인 규칙(불변식), 그리고 검색·태그 일치 판단 동작을 캡슐화하는 핵심 도메인 클래스

| 접근성 | 구분 | 이름 | 역할 및 기능 |
| :---: | :---: | :--- | :--- |
| **Public** | Static 필드 | `ALLOWED_CATEGORIES` | 허용되는 카테고리 목록(`["research", "projects"]`)을 클래스 차원의 상수로 정의 |
| **Private** | 필드 | `#category` | 항목이 속한 섹션 카테고리(`"research"` 또는 `"projects"`) 저장 |
| **Private** | 필드 | `#title` | 공백이 제거된 필수 항목 제목 저장 |
| **Private** | 필드 | `#keywords` | 정규화 및 중복 제거가 완료된 키워드 문자열 배열 저장 |
| **Private** | 필드 | `#content` | 미니 마크다운(`**굵게**`, `- 리스트`, 줄바꿈) 원문 텍스트 저장 |
| **Private** | 필드 | `#links` | `{ label, url }` 형태로 검증된 외부/내부 링크 객체 배열 저장 |
| **Private** | 메서드 | `#validateCategory(category)` | 카테고리가 문자열이며 `ALLOWED_CATEGORIES`에 포함되는지 검사하고 위반 시 예외 발생 |
| **Private** | 메서드 | `#validateRequiredText(value, fieldName)` | 필수 텍스트 필드가 비어 있거나 공백뿐인지 검사하고 앞뒤 공백을 제거해 반환 |
| **Private** | 메서드 | `#normalizeKeywords(keywords)` | 키워드 배열의 타입을 검증하고 빈 항목 제거·trim·중복 제거(`Set`)를 수행 |
| **Private** | 메서드 | `#normalizeLinks(links)` | 링크 배열 내 각 객체의 `label`/`url` 필수 여부와 URL 프로토콜(`http://`, `https://`, `/`) 검증 |
| **Private** | 메서드 | `#getPlainContent()` | 검색 시 마크다운 기호(`**`, 줄 시작 `- `)만 제거한 순수 텍스트를 반환 (원본 불변) |
| **Public** | 생성자 | `constructor(rawData)` | 입력 객체의 모든 필드를 검증·정규화해 최초부터 유효한 상태(Valid State)의 인스턴스 생성 |
| **Public** | Getter | `category`, `title`, `content` | 불변 원시 문자열 상태에 대한 읽기 전용 접근 제공 |
| **Public** | Getter | `keywords`, `links` | 내부 참조 유출 방지를 위해 배열과 링크 객체를 방어적 복사(Snapshot)해 반환 |
| **Public** | 메서드 | `hasKeyword(keyword)` | 선택된 태그(`"all"` 또는 특정 키워드)와 대소문자 무시 기준으로 일치하는지 반환 |
| **Public** | 메서드 | `matchesQuery(query)` | 제목, 마크다운 기호를 제거한 본문, 키워드 중 검색어가 포함되는지 대소문자 무시로 판별 |
| **Public** | 메서드 | `matches(keyword, query)` | `hasKeyword()`와 `matchesQuery()`를 결합해 태그와 검색어 조건을 모두 만족하는지 반환 |

---

## 2. `PortfolioCatalog` (`js/PortfolioCatalog.js`)
> **역할:** 여러 `PortfolioItem` 인스턴스를 보관하고, 중복 등록 방지·다중 조건 필터링·전체 키워드 집계를 전담하는 저장소(Repository) 클래스

| 접근성 | 구분 | 이름 | 역할 및 기능 |
| :---: | :---: | :--- | :--- |
| **Private** | 필드 | `#items` | 등록된 `PortfolioItem` 인스턴스들을 보관하는 내부 배열 |
| **Private** | 메서드 | `#isDuplicate(candidate)` | 동일 카테고리 내에 대소문자를 무시한 같은 제목의 항목이 이미 존재하는지 검사 |
| **Public** | 생성자 | `constructor(initialItems = [])` | 초기 배열을 검증하고 모든 항목을 `addItem()`으로 통과시켜 동일한 규칙으로 적재 |
| **Public** | 메서드 | `addItem(item)` | `PortfolioItem` 인스턴스 여부와 중복 여부를 검사(Guard)한 뒤 통과 시에만 `#items`에 추가 |
| **Public** | 메서드 | `filter({ category, keyword, query })` | 카테고리·키워드·검색어 조건을 모두 만족하는 항목만 새 배열로 반환 (원본 보존) |
| **Public** | 메서드 | `getAllItems()` | 내부 `#items` 배열의 얕은 복사본을 반환해 외부의 직접 변형을 차단 |
| **Public** | 메서드 | `getAllKeywords()` | 전체 항목의 키워드를 대소문자 중복 없이(`Map`) 수집하고 알파벳순 정렬해 필터 버튼용 배열 반환 |
| **Public** | Getter | `count` | 현재 카탈로그에 등록된 총 항목 개수 반환 |

---

## 3. `PortfolioRenderer` (`js/PortfolioRenderer.js`)
> **역할:** 데이터 계층과 완전히 분리되어, 미니 마크다운 파싱·카드 DOM 생성·필터 버튼 렌더링·피드백 메시지 출력을 전담하는 표현(Presentation) 클래스

| 접근성 | 구분 | 이름 | 역할 및 기능 |
| :---: | :---: | :--- | :--- |
| **Private** | 필드 | `#containers` | 카테고리별(`research`, `projects`) 카드가 마운트될 DOM 컨테이너 맵 |
| **Private** | 필드 | `#keywordContainer` | 동적 태그 필터 버튼들이 그려질 선택적 DOM 컨테이너 (`HTMLElement \| null`) |
| **Private** | 필드 | `#feedbackContainer` | 작업 성공/오류 안내 문구를 출력할 선택적 DOM 컨테이너 (`HTMLElement \| null`) |
| **Private** | 메서드 | `#appendFormattedText(parent, text)` | 한 줄 내 `**강조**` 패턴을 `<strong>`과 텍스트 노드로 안전하게 분리해 부모 요소에 부착 |
| **Private** | 메서드 | `#renderMarkdown(content)` | 줄바꿈 기준 문단(`<p>`)과 연속된 `- ` 항목 리스트(`<ul><li>`)를 `DocumentFragment`로 변환 |
| **Private** | 메서드 | `#createCardElement(item)` | `PortfolioItem` 하나를 기존 스타일(`.project-card`, `.keyword`, `.card-link`)의 DOM 카드로 조립 |
| **Private** | 메서드 | `#renderSection(container, items, emptyMessage)` | 특정 섹션 컨테이너를 비우고 항목 카드 또는 빈 결과 안내 문구를 일괄 렌더링 |
| **Public** | 생성자 | `constructor({ researchContainer, projectsContainer, ... })` | 필수 섹션 컨테이너의 `HTMLElement` 여부를 검증하고 선택적 UI 컨테이너 참조를 저장 |
| **Public** | 메서드 | `renderSections({ research, projects })` | 필터링된 연구/스터디 목록과 프로젝트 목록을 각각의 DOM 섹션에 출력 |
| **Public** | 메서드 | `renderKeywordFilters(keywords, activeKeyword)` | `"All"`과 전체 키워드 배열로 필터 버튼을 생성하고 현재 활성 태그에 `.active` 클래스 부여 |
| **Public** | 메서드 | `showFeedback(message, isError = false)` | 오류 여부에 따라 클래스(`error` / `success`)를 전환해 피드백 영역에 안내 문구 출력 |
| **Public** | 메서드 | `clearFeedback()` | 피드백 영역의 텍스트와 상태 클래스를 초기 상태로 비움 |

---

## 4. `PortfolioApp` (`js/PortfolioApp.js`)
> **역할:** 브라우저 입력 이벤트와 현재 UI 상태(선택 키워드, 검색어)를 관리하며 `PortfolioCatalog`와 `PortfolioRenderer` 간의 협력을 조율하는 컨트롤러 클래스

| 접근성 | 구분 | 이름 | 역할 및 기능 |
| :---: | :---: | :--- | :--- |
| **Private** | 필드 | `#catalog` | 생성자로 주입받은 `PortfolioCatalog` 인스턴스 참조 |
| **Private** | 필드 | `#renderer` | 생성자로 주입받은 `PortfolioRenderer` 인스턴스 참조 |
| **Private** | 필드 | `#elements` | 이벤트를 바인딩할 입력 DOM 요소(`searchInput`, `keywordContainer`, `form`) 묶음 |
| **Private** | 필드 | `#state` | 현재 선택된 필터 상태(`selectedKeyword`, `searchQuery`)를 보관하는 내부 상태 객체 |
| **Private** | 메서드 | `#bindEvents()` | 검색창 입력(`input`), 태그 버튼 클릭(이벤트 위임), 카드 생성 폼 제출(`submit`) 리스너 등록 |
| **Private** | 메서드 | `#extractItemData(form)` | `FormData`에서 폼 입력값을 읽어 `PortfolioItem` 생성에 맞는 원시 데이터 객체로 가공 |
| **Private** | 메서드 | `#handleFormSubmit(form)` | 항목 생성·카탈로그 등록을 시도하고, 성공 시 UI 갱신·실패 시 예외를 잡아 오류 피드백 출력 |
| **Private** | 메서드 | `#resetFilters()` | 새 카드 등록 직후 전체 결과를 확인할 수 있도록 선택 키워드와 검색창 입력값을 초기화 |
| **Private** | 메서드 | `#renderSections()` | 현재 `#state` 조건으로 카탈로그를 조회해 두 섹션의 카드 목록만 부분 재렌더링 |
| **Private** | 메서드 | `#renderAll()` | 키워드 필터 버튼 목록과 두 섹션의 카드 목록을 모두 최신 카탈로그 기준으로 동기화 |
| **Public** | 생성자 | `constructor({ catalog, renderer, elements })` | 주입된 `catalog`와 `renderer`의 타입(`instanceof`)을 검증한 뒤 내부 필드에 저장 |
| **Public** | 메서드 | `init()` | 이벤트 리스너 연결(`#bindEvents`)과 최초 화면 렌더링(`#renderAll`)을 실행해 앱 가동 |

---

## 5. `main.js` (`js/main.js` — Composition Root)
> **역할:** 애플리케이션의 진입점으로서 비동기 데이터를 로드하고, 객체 생성과 의존성 주입(DI)을 한곳에서 조립

| 구분 | 이름 | 역할 및 기능 |
| :---: | :--- | :--- |
| 내부 비동기 함수 | `loadInitialItems(url)` | `fetch()`로 `initialData.json`을 불러와 배열 형식을 검증하고 `PortfolioItem` 인스턴스 배열로 변환 |
| 내부 비동기 함수 | `bootstrap()` | `DOMContentLoaded` 시점에 `Renderer`·`Catalog`·`App`을 생성·주입해 실행하고 초기화 예외를 포착해 화면에 안내 |