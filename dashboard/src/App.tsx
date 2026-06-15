import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { REPO_DATA } from './data';

// TypeScript schema
interface Repository {
  name: string;
  description: string;
  html_url: string;
  homepage: string;
  language: string;
  updated_at: string;
  deploy_type: 'cloudflare' | 'other' | 'none';
  release_url: string;
  release_tag: string;
}

// Custom deploy homepages override catalog (none needed now, loaded dynamically from GitHub)
const HOMEPAGE_OVERRIDES: Record<string, string> = {};

// Known stable tool releases download pages override catalog
const RELEASES_CACHE: Record<string, { tag: string; url: string }> = {
  "browser-sensors": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/browser-sensors/releases/tag/v1.0.0" },
  "class-tracking": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/class-tracking/releases/tag/v1.0.0" },
  "family-shopper": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/family-shopper/releases/tag/v1.0.0" },
  "m-komarabo-v2": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/m-komarabo-v2/releases/tag/v1.0.0" },
  "qr-batch-generator": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/qr-batch-generator/releases/tag/v1.0.0" },
  "qr-pc-renamer": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/qr-pc-renamer/releases/tag/v1.0.0" },
  "real-wall": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/real-wall/releases/tag/v1.0.0" },
  "Sleek-Manual-Maker": { tag: "v2.0.0", url: "https://github.com/matsutanishimpei/Sleek-Manual-Maker/releases/tag/v2.0.0" },
  "yojitsu-app": { tag: "v1.0.0", url: "https://github.com/matsutanishimpei/yojitsu-app/releases/tag/v1.0.0" }
};

