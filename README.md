# OOP Course Assignments
Before(source): [taeyeon0102.github.io](https://taeyeon0102.github.io)

## OOP Portfolio Catalog & Dynamic Card Generator

정적 HTML로 하드코딩되어 있던 개인 포트폴리오 페이지를 **순수 JavaScript(ES Modules) 기반의 객체지향 프로그래밍(OOP) 아키텍처**로 리팩토링한 프로젝트입니다.

* **개선 대상 및 이유(Why):** 기존 정적 HTML 방식에서는 연구·프로젝트 항목을 추가하거나 수정할 때마다 `index.html`의 카드 마크업을 직접 복사·편집해야 해 유지보수가 번거롭고 형식 오류 위험이 있었으며, 원하는 항목을 찾는 검색·필터 기능이 없었습니다.
* **변경 방식:** 포트폴리오 데이터를 `data/initialData.json`으로 분리하고, 데이터 검증(`PortfolioItem`), 목록 관리(`PortfolioCatalog`), DOM 렌더링(`PortfolioRenderer`), 이벤트 조율(`PortfolioApp`) 책임을 4개 클래스로 분리해 실시간 검색·키워드 필터링·동적 카드 생성(미니 마크다운 지원)을 구현했습니다.

> * 서버 없는 정적 웹페이지 환경에 맞춰 카드 생성기를 별도 페이지 대신 접이식(`<details>`) UI로 통합했습니다.
> * 런타임 인메모리(`PortfolioCatalog`) 상태로 동작하며, 새로고침 시 `data/initialData.json`의 초기 데이터로 복원됩니다.
> * 각 클래스의 전체 Private/Public 필드·메서드 상세 명세는 **[SPEC.md](./SPEC.md)**에서 확인할 수 있습니다.

---

## 1. 프로젝트 구조 및 실행 방법

```text
.
├── index.html                 # 정적 레이아웃, 검색/필터/카드 생성기 폼, 동적 마운트 컨테이너
├── mystyle.css                # 포트폴리오 및 컨트롤/폼 스타일시트
├── README.md                  # 핵심 설계 요약 및 동작 검증 문서
├── SPEC.md                    # 클래스별 전체 멤버(Private/Public) 상세 명세서
├── data/
│   └── initialData.json       # 초기 포트폴리오 항목 데이터 (JSON 배열)
└── js/
    ├── PortfolioItem.js       # [Domain] 단일 항목 모델, 불변식 검증 및 조건 매칭
    ├── PortfolioCatalog.js    # [Storage] 항목 컬렉션 관리, 중복 차단, 필터링 및 키워드 집계
    ├── PortfolioRenderer.js   # [Presentation] 미니 마크다운 파싱 및 안전한 DOM 렌더링
    ├── PortfolioApp.js        # [Coordination] 사용자 이벤트 조율, 상태 관리, 예외 피드백 연결
    └── main.js                # [Composition Root] JSON 비동기 로드, 객체 조립 및 의존성 주입
```

### 실행 방법
ES Module(`type="module"`)과 `fetch()`를 사용하므로 로컬 HTTP 서버 환경에서 실행합니다.

```bash
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 접속 (또는 VS Code Live Server 실행)
```

---

## 2. 객체 책임 분리 및 협력 구조

### 2-1. CRC 카드 요약

| Class | Stored State (Knowledge) | Responsibilities (책임) | Collaborators |
| :--- | :--- | :--- | :--- |
| **`PortfolioItem`** | `#category`, `#title`, `#keywords`, `#content`, `#links` | 단일 항목 유효성(불변식) 강제, 방어적 복사본 제공, 키워드·검색어 일치 여부 자체 판단 | 없음 |
| **`PortfolioCatalog`** | `#items` | `PortfolioItem` 컬렉션 보관, 중복 항목 차단, 조건별 필터링, 전체 키워드 중복 제거·정렬 집계 | `PortfolioItem` |
| **`PortfolioRenderer`** | `#containers`, `#keywordContainer`, `#feedbackContainer` | 미니 마크다운을 DOM 요소로 변환, 섹션 카드·필터 버튼·결과 피드백 메시지 출력 | `PortfolioItem` (읽기 전용) |
| **`PortfolioApp`** | `#catalog`, `#renderer`, `#elements`, `#state` | 검색·필터·폼 제출 이벤트 수신, 유스케이스 실행 순서 조율, 예외 포착 후 피드백 위임 | `Catalog`, `Renderer`, `Item` |
| **`main.js`** *(Root)* | 없음 | 초기 JSON 로드, 각 클래스 인스턴스 생성 및 생성자 주입(DI)으로 객체 그래프 조립 | 전체 4개 클래스 |

### 2-2. 클래스 다이어그램 및 UML 관계 (Mermaid)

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

* **Association (`1 → 1`, `1 → 0..*`):** `PortfolioApp`은 `#catalog`, `#renderer`를, `PortfolioCatalog`는 `#items`를 필드에 저장해 객체 수명 동안 참조를 유지합니다.
* **Dependency (`..>`):** `PortfolioApp`은 폼 제출 시 지역 변수(`newItem`)로 일시 생성하고, `PortfolioRenderer`는 렌더링 파라미터로 전달받아 읽기만 하므로 의존 관계로 표기했습니다.

### 2-3. 핵심 유스케이스 메시지 흐름 (새 카드 추가)

* **Failure Atomicity (실패 원자성):** 1번 또는 2번 단계에서 검증 실패로 예외가 발생하면 **3~5단계는 실행되지 않으며**, 기존 카탈로그·필터 상태·사용자 입력값이 그대로 보존됩니다.

| # | Sender | Message | Receiver | 실패 시 동작 |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `PortfolioApp` | `new PortfolioItem(rawData)` | `PortfolioItem` | 예외 발생 → 2~5단계 중단, 오류 피드백만 출력 |
| 2 | `PortfolioApp` | `addItem(newItem)` | `PortfolioCatalog` | 중복/타입 오류 시 예외 → 3~5단계 중단, 기존 상태 유지 |
| 3 | `PortfolioApp` | `getAllKeywords()` / `filter(...)` | `PortfolioCatalog` | 최신 키워드·카테고리별 항목 스냅샷 조회 |
| 4 | `PortfolioApp` | `renderKeywordFilters()` / `renderSections()` | `PortfolioRenderer` | 필터 버튼과 카드 목록 DOM 재렌더링 |
| 5 | `PortfolioApp` | `showFeedback(msg, false)` | `PortfolioRenderer` | 성공 안내 메시지 표시 |

---

## 3. 주요 객체지향(OOP) 설계 결정

1. **단일 규칙 소유자 (Tell, Don't Ask):** 외부에서 필드를 꺼내 비교하지 않고 `PortfolioItem`이 직접 `hasKeyword()`, `matchesQuery()`, `matches()`를 수행합니다. 검색용 마크다운 기호 제거(`#getPlainContent`)와 DOM 변환(`#renderMarkdown`)을 각 소유 클래스 내부에 숨겨 변경 파급을 차단했습니다.
2. **캡슐화, 불변식(Invariants) 및 참조 유출 방지:**
   * 모든 필드를 `#private`으로 은닉하고 생성자와 `addItem()`의 Guard Check로 불변식(허용 카테고리, 공백 불가 필수 텍스트, 유효 URL 프로토콜 `http/https/상대경로`, 동일 카테고리 내 제목 중복 금지)을 강제합니다.
   * **Copy In · Snapshot Out:** 생성 시 배열·객체를 새로 정규화해 저장하고, `keywords`, `links`, `getAllItems()`는 `[...]` 복사본을 반환해 외부에서 검증을 우회해 내부 상태를 수정하는 참조 유출을 막았습니다.
3. **생성자 주입(DI)과 Composition Root:** `PortfolioApp`은 협력 객체를 직접 생성하거나 DOM ID를 찾지 않고 `main.js`에서 조립해 주입받습니다. `PortfolioRenderer`는 `innerHTML` 대신 `textContent`와 `DocumentFragment`만 사용해 XSS를 방지합니다.
4. **상속 대신 합성(Composition) 및 위임 선택:** 현재 `research`와 `projects` 카드는 필드와 검증·검색 규칙이 동일하므로 상속 계층으로 결합도를 높이지 않고 단일 `PortfolioItem`과 `PortfolioCatalog`의 합성·위임 구조를 택했습니다. 향후 카테고리별 고유 동작(예: BibTeX 포맷 vs 데모 실행)이 분기되면 메서드 오버라이딩과 동적 바인딩으로 확장할 수 있습니다.

---

## 4. 동작 검증 및 확장 계획

### 4-1. 규칙 유지 및 예외 처리 검증 (`<form novalidate>` 기준)

### 4-1. 규칙 유지 및 예외 처리 검증 (`<form novalidate>` 기준)

| 테스트 시나리오 | 입력·요청 조건 | 예상 결과 | 실제 확인 결과 |
| :--- | :--- | :--- | :--- |
| 정상 카드 추가 | 유효한 카테고리·제목·키워드·내용·URL 입력 후 제출 | 해당 섹션 즉시 렌더링 및 신규 키워드 필터 버튼 생성 | 카드 렌더링 및 필터 버튼 자동 추가 확인 |
| 빈 제목 / 공백 제목 | `title: "   "` 입력 후 제출 | `PortfolioItem` 예외 발생, 오류 피드백 출력 및 기존 상태 유지 | 오류 메시지 출력 및 기존 목록·폼 입력 보존 확인 |
| 잘못된 URL 프로토콜 | `linkUrl: "javascript:alert(1)"` 또는 `"ftp://..."` | `PortfolioItem` URL 형식 예외로 등록 거부 | 등록 차단 및 오류 안내 문구 출력 확인 |
| 불완전한 링크 입력 | `linkLabel: "GitHub"`, `linkUrl: ""` | `PortfolioItem` 필수 텍스트 예외로 등록 거부 | 불완전한 링크 등록 차단 확인 |
| 동일 카테고리 중복 제목 | 기존 `"CNN 스터디"` 존재 시 `"cnn 스터디"` 입력 | `PortfolioCatalog.#isDuplicate` 차단, `count` 불변 | 중복 등록 거부 및 기존 카드 개수 유지 확인 |
| 스크립트 태그 주입 | `content: "<script>alert(1)</script>"` | `textContent` 렌더링으로 스크립트 미실행 | 스크립트 실행 없이 일반 문자열로 출력 확인 |

### 4-2. 다른 방식과 비교한 이점·비용·한계 및 확장 계획
* **이점 (Benefits):** 데이터(`JSON`), 검증 규칙(`Item`/`Catalog`), 화면 출력(`Renderer`)이 분리되어 새 항목 추가 시 코드 수정이 불필요하며, 마크다운 문법 확장 시에도 파싱 메서드만 수정하면 되어 변경 영향 범위가 국소화됩니다.
* **비용 (Costs):** 단일 스크립트 파일에 절차적으로 작성하는 방식과 비교해 클래스·파일 분리, 생성자 Guard Check, 방어적 복사(`Snapshot Out`), `main.js` 의존성 조립 등 초기 설계와 코드 작성량이 증가하는 구조적 비용이 따릅니다.
* **한계 및 향후 확장 계획:** 백엔드가 없는 정적 환경이므로 런타임에 추가한 카드는 새로고침 시 `initialData.json`으로 초기화됩니다. 추후 계층별 책임을 유지한 채 `PortfolioItem`에 `#completedDate` 검증을, `PortfolioCatalog`에 완료일 기준 최신순 정렬을, 그리고 `localStorage` 영속화 계층을 각각 독립적으로 확장할 수 있습니다.

---

## 5. 참고 자료 및 도구 활용

* **수업 자료:** 객체지향 프로그래밍 강의안 (Week 01 ~ Chapter 04: 객체 모델, 캡슐화와 불변식, 객체 협력 및 의존성 주입, 상속과 합성)
* **AI 도구 활용 (Gemini):** 클래스 책임 분리 설계를 바탕으로 JavaScript(ES Modules) 문법 구현, 예외 검증 로직 보완 및 설계 문서 구조화 과정에서 보조 도구로 활용했으며, 모든 코드와 동작은 직접 검토하고 로컬 서버 환경에서 검증했습니다.