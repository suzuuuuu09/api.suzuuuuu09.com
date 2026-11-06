import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import { getRangeDate } from "./date";

afterEach(() => setSystemTime());

describe("getRangeDate", () => {
	test.each([
		{
			now: "2026-01-01T00:30:00+09:00",
			from: "2024-12-31T00:00:00Z",
			to: "2025-12-31T23:59:59Z",
		},
		{
			now: "2024-02-29T12:34:56Z",
			from: "2023-02-28T00:00:00Z",
			to: "2024-02-29T23:59:59Z",
		},
	])("$now: UTC の日付で前年の開始から当日の終了までを返す", ({
		now,
		from,
		to,
	}) => {
		setSystemTime(new Date(now));

		expect(getRangeDate()).toEqual({ from, to });
	});
});
