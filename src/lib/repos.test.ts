import { afterAll, afterEach, describe, expect, spyOn, test } from "bun:test";
import { FetchError } from "ofetch";
import { ZodError } from "zod";
import { fetchRepos } from "@/lib/repos";

const username = "suzuuuuu09";
const token = "test-token";

function repositoryNode(overrides: Record<string, unknown> = {}) {
	return {
		name: "public-repo",
		description: "A public repository",
		url: "https://github.com/suzuuuuu09/public-repo",
		homepageUrl: "https://example.com",
		primaryLanguage: { name: "TypeScript", color: "#3178c6" },
		stargazerCount: 3,
		repositoryTopics: {
			nodes: [{ topic: { name: "hono" } }, { topic: { name: "api" } }],
		},
		updatedAt: "2026-12-20T00:00:00Z",
		isPrivate: false,
		isArchived: false,
		isFork: false,
		...overrides,
	};
}

function githubResponse(pinned: unknown[], repositories: unknown[]) {
	return {
		data: {
			user: {
				pinnedItems: { nodes: pinned },
				repositories: { nodes: repositories },
			},
		},
	};
}

const fetchMock = spyOn(globalThis, "fetch");

afterAll(() => fetchMock.mockRestore());

afterEach(() => {
	fetchMock.mockReset();
});

describe("fetchRepos", () => {
	test("公開フィールドだけを詰め替え、上流の並び順のまま返す", async () => {
		fetchMock.mockResolvedValue(
			Response.json(
				githubResponse(
					[
						repositoryNode({
							name: "pinned-repo",
							primaryLanguage: { name: "Unknown", color: null },
							diskUsage: 1024,
						}),
					],
					[
						repositoryNode(),
						repositoryNode({
							name: "empty-repo",
							description: null,
							homepageUrl: null,
							primaryLanguage: null,
							repositoryTopics: { nodes: [] },
							updatedAt: "2026-12-01T00:00:00Z",
						}),
					],
				),
			),
		);

		const publicRepo = {
			name: "public-repo",
			description: "A public repository",
			url: "https://github.com/suzuuuuu09/public-repo",
			homepageUrl: "https://example.com",
			primaryLanguage: { name: "TypeScript", color: "#3178c6" },
			stargazerCount: 3,
			topics: ["hono", "api"],
			updatedAt: "2026-12-20T00:00:00Z",
		};
		expect(await fetchRepos(username, token)).toEqual({
			pinned: [
				{
					...publicRepo,
					name: "pinned-repo",
					primaryLanguage: { name: "Unknown", color: null },
				},
			],
			repositories: [
				publicRepo,
				{
					...publicRepo,
					name: "empty-repo",
					description: null,
					homepageUrl: null,
					primaryLanguage: null,
					topics: [],
					updatedAt: "2026-12-01T00:00:00Z",
				},
			],
		});
	});

	test("固定のエンドポイントへ、公開リポジトリに絞ったクエリを Bearer 認証で送る", async () => {
		fetchMock.mockResolvedValue(Response.json(githubResponse([], [])));

		await fetchRepos(username, token);

		const [url, options] = fetchMock.mock.calls[0];
		expect(url).toBe("https://api.github.com/graphql");
		expect(options?.method).toBe("POST");
		const headers = new Headers(options?.headers);
		expect(headers.get("Authorization")).toBe(`Bearer ${token}`);

		const { query, variables } = JSON.parse(String(options?.body));
		expect(variables).toEqual({ u: username });
		expect(query).toContain("pinnedItems(first: 6, types: REPOSITORY)");
		const repositoriesArgs = query.match(/repositories\(([^)]*)\)/)?.[1];
		expect(repositoriesArgs).toContain("privacy: PUBLIC");
		expect(repositoriesArgs).toContain("isFork: false");
		expect(repositoriesArgs).toContain("isArchived: false");
		expect(repositoriesArgs).toContain("ownerAffiliations: OWNER");
		expect(repositoriesArgs).toContain(
			"orderBy: { field: UPDATED_AT, direction: DESC }",
		);
	});

	test("上流が非公開・アーカイブ・フォーク・null を混ぜて返しても除外する", async () => {
		const nodes = [
			repositoryNode({ name: "private-repo", isPrivate: true }),
			repositoryNode({ name: "archived-repo", isArchived: true }),
			repositoryNode({ name: "forked-repo", isFork: true }),
			null,
			repositoryNode(),
		];
		fetchMock.mockResolvedValue(Response.json(githubResponse(nodes, nodes)));

		const result = await fetchRepos(username, token);

		expect(result.pinned.map((repo) => repo.name)).toEqual([
			"archived-repo",
			"forked-repo",
			"public-repo",
		]);
		expect(result.repositories.map((repo) => repo.name)).toEqual([
			"public-repo",
		]);
	});

	test.each([
		{
			name: "pinned の isPrivate 欠落",
			body: githubResponse([repositoryNode({ isPrivate: undefined })], []),
		},
		{
			name: "repositories の isPrivate 欠落",
			body: githubResponse([], [repositoryNode({ isPrivate: undefined })]),
		},
		{
			name: "数値以外のスター数",
			body: githubResponse([], [repositoryNode({ stargazerCount: "3" })]),
		},
		{
			name: "GraphQL エラー",
			body: { data: null, errors: [{ message: "Something went wrong" }] },
		},
	])("$name の場合は ZodError を投げる", async ({ body }) => {
		fetchMock.mockResolvedValue(Response.json(body));

		await expect(fetchRepos(username, token)).rejects.toThrow(ZodError);
	});

	test("HTTP エラー時は再試行せずに FetchError を投げる", async () => {
		fetchMock.mockResolvedValue(
			Response.json({ message: "Service Unavailable" }, { status: 503 }),
		);

		await expect(fetchRepos(username, token)).rejects.toThrow(FetchError);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	test("トークンが空の場合は上流を呼び出さずにエラーを投げる", async () => {
		await expect(fetchRepos(username, "")).rejects.toThrow(
			"GITHUB_TOKEN is required",
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
