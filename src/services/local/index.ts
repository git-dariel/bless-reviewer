import { VersionedBackupService } from "@/lib/backup/backup-service";
import { BrowserStorageService } from "@/services/local/browser-storage-service";
import { DexieDocumentRepository } from "@/services/local/dexie-document-repository";
import { DexieGenerationJobRepository } from "@/services/local/dexie-job-repository";
import { DexieSettingsRepository } from "@/services/local/dexie-settings-repository";
import { DexieStudyRepository } from "@/services/local/dexie-study-repository";
import { LocalCapabilityService } from "@/services/local/local-capability-service";
import { PersistentGenerationService } from "@/services/local/persistent-generation-service";
import { LocalGenerationService } from "@/services/local/local-generation-service";
import { LocalDocumentProcessingService } from "@/services/local/local-document-processing-service";

export const studyRepository = new DexieStudyRepository();
export const documentRepository = new DexieDocumentRepository();
export const documentProcessingService = new LocalDocumentProcessingService(documentRepository);
export const generationJobRepository = new DexieGenerationJobRepository();
export const settingsRepository = new DexieSettingsRepository();
export const storageService = new BrowserStorageService();
export const backupService = new VersionedBackupService();
export const capabilityService = new LocalCapabilityService();
export const generationService = new PersistentGenerationService(
  new LocalGenerationService(documentRepository, studyRepository),
  generationJobRepository,
);