// Description tooltip component
function DescriptionTooltip({ text }: { text: string }) {
  const pRef = useRef<HTMLParagraphElement>(null);
  const [isClamped, setIsClamped] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});
  const hideTimeout = useRef<number | null>(null);

  useEffect(() => {
    const el = pRef.current;
    if (el) {
      setIsClamped(el.scrollHeight > el.clientHeight + 1);
    }
  }, [text]);

  const handleMouseEnter = useCallback((e: React.MouseEvent<HTMLParagraphElement>) => {
    if (!isClamped) return;
    if (hideTimeout.current) {
      clearTimeout(hideTimeout.current);
      hideTimeout.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipWidth = 320;
    let left = rect.left + rect.width / 2 - tooltipWidth / 2;
    if (left < 8) left = 8;
    if (left + tooltipWidth > window.innerWidth - 8) left = window.innerWidth - 8 - tooltipWidth;
    setTooltipStyle({
      position: 'fixed',
      top: rect.top - 8,
      left,
      width: tooltipWidth,
      transform: 'translateY(-100%)',
    });
    setShowTooltip(true);
  }, [isClamped]);

  const handleMouseLeave = useCallback(() => {
    hideTimeout.current = window.setTimeout(() => setShowTooltip(false), 150);
  }, []);

  const handleTooltipEnter = useCallback(() => {
    if (hideTimeout.current) {
      clearTimeout(hideTimeout.current);
      hideTimeout.current = null;
    }
  }, []);

  const handleTooltipLeave = useCallback(() => {
    setShowTooltip(false);
  }, []);

  return (
    <>
      <p
        ref={pRef}
        className={`card-description ${isClamped ? 'clamped' : ''}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {text}
      </p>
      {showTooltip && (
        <div
          className="desc-tooltip"
          style={tooltipStyle}
          onMouseEnter={handleTooltipEnter}
          onMouseLeave={handleTooltipLeave}
        >
          {text}
        </div>
      )}
    </>
  );
}

export default function App() {
  // Initialize state with static data to avoid layout shifts on load
  const [repos, setRepos] = useState<Repository[]>(REPO_DATA as Repository[]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'cloudflare' | 'other' | 'none'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'deploy'>('updated');
  const [, setLoading] = useState(true);

  // Pinned repos (persisted in localStorage)
  const [pinnedRepos, setPinnedRepos] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('sougou-pinned-repos');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    localStorage.setItem('sougou-pinned-repos', JSON.stringify([...pinnedRepos]));
  }, [pinnedRepos]);

  const togglePin = useCallback((name: string) => {
    setPinnedRepos(prev => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  }, []);

  // Fetch from GitHub REST API on page load (runs on user's browser)
  useEffect(() => {
    const fetchLatestData = async () => {
      try {
        const response = await fetch("https://api.github.com/users/matsutanishimpei/repos?per_page=100");
        if (!response.ok) {
          throw new Error(`GitHub API returned status ${response.status}`);
        }
        
        const rawRepos = await response.json();
        if (Array.isArray(rawRepos) && rawRepos.length > 0) {
          const mapped: Repository[] = rawRepos.map((r: any) => {
            const name = r.name;
            const description = r.description || "説明なし";
            const html_url = r.html_url;
            const homepage = HOMEPAGE_OVERRIDES[name] || r.homepage || "";
            const language = r.language || "N/A";
            const updated_at = r.updated_at ? r.updated_at.substring(0, 10) : "";
            
            let deploy_type: 'cloudflare' | 'other' | 'none' = 'none';
            if (homepage) {
              if (homepage.includes("workers.dev") || homepage.includes("pages.dev")) {
                deploy_type = 'cloudflare';
              } else {
                deploy_type = 'other';
              }
            }
            
            const release_url = RELEASES_CACHE[name]?.url || "";
            const release_tag = RELEASES_CACHE[name]?.tag || "";
            
            return {
              name,
              description,
              html_url,
              homepage,
              language,
              updated_at,
              deploy_type,
              release_url,
              release_tag
            };
          });
          
          setRepos(mapped);
        }
      } catch (err) {
        console.warn("Failed to fetch fresh repository list from GitHub API. Falling back to local static catalog.", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchLatestData();
  }, []);

  // Calculate stats dynamically based on the resolved repositories list
  const stats = useMemo(() => {
    const total = repos.length;
    const cloudflare = repos.filter(r => r.deploy_type === 'cloudflare').length;
    const other = repos.filter(r => r.deploy_type === 'other').length;
    
    const languages = new Set<string>();
    repos.forEach(r => {
      if (r.language && r.language !== 'N/A' && r.language !== 'null') {
        languages.add(r.language);
      }
    });

    return { total, cloudflare, other, languagesCount: languages.size };
  }, [repos]);

  // Filter and sort repositories based on search parameters and selected sort option
  const filteredRepos = useMemo(() => {
    let result = repos.filter(repo => {
      if (activeFilter !== 'all' && repo.deploy_type !== activeFilter) {
        return false;
      }
      
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const nameMatch = repo.name.toLowerCase().includes(query);
        const descMatch = repo.description.toLowerCase().includes(query);
        const langMatch = repo.language && repo.language.toLowerCase().includes(query);
        return nameMatch || descMatch || langMatch;
      }
      
      return true;
    });

    // Apply sort
    result = [...result].sort((a, b) => {
      // Pinned repos always come first
      const aPinned = pinnedRepos.has(a.name) ? 0 : 1;
      const bPinned = pinnedRepos.has(b.name) ? 0 : 1;
      if (aPinned !== bPinned) return aPinned - bPinned;

      if (activeFilter === 'all') {
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        } else if (sortBy === 'deploy') {
          const order = { 'cloudflare': 0, 'other': 1, 'none': 2 };
          const diff = order[a.deploy_type] - order[b.deploy_type];
          if (diff !== 0) return diff;
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        } else {
          // 'updated' - Newest first
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        }
      }
      return 0;
    });

    return result;
  }, [repos, activeFilter, searchQuery, sortBy, pinnedRepos]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveFilter('all');
  };

  const getLanguageClass = (lang: string) => {
    if (!lang) return 'lang-na';
    const cleanLang = lang.toLowerCase();
    if (cleanLang === 'typescript') return 'lang-typescript';
    if (cleanLang === 'javascript') return 'lang-javascript';
    if (cleanLang === 'rust') return 'lang-rust';
    if (cleanLang === 'java') return 'lang-java';
    if (cleanLang === 'html') return 'lang-html';
    if (cleanLang === 'css') return 'lang-css';
    return 'lang-other';
  };

  const getFilterName = (filter: string) => {
    if (filter === 'cloudflare') return 'Cloudflare デプロイ済';
    if (filter === 'other') return 'その他デプロイ済';
    if (filter === 'none') return '未デプロイ・ツール';
    return 'すべて';
  };

  return (
    <div className="dashboard-container">
      {/* Header Section */}
      <header className="dashboard-header">
        <div className="profile-area">
          <div className="avatar-wrapper">
            <img 
              src="https://github.com/matsutanishimpei.png" 
              alt="matsutanishimpei" 
              className="profile-avatar" 
              onError={(e) => {
                (e.target as HTMLImageElement).src = 'https://github.com/identicons/matsutanishimpei.png';
              }}
            />
            <span className="status-indicator"></span>
          </div>
          <div className="profile-info">
            <div className="username-wrapper">
              <h1>matsutanishimpei</h1>
              <span className="verified-badge" title="Verified Creator">
                <i className="fas fa-check-circle"></i> Developer
              </span>
            </div>
            <p className="subtitle">Cloudflare Pages / Workers & Web App Hub</p>
            <div className="profile-links">
              <a 
                href="https://github.com/matsutanishimpei" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="social-link"
              >
                <i className="fab fa-github"></i> github.com/matsutanishimpei
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Cards Section */}
      <section className="stats-section" aria-label="Statistics">
        <div 
          className="stat-card" 
          id="stat-total" 
          onClick={() => setActiveFilter('all')}
        >
          <div className="stat-icon"><i className="fas fa-code-branch"></i></div>
          <div className="stat-content">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">Total Repositories</span>
          </div>
        </div>
        <div 
          className="stat-card" 
          id="stat-cloudflare" 
          onClick={() => setActiveFilter('cloudflare')}
        >
          <div className="stat-icon cloudflare-color"><i className="fa-solid fa-cloud"></i></div>
          <div className="stat-content">
            <span className="stat-value">{stats.cloudflare}</span>
            <span className="stat-label">Cloudflare Deployed</span>
          </div>
        </div>
        <div 
          className="stat-card" 
          id="stat-other" 
          onClick={() => setActiveFilter('other')}
        >
          <div className="stat-icon other-color"><i className="fas fa-globe"></i></div>
          <div className="stat-content">
            <span className="stat-value">{stats.other}</span>
            <span className="stat-label">Other Deploys</span>
          </div>
        </div>
        <div className="stat-card" id="stat-languages">
          <div className="stat-icon lang-color"><i className="fas fa-laptop-code"></i></div>
          <div className="stat-content">
            <span className="stat-value">{stats.languagesCount}</span>
            <span className="stat-label">Languages Used</span>
          </div>
        </div>
      </section>

      {/* Controls Section */}
      <section className="controls-section" aria-label="Search and Filters">
        <div className="search-wrapper">
          <i className="fas fa-search search-icon"></i>
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="リポジトリ名、言語、説明で検索..." 
            aria-label="Search Repositories"
            id="search-input"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')} 
              className="clear-btn" 
              aria-label="Clear Search"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
        </div>
        
        {activeFilter === 'all' && (
          <div className="sort-wrapper">
            <i className="fas fa-sort-amount-down"></i>
            <span className="sort-label" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginRight: '4px' }}>並べ替え:</span>
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value as any)}
              className="sort-select"
            >
              <option value="updated">更新順 (新しい順)</option>
              <option value="name">名前順 (A-Z)</option>
              <option value="deploy">デプロイ優先</option>
            </select>
          </div>
        )}
        
        <div className="filter-wrapper">
          <button 
            className={`filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
            onClick={() => setActiveFilter('all')}
          >
            All
          </button>
          <button 
            className={`filter-btn ${activeFilter === 'cloudflare' ? 'active' : ''}`}
            onClick={() => setActiveFilter('cloudflare')}
            id="filter-cloudflare"
          >
            <i className="fa-solid fa-cloud"></i> Cloudflare
          </button>
          <button 
            className={`filter-btn ${activeFilter === 'other' ? 'active' : ''}`}
            onClick={() => setActiveFilter('other')}
            id="filter-other"
          >
            <i className="fas fa-globe"></i> Other
          </button>
          <button 
            className={`filter-btn ${activeFilter === 'none' ? 'active' : ''}`}
            onClick={() => setActiveFilter('none')}
          >
            <i className="fas fa-archive"></i> Non-deployed
          </button>
        </div>
      </section>

      {/* Active Filter Summary */}
      {(activeFilter !== 'all' || searchQuery.trim()) && (
        <div className="filter-summary">
          <span>
            フィルター: <strong>{getFilterName(activeFilter)}</strong>
            {searchQuery.trim() && (
              <> &bull; 検索ワード: "<strong>{searchQuery}</strong>"</>
            )}
            {` (${filteredRepos.length} / ${repos.length} 件を表示中)`}
          </span>
          <button onClick={handleResetFilters} className="text-btn">Reset Filters</button>
        </div>
      )}

      {/* Repositories Grid */}
      <main className="repos-grid" aria-label="Repositories List">
        {filteredRepos.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-search-minus"></i>
            <h3>リポジトリが見つかりません</h3>
            <p>検索条件やフィルターを変更して再度お試しください。</p>
          </div>
        ) : (
          filteredRepos.map((repo) => {
            const hasRelease = repo.deploy_type === 'none' && repo.release_url;
            const cardClass = `repo-card ${repo.deploy_type} ${hasRelease ? 'release' : ''}`;
            
            const isPinned = pinnedRepos.has(repo.name);
            return (
              <article key={repo.name} className={`${cardClass} ${isPinned ? 'pinned' : ''}`}>
                <div className="card-header">
                  <button
                    className={`pin-btn ${isPinned ? 'pinned' : ''}`}
                    onClick={() => togglePin(repo.name)}
                    title={isPinned ? 'ピン解除' : 'ピン留め'}
                    aria-label={isPinned ? 'Unpin' : 'Pin'}
                  >
                    <i className={`fas fa-thumbtack`}></i>
                  </button>
                  <a 
                    href={repo.html_url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="repo-title-link"
                    title="GitHubで開く"
                  >
                    {repo.name}
                  </a>
                  
                  {repo.deploy_type === 'cloudflare' && (
                    <span className="deploy-badge cf-badge">
                      <i className="fa-solid fa-cloud"></i> Cloudflare
                    </span>
                  )}
                  {repo.deploy_type === 'other' && (
                    <span className="deploy-badge oth-badge">
                      <i className="fas fa-globe"></i> Deployed
                    </span>
                  )}
                  {repo.deploy_type === 'none' && repo.release_url && (
                    <span className="deploy-badge rel-badge">
                      <i className="fas fa-download"></i> Release
                    </span>
                  )}
                  {repo.deploy_type === 'none' && !repo.release_url && (
                    <span className="deploy-badge none-badge">
                      <i className="fas fa-archive"></i> Repository
                    </span>
                  )}
                </div>
                
                <div className="card-meta">
                  <span className={`lang-tag ${getLanguageClass(repo.language)}`}>
                    {repo.language || 'N/A'}
                  </span>
                  <span className="date-tag" title="Last updated">
                    <i className="far fa-calendar-alt"></i> {repo.updated_at}
                  </span>
                </div>
                
                <DescriptionTooltip text={repo.description} />
                
                <div className="card-actions">
                  {repo.deploy_type === 'cloudflare' && (
                    <a 
                      href={repo.homepage} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-cf"
                    >
                      <i className="fas fa-external-link-alt"></i> Visit Site
                    </a>
                  )}
                  {repo.deploy_type === 'other' && (
                    <a 
                      href={repo.homepage} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-other"
                    >
                      <i className="fas fa-external-link-alt"></i> Visit Site
                    </a>
                  )}
                  {repo.deploy_type === 'none' && repo.release_url && (
                    <a 
                      href={repo.release_url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-release"
                    >
                      <i className="fas fa-download"></i> Get {repo.release_tag}
                    </a>
                  )}
                  <a 
                    href={repo.html_url} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="btn btn-outline"
                  >
                    <i className="fab fa-github"></i> View Code
                  </a>
                </div>
              </article>
            );
          })
        )}
      </main>

      {/* Footer */}
      <footer className="dashboard-footer">
        <p>Designed with ❤️ for matsutanishimpei | Data dynamically synced from GitHub</p>
        <p className="footer-links">
          <a href="../repositories.md" target="_blank" rel="noopener noreferrer">
            <i className="far fa-file-alt"></i> View Markdown List
          </a>
          <span>&bull;</span>
          <a href="../repos.json" target="_blank" rel="noopener noreferrer">
            <i className="far fa-file-code"></i> View Raw JSON
          </a>
        </p>
      </footer>
    </div>
  );
}
