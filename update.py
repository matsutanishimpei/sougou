import urllib.request
import json
import os
import time

# Complete repository catalog with initial data
REPO_CATALOG = [
  {
    "name": "browser-sensors",
    "description": "ブラウザ/デバイスの各種センサーAPI（カメラ、マイク、位置情報、加速度など）を一画面で動作確認できるテスト用Webアプリ。Start/Stopも個別制御。",
    "html_url": "https://github.com/matsutanishimpei/browser-sensors",
    "homepage": "https://matsutanishimpei.github.io/browser-sensors/",
    "language": "JavaScript",
    "updated_at": "2026-04-10T01:14:25Z",
    "open_issues_count": 0
  },
  {
    "name": "class-tracking",
    "description": "提出物管理を、大人数（50名以上）でも一画面で高速・高密度に把握できる管理システム。Hono＋Vite/React＋Zodで型安全に構築。",
    "html_url": "https://github.com/matsutanishimpei/class-tracking",
    "homepage": "https://class-tracking.dear-old-days.workers.dev/",
    "language": "TypeScript",
    "updated_at": "2026-04-08T01:39:09Z",
    "open_issues_count": 0
  },
  {
    "name": "client-onnx",
    "description": "説明なし",
    "html_url": "https://github.com/matsutanishimpei/client-onnx",
    "homepage": "",
    "language": "TypeScript",
    "updated_at": "2026-04-16T06:50:44Z",
    "open_issues_count": 0
  },
  {
    "name": "family-shopper",
    "description": "家族で共有できるリアルタイムなお買い物リストSPA。写真付きアイテム管理やカテゴリ絞り込み、家族アカウント発行に対応。Cloudflare Workers＋D1＋Cloudinaryで構築。",
    "html_url": "https://github.com/matsutanishimpei/family-shopper",
    "homepage": "https://family-shopper.pages.dev/login",
    "language": "TypeScript",
    "updated_at": "2026-04-08T01:54:52Z",
    "open_issues_count": 0
  },
  {
    "name": "m-komarabo-v2",
    "description": "松谷の試作室：困りごと投稿「Komarabo」と尖った作品展示「Waku-Waku Lab」を備えた試作プラットフォーム。Cloudflare Pages＋Hono＋D1で運用。",
    "html_url": "https://github.com/matsutanishimpei/m-komarabo-v2",
    "homepage": "https://d648a9fc.m-komarabo-v2.pages.dev/",
    "language": "HTML",
    "updated_at": "2026-04-24T08:05:54Z",
    "open_issues_count": 0
  },
  {
    "name": "Master",
    "description": "Hono + Vite + Zod を採用した、Cloudflare Workers/D1 対応の型安全フルスタック・モノレポ・テンプレート。AIエージェント（Antigravity/Cursor）による爆速開発を最大限に引き出す設計です。",
    "html_url": "https://github.com/matsutanishimpei/Master",
    "homepage": "",
    "language": "TypeScript",
    "updated_at": "2026-05-19T04:34:27Z",
    "open_issues_count": 0
  },
  {
    "name": "qr-batch-generator",
    "description": "テキストファイルの内容を元に、中央印字付きQRコードを一括生成するRust製ツール。依存関係なしのバイナリ単体で動作し、メイリオ等のWindows標準フォントによる綺麗な日本語描画をサポートしています。",
    "html_url": "https://github.com/matsutanishimpei/qr-batch-generator",
    "homepage": "",
    "language": "Rust",
    "updated_at": "2026-04-08T03:45:45Z",
    "open_issues_count": 0
  },
  {
    "name": "qr-pc-renamer",
    "description": "QRコード読み取りまたは手入力で、WindowsのPC名を簡単に変更するツール。管理者権限で実行し、変更履歴をログ保存。反映には再起動が必要。",
    "html_url": "https://github.com/matsutanishimpei/qr-pc-renamer",
    "homepage": "",
    "language": "Rust",
    "updated_at": "2026-04-08T01:46:28Z",
    "open_issues_count": 0
  },
  {
    "name": "real-wall",
    "description": "要件と制約（壁）からLLMが論点を抽出し、設計者の意思決定を組み込んで設計レポートPDF（ハッシュ付き）を生成する、協働型の設計検討支援ツール。",
    "html_url": "https://github.com/matsutanishimpei/real-wall",
    "homepage": "https://real-wall.pages.dev/",
    "language": "TypeScript",
    "updated_at": "2026-04-08T03:39:01Z",
    "open_issues_count": 0
  },
  {
    "name": "sheets-and-check",
    "description": "説明なし",
    "html_url": "https://github.com/matsutanishimpei/sheets-and-check",
    "homepage": "https://seets-check.pages.dev/",
    "language": "TypeScript",
    "updated_at": "2026-06-10T08:23:22Z",
    "open_issues_count": 0
  },
  {
    "name": "Sleek-Manual-Maker",
    "description": "PC操作（クリック等）を自動記録してスクショ保存し、レビュー後に手順書HTMLをワンクリック生成するWindows向けツール。マルチモニタ/DPI対応。",
    "html_url": "https://github.com/matsutanishimpei/Sleek-Manual-Maker",
    "homepage": "",
    "language": "Rust",
    "updated_at": "2026-04-08T01:57:06Z",
    "open_issues_count": 0
  },
  {
    "name": "table-order",
    "description": "Java 17 と Jakarta Servlet を基盤とした、堅牢なテーブルオーダー・店舗管理システムです。モバイル注文から厨房管理、売上分析までを網羅し、Cloudinary による画像管理や BCrypt を用いたセキュアな認証を実装しています。 特筆すべきは品質面で、Checkstyle および Spotbugs による静的解析を 100% パスし、100 件以上の JUnit テストにより主要なビジネスロジックを網羅しています。開発効率とメンテナビリティを両立させたプロジェクトです。",
    "html_url": "https://github.com/matsutanishimpei/table-order",
    "homepage": "",
    "language": "Java",
    "updated_at": "2026-05-01T01:56:53Z",
    "open_issues_count": 0
  },
  {
    "name": "yojitsu-app",
    "description": "学生の就職活動を「カンバン形式」で見える化して管理するWebアプリ。Cloudflare Workers＋Hono＋D1で動作し、ログインや企業検索、カード操作などを提供。",
    "html_url": "https://github.com/matsutanishimpei/yojitsu-app",
    "homepage": "https://yojitsu-app.dear-old-days.workers.dev/",
    "language": "TypeScript",
    "updated_at": "2026-06-01T06:53:49Z",
    "open_issues_count": 0
  },
  {
    "name": "yojitsuSP",
    "description": "説明なし",
    "html_url": "https://github.com/matsutanishimpei/yojitsuSP",
    "homepage": "https://yojitsu-sp.pages.dev/admin/students",
    "language": "TypeScript",
    "updated_at": "2026-05-19T08:54:27Z",
    "open_issues_count": 0
  },
  {
    "name": "zero-to-one-agile",
    "description": "説明なし",
    "html_url": "https://github.com/matsutanishimpei/zero-to-one-agile",
    "homepage": "",
    "language": "N/A",
    "updated_at": "2026-06-12T05:20:33Z",
    "open_issues_count": 0
  },
  {
    "name": "zero-to-one-git",
    "description": "説明なし",
    "html_url": "https://github.com/matsutanishimpei/zero-to-one-git",
    "homepage": "",
    "language": "N/A",
    "updated_at": "2026-05-25T04:22:43Z",
    "open_issues_count": 0
  },
  {
    "name": "zero-to-one-hono-zod-vite",
    "description": "説明なし",
    "html_url": "https://github.com/matsutanishimpei/zero-to-one-hono-zod-vite",
    "homepage": "",
    "language": "HTML",
    "updated_at": "2026-04-15T04:56:48Z",
    "open_issues_count": 0
  },
  {
    "name": "zero-to-one-react",
    "description": "説明なし",
    "html_url": "https://github.com/matsutanishimpei/zero-to-one-react",
    "homepage": "https://matsutanishimpei.github.io/zero-to-one-react/",
    "language": "TypeScript",
    "updated_at": "2026-05-07T08:41:14Z",
    "open_issues_count": 0
  }
]

