export const DOCUMENT_ASSETS = {
  pdfWorker: "/document-assets/pdf.worker.min.mjs",
  tesseractWorker: "/document-assets/tesseract.worker.min.js",
  tesseractCore: "/document-assets/tesseract-core",
  tesseractLanguage: "/document-assets/tessdata",
} as const;

export const DOCUMENT_PDF_OFFLINE_ASSETS = [DOCUMENT_ASSETS.pdfWorker] as const;

export const DOCUMENT_OCR_OFFLINE_ASSETS = [
  DOCUMENT_ASSETS.tesseractWorker,
  `${DOCUMENT_ASSETS.tesseractLanguage}/eng.traineddata.gz`,
  `${DOCUMENT_ASSETS.tesseractCore}/tesseract-core-simd-lstm.wasm.js`,
  `${DOCUMENT_ASSETS.tesseractCore}/tesseract-core-simd-lstm.wasm`,
  `${DOCUMENT_ASSETS.tesseractCore}/tesseract-core-lstm.wasm.js`,
  `${DOCUMENT_ASSETS.tesseractCore}/tesseract-core-lstm.wasm`,
  `${DOCUMENT_ASSETS.tesseractCore}/tesseract-core.wasm.js`,
  `${DOCUMENT_ASSETS.tesseractCore}/tesseract-core.wasm`,
] as const;

export const DOCUMENT_OFFLINE_ASSETS = [
  ...DOCUMENT_PDF_OFFLINE_ASSETS,
  ...DOCUMENT_OCR_OFFLINE_ASSETS,
] as const;
