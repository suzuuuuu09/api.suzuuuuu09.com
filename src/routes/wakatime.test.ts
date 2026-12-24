import { afterAll, afterEach, describe, expect, spyOn, test } from "bun:test";
import app from "../index";
import { wakaTimeResponseSchema } from "../schemas/wakatime";

const apiKey = "waka_test_api_key";

function wakaTimeResponse(overrides: Record<string, unknown> = {}) {
	return {
		data: {
			range: "last_7_days",
			start: "2026-12-07T00:00:00Z",
			end: "2026-12-14T23:59:59Z",
			total_seconds: 36000,
			daily_average: 5142.85,
			human_readable_total: "10 hrs",
			human_readable_daily_average: "1 hr 25 mins",
			is_up_to_date: true,
			languages: [
				{
					name: "TypeScript",
					total_seconds: 25200,
					percent: 70,
					text: "7 hrs",
				},
			],
			editors: [
				{
					name: "Neovim",
					total_seconds: 36000,
					percent: 100,
					text: "10 hrs",
				},
			],
			operating_systems: [
				{
					name: "Linux",
					total_seconds: 36000,
					percent: 100,
					text: "10 hrs",
				},
			],
			projects: [
				{
					name: "secret-private-repo",
					total_seconds: 36000,
					percent: 100,
					text: "10 hrs",
				},
			],
			machines: [
				{
					name: "my-personal-laptop",
					total_seconds: 36000,
					percent: 100,
					text: "10 hrs",
				},
			],
			...overrides,
		},
	};
}

const fetchMock = spyOn(globalThis, "fetch");

afterAll(() => fetchMock.mockRestore());

afterEach(() => {
	fetchMock.mockReset();
});

describe("WakaTime API", () => {
	test("/wakatime は last_7_days の統計を JSON で返し、projects と machines を含めない", async () => {
		fetchMock.mockResolvedValue(Response.json(wakaTimeResponse()));

		const response = await app.request(
			"/wakatime",
			{},
			{ WAKATIME_API_KEY: apiKey },
		);

		expect(response.status).toBe(200);
		expect(response.headers.get("Content-Type")).toContain("application/json");
		const json = await response.json();
		expect(json).toEqual({
			range: "last_7_days",
			start: "2026-12-07T00:00:00Z",
			end: "2026-12-14T23:59:59Z",
			totalSeconds: 36000,
			dailyAverageSeconds: 5142.85,
			humanReadableTotal: "10 hrs",
			humanReadableDailyAverage: "1 hr 25 mins",
			languages: [
				{
					name: "TypeScript",
					totalSeconds: 25200,
					percent: 70,
					text: "7 hrs",
				},
			],
			editors: [
				{
					name: "Neovim",
					totalSeconds: 36000,
					percent: 100,
					text: "10 hrs",
				},
			],
			operatingSystems: [
				{
					name: "Linux",
					totalSeconds: 36000,
					percent: 100,
					text: "10 hrs",
				},
			],
		});
		expect("projects" in json).toBe(false);
		expect("machines" in json).toBe(false);
		expect(wakaTimeResponseSchema.strict().parse(json)).toEqual(json);

		const [url, options] = fetchMock.mock.calls[0];
		expect(url).toBe(
			"https://api.wakatime.com/api/v1/users/current/stats/last_7_days",
		);
		expect(options?.method).toBe("GET");
		const headers = new Headers(options?.headers);
		expect(headers.get("Authorization")).toBe(`Bearer ${apiKey}`);
	});

	test.each([
		{
			name: "HTTP 202 Accepted",
			body: { data: { status: "pending_update" } },
			status: 202,
		},
		{
			name: "is_up_to_date が false",
			body: { data: { is_up_to_date: false, status: "pending_update" } },
			status: 200,
		},
	])("/wakatime は $name のときに 503 と Cache-Control: no-store を返す", async ({
		body,
		status,
	}) => {
		fetchMock.mockResolvedValue(Response.json(body, { status }));

		const response = await app.request(
			"/wakatime",
			{},
			{ WAKATIME_API_KEY: apiKey },
		);

		expect(response.status).toBe(503);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect(await response.json()).toEqual({
			error: "WakaTime stats are currently being calculated",
		});
	});

	test.each([
		{
			name: "HTTP エラー",
			body: { error: "Unauthorized" },
			status: 401,
		},
		{
			name: "レート制限",
			body: { error: "Too Many Requests" },
			status: 429,
		},
		{
			name: "スキーマ不正",
			body: wakaTimeResponse({ total_seconds: "36000" }),
			status: 200,
		},
	])("/wakatime は $name に対して上流を再度呼び出さず、内部情報を含まない 500 応答を返す", async ({
		body,
		status,
	}) => {
		fetchMock.mockResolvedValue(Response.json(body, { status }));
		const errorLog = spyOn(console, "error").mockImplementation(() => {});

		try {
			const response = await app.request(
				"/wakatime",
				{},
				{ WAKATIME_API_KEY: apiKey },
			);

			expect(response.status).toBe(500);
			expect(await response.json()).toEqual({
				error: "Failed to fetch WakaTime stats",
			});
			expect(fetchMock).toHaveBeenCalledTimes(1);
		} finally {
			errorLog.mockRestore();
		}
	});
});
