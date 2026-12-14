import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	setSystemTime,
	spyOn,
	test,
} from "bun:test";
import app from "../index";
import { contribResponseSchema } from "../schemas/contrib";

const from = "2025-01-17T00:00:00Z";
const to = "2026-01-17T23:59:59Z";
const token = "test-token";
const levels = [
	"NONE",
	"FIRST_QUARTILE",
	"SECOND_QUARTILE",
	"THIRD_QUARTILE",
	"FOURTH_QUARTILE",
];
const days = levels.map((contributionLevel, index) => ({
	date: `2026-01-${12 + index}`,
	contributionCount: index,
	contributionLevel,
}));
const expectedData = {
	total: 10,
	weeks: [
		{
			days: [
				{ date: "2026-01-12", count: 0, level: 0 },
				{ date: "2026-01-13", count: 1, level: 1 },
			],
		},
		{
			days: [
				{ date: "2026-01-14", count: 2, level: 2 },
				{ date: "2026-01-15", count: 3, level: 3 },
				{ date: "2026-01-16", count: 4, level: 4 },
			],
		},
	],
};

function githubResponse(
	weeks: unknown[] = [
		{ contributionDays: days.slice(0, 2) },
		{ contributionDays: days.slice(2) },
	],
) {
	return {
		data: {
			user: {
				contributionsCollection: {
					contributionCalendar: {
						totalContributions: 10,
						weeks,
					},
				},
			},
		},
	};
}

const fetchMock = spyOn(globalThis, "fetch");

afterAll(() => fetchMock.mockRestore());

beforeEach(() => {
	setSystemTime(new Date("2026-01-17T12:34:56Z"));
	fetchMock.mockResolvedValue(Response.json(githubResponse()));
});

afterEach(() => {
	fetchMock.mockReset();
	setSystemTime();
});

describe("API", () => {
	test("/contrib は設定されたユーザー・期間・認証情報で取得し、全レベルと週の区切りを JSON で返す", async () => {
		const response = await app.request("/contrib", {}, { GITHUB_TOKEN: token });

		expect(response.status).toBe(200);
		expect(response.headers.get("Content-Type")).toContain("application/json");
		const body = await response.json();
		expect(body).toEqual({
			username: "suzuuuuu09",
			from,
			to,
			...expectedData,
		});
		expect(contribResponseSchema.strict().parse(body)).toEqual(body);

		const [url, options] = fetchMock.mock.calls[0];
		expect(url).toBe("https://api.github.com/graphql");
		expect(options?.method).toBe("POST");
		const headers = new Headers(options?.headers);
		expect(headers.get("Authorization")).toBe(`Bearer ${token}`);
		expect(headers.get("User-Agent")).toBeTruthy();
		expect(headers.get("Content-Type")).toBe("application/json");
		expect(JSON.parse(String(options?.body)).variables).toEqual({
			u: "suzuuuuu09",
			from,
			to,
		});
	});

	test.each([
		{
			name: "HTTP エラー",
			body: githubResponse(),
			status: 401,
		},
		{
			name: "未知のレベル",
			body: githubResponse([
				{ contributionDays: [{ ...days[0], contributionLevel: "UNKNOWN" }] },
			]),
			status: 200,
		},
		{
			name: "数値以外の件数",
			body: githubResponse([
				{ contributionDays: [{ ...days[0], contributionCount: "1" }] },
			]),
			status: 200,
		},
	])("/contrib は $name に対して内部情報を含まない 500 応答を返す", async ({
		body,
		status,
	}) => {
		fetchMock.mockResolvedValue(Response.json(body, { status }));
		const errorLog = spyOn(console, "error").mockImplementation(() => {});

		try {
			const response = await app.request(
				"/contrib",
				{},
				{ GITHUB_TOKEN: token },
			);

			expect(response.status).toBe(500);
			expect(await response.json()).toEqual({
				error: "Failed to fetch contribution data",
			});
		} finally {
			errorLog.mockRestore();
		}
	});
});
