import type { StorageService } from "@/application/contracts";
import type { StorageSnapshot } from "@/domain/local-data";

async function snapshot(): Promise<StorageSnapshot> {
  if (typeof navigator === "undefined" || !navigator.storage) {
    return { supported: false, persisted: false };
  }
  const [estimate, persisted] = await Promise.all([
    navigator.storage.estimate(),
    navigator.storage.persisted?.() ?? Promise.resolve(false),
  ]);
  const usage = estimate.usage;
  const quota = estimate.quota;
  return {
    supported: true,
    persisted,
    usage,
    quota,
    percentage:
      typeof usage === "number" && typeof quota === "number" && quota > 0
        ? Math.round((usage / quota) * 100)
        : undefined,
  };
}

export class BrowserStorageService implements StorageService {
  estimate() {
    return snapshot();
  }

  async requestPersistence() {
    if (typeof navigator !== "undefined" && navigator.storage?.persist) {
      await navigator.storage.persist();
    }
    return snapshot();
  }
}
