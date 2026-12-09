import { PortfolioItem } from "./PortfolioItem.js";
import { PortfolioCatalog } from "./PortfolioCatalog.js";
import { PortfolioRenderer } from "./PortfolioRenderer.js";

export class PortfolioApp {

    // <private 변수>

    #catalog;
    #renderer;
    #elements;
    #state = {
        selectedKeyword: "all",
        searchQuery: ""
    };

    // 생성자 (필요한 필드 준비)
    constructor({ catalog, renderer, elements }) {
        if (!(catalog instanceof PortfolioCatalog)) {
            throw new Error("유효한 PortfolioCatalog 인스턴스가 필요합니다.");
        }
        if (!(renderer instanceof PortfolioRenderer)) {
            throw new Error("유효한 PortfolioRenderer 인스턴스가 필요합니다.");
        }

        this.#catalog = catalog;
        this.#renderer = renderer;
        this.#elements = elements ?? {};
    }

    // 시작 (이벤트 리스너 모두 연결 후 초기 화면 렌더링)
    init() {
        this.#bindEvents();
        this.#renderAll();
    }

    // SearchInput, keywordContainer, form을 이벤트 리스너와 연결하는 메서드
    #bindEvents() {
        const { searchInput, keywordContainer, form } = this.#elements;

        // 조건문으로 처리하여 null에 대한 TypeError 방지 (정상 부분에 대해서 동작하도록)
        if (searchInput) {
            searchInput.addEventListener("input", (event) => {
                this.#state.searchQuery = event.target.value;
                this.#renderSections();
            });
        }

        if (keywordContainer) {
            keywordContainer.addEventListener("click", (event) => {
                const button = event.target.closest(".filter-btn");
                if (!button) return;

                this.#state.selectedKeyword = button.dataset.keyword ?? "all";
                this.#renderAll();
            });
        }

        if (form) {
            form.addEventListener("submit", (event) => {
                event.preventDefault();
                this.#handleFormSubmit(form);
            });
        }
    }

    // form으로 받은 데이터를 정리해서 객체로 반환하는 메서드
    #extractItemData(form) {
        const formData = new FormData(form);
        const rawKeywords = String(formData.get("keywords") ?? "");
        const linkLabel = String(formData.get("linkLabel") ?? "").trim();
        const linkUrl = String(formData.get("linkUrl") ?? "").trim();

        const links = linkLabel || linkUrl ? [{ label: linkLabel, url: linkUrl }] : [];

        return {
            category: String(formData.get("category") ?? ""),
            title: String(formData.get("title") ?? ""),
            keywords: rawKeywords.split(","),
            content: String(formData.get("content") ?? ""),
            links
        };
    }

    // 새 card 생성 후 기존 catalog에 추가한 후 새로 렌더링하는 메서드 (에러 메시지 출력)
    #handleFormSubmit(form) {
        try {
            const rawData = this.#extractItemData(form);
            const newItem = new PortfolioItem(rawData);
            this.#catalog.addItem(newItem);

            form.reset();
            this.#resetFilters();
            this.#renderAll();
            this.#renderer.showFeedback(`"${newItem.title}" 카드가 추가되었습니다.`, false);
        } catch (error) {
            this.#renderer.showFeedback(error.message, true);
        }
    }

    // keywords 선택과 검색어 입력을 모두 초기화하는 메서드
    #resetFilters() {
        this.#state.selectedKeyword = "all";
        this.#state.searchQuery = "";

        if (this.#elements.searchInput) {
            this.#elements.searchInput.value = "";
        }
    }

    // 각 research, project 섹션 렌더링하는 메서드
    #renderSections() {
        const research = this.#catalog.filter({
            category: "research",
            keyword: this.#state.selectedKeyword,
            query: this.#state.searchQuery
        });
        const projects = this.#catalog.filter({
            category: "projects",
            keyword: this.#state.selectedKeyword,
            query: this.#state.searchQuery
        });

        this.#renderer.renderSections({ research, projects });
    }

    // 화면에 모든 요소 렌더링하는 메서드
    #renderAll() {
        this.#renderer.renderKeywordFilters(
            this.#catalog.getAllKeywords(),
            this.#state.selectedKeyword
        );
        this.#renderSections();
    }
}