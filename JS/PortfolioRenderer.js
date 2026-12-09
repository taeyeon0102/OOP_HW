export class PortfolioRenderer {

    // <private 변수>

    #containers;
    #keywordContainer;
    #feedbackContainer;

    // 생성자
    constructor({ researchContainer, projectsContainer, keywordContainer, feedbackContainer }) {
        if (!(researchContainer instanceof HTMLElement) || !(projectsContainer instanceof HTMLElement)) {
            throw new Error("섹션 렌더링 컨테이너 요소를 찾을 수 없습니다.");
        }

        this.#containers = {
            research: researchContainer,
            projects: projectsContainer
        };

        // 키워드 선택 창
        this.#keywordContainer = keywordContainer instanceof HTMLElement ? keywordContainer : null;
        // 예외 사항에 대한 에러 메세지 창
        this.#feedbackContainer = feedbackContainer instanceof HTMLElement ? feedbackContainer : null;
    }

    // 텍스트 내 **강조** 문법을 <strong> 요소와 일반 텍스트 노드로 분리해 안전하게 합침
    #appendFormattedText(parent, text) {
        const parts = text.split(/(\*\*[^*]+\*\*)/g);

        for (const part of parts) {
            if (!part) continue;

            if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
                const strong = document.createElement("strong");
                strong.textContent = part.slice(2, -2);
                parent.appendChild(strong);
            } else {
                parent.appendChild(document.createTextNode(part));
            }
        }
    }

    // 마크다운으로 렌더링하기 (content에서 한 줄씩 꺼내서 "-"가 있다면 list로, 아니면 일반 p로 렌더링)
    #renderMarkdown(content) {
        const fragment = document.createDocumentFragment();
        const lines = content.split(/\r?\n/);
        let currentList = null;

        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) {
                currentList = null;
                continue;
            }

            if (line.startsWith("- ")) {
                if (!currentList) {
                    currentList = document.createElement("ul");
                    fragment.appendChild(currentList);
                }
                const li = document.createElement("li");
                this.#appendFormattedText(li, line.slice(2));
                currentList.appendChild(li);
            } else {
                currentList = null;
                const p = document.createElement("p");
                this.#appendFormattedText(p, line);
                fragment.appendChild(p);
            }
        }

        return fragment;
    }

    // project-card 생성하기
    #createCardElement(item) {
        const card = document.createElement("div");
        card.className = "project-card";

        // title
        const heading = document.createElement("h3");
        heading.textContent = item.title;
        card.appendChild(heading);

        // keywords
        for (const keyword of item.keywords) {
            const badge = document.createElement("span");
            badge.className = "keyword";
            badge.textContent = keyword;
            card.appendChild(badge);
            card.appendChild(document.createTextNode(" "));
        }

        // content
        card.appendChild(this.#renderMarkdown(item.content));

        // link
        item.links.forEach((link, index) => {
            const anchor = document.createElement("a");
            anchor.href = link.url;
            anchor.target = "_blank";
            anchor.rel = "noopener noreferrer";
            anchor.className = "card-link";
            anchor.textContent = link.label;
            card.appendChild(anchor);

            if (index < item.links.length - 1) {
                card.appendChild(document.createElement("br"));
            }
        });

        return card;
    }

    // 각 projectContainer, researchContainer 렌더링하기
    #renderSection(container, items, emptyMessage) {
        container.replaceChildren();

        // 비어있을 때
        if (items.length === 0) {
            const emptyText = document.createElement("p");
            emptyText.className = "empty-message";
            emptyText.textContent = emptyMessage;
            container.appendChild(emptyText);
            return;
        }

        // 각 card 생성해서 container에 차곡차곡 렌더링
        const fragment = document.createDocumentFragment();
        for (const item of items) {
            fragment.appendChild(this.#createCardElement(item));
        }
        container.appendChild(fragment);
    }

    // <public 메서드>

    // 각 research section, project section 렌더링 메서드
    renderSections({ research = [], projects = [] }) {
        this.#renderSection(
            this.#containers.research,
            research,
            "조건에 맞는 스터디/연구 항목이 없습니다."
        );
        this.#renderSection(
            this.#containers.projects,
            projects,
            "조건에 맞는 프로젝트 항목이 없습니다."
        );
    }

    // 전체 keywords를 필터 버튼으로 렌더링하고 선택된 키워드 강조
    renderKeywordFilters(keywords, activeKeyword = "all") {
        if (!this.#keywordContainer) return;

        this.#keywordContainer.replaceChildren();
        const fragment = document.createDocumentFragment();
        const allOptions = ["all", ...keywords];

        // 모든 keywords 표시 (선택된 것 강조)
        for (const keyword of allOptions) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "filter-btn";
            button.dataset.keyword = keyword;
            button.textContent = keyword === "all" ? "All" : keyword;

            if (keyword.toLowerCase() === activeKeyword.toLowerCase()) {
                button.classList.add("active");
            }

            fragment.appendChild(button);
        }
        // 선택된 keywords 한번에 태그로 추가
        this.#keywordContainer.appendChild(fragment);
    }

    // 피드백 메세지 렌더링 메서드 (성공 또는 오류 메세지 출력)
    showFeedback(message, isError = false) {
        if (!this.#feedbackContainer) return;
        this.#feedbackContainer.textContent = message;
        this.#feedbackContainer.className = isError ? "feedback error" : "feedback success";
    }
    // 피드백 메시지 클리어(초기화)
    clearFeedback() {
        if (!this.#feedbackContainer) return;
        this.#feedbackContainer.textContent = "";
        this.#feedbackContainer.className = "feedback";
    }
}