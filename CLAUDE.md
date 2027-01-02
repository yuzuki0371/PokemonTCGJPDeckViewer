# CLAUDE.md

## Project Overview

ポケモンカードゲームのデッキコードを入力し、公式サイトのデッキレシピ画像を表示するReact 19 + TypeScript + Vite+アプリケーション。単体入力とExcelコピー対応の一括入力をサポート。デッキ一覧と表示設定はlocalStorageに保存する（サーバーなし）。

## Deploy

Cloudflare Workers（静的アセット配信）にデプロイ。GitHub連携（Workers Builds）により、mainブランチへのpush時にCloudflareが自動ビルド・デプロイする。

- ビルドコマンド: なし。デプロイコマンド（本番: `pnpm cf deploy`、プレビュー: `pnpm cf previews deploy`）がビルドも実行するため、設定すると二重にビルドされる
- 出力ディレクトリ: `.cloudflare/output`（`@cloudflare/vite-plugin`が生成）
- Workerの設定（SPAフォールバック・observabilityなど）: `cloudflare.config.ts`
- 手動デプロイ: 本番は`vp run deploy`、プレビューは`vp run deploy:preview`（どちらもビルドも実行）。`pnpm deploy`はpnpmの組み込みコマンドが優先されるため使わない
- Node.jsバージョン: `.node-version` で一元管理（mise・Cloudflare・GitHub Actionsが参照）。`package.json`の`devEngines` / `engines`や`mise.toml`では指定しない

## CI

- mainへのPRでは`check`（`setup-vp`で環境構築し`vp check`を実行）・`react-doctor`（GitHub Actions）・`Workers Builds: pokemontcgjpdeckviewer`（プレビュービルド）が実行される。`vp check`が通ってもCloudflareのビルドだけ失敗することがあるので、依存更新時は`vp build`も確認する
- mainのマージ方法はmerge commitのみ

## Configuration Notes

- **Vite+**: Vite / Oxlint / Oxfmt を統合したツールチェーン（`vite-plus`、CLIは`vp`）。設定は`vite.config.ts`に集約し、`defineConfig`は`vite-plus`からimportする
  - **Lint**: `@cloudflare/oxlint-config`（`/vite-plus`エントリ）を`extends`し、プロジェクト固有のルールだけを`rules` / `overrides`に追加する。`env`と`ignorePatterns`は`extends`では引き継がれないため明示的に指定する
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
- **useEffect内でのsetState** → 禁止（lintの`react/set-state-in-effect`で検出）。refベースのパターンなどで代替
- **クリック可能な非ボタン要素** → `role="button"` / `tabIndex={0}` / `onKeyDown`（Enter/Space）を付与してアクセシビリティを確保
- **render\* インライン関数** → コンポーネント外の名前付きコンポーネントに分離（React reconciliationの安定性のため）

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Built-in Commands vs Scripts

`vp <name>` runs a built-in command. `vp run <name>` runs a `package.json` script or a `vite.config.ts` task. Scripts cannot overwrite built-ins, so `vp dev` and `vp run dev` may do different things. Check `package.json` and `vite.config.ts` first, and run `vp run <name>` when the project defines a script or task with that name.

## Imports

Import `defineConfig` from `vite-plus` in `vite.config.ts`. Import test APIs (`describe`, `it`/`test`, `expect`, `vi`, hooks) from `vite-plus/test`, not from `vitest` or `@jest/globals`. A single `vite-plus` install provides them; `vp test` resolves its bundled Vitest 5 even if `vitest` is not in `package.json`, so run `tsc` and `vp lint` to catch leftover `vitest` imports that npm hoisting masks.

- Keep test configuration in the `test` block of `vite.config.ts` and remove `vitest.config.*` — Vitest loads `vitest.config.*` before `vite.config.ts` and ignores `test` settings in `vite.config.ts` while it exists.
- Custom matchers (`expect.extend`): declare methods directly on `interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown>` inside `declare module 'vite-plus/test'` with `import 'vite-plus/test'`. Keeping `declare module 'vitest'` requires a direct `vitest` dependency pinned to Vite+'s exact bundled version. Return `R` for synchronous matchers and `Promise<void>` for asynchronous matchers. Avoid legacy `Assertion<T>` declarations that return the received type, `unknown` or `any`. Keep generic defaults identical or `tsc` reports `TS2428`.
- Register jest-dom matchers with `import '@testing-library/jest-dom/vitest'` in a file listed in `test.setupFiles` or in each test file that uses them. The root entry targets Jest. For type checking, include the TypeScript setup file in `tsconfig.json` or add `@testing-library/jest-dom/vitest` to `compilerOptions.types`. The `types` entry loads declarations only. With jest-dom `<8` or `TS2428`/`TS2320` in `node_modules` `.d.ts` files, set `skipLibCheck: true` and verify matcher types in `.ts` files with `@ts-expect-error` probes. For global test types without a direct `vitest` dependency, use `"vite-plus/test/globals"` in `tsconfig.json` `types` instead of `"vitest/globals"`.
- Migrating from Jest? Follow `node_modules/vite-plus/docs/guide/migrate-jest.md`: `vp migrate` does not convert Jest tests or config. Move `jest.config.*` into `test` in `vite.config.ts` (merge `setupFiles` + `setupFilesAfterEnv` into `test.setupFiles`), convert `jest.*` to `vi` from `vite-plus/test`, rewrite `moduleNameMapper` aliases/extension regexes (anchor with `^.*` and absolute paths), remove `'jest'` from `tsconfig` `types`, and uninstall `jest`, `ts-jest`/`babel-jest`, `@types/jest`, and `jest-environment-*`.

## Running Scripts

Run TypeScript and JavaScript files with `vpx <file>`, for example `vpx ./scripts/seed.ts --dry-run`. It handles enums, decorators, JSX, and tsconfig `paths`, so do not add `tsx` or `ts-node` to run scripts. `vpx --watch <file>` reruns the file when a file it uses changes, in place of `tsx watch`. `vp node <file>` runs plain Node.js.

## Tool Versions

Run `vp toolchain` to show versions and relationships in the active Vite+
release. Add a tool name to select part of the graph. For example, run
`vp toolchain vite`. Use `--global` to ignore the local `vite-plus` package. Use
`vp why <package>` to show the package-manager dependency graph.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->
