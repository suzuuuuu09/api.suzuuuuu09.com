import { describe, expect, test } from "bun:test";
import app from "./index";
import { contribResponseSchema } from "./schemas/contrib";
import { reposResponseSchema } from "./schemas/repos";
import { wakaTimeResponseSchema } from "./schemas/wakatime";

describe("OpenAPI", () => {
	test("/openapi.json は /contrib と /wakatime のパスを含み、/docs は HTML を返す", async () => {
		const openapiResponse = await app.request("/openapi.json");

		expect(openapiResponse.status).toBe(200);
		const spec = await openapiResponse.json();
		expect(spec.openapi).toBe("3.1.0");
		expect(spec.paths["/contrib"].get).toBeDefined();
		expect(spec.paths["/wakatime"].get).toBeDefined();

		const contribResponses = spec.paths["/contrib"].get.responses;
		expect(Object.keys(contribResponses)).toEqual(["200", "500"]);
		const contrib200Properties =
			contribResponses["200"].content["application/json"].schema.properties;
		expect(Object.keys(contrib200Properties)).toEqual(
			Object.keys(contribResponseSchema.shape),
		);

		const wakatimeResponses = spec.paths["/wakatime"].get.responses;
		expect(Object.keys(wakatimeResponses)).toEqual(["200", "500", "503"]);
		const wakatime200Properties =
			wakatimeResponses["200"].content["application/json"].schema.properties;
		expect(Object.keys(wakatime200Properties)).toEqual(
			Object.keys(wakaTimeResponseSchema.shape),
		);

		const docsResponse = await app.request("/docs");

		expect(docsResponse.status).toBe(200);
		expect(docsResponse.headers.get("Content-Type")).toContain("text/html");
	});

	test("/github/contrib は /contrib と同じレスポンスを定義し、/contrib だけを非推奨にする", async () => {
		const response = await app.request("/openapi.json");
		const { paths } = await response.json();

		expect(paths["/github/contrib"].get.responses).toEqual(
			paths["/contrib"].get.responses,
		);
		expect(paths["/contrib"].get.deprecated).toBe(true);
		expect(paths["/github/contrib"].get.deprecated).not.toBe(true);
	});

	test("/github/repos は公開フィールドだけをスキーマに含む", async () => {
		const response = await app.request("/openapi.json");
		const { paths } = await response.json();
		const { responses, deprecated } = paths["/github/repos"].get;

		expect(deprecated).not.toBe(true);
		expect(Object.keys(responses)).toEqual(["200", "500"]);
		const { properties } = responses["200"].content["application/json"].schema;
		expect(Object.keys(properties)).toEqual(
			Object.keys(reposResponseSchema.shape),
		);
		for (const list of [properties.pinned, properties.repositories]) {
			expect(Object.keys(list.items.properties)).toEqual([
				"name",
				"description",
				"url",
				"homepageUrl",
				"primaryLanguage",
				"stargazerCount",
				"topics",
				"updatedAt",
			]);
		}
	});

	test("/docs はバージョンを固定した Swagger UI の CSS と JS を読み込む", async () => {
		const response = await app.request("/docs");
		const html = await response.text();

		const assetUrls = Array.from(
			html.matchAll(/(?:href|src)="([^"]+)"/g),
			([, url]) => url,
		);
		const pinnedUrl = expect.stringMatching(
			/\/swagger-ui-dist@\d+\.\d+\.\d+\//,
		);
		expect(assetUrls).toEqual([pinnedUrl, pinnedUrl]);
	});
});
