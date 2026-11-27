import * as pdfjsLib from 'pdfjs-dist';
import { DocumentPage, RawVisualItem, PageLayoutAnalysis } from './types';

// Configure PDF.js worker
if (typeof window !== 'undefined' && 'Worker' in window) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
  } catch {
    // Worker already configured or running in non-worker environment
  }
}

export interface ExtractPdfOptions {
  renderImages?: boolean;
  scale?: number;
  onProgress?: (current: number, total: number, message: string) => void;
  signal?: AbortSignal;
}

/**
 * Detects if text items on a page form two distinct columns.
 * Returns column divider X coordinate if two-column, otherwise undefined.
 */
export function detectTwoColumnLayout(
  items: RawVisualItem[],
  pageWidth: number
): { hasTwoColumns: boolean; columnDividerX?: number } {
  if (items.length < 15) {
    return { hasTwoColumns: false };
  }

  const midMin = pageWidth * 0.42;
  const midMax = pageWidth * 0.58;

  const leftCount = items.filter((it) => it.x < midMin).length;
  const rightCount = items.filter((it) => it.x > midMax).length;
  const gutterCount = items.filter((it) => it.x >= midMin && it.x <= midMax).length;

  // A two-column page typically has substantial text on both sides and a clear gutter in the middle
  const hasTwoColumns =
    leftCount > 8 &&
    rightCount > 8 &&
    gutterCount < (leftCount + rightCount) * 0.25;

  return {
    hasTwoColumns,
    columnDividerX: hasTwoColumns ? pageWidth * 0.5 : undefined,
  };
}

/**
 * Sorts raw visual items in authentic reading order.
 * If two columns are detected, sorts Column 1 top-to-bottom, then Column 2 top-to-bottom.
 */
export function sortItemsInReadingOrder(
  items: RawVisualItem[],
  hasTwoColumns: boolean,
  columnDividerX: number = 400
): RawVisualItem[] {
  if (!hasTwoColumns) {
    // Single column: sort by Y (with 4px tolerance for same line), then by X
    return [...items].sort((a, b) => {
      if (Math.abs(a.y - b.y) <= 4) {
        return a.x - b.x;
      }
      return a.y - b.y;
    });
  }

  const col1 = items.filter((it) => it.x < columnDividerX);
  const col2 = items.filter((it) => it.x >= columnDividerX);

  const sortCol = (colItems: RawVisualItem[]) =>
    [...colItems].sort((a, b) => {
      if (Math.abs(a.y - b.y) <= 4) {
        return a.x - b.x;
      }
      return a.y - b.y;
    });

  return [...sortCol(col1), ...sortCol(col2)];
}

/**
 * Extracts text, layout geometry, and visual page previews from a multi-page PDF file.
 */
export async function extractAllPagesFromPdf(
  file: File | ArrayBuffer,
  options: ExtractPdfOptions = {}
): Promise<{
  totalPages: number;
  pages: DocumentPage[];
  fullText: string;
  hasScannedPages: boolean;
}> {
  const { renderImages = true, scale = 1.5, onProgress, signal } = options;

  let buffer: ArrayBuffer;
  if (file instanceof File) {
    buffer = await file.arrayBuffer();
  } else {
    buffer = file;
  }

  if (signal?.aborted) {
    throw new Error('PDF extraction aborted by user.');
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const pages: DocumentPage[] = [];
  let fullTextAccumulator = '';
  let hasScannedPages = false;

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    if (signal?.aborted) {
      loadingTask.destroy();
      throw new Error('PDF extraction aborted by user.');
    }

    if (onProgress) {
      onProgress(pageNum, totalPages, `Extracting page ${pageNum} of ${totalPages}...`);
    }

    try {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale });
      const textContent = await page.getTextContent();

      // Gather positioned text items
      const rawItems: RawVisualItem[] = textContent.items
        .filter((it: any) => typeof it.str === 'string' && it.str.trim().length > 0)
        .map((it: any) => {
          const tx = it.transform; // [scaleX, skewY, skewX, scaleY, transX, transY]
          const x = tx[4] * (scale / (page.getViewport({ scale: 1 }).scale || 1));
          // PDF coordinate space origin is bottom-left; convert to top-left
          const y = viewport.height - (tx[5] * (scale / (page.getViewport({ scale: 1 }).scale || 1)));
          return {
            str: it.str,
            x: Math.round(x),
            y: Math.round(y),
            width: Math.round(it.width * scale),
            height: Math.round((it.height || 12) * scale),
            fontSize: Math.round(Math.hypot(tx[0], tx[1]) * scale),
          };
        });

      // Analyze two-column structure
      const { hasTwoColumns, columnDividerX } = detectTwoColumnLayout(rawItems, viewport.width);
      const sortedItems = sortItemsInReadingOrder(rawItems, hasTwoColumns, columnDividerX);

      // Reconstruct clean text with line break preservation
      let pageText = '';
      let lastY = -1;
      let lastX = -1;

      for (const item of sortedItems) {
        if (lastY !== -1 && Math.abs(item.y - lastY) > 8) {
          pageText += '\n';
        } else if (lastX !== -1 && item.x - lastX > 10) {
          pageText += ' ';
        }
        pageText += item.str;
        lastY = item.y;
        lastX = item.x + item.width;
      }

      pageText = pageText.trim();

      // Check if page appears to be a scanned-only image
      const isScannedOnly = pageText.length < 25 && rawItems.length < 5;
      if (isScannedOnly) {
        hasScannedPages = true;
      }

      // Render visual canvas for inspection if enabled
      let imageUrl: string | undefined;
      if (renderImages && typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);

          await page.render({
            canvasContext: ctx,
            viewport,
          }).promise;

          imageUrl = canvas.toDataURL('image/jpeg', 0.85);

          // Free canvas resources
          canvas.width = 0;
          canvas.height = 0;
        }
      }

      const layoutAnalysis: PageLayoutAnalysis = {
        hasTwoColumns,
        columnDividerX,
        sections: [],
        scannedOnly: isScannedOnly,
      };

      pages.push({
        pageNumber: pageNum,
        text: pageText,
        status: 'COMPLETED',
        imageUrl,
        width: Math.round(viewport.width),
        height: Math.round(viewport.height),
        analysis: layoutAnalysis,
        rawItems: sortedItems,
      });

      fullTextAccumulator += `\n--- PAGE ${pageNum} ---\n` + pageText;
    } catch (err: any) {
      pages.push({
        pageNumber: pageNum,
        text: '',
        status: 'FAILED',
        error: err?.message || 'Failed to parse page',
      });
    }
  }

  return {
    totalPages,
    pages,
    fullText: fullTextAccumulator.trim(),
    hasScannedPages,
  };
}
