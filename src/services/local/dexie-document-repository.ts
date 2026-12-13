import type { DocumentRepository } from "@/application/contracts";
import type { ChunkEntity, DocumentEntity } from "@/domain/local-data";
import { type StudyDatabase, getDatabase, toLocalDatabaseError } from "@/lib/db/database";

export class DexieDocumentRepository implements DocumentRepository {
  constructor(private readonly database: () => StudyDatabase = getDatabase) {}

  async create(document: DocumentEntity) {
    try {
      const db = this.database();
      if (!(await db.modules.get(document.moduleId))) throw new Error("Module not found");
      await db.documents.add(structuredClone(document));
    } catch (error) {
      throw toLocalDatabaseError(error, "Unable to store this document locally.");
    }
  }

  async get(id: string) {
    return this.database().documents.get(id);
  }

  async listByModule(moduleId: string) {
    return this.database().documents.where("moduleId").equals(moduleId).sortBy("createdAt");
  }

  async findByContentHash(contentHash: string) {
    return this.database().documents.where("contentHash").equals(contentHash).first();
  }

  async update(document: DocumentEntity) {
    try {
      await this.database().documents.put(structuredClone(document));
    } catch (error) {
      throw toLocalDatabaseError(error, "Unable to update this local document.");
    }
  }

  async delete(id: string) {
    const db = this.database();
    await db.transaction("rw", [db.documents, db.chunks], async () => {
      await db.chunks.where("documentId").equals(id).delete();
      await db.documents.delete(id);
    });
  }

  async replaceChunks(documentId: string, chunks: ChunkEntity[]) {
    const db = this.database();
    if (!(await db.documents.get(documentId))) throw new Error("Document not found");
    if (chunks.some((chunk) => chunk.documentId !== documentId)) {
      throw new Error("Every chunk must belong to the selected document");
    }
    await db.transaction("rw", db.chunks, async () => {
      await db.chunks.where("documentId").equals(documentId).delete();
      if (chunks.length) await db.chunks.bulkPut(structuredClone(chunks));
    });
  }

  async saveProcessingResult(document: DocumentEntity, chunks: ChunkEntity[]) {
    if (chunks.some((chunk) => chunk.documentId !== document.id)) {
      throw new Error("Every chunk must belong to the selected document");
    }
    const db = this.database();
    try {
      await db.transaction("rw", [db.documents, db.chunks], async () => {
        await db.documents.put(structuredClone(document));
        await db.chunks.where("documentId").equals(document.id).delete();
        if (chunks.length) await db.chunks.bulkPut(structuredClone(chunks));
      });
    } catch (error) {
      throw toLocalDatabaseError(error, "Unable to save the extracted document text locally.");
    }
  }

  async listChunks(documentId: string) {
    return this.database().chunks.where("documentId").equals(documentId).sortBy("order");
  }
}
