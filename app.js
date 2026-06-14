// Main Application Logic for GitHub & Cloudflare Dashboard

document.addEventListener("DOMContentLoaded", () => {
    // Check if REPO_DATA is available
    if (typeof REPO_DATA === "undefined") {
        console.error("REPO_DATA is not defined. Ensure data.js is loaded before app.js.");
        showErrorState();
        return;
    }

    // DOM Elements
    const reposGrid = document.getElementById("repos-grid");
    const searchInput = document.getElementById("search-input");
    const clearSearchBtn = document.getElementById("clear-search");
    const filterBtns = document.querySelectorAll(".filter-btn");
    const filterSummary = document.getElementById("filter-summary");
    const summaryText = document.getElementById("summary-text");
    const resetFiltersBtn = document.getElementById("reset-filters-btn");
    
    // Stats Elements
    const countTotal = document.getElementById("count-total");
    const countCloudflare = document.getElementById("count-cloudflare");
    const countOther = document.getElementById("count-other");
    const countLanguages = document.getElementById("count-languages");

    // Stats Cards (for click filtering)
    const statTotalCard = document.getElementById("stat-total");
    const statCloudflareCard = document.getElementById("stat-cloudflare");
    const statOtherCard = document.getElementById("stat-other");

    // App State
    let currentFilter = "all";
    let searchQuery = "";

    // Initialize the dashboard
    function init() {
        calculateAndSetStats();
        setupEventListeners();
        render();
    }

    // Calculate overall statistics from all repositories
    function calculateAndSetStats() {
        const total = REPO_DATA.length;
        const cloudflare = REPO_DATA.filter(r => r.deploy_type === "cloudflare").length;
        const other = REPO_DATA.filter(r => r.deploy_type === "other").length;
        
        // Find unique languages (exclude N/A and empty)
        const languages = new Set();
        REPO_DATA.forEach(r => {
            if (r.language && r.language !== "N/A" && r.language !== "null") {
                languages.add(r.language);
            }
        });

        // Set text content
        countTotal.textContent = total;
        countCloudflare.textContent = cloudflare;
        countOther.textContent = other;
        countLanguages.textContent = languages.size;
    }

    // Set up search and filter listeners
    function setupEventListeners() {
        // Search Input
        searchInput.addEventListener("input", (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            if (searchQuery.length > 0) {
                clearSearchBtn.style.display = "block";
            } else {
                clearSearchBtn.style.display = "none";
            }
            render();
        });

        // Clear Search
        clearSearchBtn.addEventListener("click", () => {
            searchInput.value = "";
            searchQuery = "";
            clearSearchBtn.style.display = "none";
            searchInput.focus();
            render();
        });

        // Filter Buttons
        filterBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                const filter = btn.dataset.filter;
                setActiveFilter(filter);
            });
        });

        // Clickable Stats Cards for quick filtering
        if (statTotalCard) {
            statTotalCard.addEventListener("click", () => setActiveFilter("all"));
        }
        if (statCloudflareCard) {
            statCloudflareCard.addEventListener("click", () => setActiveFilter("cloudflare"));
        }
        if (statOtherCard) {
            statOtherCard.addEventListener("click", () => setActiveFilter("other"));
        }

        // Reset Filters Button
        resetFiltersBtn.addEventListener("click", () => {
            searchInput.value = "";
            searchQuery = "";
            clearSearchBtn.style.display = "none";
            setActiveFilter("all");
        });
    }

    // Helper to set active state on buttons and filter the grid
    function setActiveFilter(filter) {
        currentFilter = filter;
        
        filterBtns.forEach(btn => {
            if (btn.dataset.filter === filter) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });

        render();
    }

    // Map language names to CSS classes
    function getLanguageClass(lang) {
        if (!lang) return "lang-na";
        const cleanLang = lang.toLowerCase();
        if (cleanLang === "typescript") return "lang-typescript";
        if (cleanLang === "javascript") return "lang-javascript";
        if (cleanLang === "rust") return "lang-rust";
        if (cleanLang === "java") return "lang-java";
        if (cleanLang === "html") return "lang-html";
        if (cleanLang === "css") return "lang-css";
        return "lang-other";
    }

    // Error UI state
    function showErrorState() {
        reposGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle" style="color: #ef4444;"></i>
                <h3>データ読み込みエラー</h3>
                <p>リポジトリデータ (data.js) が見つからないか、正しく読み込めませんでした。</p>
            </div>
        `;
    }

    // Render the grid based on current search & filter state
    function render() {
        // 1. Filter the repositories
        const filtered = REPO_DATA.filter(repo => {
            // Apply status filter
            if (currentFilter !== "all" && repo.deploy_type !== currentFilter) {
                return false;
            }
            
            // Apply search filter (match name, description, language)
            if (searchQuery) {
                const nameMatch = repo.name.toLowerCase().includes(searchQuery);
                const descMatch = repo.description.toLowerCase().includes(searchQuery);
                const langMatch = repo.language && repo.language.toLowerCase().includes(searchQuery);
                return nameMatch || descMatch || langMatch;
            }
            
            return true;
        });

        // 2. Render filter summary text
        if (currentFilter !== "all" || searchQuery) {
            filterSummary.style.display = "flex";
            let filterName = "すべて";
            if (currentFilter === "cloudflare") filterName = "Cloudflare デプロイ済";
            if (currentFilter === "other") filterName = "その他デプロイ済";
            if (currentFilter === "none") filterName = "未デプロイ・ツール";
            
            let summary = `フィルター: <strong>${filterName}</strong>`;
            if (searchQuery) {
                summary += ` &bull; 検索ワード: "<strong>${escapeHtml(searchQuery)}</strong>"`;
            }
            summary += ` (${filtered.length} / ${REPO_DATA.length} 件を表示中)`;
            summaryText.innerHTML = summary;
        } else {
            filterSummary.style.display = "none";
        }

        // 3. Render grid items
        reposGrid.innerHTML = "";
        
        if (filtered.length === 0) {
            reposGrid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search-minus"></i>
                    <h3>リポジトリが見つかりません</h3>
                    <p>検索条件やフィルターを変更して再度お試しください。</p>
                </div>
            `;
            return;
        }

        filtered.forEach(repo => {
            const card = document.createElement("article");
            card.className = `repo-card ${repo.deploy_type}`;
            
            // Get Deploy Badge
            let deployBadgeHtml = "";
            let visitBtnHtml = "";
            
            if (repo.deploy_type === "cloudflare") {
                deployBadgeHtml = `<span class="deploy-badge cf-badge"><i class="fa-solid fa-cloud"></i> Cloudflare</span>`;
                visitBtnHtml = `<a href="${repo.homepage}" target="_blank" rel="noopener noreferrer" class="btn btn-cf"><i class="fas fa-external-link-alt"></i> Visit Site</a>`;
            } else if (repo.deploy_type === "other") {
                deployBadgeHtml = `<span class="deploy-badge oth-badge"><i class="fas fa-globe"></i> Deployed</span>`;
                visitBtnHtml = `<a href="${repo.homepage}" target="_blank" rel="noopener noreferrer" class="btn btn-other"><i class="fas fa-external-link-alt"></i> Visit Site</a>`;
            } else {
                if (repo.release_url) {
                    deployBadgeHtml = `<span class="deploy-badge none-badge" style="border-color: rgba(168, 85, 247, 0.3); color: #c084fc; background: rgba(168, 85, 247, 0.15);"><i class="fas fa-download"></i> Release</span>`;
                    visitBtnHtml = `<a href="${repo.release_url}" target="_blank" rel="noopener noreferrer" class="btn" style="background: linear-gradient(135deg, #a855f7 0%, #6366f1 100%); color: #ffffff;"><i class="fas fa-download"></i> Get ${repo.release_tag}</a>`;
                } else {
                    deployBadgeHtml = `<span class="deploy-badge none-badge"><i class="fas fa-archive"></i> Repository</span>`;
                }
            }

            const langClass = getLanguageClass(repo.language);
            const displayLang = (repo.language && repo.language !== "null") ? repo.language : "N/A";
            
            card.innerHTML = `
                <div class="card-header">
                    <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer" class="repo-title" title="GitHubで開く">
                        ${repo.name}
                    </a>
                    ${deployBadgeHtml}
                </div>
                <div class="card-meta">
                    <span class="lang-tag ${langClass}">${displayLang}</span>
                    <span class="date-tag" title="Last updated">
                        <i class="far fa-calendar-alt"></i> ${repo.updated_at}
                    </span>
                </div>
                <p class="card-description">${escapeHtml(repo.description)}</p>
                <div class="card-actions">
                    ${visitBtnHtml}
                    <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer" class="btn btn-outline"><i class="fab fa-github"></i> View Code</a>
                </div>
            `;
            
            reposGrid.appendChild(card);
        });
    }

    // Helper to escape HTML characters (security best practice)
    function escapeHtml(str) {
        if (!str) return "";
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Start
    init();
});
