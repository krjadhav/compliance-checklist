browser.storage.local.get("receipts");
browser.runtime.sendNativeMessage({ type: "ping" });
