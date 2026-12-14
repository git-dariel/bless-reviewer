import {
  DOCUMENT_OCR_OFFLINE_ASSETS,
  DOCUMENT_PDF_OFFLINE_ASSETS,
} from "@/engines/document/assets";

export const BLESS_CACHE_VERSION = "v1";
export const BLESS_SHELL_CACHE = `bless-shell-${BLESS_CACHE_VERSION}`;
export const BLESS_STATIC_CACHE = `bless-static-${BLESS_CACHE_VERSION}`;
export const BLESS_DOC_ASSETS_CACHE = `bless-doc-assets-${BLESS_CACHE_VERSION}`;
export const BLESS_OCR_ASSETS_CACHE = `bless-ocr-assets-${BLESS_CACHE_VERSION}`;

export const OFFLINE_SHELL_ROUTES = [
  "/",
  "/about",
  "/library",
  "/settings",
  "/settings/offline",
  "/import",
  "/import/process",
  "/reviewers/prompt-builder",
  "/reviewers/import-preview",
  "/modules/offline",
  "/reviewers/offline",
  "/quiz/offline",
  "/results/offline",
  "/results/offline/review",
] as const;

export const CORE_BRAND_ASSETS = [
  "/brand/bless-icon.svg",
  "/brand/bless-logo-square.svg",
  "/brand/bless-logo-horizontal.svg",
  "/manifest.webmanifest",
] as const;

export type OfflineReadinessLevel =
  | "ready_full"
  | "ready_import"
  | "ready_study"
  | "partial"
  | "not_prepared"
  | "unsupported";

export type ResourceGroupStatus = {
  cached: number;
  total: number;
  missing: string[];
};

export type OfflineDiagnostics = {
  cacheApiSupported: boolean;
  serviceWorkerSupported: boolean;
  readiness: OfflineReadinessLevel;
  shell: ResourceGroupStatus;
  pdf: ResourceGroupStatus;
  ocr: ResourceGroupStatus;
  checkedAt: string;
};

export type PreparationProgress = {
  completed: number;
  total: number;
  currentLabel: string;
  failed: Array<{ url: string; reason: string }>;
};

async function inspectCacheGroup(
  cacheName: string,
  urls: readonly string[],
): Promise<ResourceGroupStatus> {
  const cache = await caches.open(cacheName);
  const missing: string[] = [];
  for (const url of urls) {
    const match = await cache.match(url, { ignoreSearch: true });
    if (!match) missing.push(url);
  }
  return {
    cached: urls.length - missing.length,
    total: urls.length,
    missing,
  };
}

export async function inspectOfflineDiagnostics(): Promise<OfflineDiagnostics> {
  const checkedAt = new Date().toISOString();
  const cacheApiSupported = typeof window !== "undefined" && "caches" in window;
  const serviceWorkerSupported = typeof navigator !== "undefined" && "serviceWorker" in navigator;

  if (!cacheApiSupported) {
    return {
      cacheApiSupported: false,
      serviceWorkerSupported,
      readiness: "unsupported",
      shell: { cached: 0, total: OFFLINE_SHELL_ROUTES.length, missing: [...OFFLINE_SHELL_ROUTES] },
      pdf: {
        cached: 0,
        total: DOCUMENT_PDF_OFFLINE_ASSETS.length,
        missing: [...DOCUMENT_PDF_OFFLINE_ASSETS],
      },
      ocr: {
        cached: 0,
        total: DOCUMENT_OCR_OFFLINE_ASSETS.length,
        missing: [...DOCUMENT_OCR_OFFLINE_ASSETS],
      },
      checkedAt,
    };
  }

  const [shell, pdf, ocr] = await Promise.all([
    inspectCacheGroup(BLESS_SHELL_CACHE, OFFLINE_SHELL_ROUTES),
    inspectCacheGroup(BLESS_DOC_ASSETS_CACHE, DOCUMENT_PDF_OFFLINE_ASSETS),
    inspectCacheGroup(BLESS_OCR_ASSETS_CACHE, DOCUMENT_OCR_OFFLINE_ASSETS),
  ]);

  const shellReady = shell.missing.length === 0;
  const pdfReady = pdf.missing.length === 0;
  const ocrReady = ocr.missing.length === 0;
  const anyCached = shell.cached + pdf.cached + ocr.cached > 0;

  let readiness: OfflineReadinessLevel;
  if (shellReady && pdfReady && ocrReady) readiness = "ready_full";
  else if (shellReady && pdfReady) readiness = "ready_import";
  else if (shellReady) readiness = "ready_study";
  else if (anyCached) readiness = "partial";
  else readiness = "not_prepared";

  return {
    cacheApiSupported,
    serviceWorkerSupported,
    readiness,
    shell,
    pdf,
    ocr,
    checkedAt,
  };
}

