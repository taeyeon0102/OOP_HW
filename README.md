# OOP course Assignments
Before(source): taeyeon0102.github.io

## OOP Portfolio Catalog & Dynamic Card Generator

정적 HTML로 하드코딩되어 있던 개인 포트폴리오 페이지를 **순수 JavaScript(ES Modules) 기반의 객체지향 프로그래밍(OOP) 아키텍처**로 리팩토링한 프로젝트입니다.  
데이터 검증, 목록 관리, DOM 렌더링, 이벤트 조율의 책임을 4개의 독립된 클래스로 분리하고, 검색·키워드 필터링·동적 카드 생성기(미니 마크다운 지원) 기능을 구현했습니다.
> * 처음엔 포트폴리오 화면과 카드 생성기를 별도 페이지로 나눌지 고민했지만, 서버 없는 정적 페이지 환경이라 한 화면에 접이식(`<details>`)으로 통합했습니다.
> * 별도의 백엔드 없이 동작하는 정적 애플리케이션이므로 런타임 인메모리(PortfolioCatalog) 상태로 관리되며, 새로고침 시 initialData.json의 초기 데이터로 복원됩니다.

---

## 1. 프로젝트 구조 및 실행 방법

```text
.
├── index.html                 # 정적 레이아웃, 검색/필터/카드 생성기 폼, 동적 마운트 컨테이너
├── mystyle.css                # 포트폴리오 및 컨트롤/폼 스타일시트
├── data/
│   └── initialData.json       # 초기 포트폴리오 항목 데이터 (JSON 배열)
└── js/
    ├── PortfolioItem.js       # [Domain] 단일 포트폴리오 항목 모델, 불변식 검증 및 조건 매칭
    ├── PortfolioCatalog.js    # [Storage] 항목 컬렉션 관리, 중복 차단, 필터링 및 키워드 집계
    ├── PortfolioRenderer.js   # [Presentation] 미니 마크다운 파싱 및 안전한 DOM 렌더링
    ├── PortfolioApp.js        # [Coordination] 사용자 이벤트 조율, 상태 관리, 예외 피드백 연결
    └── main.js                # [Composition Root] JSON 비동기 로드, 객체 조립 및 의존성 주입
```

### 실행 방법
ES Module(`type="module"`)과 `fetch()`를 사용하므로 로컬 HTTP 서버 환경에서 실행해야 합니다.

```bash
# 방법 1: Python 내장 서버
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 접속

# 방법 2: VS Code Live Server 확장으로 index.html 실행
```

---

## 2. 책임 분리 및 객체 협력 시각화

수업에서 다룬 **4가지 핵심 책임(Domain, Storage, Presentation, Coordination)** 분리 원칙에 따라 클래스를 설계하고, 코드로 넘어가기 전 **CRC 카드 → UML 클래스 관계 → 메시지 시퀀스** 순으로 협력을 정의했습니다.

### 2-1. CRC 카드 (Class - Responsibility - Collaborator)

| Class | Stored State (Knowledge) | Responsibilities (책임) | Collaborators (협력 객체) |
| :--- | :--- | :--- | :--- |
| **`PortfolioItem`** | `#category`, `#title`, `#keywords`, `#content`, `#links` | 단일 항목의 유효성(불변식) 강제, 방어적 복사본 제공, 키워드·검색어 일치 여부 자체 판단 | 없음 (독립 도메인 객체) |
| **`PortfolioCatalog`** | `#items` | `PortfolioItem` 컬렉션 보관, 중복 항목 차단, 조건별 필터링, 전체 키워드 중복 제거·정렬 집계 | `PortfolioItem` |
| **`PortfolioRenderer`** | `#containers`, `#keywordContainer`, `#feedbackContainer` | 미니 마크다운을 DOM 요소로 변환, 섹션 카드·필터 버튼·결과 피드백 메시지 출력 | `PortfolioItem` (읽기 전용 파라미터) |
| **`PortfolioApp`** | `#catalog`, `#renderer`, `#elements`, `#state` | 검색·필터·폼 제출 이벤트 수신, 유스케이스 실행 순서 조율, 예외 포착 후 피드백 위임 | `PortfolioCatalog`, `PortfolioRenderer`, `PortfolioItem` |
| **`main.js`** *(Root)* | 없음 | 초기 JSON 로드, 각 클래스 인스턴스 생성 및 생성자 주입(DI)으로 객체 그래프 조립 | 전체 4개 클래스 |

