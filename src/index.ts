import { Hono } from "hono";
import contrib from "./routes/contrib";
import wakatime from "./routes/wakatime";

const app = new Hono();

app.get("/", (c) => {
	return c.text("Hello, suzuuuuu09's api!");
});

app.route("/contrib", contrib);
app.route("/wakatime", wakatime);

export default app;
