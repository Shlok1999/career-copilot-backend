import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
const PDFParser = require('pdf2json');
import { PDFDocument } from 'pdf-lib';

export const extractTextFromPDF = async (buffer) => {
    let currentBuffer = buffer;

    try {
        // Try pdf-parse first
        const data = await pdfParse(currentBuffer);
        if (data && data.text && data.text.trim().length > 10) {
            return data.text;
        }
        throw new Error('pdf-parse returned empty text');
    } catch (error) {
        console.warn("Primary PDF parsing failed, attempting repair or fallback:", error.message);

        // If it's a structural error like XRef, try to repair with pdf-lib
        if (error.message.includes('XRef') || error.message.includes('structure')) {
            try {
                console.log("Attempting to repair PDF structure with pdf-lib...");
                const pdfDoc = await PDFDocument.load(currentBuffer, { ignoreEncryption: true });
                const repairedUint8Array = await pdfDoc.save();
                currentBuffer = Buffer.from(repairedUint8Array);
                
                // Retry pdf-parse with repaired buffer
                const retryData = await pdfParse(currentBuffer);
                if (retryData && retryData.text && retryData.text.trim().length > 10) {
                    console.log("PDF successfully repaired and parsed.");
                    return retryData.text;
                }
            } catch (repairError) {
                console.error("PDF repair failed:", repairError.message);
            }
        }

        // Fallback to pdf2json
        return new Promise((resolve, reject) => {
            const pdfParser = new PDFParser(null, 1);

            pdfParser.on("pdfParser_dataError", errData => {
                console.error("Fallback PDF parsing error:", errData.parserError);
                reject(new Error('Failed to extract text from PDF after structural repair attempts'));
            });

            pdfParser.on("pdfParser_dataReady", pdfData => {
                const text = pdfParser.getRawTextContent();
                if (text && text.trim().length > 0) {
                    resolve(text);
                } else {
                    reject(new Error('Fallback returned empty text'));
                }
            });

            pdfParser.parseBuffer(currentBuffer);
        });
    }
};