export async function prepareOfflineResources(options: {
  includeOcr: boolean;
  signal?: AbortSignal;
  onProgress?: (progress: PreparationProgress) => void;
}): Promise<PreparationProgress> {
  if (typeof window === "undefined" || !("caches" in window)) {
    throw new Error("Cache Storage is not supported in this browser.");
  }

  const tasks: Array<{ cacheName: string; url: string; label: string }> = [
    ...CORE_BRAND_ASSETS.map((url) => ({
      cacheName: BLESS_STATIC_CACHE,
      url,
      label: "Bless branding and manifest",
    })),
    ...OFFLINE_SHELL_ROUTES.map((url) => ({
      cacheName: BLESS_SHELL_CACHE,
      url,
      label: `Route shell (${url})`,
    })),
    ...DOCUMENT_PDF_OFFLINE_ASSETS.map((url) => ({
      cacheName: BLESS_DOC_ASSETS_CACHE,
      url,
      label: "PDF processing worker",
    })),
    ...(options.includeOcr
      ? DOCUMENT_OCR_OFFLINE_ASSETS.map((url) => ({
          cacheName: BLESS_OCR_ASSETS_CACHE,
          url,
          label: url.includes("eng.traineddata") ? "English OCR language data" : "OCR engine asset",
        }))
      : []),
  ];

  const failed: Array<{ url: string; reason: string }> = [];
  const discoveredStaticAssets = new Set<string>();
  let completed = 0;

  for (const task of tasks) {
    if (options.signal?.aborted) {
      throw new DOMException("Offline preparation was cancelled.", "AbortError");
    }
    options.onProgress?.({
      completed,
      total: tasks.length + discoveredStaticAssets.size,
      currentLabel: task.label,
      failed: [...failed],
    });
    try {
      const response = await fetch(task.url, {
        cache: "no-cache",
        signal: options.signal,
      });
      if (!response.ok) {
        failed.push({ url: task.url, reason: `HTTP ${response.status}` });
      } else {
        const cache = await caches.open(task.cacheName);
        await cache.put(task.url, response.clone());
        if (task.cacheName === BLESS_SHELL_CACHE) {
          const html = await response.text();
          const matches = html.match(/\/_next\/static\/[^"'\\\s)]+/g) ?? [];
          for (const assetUrl of matches) {
            discoveredStaticAssets.add(assetUrl);
          }
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
      failed.push({
        url: task.url,
        reason: error instanceof Error ? error.message : "Network or storage error",
      });
    }
    completed += 1;
    options.onProgress?.({
      completed,
      total: tasks.length + discoveredStaticAssets.size,
      currentLabel: task.label,
      failed: [...failed],
    });
  }

  // Precache all Next.js JS/CSS/font bundles referenced by the route shells
  const staticUrls = [...discoveredStaticAssets];
  const staticCache = await caches.open(BLESS_STATIC_CACHE);
  const grandTotal = tasks.length + staticUrls.length;
  for (const assetUrl of staticUrls) {
    if (options.signal?.aborted) {
      throw new DOMException("Offline preparation was cancelled.", "AbortError");
    }
    try {
      const existing = await staticCache.match(assetUrl);
      if (!existing) {
        const response = await fetch(assetUrl, { signal: options.signal });
        if (response.ok) {
          await staticCache.put(assetUrl, response.clone());
        } else {
          failed.push({ url: assetUrl, reason: `HTTP ${response.status}` });
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw error;
      }
      failed.push({
        url: assetUrl,
        reason: error instanceof Error ? error.message : "Failed to cache static bundle",
      });
    }
    completed += 1;
    options.onProgress?.({
      completed,
      total: grandTotal,
      currentLabel: "Application scripts & styles",
      failed: [...failed],
    });
  }

  return {
    completed,
    total: grandTotal,
    currentLabel: failed.length ? "Finished with missing resources" : "Offline resources verified",
    failed,
  };
}

/**
 * Clears ONLY Bless application caches (never deletes IndexedDB user documents,
 * reviewers, quiz attempts, results, or settings).
 */
export async function clearAppCachesOnly(): Promise<number> {
  if (typeof window === "undefined" || !("caches" in window)) return 0;
  const keys = await caches.keys();
  const targets = keys.filter((key) => key.startsWith("bless-"));
  await Promise.all(targets.map((key) => caches.delete(key)));
  return targets.length;
}
