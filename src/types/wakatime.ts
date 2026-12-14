export interface WakaTimeStatItem {
	name: string;
	totalSeconds: number;
	percent: number;
	text: string;
}

export interface WakaTimeStatsData {
	range: string;
	start: string;
	end: string;
	totalSeconds: number;
	dailyAverageSeconds: number;
	humanReadableTotal: string;
	humanReadableDailyAverage: string;
	languages: WakaTimeStatItem[];
	editors: WakaTimeStatItem[];
	operatingSystems: WakaTimeStatItem[];
}
