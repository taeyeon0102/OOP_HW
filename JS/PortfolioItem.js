export class PortfolioItem {
    static ALLOWED_CATEGORIES = ["research", "projects"];

    // <private 변수>
    #category;
    #title;
    #keywords;
    #content;
    #links;

    // 생성자
    constructor(rawData) {
        if (!rawData || typeof rawData !== "object") {
            throw new Error("항목 데이터는 객체 형태여야 합니다.");
        }

        this.#category = this.#validateCategory(rawData.category);
        this.#title = this.#validateRequiredText(rawData.title, "제목");
        this.#content = this.#validateRequiredText(rawData.content, "내용");
        this.#keywords = this.#normalizeKeywords(rawData.keywords ?? []);
        this.#links = this.#normalizeLinks(rawData.links ?? []);
    }

    // <private 메서드>

    // 카테고리 유효성 검사
    #validateCategory(category) {
        if (typeof category !== "string" || !PortfolioItem.ALLOWED_CATEGORIES.includes(category)) {
            throw new Error(`유효하지 않은 카테고리입니다. (${PortfolioItem.ALLOWED_CATEGORIES.join(", ")} 중 선택)`);
        }
        return category;
    }

    // 텍스트 유효성 검사 (빈칸 허용 X, trim)
    #validateRequiredText(value, fieldName) {
        if (typeof value !== "string" || value.trim() === "") {
            throw new Error(`${fieldName}은(는) 비어 있을 수 없습니다.`);
        }
        return value.trim();
    }

    // keyword 유효성 검사 (배열 형태인지 확인, 중복 제거, trim)
    #normalizeKeywords(keywords) {
        if (!Array.isArray(keywords)) {
            throw new Error("키워드는 배열 형태여야 합니다.");
        }

        const cleaned = keywords
            .filter((k) => typeof k === "string")
            .map((k) => k.trim())
            .filter((k) => k !== "");

        return [...new Set(cleaned)];
    }

    // link 유효성 검사 (배열 형태이며 각 요소는 객체(링크 주소-이름)인지 확인, trim)
    #normalizeLinks(links) {
        if (!Array.isArray(links)) {
            throw new Error("링크 목록은 배열 형태여야 합니다.");
        }

        return links.map((link) => {
            if (!link || typeof link !== "object") {
                throw new Error("링크는 객체 형태여야 합니다.");
            }

            const label = this.#validateRequiredText(link.label, "링크 이름");
            const url = this.#validateRequiredText(link.url, "링크 주소");

            const isValidUrl =
                url.startsWith("http://") ||
                url.startsWith("https://") ||
                url.startsWith("/");

            if (!isValidUrl) {
                throw new Error(`올바르지 않은 URL 형식입니다: ${url}`);
            }

            return { label, url };
        });
    }

    // 마크다운 기호(**, 줄 시작 - )를 제거한 검색용 순수 텍스트 반환 (원본 불변)
    #getPlainContent() {
        return this.#content
            .replace(/\*\*/g, "")
            .replace(/^- /gm, "");
    }

// ================================================================ //

    // <getter>
    // 외부 수정 방지를 위해 배열·객체는 복사본 반환

    get category() {
        return this.#category;
    }

    get title() {
        return this.#title;
    }

    get keywords() {
        return [...this.#keywords];
    }

    get content() {
        return this.#content;
    }

    get links() {
        return this.#links.map((link) => ({ ...link }));
    }

    // <public 메서드>

    // 태그 필터 메서드
    hasKeyword(keyword) {
        if (!keyword || keyword === "all") return true;
        const target = keyword.trim().toLowerCase();
        return this.#keywords.some((k) => k.toLowerCase() === target);
    }

    // 검색 필터 (title, content, keyword)
    matchesQuery(query) {
        if (!query || query.trim() === "") return true;
        const target = query.trim().toLowerCase();

        const inTitle = this.#title.toLowerCase().includes(target);
        const inContent = this.#getPlainContent().toLowerCase().includes(target);
        const inKeywords = this.#keywords.some((k) => k.toLowerCase().includes(target));

        return inTitle || inContent || inKeywords;
    }

    // 태그 필터와 검색 필터 동시에 적용 메서드
    matches(keyword, query) {
        return this.hasKeyword(keyword) && this.matchesQuery(query);
    }
}