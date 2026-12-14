import { afterAll, afterEach, describe, expect, spyOn, test } from "bun:test";
import { fetchWakaTimeStats, WakaTimePendingError } from "@/lib/wakatime";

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

describe("fetchWakaTimeStats", () => {
	test("Basic 認証で last_7_days の統計を取得し、projects と machines を除外して返す", async () => {
		fetchMock.mockResolvedValue(Response.json(wakaTimeResponse()));

		const result = await fetchWakaTimeStats(apiKey);

		expect(result).toEqual({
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
		expect("projects" in result).toBe(false);
		expect("machines" in result).toBe(false);

		const [url, options] = fetchMock.mock.calls[0];
		expect(url).toBe(
			"https://api.wakatime.com/api/v1/users/current/stats/last_7_days",
		);
		expect(options?.method).toBe("GET");
		const headers = new Headers(options?.headers);
		expect(headers.get("Authorization")).toBe(`Basic ${btoa(apiKey)}`);
	});

	test("HTTP 202 Accepted の場合は WakaTimePendingError を投げる", async () => {
		fetchMock.mockResolvedValue(
			Response.json({ data: { status: "pending_update" } }, { status: 202 }),
		);

		await expect(fetchWakaTimeStats(apiKey)).rejects.toThrow(
			WakaTimePendingError,
		);
	});

	test("HTTP 200 でも is_up_to_date が false の場合は WakaTimePendingError を投げる", async () => {
		fetchMock.mockResolvedValue(
			Response.json({
				data: {
					is_up_to_date: false,
					status: "pending_update",
				},
			}),
		);

		await expect(fetchWakaTimeStats(apiKey)).rejects.toThrow(
			WakaTimePendingError,
		);
	});

	test("HTTP エラー時は通常のエラーを投げる", async () => {
		fetchMock.mockResolvedValue(
			Response.json({ error: "Unauthorized" }, { status: 401 }),
		);

		try {
			await fetchWakaTimeStats(apiKey);
			throw new Error("Expected fetchWakaTimeStats to reject");
		} catch (error) {
			expect(error).not.toBeInstanceOf(WakaTimePendingError);
		}
	});

	test("スキーマ不正時はエラーを投げる", async () => {
		fetchMock.mockResolvedValue(
			Response.json(wakaTimeResponse({ total_seconds: "36000" })),
		);

		try {
			await fetchWakaTimeStats(apiKey);
			throw new Error("Expected fetchWakaTimeStats to reject");
		} catch (error) {
			expect(error).not.toBeInstanceOf(WakaTimePendingError);
		}
	});

	test("API キーが空の場合はエラーを投げる", async () => {
		await expect(fetchWakaTimeStats("")).rejects.toThrow(
			"WAKATIME_API_KEY is required",
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