# Known stable release details
RELEASES_CACHE = {
    "browser-sensors": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/browser-sensors/releases/tag/v1.0.0"},
    "class-tracking": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/class-tracking/releases/tag/v1.0.0"},
    "family-shopper": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/family-shopper/releases/tag/v1.0.0"},
    "m-komarabo-v2": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/m-komarabo-v2/releases/tag/v1.0.0"},
    "qr-batch-generator": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/qr-batch-generator/releases/tag/v1.0.0"},
    "qr-pc-renamer": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/qr-pc-renamer/releases/tag/v1.0.0"},
    "real-wall": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/real-wall/releases/tag/v1.0.0"},
    "Sleek-Manual-Maker": {"release_tag": "v2.0.0", "release_url": "https://github.com/matsutanishimpei/Sleek-Manual-Maker/releases/tag/v2.0.0"},
    "yojitsu-app": {"release_tag": "v1.0.0", "release_url": "https://github.com/matsutanishimpei/yojitsu-app/releases/tag/v1.0.0"},
}

def fetch_repos_from_api(username):
    repos = []
    page = 1
    while True:
        url = f"https://api.github.com/users/{username}/repos?per_page=100&page={page}"
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        try:
            with urllib.request.urlopen(req, timeout=5) as response:
                data = json.loads(response.read().decode('utf-8'))
                if not data:
                    break
                repos.extend(data)
                if len(data) < 100:
                    break
                page += 1
        except Exception as e:
            print(f"Warning: Could not connect to API ({e}). Using local catalog fallbacks.")
            return REPO_CATALOG
    return repos

