import { describe, expect, test } from "bun:test";
import app from "./index";

describe("OpenAPI", () => {
	test("/openapi.json は /contrib と /wakatime のパスを含み、/docs は HTML を返す", async () => {
		const openapiResponse = await app.request("/openapi.json");

		expect(openapiResponse.status).toBe(200);
		const spec = await openapiResponse.json();
		expect(spec.paths["/contrib"].get).toBeDefined();
		expect(spec.paths["/wakatime"].get).toBeDefined();

		const docsResponse = await app.request("/docs");

		expect(docsResponse.status).toBe(200);
		expect(docsResponse.headers.get("Content-Type")).toContain("text/html");
	});
});
