import type { ExportDataType } from "src/types/dataTypes";
import { invokeMessage } from "../helpers/communication/background";

const EXPORT_ATTRIBUTE_NAME = "data-roseal-export";
const EXPORT_STATUS_ATTRIBUTE_NAME = "data-roseal-export-status";
const EXPORT_FILE_NAMES: Record<ExportDataType, string> = {
	accounts: "RoSeal accounts.json",
	data: "RoSeal data.json",
};

document.documentElement.setAttribute(
	"data-roseal-data",
	JSON.stringify({
		extensionId: browser.runtime.id,
		version: import.meta.env.VERSION,
		target: import.meta.env.TARGET,
		canExportData: true,
	}),
);

function downloadJSON(data: unknown, fileName: string) {
	const url = URL.createObjectURL(
		new Blob([JSON.stringify(data)], {
			type: "application/json",
		}),
	);

	// The anchor is never added to the DOM so the page cannot read the blob URL
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = fileName;
	anchor.click();

	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// The website renders the export buttons disabled; enable them now that RoSeal is installed
function enableExportButtons() {
	for (const button of document.querySelectorAll(`[${EXPORT_ATTRIBUTE_NAME}]`)) {
		button.removeAttribute("disabled");
		button.setAttribute(EXPORT_STATUS_ATTRIBUTE_NAME, "ready");
	}
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", enableExportButtons, { once: true });
} else {
	enableExportButtons();
}

document.addEventListener("click", (event) => {
	// Untrusted (script-dispatched) clicks are ignored, so only a real user click can export
	if (!event.isTrusted || !(event.target instanceof Element)) return;

	const button = event.target.closest(`[${EXPORT_ATTRIBUTE_NAME}]`);
	const type = button?.getAttribute(EXPORT_ATTRIBUTE_NAME);
	if (!button || (type !== "accounts" && type !== "data")) return;

	if (button.getAttribute(EXPORT_STATUS_ATTRIBUTE_NAME) === "pending") return;
	button.setAttribute(EXPORT_STATUS_ATTRIBUTE_NAME, "pending");

	invokeMessage("exportData", { type })
		.then((data) => {
			downloadJSON(data, EXPORT_FILE_NAMES[type]);
			button.setAttribute(EXPORT_STATUS_ATTRIBUTE_NAME, "success");
		})
		.catch(() => {
			button.setAttribute(EXPORT_STATUS_ATTRIBUTE_NAME, "error");
		});
});
