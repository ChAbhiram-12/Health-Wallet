// pdf-parse 2.4.5 - v2 API uses PDFParse class
let PDFParseClass = null;

/**
 * Extract raw text from a PDF buffer.
 */
export async function extractPdfText(buffer) {
  try {
    // Lazy load pdf-parse module
    if (!PDFParseClass) {
      const pdfParseModule = await import('pdf-parse');
      
      // pdf-parse v2 exports PDFParse class
      if (pdfParseModule.PDFParse) {
        PDFParseClass = pdfParseModule.PDFParse;
      } else if (pdfParseModule.default?.PDFParse) {
        PDFParseClass = pdfParseModule.default.PDFParse;
      } else {
        // Fallback: try require for CommonJS compatibility
        const { createRequire } = await import('module');
        const require = createRequire(import.meta.url);
        const required = require('pdf-parse');
        
        if (required.PDFParse) {
          PDFParseClass = required.PDFParse;
        } else {
          throw new Error('Could not load PDFParse class from pdf-parse module');
        }
      }
    }
    
    if (!PDFParseClass) {
      throw new Error('PDFParse class not loaded');
    }
    
    // Convert Buffer to Uint8Array if needed (pdf-parse v2 requires Uint8Array)
    let uint8Array;
    if (Buffer.isBuffer(buffer)) {
      uint8Array = new Uint8Array(buffer);
    } else if (buffer instanceof Uint8Array) {
      uint8Array = buffer;
    } else {
      // Try to convert to Uint8Array
      uint8Array = new Uint8Array(buffer);
    }
    
    // pdf-parse v2 API: create instance and call getText()
    const parser = new PDFParseClass(uint8Array, {});
    const result = await parser.getText();
    
    // Return the text content
    return result?.text || '';
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error(`Failed to parse PDF: ${error.message}`);
  }
}

/**
 * Very simple heuristics to extract vitals from free text.
 * This is intentionally conservative; in a real system you'd want
 * more robust parsing or an AI/ML pipeline.
 */
export function extractVitalsFromText(text) {
  const vitals = [];
  const lower = text.toLowerCase();

  // Heart rate / pulse (e.g., "Heart rate: 72 bpm" or "Pulse 72/min")
  const hrRegex = /(heart\s*rate|pulse)[^\d]{0,10}(\d{2,3})\s*(bpm|\/?min)?/i;
  const hrMatch = text.match(hrRegex);
  if (hrMatch) {
    const value = Number(hrMatch[2]);
    if (!Number.isNaN(value)) {
      vitals.push({
        vital_type: 'heart_rate',
        value,
        unit: 'bpm',
        status: 'normal',
        notes: 'Auto-imported from PDF',
      });
    }
  }

  // Blood pressure (e.g., "120/80 mmHg")
  const bpRegex = /(\d{2,3})\s*\/\s*(\d{2,3})\s*(mmhg)?/i;
  const bpMatch = text.match(bpRegex);
  if (bpMatch) {
    const systolic = Number(bpMatch[1]);
    const diastolic = Number(bpMatch[2]);
    if (!Number.isNaN(systolic) && !Number.isNaN(diastolic)) {
      vitals.push({
        vital_type: 'blood_pressure',
        value: systolic,
        unit: 'mmHg',
        systolic,
        diastolic,
        status: 'normal',
        notes: 'Auto-imported from PDF',
      });
    }
  }

  // Glucose (e.g., "Glucose: 110 mg/dL" or "Fasting glucose 95")
  const gluRegex = /(glucose|fasting\s*glucose)[^\d]{0,10}(\d{2,3})\s*(mg\/dL|mg\/dl)?/i;
  const gluMatch = text.match(gluRegex);
  if (gluMatch) {
    const value = Number(gluMatch[2]);
    if (!Number.isNaN(value)) {
      vitals.push({
        vital_type: 'glucose',
        value,
        unit: 'mg/dL',
        status: 'normal',
        notes: 'Auto-imported from PDF',
      });
    }
  }

  // Temperature (e.g., "Temp: 98.6 F" or "Temperature 37 C")
  const tempRegex = /(temperature|temp)[^\d]{0,10}(\d{2}(?:\.\d)?)\s*([cf])?/i;
  const tempMatch = text.match(tempRegex);
  if (tempMatch) {
    let value = Number(tempMatch[2]);
    let unit = '°C';
    if (tempMatch[3] && tempMatch[3].toLowerCase() === 'f') {
      unit = '°F';
    }
    if (!Number.isNaN(value)) {
      vitals.push({
        vital_type: 'temperature',
        value,
        unit,
        status: 'normal',
        notes: 'Auto-imported from PDF',
      });
    }
  }

  return vitals;
}


