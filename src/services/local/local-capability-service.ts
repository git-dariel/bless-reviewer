import type { CapabilityService } from "@/application/contracts";
import type { CapabilitySnapshot } from "@/domain/study";
import { inspectOfflineDiagnostics } from "@/lib/pwa/offline-manager";

export class LocalCapabilityService implements CapabilityService {
  async getSnapshot(): Promise<CapabilitySnapshot> {
    const storageAvailable = typeof indexedDB !== "undefined";
    if (typeof window === "undefined") {
      return {
        offlinePractice: storageAvailable ? "ready" : "unavailable",
        localGeneration: storageAvailable ? "ready" : "unavailable",
        documentParsing: "not_prepared",
        ocr: "not_prepared",
      };
    }

    const diagnostics = await inspectOfflineDiagnostics();
    return {
      offlinePractice:
        storageAvailable && diagnostics.shell.missing.length === 0
          ? "ready"
          : storageAvailable
            ? "not_prepared"
            : "unavailable",
      localGeneration: storageAvailable ? "ready" : "unavailable",
      documentParsing: !diagnostics.cacheApiSupported
        ? "unavailable"
        : diagnostics.pdf.missing.length === 0
          ? "ready"
          : "not_prepared",
      ocr: !diagnostics.cacheApiSupported
        ? "unavailable"
        : diagnostics.ocr.missing.length === 0
          ? "ready"
          : "not_prepared",
    };
  }
}
