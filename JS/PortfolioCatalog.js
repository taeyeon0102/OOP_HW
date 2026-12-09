import { PortfolioItem } from "./PortfolioItem.js";

export class PortfolioCatalog {

    // <private 변수>
    #items = [];

    // 생성자
    constructor(initialItems = []) {
        if (!Array.isArray(initialItems)) {
            throw new Error("초기 항목 목록은 배열 형태여야 합니다.");
        }

        for (const item of initialItems) {
            this.addItem(item);
        }
    }

    // <private 메서드>
    // 같은 카테고리 내 title 중복 여부 확인 (대소문자 무시)
    #isDuplicate(candidate) {
        const targetTitle = candidate.title.toLowerCase();
        return this.#items.some(
            (item) =>
                item.category === candidate.category &&
                item.title.toLowerCase() === targetTitle
        );
    }

    // <public 메서드>

    // PortfolioItem의 객체 item을 items에 추가
    addItem(item) {
        if (!(item instanceof PortfolioItem)) {
            throw new Error("PortfolioItem 인스턴스만 등록할 수 있습니다.");
        }

        if (this.#isDuplicate(item)) {
            throw new Error(`같은 카테고리에 동일한 제목의 항목이 이미 존재합니다: "${item.title}"`);
        }

        this.#items.push(item);
    }

    // category, keyword, 검색어 조건을 모두 만족하는 항목만 새 배열로 반환 (원본 유지)
    filter({ category = "all", keyword = "all", query = "" } = {}) {
        return this.#items.filter((item) => {
            const matchesCategory = category === "all" || item.category === category;
            return matchesCategory && item.matches(keyword, query);
        });
    }

    // 원본 보호를 위해 items 복사본 반환
    getAllItems() {
        return [...this.#items];
    }

    // 현재 등록된 모든 항목의 키워드를 대소문자 중복 없이 정렬해 반환 (필터 버튼 동적 생성용)
    getAllKeywords() {
        const keywordMap = new Map();

        for (const item of this.#items) {
            for (const keyword of item.keywords) {
                const key = keyword.toLowerCase();
                if (!keywordMap.has(key)) {
                    keywordMap.set(key, keyword);
                }
            }
        }

        return [...keywordMap.values()].sort((a, b) => a.localeCompare(b));
    }

    // 전체 items 개수 반환
    get count() {
        return this.#items.length;
    }
}