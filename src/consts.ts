// キャッシュの保存時間(時間)
export const CACHE_MAX_TIME = 1;

export const CONTRIB_CONFIG = {
	USERNAME: "suzuuuuu09",
	CACHE: {
		cacheName: "contrib-cache",
		cacheControl: `public, max-age=${CACHE_MAX_TIME * 3600}`,
	},
} as const;

export const WAKATIME_CONFIG = {
	CACHE: {
		cacheName: "wakatime-cache",
		cacheControl: `public, max-age=${CACHE_MAX_TIME * 3600}`,
	},
} as const;