def main():
    username = "matsutanishimpei"
    workspace_dir = os.path.dirname(os.path.abspath(__file__))
    
    print("Fetching newest repository data from GitHub...")
    repos = fetch_repos_from_api(username)
    print(f"Loaded {len(repos)} repositories.")
    
    # Save repos.json
    json_path = os.path.join(workspace_dir, "repos.json")
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(repos, f, ensure_ascii=False, indent=2)
    print("- Saved raw JSON backup.")
    
    # Homepage overrides (loaded dynamically from GitHub settings)
    homepage_overrides = {}
    
    processed_repos = []
    cloudflare_repos = []
    other_deployed_repos = []
    no_deploy_repos = []
    
    for r in repos:
        name = r.get("name")
        description = r.get("description") or "説明なし"
        html_url = r.get("html_url")
        homepage = homepage_overrides.get(name) or r.get("homepage") or ""
        language = r.get("language") or "N/A"
        updated_at = r.get("updated_at", "")[:10] # YYYY-MM-DD
        open_issues_count = r.get("open_issues_count", 0)
        
        # Release info from cache
        release_url = ""
        release_tag = ""
        if name in RELEASES_CACHE:
            release_url = RELEASES_CACHE[name]["release_url"]
            release_tag = RELEASES_CACHE[name]["release_tag"]
            
        deploy_type = "none"
        if homepage:
            if "workers.dev" in homepage or "pages.dev" in homepage:
                deploy_type = "cloudflare"
            else:
                deploy_type = "other"
                
        repo_data = {
            "name": name,
            "description": description,
            "html_url": html_url,
            "homepage": homepage,
            "language": language,
            "updated_at": updated_at,
            "deploy_type": deploy_type,
            "release_url": release_url,
            "release_tag": release_tag,
            "open_issues_count": open_issues_count
        }
        processed_repos.append(repo_data)
        
        if deploy_type == "cloudflare":
            cloudflare_repos.append(repo_data)
        elif deploy_type == "other":
            other_deployed_repos.append(repo_data)
        else:
            no_deploy_repos.append(repo_data)
            
    # Write data.js (for offline raw index usage)
    js_path = os.path.join(workspace_dir, "data.js")
    with open(js_path, "w", encoding="utf-8") as f:
        f.write("// Generated automatically from GitHub API\n")
        f.write("const REPO_DATA = ")
        json.dump(processed_repos, f, ensure_ascii=False, indent=2)
        f.write(";\n")
    print("- Saved data.js.")

    # Write dashboard/src/data.ts (for React TypeScript context)
    ts_path = os.path.join(workspace_dir, "dashboard", "src", "data.ts")
    with open(ts_path, "w", encoding="utf-8") as f:
        f.write("// Generated automatically from repos.json\n\n")
        f.write("export interface Repository {\n")
        f.write("  name: string;\n")
        f.write("  description: string;\n")
        f.write("  html_url: string;\n")
        f.write("  homepage: string;\n")
        f.write("  language: string;\n")
        f.write("  updated_at: string;\n")
        f.write("  deploy_type: 'cloudflare' | 'other' | 'none';\n")
        f.write("  release_url: string;\n")
        f.write("  release_tag: string;\n")
        f.write("  open_issues_count: number;\n")
        f.write("}\n\n")
        f.write("export const REPO_DATA: Repository[] = ")
        json.dump(processed_repos, f, ensure_ascii=False, indent=2)
        f.write(";\n")
    print("- Saved dashboard/src/data.ts.")
    
    # Write Markdown file
    md_path = os.path.join(workspace_dir, "repositories.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write(f"# @{username} の GitHub リポジトリ & デプロイ先一覧\n\n")
        f.write("GitHub の公開リポジトリと、Cloudflare などのデプロイ先URLのまとめ一覧です。\n\n")
        
        f.write("## ☁️ Cloudflare デプロイ済みのリポジトリ\n\n")
        if cloudflare_repos:
            f.write("| リポジトリ名 | デプロイ先 URL | 言語 | 説明 | 更新日 |\n")
            f.write("| :--- | :--- | :--- | :--- | :--- |\n")
            for r in cloudflare_repos:
                f.write(f"| [{r['name']}]({r['html_url']}) | [{r['homepage']}]({r['homepage']}) | `{r['language']}` | {r['description']} | {r['updated_at']} |\n")
        else:
            f.write("Cloudflare にデプロイされたリポジトリは見つかりませんでした。\n")
        f.write("\n")
        
        f.write("## 🌐 その他のデプロイ済みのリポジトリ (GitHub Pages等)\n\n")
        if other_deployed_repos:
            f.write("| リポジトリ名 | デプロイ先 URL | 言語 | 説明 | 更新日 |\n")
            f.write("| :--- | :--- | :--- | :--- | :--- |\n")
            for r in other_deployed_repos:
                f.write(f"| [{r['name']}]({r['html_url']}) | [{r['homepage']}]({r['homepage']}) | `{r['language']}` | {r['description']} | {r['updated_at']} |\n")
        else:
            f.write("その他のデプロイ先を持つリポジトリは見つかりませんでした。\n")
        f.write("\n")
        
        f.write("## 📦 デプロイ先未設定・ツール・その他のリポジトリ\n\n")
        if no_deploy_repos:
            f.write("| リポジトリ名 | 最新リリース | 言語 | 説明 | 更新日 |\n")
            f.write("| :--- | :--- | :--- | :--- | :--- |\n")
            for r in no_deploy_repos:
                release_cell = f"[{r['release_tag']}]({r['release_url']})" if r['release_url'] else "-"
                f.write(f"| [{r['name']}]({r['html_url']}) | {release_cell} | `{r['language']}` | {r['description']} | {r['updated_at']} |\n")
        else:
            f.write("その他のリポジトリは見つかりませんでした。\n")
    print("- Saved repositories.md.")
    
    print("\nSynchronized successfully! Refresh the page to see changes.")

if __name__ == "__main__":
    main()