### 2-2. 클래스 다이어그램 및 UML 관계 (Mermaid)

> 표기 참고: JavaScript의 `#private` 필드는 표준 UML 표기인 `-`(private)으로 표시했습니다.

```mermaid
classDiagram
    class PortfolioApp {
        -catalog: PortfolioCatalog
        -renderer: PortfolioRenderer
        -elements: Object
        -state: Object
        +constructor(deps)
        +init()
        -bindEvents()
        -extractItemData(form)
        -handleFormSubmit(form)
        -resetFilters()
        -renderSections()
        -renderAll()
    }

    class PortfolioCatalog {
        -items: PortfolioItem[]
        +constructor(initialItems)
        +addItem(item)
        +filter(criteria)
        +getAllItems()
        +getAllKeywords()
        +count: number
        -isDuplicate(candidate)
    }

    class PortfolioRenderer {
        -containers: Object
        -keywordContainer: HTMLElement
        -feedbackContainer: HTMLElement
        +constructor(containers)
        +renderSections(groupedItems)
        +renderKeywordFilters(keywords, activeKeyword)
        +showFeedback(message, isError)
        +clearFeedback()
        -appendFormattedText(parent, text)
        -renderMarkdown(content)
        -createCardElement(item)
        -renderSection(container, items, emptyMessage)
    }

    class PortfolioItem {
        +ALLOWED_CATEGORIES: string[]$
        -category: string
        -title: string
        -keywords: string[]
        -content: string
        -links: Object[]
        +constructor(rawData)
        +category: string
        +title: string
        +keywords: string[]
        +content: string
        +links: Object[]
        +hasKeyword(keyword)
        +matchesQuery(query)
        +matches(keyword, query)
        -validateCategory(category)
        -validateRequiredText(value, fieldName)
        -normalizeKeywords(keywords)
        -normalizeLinks(links)
        -getPlainContent()
    }

    PortfolioApp "1" --> "1" PortfolioCatalog : association (#catalog)
    PortfolioApp "1" --> "1" PortfolioRenderer : association (#renderer)
    PortfolioCatalog "1" --> "0..*" PortfolioItem : association (#items)
    PortfolioApp ..> PortfolioItem : dependency (creates)
    PortfolioRenderer ..> PortfolioItem : dependency (reads)
```

### 2-3. UML 관계 근거표 (The Weakest True Claim)

코드에서 실제로 입증되는 가장 정확한 수준의 UML 관계만 부여했습니다.

| Source | Target | UML Relationship | Multiplicity | 코드상 근거 (Evidence) |
| :--- | :--- | :--- | :---: | :--- |
| `PortfolioApp` | `PortfolioCatalog` | **Association** | `1 → 1` | 생성자로 주입받아 `#catalog` 필드에 객체 수명 동안 참조 유지 |
| `PortfolioApp` | `PortfolioRenderer` | **Association** | `1 → 1` | 생성자로 주입받아 `#renderer` 필드에 객체 수명 동안 참조 유지 |
| `PortfolioCatalog` | `PortfolioItem` | **Association** | `1 → 0..*` | `#items` 배열 필드에 0개 이상의 항목을 보관(초기 빈 목록 허용) |
| `PortfolioApp` | `PortfolioItem` | **Dependency** | — | `#handleFormSubmit()` 내부 지역 변수(`newItem`)로 일시 생성 후 카탈로그에 전달 (필드 미보관) |
| `PortfolioRenderer` | `PortfolioItem` | **Dependency** | — | `renderSections()` / `#createCardElement(item)` 파라미터로 잠시 전달받아 읽기만 수행 (필드 미보관) |
| `PortfolioItem` | *(없음)* | *(Outgoing link 없음)* | — | 다른 어떤 클래스에도 의존하지 않는 독립 도메인 모델 |

### 2-4. 핵심 유스케이스 메시지 흐름 (카드 추가: 정상 등록 vs 예외 거부)

사용자가 새 카드를 제출했을 때 `PortfolioApp`이 조율하는 메시지 순서입니다.
* 정상 실행 시 `App`이 1~5번 메시지를 순서대로 호출해 카탈로그와 화면을 갱신합니다.
* **Failure Atomicity (실패 원자성):** 1번(`new PortfolioItem`) 또는 2번(`addItem`)에서 검증 실패로 예외가 발생하면 **3~5번 메시지는 실행되지 않으며**, 기존 카탈로그 목록·필터 상태·사용자 입력값이 그대로 보존됩니다.

