import { swaggerUI } from "@hono/swagger-ui";
import { Hono } from "hono";
import { openAPIRouteHandler } from "hono-openapi";
import { createContribRoute } from "./routes/contrib";
import repos from "./routes/repos";
import wakatime from "./routes/wakatime";

const app = new Hono();

app.get("/", (c) => {
	return c.text("Hello, suzuuuuu09's api!");
});

app.route("/contrib", createContribRoute({ deprecated: true }));
app.route("/github/contrib", createContribRoute());
app.route("/github/repos", repos);
app.route("/wakatime", wakatime);

app.get(
	"/openapi.json",
	openAPIRouteHandler(app, {
		documentation: {
			openapi: "3.1.0",
			info: {
				title: "api.suzuuuuu09.com",
				version: "1.0.0",
			},
		},
	}),
);
app.get("/docs", swaggerUI({ url: "/openapi.json", version: "5.36.0" }));

export default app;
