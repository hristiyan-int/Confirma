import jsPDF from 'jspdf';

// Cache for the loaded fonts
let cachedFontNormal: string | null = null;
let cachedFontBold: string | null = null;

/**
 * Convert ArrayBuffer to Base64 string
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Fetch a font from URL and return as base64
 */
async function fetchFontAsBase64(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch font from ${url}`);
  }
  const arrayBuffer = await response.arrayBuffer();
  return arrayBufferToBase64(arrayBuffer);
}

/**
 * Load DejaVu Sans fonts (normal and bold) with Cyrillic support for jsPDF
 */
export async function loadCyrillicFonts(): Promise<{ normal: string; bold: string }> {
  const promises: Promise<void>[] = [];

  if (!cachedFontNormal) {
    promises.push(
      fetchFontAsBase64('https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf')
        .then(base64 => { cachedFontNormal = base64; })
    );
  }

  if (!cachedFontBold) {
    promises.push(
      fetchFontAsBase64('https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans-Bold.ttf')
        .then(base64 => { cachedFontBold = base64; })
    );
  }

  await Promise.all(promises);

  return {
    normal: cachedFontNormal!,
    bold: cachedFontBold!,
  };
}

/**
 * Add Cyrillic fonts (normal and bold) to jsPDF instance
 */
export async function addCyrillicFont(pdf: jsPDF): Promise<void> {
  try {
    const fonts = await loadCyrillicFonts();

    // Add normal font
    pdf.addFileToVFS('DejaVuSans.ttf', fonts.normal);
    pdf.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');

    // Add bold font
    pdf.addFileToVFS('DejaVuSans-Bold.ttf', fonts.bold);
    pdf.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');

    // Set default font
    pdf.setFont('DejaVuSans', 'normal');
  } catch (error) {
    console.warn('Could not load Cyrillic font, using default font:', error);
  }
}

/**
 * Get font name for use in autoTable
 */
export function getCyrillicFontName(): string {
  return 'DejaVuSans';
}