| # | Sender | Message | Receiver | 실패 시 동작 |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `PortfolioApp` | `new PortfolioItem(rawData)` | `PortfolioItem` | 예외 발생 → 2~6단계 중단, 오류 피드백만 출력 |
| 2 | `PortfolioApp` | `addItem(newItem)` | `PortfolioCatalog` | 중복/타입 오류 시 예외 → 3~6단계 중단, 기존 상태 유지 |
| 3 | `PortfolioApp` | `getAllKeywords()` / `filter(...)` | `PortfolioCatalog` | 최신 키워드·카테고리별 항목 스냅샷 조회 |
| 4 | `PortfolioApp` | `renderKeywordFilters()` / `renderSections()` | `PortfolioRenderer` | 필터 버튼과 카드 목록 DOM 재렌더링 |
| 5 | `PortfolioApp` | `showFeedback(msg, false)` | `PortfolioRenderer` | 성공 안내 메시지 표시 |

---

## 3. 클래스별 멤버 명세 (Private / Public)

### 3-1. `PortfolioItem` (`js/PortfolioItem.js`)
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

### 3-2. `PortfolioCatalog` (`js/PortfolioCatalog.js`)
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

### 3-3. `PortfolioRenderer` (`js/PortfolioRenderer.js`)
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

### 3-4. `PortfolioApp` (`js/PortfolioApp.js`)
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

### 3-5. `main.js` (`js/main.js` — Composition Root)
> **역할:** 애플리케이션의 진입점으로서 비동기 데이터를 로드하고, 객체 생성과 의존성 주입(DI)을 한곳에서 조립

| 구분 | 이름 | 역할 및 기능 |
| :---: | :--- | :--- |
| 내부 비동기 함수 | `loadInitialItems(url)` | `fetch()`로 `initialData.json`을 불러와 배열 형식을 검증하고 `PortfolioItem` 인스턴스 배열로 변환 |
| 내부 비동기 함수 | `bootstrap()` | `DOMContentLoaded` 시점에 `Renderer`·`Catalog`·`App`을 생성·주입해 실행하고 초기화 예외를 포착해 화면에 안내 |

---

## 4. 객체지향(OOP) 설계 원칙 적용

