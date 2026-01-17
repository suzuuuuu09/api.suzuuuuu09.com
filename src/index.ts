import { Hono } from "hono";
import contrib from "./routes/contrib";

const app = new Hono();

app.get("/", (c) => {
	return c.text("Hello, suzuuuuu09's api!");
});

app.route("/contrib", contrib);

export default app;
