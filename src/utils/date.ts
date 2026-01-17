import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";

// UTCプラグインを有効化
dayjs.extend(utc);

export function getRangeDate(): { from: string; to: string } {
	const now = dayjs.utc(); // 現在日時をUTCで取得
	return {
		from: now.subtract(1, "year").startOf("day").format(),
		to: now.endOf("day").format(),
	};
}
