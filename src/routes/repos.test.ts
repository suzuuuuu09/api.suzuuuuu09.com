import { afterAll, afterEach, describe, expect, spyOn, test } from "bun:test";
import app from "../index";
import { reposResponseSchema } from "../schemas/repos";

const token = "test-token";

function githubResponse(overrides: Record<string, unknown> = {}) {
	const repository = {
		name: "public-repo",
		description: "A public repository",
		url: "https://github.com/suzuuuuu09/public-repo",
		homepageUrl: null,
		primaryLanguage: { name: "TypeScript", color: "#3178c6" },
		stargazerCount: 3,
		repositoryTopics: { nodes: [{ topic: { name: "hono" } }] },
		updatedAt: "2026-12-20T00:00:00Z",
		isPrivate: false,
		isArchived: false,
		isFork: false,
		...overrides,
	};
	const privateRepository = {
		...repository,
		name: "secret-private-repo",
		isPrivate: true,
	};

	return {
		data: {
			user: {
				pinnedItems: { nodes: [repository, privateRepository] },
				repositories: { nodes: [repository, privateRepository] },
			},
		},
	};
}

const fetchMock = spyOn(globalThis, "fetch");

afterAll(() => fetchMock.mockRestore());

afterEach(() => {
	fetchMock.mockReset();
});

describe("GitHub repositories API", () => {
	test("/github/repos はリクエストの値を上流へ渡さず、公開リポジトリだけを JSON で返す", async () => {
		fetchMock.mockResolvedValue(Response.json(githubResponse()));

		const response = await app.request(
			"/github/repos?u=someone-else",
			{ headers: { "X-Client": "client-value" } },
			{ GITHUB_TOKEN: token },
		);

		expect(response.status).toBe(200);
		expect(response.headers.get("Content-Type")).toContain("application/json");
		const body = await response.json();
		const publicRepository = {
			name: "public-repo",
			description: "A public repository",
			url: "https://github.com/suzuuuuu09/public-repo",
			homepageUrl: null,
			primaryLanguage: { name: "TypeScript", color: "#3178c6" },
			stargazerCount: 3,
			topics: ["hono"],
			updatedAt: "2026-12-20T00:00:00Z",
		};
		expect(body).toEqual({
			pinned: [publicRepository],
			repositories: [publicRepository],
		});
		expect(reposResponseSchema.strict().parse(body)).toEqual(body);

		const [url, options] = fetchMock.mock.calls[0];
		expect(url).toBe("https://api.github.com/graphql");
		expect(new Headers(options?.headers).has("X-Client")).toBe(false);
		expect(JSON.parse(String(options?.body)).variables).toEqual({
			u: "suzuuuuu09",
		});
	});

	test.each([
		{
			name: "HTTP エラー",
			body: { message: "Bad credentials" },
			status: 401,
			env: { GITHUB_TOKEN: token },
		},
		{
			name: "スキーマ不正",
			body: githubResponse({ stargazerCount: "3" }),
			status: 200,
			env: { GITHUB_TOKEN: token },
		},
		{
			name: "トークン欠落",
			body: githubResponse(),
			status: 200,
			env: {},
		},
	])("/github/repos は $name に対して内部情報を含まない 500 応答を返す", async ({
		body,
		status,
		env,
	}) => {
		fetchMock.mockResolvedValue(Response.json(body, { status }));
		const errorLog = spyOn(console, "error").mockImplementation(() => {});

		try {
			const response = await app.request("/github/repos", {}, env);

			expect(response.status).toBe(500);
			expect(await response.json()).toEqual({
				error: "Failed to fetch repositories",
			});
		} finally {
			errorLog.mockRestore();
		}
	});
});
