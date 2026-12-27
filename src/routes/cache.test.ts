import { afterAll, afterEach, expect, spyOn, test } from "bun:test";

// cache() は読み込み時に caches の有無を判定するため、app より先に用意する。
// 他のファイルが caches なしで読み込んだ app を共有しないよう、`--isolate` を付けて実行する。
const storedResponses = new Map<string, Response>();

Object.assign(globalThis, {
	caches: {
		open: async (cacheName: string) => {
			const toEntryKey = (url: string) => `${cacheName} ${new URL(url).href}`;

			return {
				match: async (url: string) =>
					storedResponses.get(toEntryKey(url))?.clone(),
				put: async (url: string, response: Response) => {
					storedResponses.set(toEntryKey(url), response);
				},
			};
		},
	},
});

const { default: app } = await import("../index");

const fetchMock = spyOn(globalThis, "fetch");

afterAll(() => fetchMock.mockRestore());

afterEach(() => {
	fetchMock.mockReset();
});

test.each([
	{
		route: "/contrib",
		urls: [
			"/contrib",
			"/contrib?v=1",
			"/contrib?v=2",
			"/%63ontrib",
			"/contri%62?v=1",
			"https://localhost:8443/contrib",
		],
		upstreamBody: {
			data: {
				user: {
					contributionsCollection: {
						contributionCalendar: { totalContributions: 10, weeks: [] },
					},
				},
			},
		},
	},
	{
		route: "/github/contrib",
		urls: [
			"/github/contrib",
			"/github/contrib?v=1",
			"/github/contrib?v=2",
			"/%67ithub/contrib",
			"/github/contri%62?v=1",
			"https://localhost:8443/github/contrib",
		],
		upstreamBody: {
			data: {
				user: {
					contributionsCollection: {
						contributionCalendar: { totalContributions: 10, weeks: [] },
					},
				},
			},
		},
	},
	{
		route: "/github/repos",
		urls: [
			"/github/repos",
			"/github/repos?v=1",
			"/github/repos?v=2",
			"/%67ithub/repos",
			"/github/repo%73?v=1",
			"https://localhost:8443/github/repos",
		],
		upstreamBody: {
			data: {
				user: {
					pinnedItems: { nodes: [] },
					repositories: { nodes: [] },
				},
			},
		},
	},
	{
		route: "/wakatime",
		urls: [
			"/wakatime",
			"/wakatime?v=1",
			"/wakatime?v=2",
			"/%77akatime",
			"/wakatim%65?v=1",
			"https://localhost:8443/wakatime",
		],
		upstreamBody: {
			data: {
				range: "last_7_days",
				start: "2026-12-07T00:00:00Z",
				end: "2026-12-14T23:59:59Z",
				total_seconds: 36000,
				daily_average: 5142.85,
				human_readable_total: "10 hrs",
				human_readable_daily_average: "1 hr 25 mins",
				is_up_to_date: true,
				languages: [],
				editors: [],
				operating_systems: [],
			},
		},
	},
])("$route は URL の書き方を変えて呼んでも、上流を 1 回だけ呼び出して同じ内容を返す", async ({
	urls,
	upstreamBody,
}) => {
	fetchMock.mockImplementation((async () =>
		Response.json(upstreamBody)) as unknown as typeof fetch);
	const bodies: string[] = [];

	for (const url of urls) {
		const cacheWrites: Promise<unknown>[] = [];
		const response = await app.request(
			url,
			{},
			{ GITHUB_TOKEN: "test-token", WAKATIME_API_KEY: "test-token" },
			{
				waitUntil: (promise) => cacheWrites.push(promise),
				passThroughOnException: () => {},
				props: {},
			},
		);
		await Promise.all(cacheWrites);

		expect(response.status).toBe(200);
		expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600");
		bodies.push(await response.text());
	}

	expect(new Set(bodies).size).toBe(1);
	expect(fetchMock).toHaveBeenCalledTimes(1);
});
