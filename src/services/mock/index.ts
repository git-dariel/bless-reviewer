import { InMemoryStudyRepository } from "@/services/mock/in-memory-study-repository";
import { MockCapabilityService } from "@/services/mock/mock-capability-service";
import { MockGenerationService } from "@/services/mock/mock-generation-service";

export const studyRepository = new InMemoryStudyRepository();
export const generationService = new MockGenerationService();
export const capabilityService = new MockCapabilityService();
