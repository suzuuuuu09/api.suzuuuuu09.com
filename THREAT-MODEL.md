# Threat model: api.suzuuuuu09.com
<!-- threat-model-format: 1 -->

下書き。所有者の確認が済むまで、`(assumed)` の付いた記述は推測として扱う。

## System
Cloudflare Workers で動く、個人用の読み取り専用 HTTP API。所有者 1 人の GitHub コントリビューション、GitHub の Pinned リポジトリと公開リポジトリの一覧、WakaTime 統計を公開する。
認証、ユーザーアカウント、データベース、書き込み操作はない。運用者は所有者 1 人のみ。
本番はカスタムドメイン `api.suzuuuuu09.com` でインターネットに公開される (assumed)。
`wrangler.toml` に `routes` と `workers_dev` の指定がないため、`workers.dev` の URL でも同じコードに到達できる (assumed)。
Workers Builds の Previews を使い、Preview URL は Cloudflare Access で保護していない (assumed)。
出荷しないもの: `src/**/*.test.ts`、`.serena/`、`README.md`、`TODO.md`。

## Principals
- P1 匿名クライアント: インターネット上の誰でも。Controls: メソッド、パス、クエリ、ヘッダー、ボディ、リクエストの量と頻度。Trusted for: nothing。
- P2 上流 API: GitHub GraphQL API と WakaTime API。Controls: レスポンスのステータスと本文。Trusted for: 統計値とリポジトリ情報の内容。レスポンスの形は信頼しない。
- P3 第三者コードの配布元: npm パッケージの公開者、`/docs` のスクリプトを配信する jsDelivr。Controls: 依存パッケージと Swagger UI の中身。Trusted for: 所有者が選んだバージョンの動作。
- P4 外部のプルリクエスト作成者: 公開リポジトリをフォークした誰でも。Controls: CI が実行するブランチのコード。Trusted for: nothing。
- P5 所有者: リポジトリ、Cloudflare アカウント、シークレットの管理者。Controls: コード、設定、シークレット。Trusted for: すべて。

## Assets
- A1 `GITHUB_TOKEN`: 漏えいすると、所有者としてトークンの権限の範囲で GitHub を操作される。
- A2 `WAKATIME_API_KEY`（個人用 OAuth トークン）: 漏えいすると、所有者の WakaTime データを読まれる。
- A3 A1 と A2 に紐づく上流 API の利用枠: 使い切られるとこの API が応答できなくなる。GitHub の枠はユーザー単位なので、所有者の他のツールにも影響する。
- A4 公開を意図しない活動データ: WakaTime のプロジェクト名とマシン名、非公開リポジトリに関する情報。
- A5 `/docs` を開いた人のブラウザーと、このオリジンに対する信用。
- A6 デプロイ権限: 奪われると、任意のコードを本番で実行され、A1 と A2 も失う。

## Wanted
- W1 匿名クライアントが A1 または A2 の値を、レスポンス、エラー、公開仕様から得られる (assumed)。Where: S1, S2, S3。Why: 所有者のアカウントに直接影響する。
- W2 A4 のデータが公開レスポンスに含まれる (assumed)。Where: S1, S2。Why: 公開後は取り消せない。
- W3 匿名クライアントが上流への送信先、ヘッダー、クエリ変数を変えられる (assumed)。Where: S1, S2。Why: 所有者のトークンで任意の問い合わせができる。
- W4 1 台の匿名クライアントが少ない労力で A3 を使い切れる (assumed)。Where: S1, S2。Why: 影響がこの API の外に及ぶ。
- W5 外部のプルリクエストまたは依存パッケージの変更が、シークレットかデプロイ権限に届く (assumed)。Where: S4。Why: A6 を失う。
- W6 `/docs` で、所有者が選んでいないスクリプトが動く (assumed)。Where: S3。Why: 訪問者は所有者のドメインを信用して開く。

## Not wanted

## Validation
- V1 匿名クライアントが送るリクエストと、そこから影響を受ける処理までの経路をファイルと行で示す (assumed)。
- V2 上流の利用枠に関する指摘は、クライアントのリクエスト数に対する上流リクエスト数で示す (assumed)。
- V3 公開済みの環境や実際の上流 API には試行しない。上流をモックして確認する (assumed)。テストは `bun run test`、静的検査は `bunx biome check ./`。

