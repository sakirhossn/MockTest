/**
 * Standalone & Scanned-Page Image OCR Module
 * Dynamically loads Tesseract worker on demand with strict lifecycle management,
 * multilingual support (eng, hin, ben), and memory cleanup.
 */

export interface OcrProgressUpdate {
  status: string;
  progress: number;
}

export type OcrLanguage = 'eng' | 'hin' | 'ben' | 'eng+hin';

/**
 * Loads Tesseract worker lazily from environment or CDN.
 */
async function getTesseractWorker(lang: OcrLanguage = 'eng', onProgress?: (update: OcrProgressUpdate) => void) {
  // Check if Tesseract is available globally on window or dynamically importable
  let createWorkerFn: any;

  if (typeof window !== 'undefined' && (window as any).Tesseract) {
    createWorkerFn = (window as any).Tesseract.createWorker;
  } else {
    try {
      // Dynamic runtime import without compile-time module resolution error
      const moduleName = 'tesseract.js';
      const dynamicImport = new Function('m', 'return import(m)');
      const tesseractModule = await dynamicImport(moduleName);
      createWorkerFn = tesseractModule.createWorker;
    } catch {
      // If dynamic npm import is not bundled, load via CDN script tag
      if (typeof document !== 'undefined') {
        await new Promise<void>((resolve, reject) => {
          if ((window as any).Tesseract) return resolve();
          const script = document.createElement('script');
          script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
          script.onload = () => resolve();
          script.onerror = () => reject(new Error('Failed to load OCR engine. Check network connectivity.'));
          document.head.appendChild(script);
        });
        createWorkerFn = (window as any).Tesseract?.createWorker;
      }
    }
  }

  if (!createWorkerFn) {
    throw new Error('OCR engine (Tesseract) is unavailable in this environment.');
  }

  const worker = await createWorkerFn(lang, 1, {
    logger: (m: any) => {
      if (onProgress && m && typeof m.progress === 'number') {
        onProgress({
          status: m.status || 'Processing image',
          progress: Math.round(m.progress * 100),
        });
      }
    },
  });

  return worker;
}

/**
 * Extracts raw text from an image File, Blob, or Data URL.
 * Guarantees worker termination and canvas cleanup.
 */
export async function extractTextFromImage(
  imageSource: File | Blob | string,
  options: {
    language?: OcrLanguage;
    onProgress?: (update: OcrProgressUpdate) => void;
  } = {}
): Promise<string> {
  const { language = 'eng', onProgress } = options;
  let worker: any = null;

  try {
    worker = await getTesseractWorker(language, onProgress);
    const result = await worker.recognize(imageSource);
    return result?.data?.text || '';
  } catch (err: any) {
    console.warn('[OCR Engine] Warning during image extraction:', err?.message || err);
    // If offline or CDN blocked, return descriptive error so caller can gracefully notify user
    throw new (Error as any)(
      `OCR extraction could not be completed: ${err?.message || 'Engine offline'}`,
      { cause: err }
    );
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Safe cleanup
      }
    }
  }
}