### ① 상태와 동작의 결합 및 단일 규칙 소유자
* **Rule Owner (Tell, Don't Ask):** 기존 절차적 방식에서는 외부 코드가 객체의 필드를 꺼내 직접 문자열을 비교했지만, 리팩토링 후에는 `PortfolioItem`이 자신의 상태를 바탕으로 `hasKeyword()`, `matchesQuery()`, `matches()`를 직접 수행합니다. `PortfolioCatalog.filter()`는 카드의 내부 구현(예: 마크다운 기호 제거 방식)을 몰라도 `item.matches(keyword, query)` 한 줄로 협력을 위임합니다.
* **변경 가능성의 은닉:** 검색용 텍스트 정제(`#getPlainContent`)와 마크다운 DOM 파싱(`#renderMarkdown`)을 각 책임 객체 내부로 숨겨, 추후 마크다운 문법이 확장되더라도 외부 호출부 코드가 깨지지 않도록 설계했습니다.

### ② 캡슐화, 객체 불변식(Invariants) 및 Failure Atomicity
* **언어 차원의 엄격한 은닉 (`#private`):** JavaScript의 ECMAScript Private Fields(`#`)를 사용해 외부에서 `item.#title = ""`이나 `catalog.#items.length = 0` 같은 직접 수정(Direct Write)을 문법 수준에서 차단했습니다.
* **접근 제어와 값 검증의 분리:** `private` 선언만으로는 잘못된 데이터 입력을 막을 수 없으므로, **생성자(First Gate)**와 **변경 메서드(`addItem`)**에 명시적 **Guard Check**를 배치해 아래 불변식을 항상 유지합니다.

| 대상 클래스 | 불변식 / 규칙 (Invariant & Call Rule) | 허용 예시 (Valid) | 거부 예시 (Rejected → `throw Error`) |
| :--- | :--- | :--- | :--- |
| `PortfolioItem` | `category` ∈ `{"research", "projects"}` | `"research"`, `"projects"` | `"blog"`, `""`, `123` |
| `PortfolioItem` | `title`, `content`는 공백 제외 1자 이상 | `"Muggle Blocker"` | `""`, `"   "`, `null` |
| `PortfolioItem` | `links`의 각 요소는 `label`과 유효 URL 필수 | `{ label: "GitHub", url: "https://..." }` | `url: "javascript:alert(1)"`, 둘 중 하나 누락 |
| `PortfolioCatalog` | `PortfolioItem` 인스턴스만 등록 가능 | `new PortfolioItem(...)` | 일반 객체 `{ title: "..." }` |
| `PortfolioCatalog` | 동일 카테고리 내 중복 제목 금지(대소문자 무시) | 다른 카테고리 동일 제목 | 같은 카테고리 내 `"CNN"` vs `"cnn"` |

* **Copy In, Snapshot Out (참조 유출 방지):**
  * **Copy In:** `PortfolioItem` 생성자는 전달받은 `keywords`, `links` 배열을 정규화해 새 배열·새 객체로 저장하고, `PortfolioCatalog` 생성자 역시 외부 배열 참조를 그대로 잡지 않고 `addItem()`을 통해 내부 `#items`에 적재합니다.
  * **Snapshot Out:** `item.keywords`는 `[...this.#keywords]`, `item.links`는 `.map(link => ({ ...link }))`, `catalog.getAllItems()`는 `[...this.#items]`로 복사본을 반환합니다. 따라서 외부에서 반환받은 배열에 `.push()`나 `.splice()`를 호출해도 내부 상태가 손상되지 않습니다.
* **Failure Atomicity (실패 원자성):**
  * `PortfolioApp.#handleFormSubmit()`은 `new PortfolioItem()`과 `catalog.addItem()`이 모두 성공한 뒤에만 `form.reset()`, `#resetFilters()`, `#renderAll()`을 실행합니다. 어느 한 단계라도 검증에 실패하면 즉시 `catch`로 분기되어 기존 카탈로그 데이터, 현재 필터 상태, 사용자가 입력 중이던 폼 내용이 전혀 훼손되지 않습니다.

### ③ 의존성 주입(DI)과 Composition Root
* **생성자 주입 (Constructor Injection):** `PortfolioApp`은 내부에서 `new PortfolioCatalog()`나 `new PortfolioRenderer()`를 직접 생성하지 않고 생성자 인자로 주입받습니다. 덕분에 `PortfolioApp`과 구체 구현 간의 결합도(Coupling)가 낮아지고 각 클래스의 응집도(Cohesion)가 높아집니다.
* **Composition Root (`main.js`):** DOM 요소 탐색(`document.getElementById`)과 모든 협력 객체의 생성·연결을 `main.js` 한 곳으로 집중시켜, HTML 구조나 데이터 소스가 변경되더라도 핵심 도메인·컨트롤러 클래스는 수정할 필요가 없습니다.
* **XSS 방어와 표현 계층 분리:** `PortfolioRenderer`는 사용자 입력을 `innerHTML`에 대입하지 않고 `document.createElement`, `textContent`, `DocumentFragment`만으로 DOM을 조립합니다.

### ④ 상속(Inheritance) 대신 합성(Composition)과 위임(Delegation) 선택
* **설계 결정:** `ResearchItem extends PortfolioItem`, `ProjectItem extends PortfolioItem`처럼 카테고리별 상속 계층을 만들 수도 있었으나, 현재 두 카테고리는 필드 구조와 검증·검색 규칙이 동일하고 섹션 배치만 다릅니다. 불필요한 상속은 상위 클래스 구현 변경 시 하위 클래스까지 영향을 받는 강한 결합을 유발하므로, **하나의 `PortfolioItem` 모델 + `PortfolioCatalog`/`PortfolioRenderer`의 합성 및 위임 구조**를 선택했습니다.
* **확장 시 동적 바인딩 전략:** 만약 향후 `ResearchItem`에 논문 인용(BibTeX) 포맷이 추가되고 `ProjectItem`에 데모 실행·기여도 계산 등 카테고리 고유의 동작이 분기된다면, `PortfolioItem`을 기반 클래스로 두고 각 서브클래스가 공통 메서드(예: `formatSummary()`)를 오버라이딩(Overriding)하도록 확장해 `if/else` 분기 없는 동적 바인딩(Dynamic Dispatch)으로 자연스럽게 전환할 수 있습니다.

---

## 5. 동작 검증: 규칙 유지 및 확장·변경 사례

### 5-1. 규칙 유지 (예외 거부 및 상태 보존 검증)
`<form novalidate>` 설정으로 브라우저 기본 경고를 비활성화하고, 도메인 객체의 Guard Check가 직접 예외를 처리하도록 검증했습니다.

| 테스트 시나리오 | 입력값 | 기대 결과 (Refusal & State Preservation) |
| :--- | :--- | :--- |
| 빈 제목 / 공백 제목 입력 | `title: "   "` | `PortfolioItem` 예외 발생 → 빨간 오류 피드백 출력, 기존 카드 목록 유지 |
| 잘못된 URL 프로토콜 입력 | `linkUrl: "ftp://test"` 또는 `"javascript:..."` | `PortfolioItem` URL 형식 예외 발생 → 등록 거부, 기존 상태 유지 |
| 링크 이름만 쓰고 주소 누락 | `linkLabel: "GitHub"`, `linkUrl: ""` | `PortfolioItem` 필수 텍스트 예외 발생 → 불완전한 링크 차단 |
| 동일 카테고리 중복 제목 | 기존 `"CNN 스터디"` 존재 시 `"cnn 스터디"` 입력 | `PortfolioCatalog.#isDuplicate` 차단 → 중복 등록 거부, `count` 불변 |
| 스크립트 태그 주입 시도 | `content: "<script>alert(1)</script>"` | `textContent`로 렌더링되어 스크립트 미실행, 일반 텍스트로 안전하게 출력 |

### 5-2. 확장·변경 용이성 검증
* **데이터 추가만으로 화면 자동 반영:** `data/initialData.json`에 항목 객체 하나만 추가하면 HTML이나 JS 코드를 전혀 수정하지 않고도 해당 섹션 카드, 키워드 필터 버튼, 검색 대상에 자동 반영됩니다.
* **런타임 동적 확장 (카드 생성기):** 화면의 `+ 새 포트폴리오 카드 추가하기` 폼에서 기존에 없던 새 키워드(예: `Quantization`, `CUDA`)와 미니 마크다운(`**강조**`, `- 리스트`)으로 카드를 추가하면, `PortfolioCatalog.getAllKeywords()`를 통해 새 필터 버튼이 즉시 생성되고 필터링·검색까지 바로 동작합니다.
* **변경 영향 범위 국소화:** 예를 들어 마크다운에 `*기울임*` 문법을 추가하고 싶다면 `PortfolioRenderer.#appendFormattedText()`와 `PortfolioItem.#getPlainContent()`만 수정하면 되며, `PortfolioCatalog`·`PortfolioApp`·`index.html`은 전혀 수정할 필요가 없습니다.

### 5-3. 향후 확장 계획 (완료일 기준 최신순 정렬)
현재는 등록 순서와 카테고리·키워드·검색어 조건을 기준으로 목록을 제공하지만, 추후 각 항목에 **완료일(`completedDate`)**을 추가해 최신순으로 정렬하는 기능을 확장할 수 있습니다. 현재 구조에서는 책임이 분리되어 있어 각 계층의 역할만 확장하면 됩니다.
* **`PortfolioItem`:** `#completedDate` 필드와 유효한 날짜 형식인지 검증하는 Guard Check 추가
* **`PortfolioCatalog`:** `filter()` 또는 정렬 메서드에서 완료일 기준 내림차순 정렬 로직 추가
* **`PortfolioRenderer` / `index.html`:** 폼에 날짜 입력 필드(`<input type="date">`)와 카드 내 완료일 표시 요소 추가

## 6. 참고 자료 및 도구 활용

* **수업 자료:** 객체지향 프로그래밍 강의안 (Week 01 ~ 04: 객체 모델, 캡슐화와 불변식, 객체 협력 및 의존성 주입, 상속과 합성)
* **AI 도구 활용 (Gemini):** 기존 정적 HTML 포트폴리오를 4개 클래스(`PortfolioItem`, `PortfolioCatalog`, `PortfolioRenderer`, `PortfolioApp`) 구조로 리팩토링하는 과정에서 JavaScript(ES Modules) 문법 구현, 입력값 검증 로직 보완, 그리고 설계 문서(README) 구조화를 위한 보조 도구로 활용했습니다. 모든 클래스의 책임 분배와 동작 흐름은 직접 검토하고 로컬 환경에서 테스트하여 검증했습니다.