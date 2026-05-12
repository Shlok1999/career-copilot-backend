import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
const PDFParser = require('pdf2json');

export const extractTextFromPDF = async (buffer) => {
    try {
        // Try pdf-parse first (faster and simpler)
        const data = await pdfParse(buffer);
        if (data && data.text && data.text.trim().length > 10) {
            return data.text;
        }
        throw new Error('pdf-parse returned empty or insufficient text');
    } catch (error) {
        console.warn("Primary PDF parsing failed, trying fallback:", error.message);

        // Fallback to pdf2json
        return new Promise((resolve, reject) => {
            const pdfParser = new PDFParser(null, 1);

            pdfParser.on("pdfParser_dataError", errData => {
                console.error("Fallback PDF parsing error:", errData.parserError);
                reject(new Error('Failed to extract text from PDF using fallback'));
            });

            pdfParser.on("pdfParser_dataReady", pdfData => {
                const text = pdfParser.getRawTextContent();
                if (text && text.trim().length > 0) {
                    resolve(text);
                } else {
                    reject(new Error('Fallback returned empty text'));
                }
            });

            pdfParser.parseBuffer(buffer);
        });
    }
};
