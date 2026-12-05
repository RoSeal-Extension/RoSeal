import { MAIN_STORAGE_KEYS_SYNC } from "src/ts/constants/storage";
import { storage } from "src/ts/helpers/storage";
import { listRobloxAccounts } from "src/ts/utils/background/cookies";
import type { BackgroundMessageListener } from "src/types/dataTypes";

function isFromRoSealWebsite(sender?: chrome.runtime.MessageSender) {
	if (!sender?.url || sender.id !== browser.runtime.id) return false;

	try {
		return new URL(sender.url).host === import.meta.env.ROSEAL_WEBSITE_DOMAIN;
	} catch {
		return false;
	}
}

export default {
	action: "exportData",
	fn: async ({ type }, sender) => {
		// Only the content script on the RoSeal website may request exports
		if (!isFromRoSealWebsite(sender)) {
			throw "InvalidSender";
		}

		if (type === "accounts") {
			return listRobloxAccounts();
		}

		// Same data as Settings > Data Management > Export, so the file stays importable
		return storage.get(MAIN_STORAGE_KEYS_SYNC);
	},
} satisfies BackgroundMessageListener<"exportData">;
