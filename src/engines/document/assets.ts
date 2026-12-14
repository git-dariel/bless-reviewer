export const DOCUMENT_ASSETS = {
  pdfWorker: "/document-assets/pdf.worker.min.mjs",
  tesseractWorker: "/document-assets/tesseract.worker.min.js",
  tesseractCore: "/document-assets/tesseract-core",
  tesseractLanguage: "/document-assets/tessdata",
} as const;

export const DOCUMENT_OFFLINE_ASSETS = [
  DOCUMENT_ASSETS.pdfWorker,
  DOCUMENT_ASSETS.tesseractWorker,
  `${DOCUMENT_ASSETS.tesseractLanguage}/eng.traineddata.gz`,
] as const;
