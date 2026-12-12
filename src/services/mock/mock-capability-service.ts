import type { CapabilityService } from "@/application/contracts";
import type { CapabilitySnapshot } from "@/domain/study";

const snapshot: CapabilitySnapshot = {
  offlinePractice: "ready",
  offlineGeneration: "unsupported",
  documentParsing: "not_prepared",
  ocr: "not_prepared",
  onlineGeneration: "unavailable",
};

export class MockCapabilityService implements CapabilityService {
  async getSnapshot() {
    return structuredClone(snapshot);
  }
}
