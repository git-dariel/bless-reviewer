import type { CapabilityService } from "@/application/contracts";
import type { CapabilitySnapshot } from "@/domain/study";

export class LocalCapabilityService implements CapabilityService {
  async getSnapshot(): Promise<CapabilitySnapshot> {
    const storageAvailable = typeof indexedDB !== "undefined";
    return {
      offlinePractice: storageAvailable ? "ready" : "unavailable",
      offlineGeneration: "unsupported",
      documentParsing: "not_prepared",
      ocr: "not_prepared",
      onlineGeneration: "unavailable",
    };
  }
}
