import type { Context } from "hono";

// キャッシュの保存時間(時間)
export const CACHE_MAX_TIME = 1;

// 既定のキーは URL 全体なので、クエリや %エンコードを変えるだけでキャッシュを避けられてしまう。
// ホスト名と、ルートの照合に使われたデコード済みのパスだけをキーにする。
const keyGenerator = (c: Context) =>
	`https://${new URL(c.req.url).hostname}${c.req.path}`;

const GITHUB_USERNAME = "suzuuuuu09";

export const CONTRIB_CONFIG = {
	USERNAME: GITHUB_USERNAME,
	CACHE: {
		cacheName: "contrib-cache",
		cacheControl: `public, max-age=${CACHE_MAX_TIME * 3600}`,
		keyGenerator,
	},
} as const;

export const REPOS_CONFIG = {
	USERNAME: GITHUB_USERNAME,
	CACHE: {
		cacheName: "repos-cache",
		cacheControl: `public, max-age=${CACHE_MAX_TIME * 3600}`,
		keyGenerator,
	},
} as const;

export const WAKATIME_CONFIG = {
	CACHE: {
		cacheName: "wakatime-cache",
		cacheControl: `public, max-age=${CACHE_MAX_TIME * 3600}`,
		keyGenerator,
	},
} as const;