## Surfaces
### S1 公開データのルート
- paths: `src/routes/**`, `src/consts.ts`
- reached by: P1
- input: `GET /github/contrib`、`GET /github/repos`、`GET /wakatime`、非推奨の `GET /contrib` のパス、クエリ、ヘッダー。ハンドラーはこれらの値を読まない。`cache()` はホスト名とデコード済みのパスだけをキーに使う。
- invariants:
  - I1 対象の GitHub ユーザーは定数で決まり、リクエストからは変えられない。Enforced: `src/consts.ts` `CONTRIB_CONFIG.USERNAME` と `REPOS_CONFIG.USERNAME`。
  - I2 失敗時のレスポンスは固定の文言だけを返し、例外の内容を含めない。Enforced: `src/routes/contrib.ts`、`src/routes/repos.ts`、`src/routes/wakatime.ts` の `catch`。
  - I3 成功レスポンスは `public, max-age=3600` でキャッシュに保存する。全員に同じ内容を返せるデータだけを扱う。Enforced: `src/routes/contrib.ts`、`src/routes/repos.ts`、`src/routes/wakatime.ts` の `cache()`。
- sinks: 所有者のトークンを使う上流リクエスト、共有キャッシュへの書き込み、`console.error`。

### S2 上流 API クライアント
- paths: `src/lib/**`, `src/schemas/**`, `src/types/**`
- reached by: P1, P2
- input: P2 のレスポンス本文とステータス。P1 が決められるのは呼び出しの発生だけ。
- invariants:
  - I4 トークンは固定の HTTPS ホストにだけ、`Authorization` ヘッダーで送る。Enforced: `src/lib/contrib.ts` `fetchContribData`、`src/lib/repos.ts` `fetchRepos`、`src/lib/wakatime.ts` `WAKATIME_STATS_URL`。
  - I5 上流のレスポンスは Zod で検証してから使う。Enforced: `src/lib/contrib.ts` `contribSchema.parse`、`src/lib/repos.ts` `reposSchema.parse`、`src/lib/wakatime.ts` `wakaTimeStatsSchema.parse`。
  - I6 公開するフィールドは 1 つずつ明示して詰め替える。上流のオブジェクトをそのまま返さず、`projects` と `machines` は含めない。Enforced: `src/lib/contrib.ts` `fetchContribData`、`src/lib/repos.ts` `toRepository`、`src/lib/wakatime.ts` `fetchWakaTimeStats` と `mapStatItems`。
  - I12 非公開リポジトリは公開しない。`repositories` は GraphQL の引数で公開リポジトリに絞り、Pinned と `repositories` のどちらも `isPrivate` が `false` のものだけを返す。`isPrivate` が欠けたレスポンスは I5 の検証で失敗する。Enforced: `src/lib/repos.ts` `REPOS_QUERY` と `selectPublic`、`src/schemas/repos.ts` `reposSchema`。
- sinks: `api.github.com` と `api.wakatime.com` への認証付きリクエスト、公開レスポンス。

### S3 API ドキュメント
- paths: `src/index.ts`, `src/stubs/**`
- reached by: P1, P3
- input: `GET /openapi.json` と `GET /docs` へのリクエスト、CDN が返す Swagger UI のスクリプトとスタイル。
- invariants:
  - I7 `/openapi.json` は静的なルート定義だけから生成し、環境変数やリクエストの値を含めない。Enforced: `src/index.ts` `openAPIRouteHandler`。
  - I8 `/docs` が読み込む仕様の URL は固定で、リクエストの値を HTML に埋め込まない。Enforced: `src/index.ts` `swaggerUI`。
- sinks: 訪問者のブラウザーでのスクリプト実行。

### S4 ビルド、CI、デプロイ設定
- paths: `wrangler.toml`, `package.json`, `bun.lock`, `tsconfig.json`, `biome.json`, `.github/workflows/**`, `.gitignore`
- reached by: P3, P4
- input: プルリクエストのコード、依存パッケージ、GitHub Actions のアクション。
- invariants:
  - I9 CI は `pull_request` で起動し、ワークフローからシークレットを参照しない。Enforced: `.github/workflows/ci.yml` `on` と `jobs.ci`。
  - I10 CI の依存パッケージは、整合性ハッシュを持つロックファイルどおりに入れる。Enforced: `.github/workflows/ci.yml` `bun install --frozen-lockfile`、`bun.lock`。
  - I11 ローカルのシークレットファイルは Git の管理対象にしない。Enforced: `.gitignore` `.dev.vars` と `.env*`。
- sinks: 本番へのデプロイ、CI 上でのコード実行。

## Global invariants
- G1 シークレットの値をリポジトリに置かず、Workers のバインディングから受け取る。Enforced: `src/routes/contrib.ts` `Env`、`src/routes/repos.ts` `Env`、`src/routes/wakatime.ts` `Env`。
- G2 状態を変更する操作を公開しない。公開ルートは `GET` だけ。Enforced: `src/index.ts`、`src/routes/contrib.ts`、`src/routes/repos.ts`、`src/routes/wakatime.ts` のルート登録。
