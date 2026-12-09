import { PortfolioItem } from "./PortfolioItem.js";
import { PortfolioCatalog } from "./PortfolioCatalog.js";
import { PortfolioRenderer } from "./PortfolioRenderer.js";
import { PortfolioApp } from "./PortfolioApp.js";

// 비동기(fetch)로 JSON 파일을 불러와 PortfolioItem 인스턴스 배열로 변환
async function loadInitialItems(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP ${response.status} 오류로 데이터를 불러올 수 없습니다.`);
    }

    const rawItems = await response.json();
    if (!Array.isArray(rawItems)) {
        throw new Error("초기 데이터 파일은 JSON 배열 형식이어야 합니다.");
    }

    return rawItems.map((rawData) => new PortfolioItem(rawData));
}

// 초기 데이터 로드 후 객체들을 조립해 앱을 실행하는 비동기 진입점
async function bootstrap() {
    const keywordContainer = document.getElementById("keyword-filters");
    const feedbackContainer = document.getElementById("form-feedback");

    const renderer = new PortfolioRenderer({
        researchContainer: document.getElementById("research-list"),
        projectsContainer: document.getElementById("projects-list"),
        keywordContainer,
        feedbackContainer
    });

    try {
        const initialItems = await loadInitialItems("./data/initialData.json");
        const catalog = new PortfolioCatalog(initialItems);

        const app = new PortfolioApp({
            catalog,
            renderer,
            elements: {
                searchInput: document.getElementById("search-input"),
                keywordContainer,
                form: document.getElementById("card-form")
            }
        });

        app.init();
    } catch (error) {
        console.error(error);
        renderer.showFeedback(`초기화 실패: ${error.message}`, true);
    }
}

document.addEventListener("DOMContentLoaded", bootstrap);