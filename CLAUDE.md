# CLAUDE.md

## Project Overview

ポケモンカードゲームのデッキコードを入力し、公式サイトのデッキレシピ画像を表示するReact 19 + TypeScript + Vite+アプリケーション。単体入力とExcelコピー対応の一括入力をサポート。デッキ一覧と表示設定はlocalStorageに保存する（サーバーなし）。

## Deploy

Cloudflare Workers（静的アセット配信）にデプロイ。GitHub連携（Workers Builds）により、mainブランチへのpush時にCloudflareが自動ビルド・デプロイする。

- ビルドコマンド: なし。デプロイコマンド（本番: `pnpm deploy`、プレビュー: `pnpm cf previews deploy`）がビルドも実行するため、設定すると二重にビルドされる
- 出力ディレクトリ: `.cloudflare/output`（`@cloudflare/vite-plugin`が生成）
- Workerの設定（SPAフォールバック・observabilityなど）: `cloudflare.config.ts`
- 手動デプロイ: `pnpm deploy`（`cf deploy`。ビルドも実行）
- Node.jsバージョン: `.node-version` で一元管理（mise・Cloudflare・GitHub Actionsが参照）。`package.json`の`devEngines` / `engines`や`mise.toml`では指定しない

## CI

- mainへのPRでは`check`（`pnpm check`）・`react-doctor`（GitHub Actions）・`Workers Builds: pokemontcgjpdeckviewer`（プレビュービルド）が実行される。`pnpm check`が通ってもCloudflareのビルドだけ失敗することがあるので、依存更新時は`pnpm build`も確認する
- mainのマージ方法はmerge commitのみ

## Configuration Notes

- **Vite+**: Vite / Oxlint / Oxfmt を統合したツールチェーン（`vite-plus`、CLIは`vp`）。設定は`vite.config.ts`に集約し、`defineConfig`は`vite-plus`からimportする
  - **Git hooks**: `vp hooks`で管理。pre-commit（`.vite-hooks/pre-commit`）で`vp staged`を実行し、`vite.config.ts`の`staged`に従いステージ済みファイルのフォーマットのみチェック。`prepare`スクリプト（`vp config`）でインストールされる。一時的にスキップする場合は`VP_GIT_HOOKS=0`
- **pnpm**（`pnpm-workspace.yaml`）:
  - Vite+公式ドキュメントの構成に従い、`catalog`で`vite-plus`と`vite`（`npm:@voidzero-dev/vite-plus-core`のエイリアス）のバージョンを管理し、`overrides`で依存パッケージの`vite`もvite-plus-coreに統一する。`package.json`の`vite-plus`は`catalog:`を指定する
    - `vite-plus`とvite-plus-coreは必ず同時に、対応するバージョンへ手動で更新する（ずれるとビルドが壊れる）。Dependabotは`npm:`エイリアスを更新できないため、`vite-plus`と`@vitejs/*`は対象外にしている（`.github/dependabot.yml`）
    - viteのクライアント型は`vite-plus/client`を参照する（`src/vite-env.d.ts`）
  - `minimumReleaseAge`（7日）を設定。公開直後のバージョンはインストールできない。ただしVite+関連（`vite-plus`・`@voidzero-dev/*`・oxlint・oxfmt・tsrs・vitestなど）は`minimumReleaseAgeExclude`で除外している

## Development Guidelines

- **新しいURL/キー/設定** → `src/constants/`に追加し、`index.ts`でre-export
- **新しい型定義** → `src/types/`にドメイン別で追加し、`index.ts`でre-export
- **ビジネスロジック** → `useDeckManager`または専用hookを通す
- **ユーティリティ関数** → 副作用なしの純粋関数として`src/utils/`に配置
- **新しいhook** → `[State, Actions]`タプルを返すパターンに従う
- **コンポーネント最適化** → presentationalコンポーネントは`React.memo()`、イベントハンドラーは`useCallback()`を使用
- **useEffect内でのsetState** → 禁止（`react-hooks/set-state-in-effect`相当）。`vite.config.ts`のlintルールでは有効化していないため、レビューで注意しrefベースのパターンで代替
- **クリック可能な非ボタン要素** → `role="button"` / `tabIndex={0}` / `onKeyDown`（Enter/Space）を付与してアクセシビリティを確保
- **render\* インライン関数** → コンポーネント外の名前付きコンポーネントに分離（React reconciliationの安定性のため）
