const pdfParseModule = require('pdf-parse');

async function extractPdf(buffer) {
    // v2 API: class PDFParse
    if (pdfParseModule.PDFParse) {
        const parser = new pdfParseModule.PDFParse({ data: buffer });
        const result = await parser.getText();
        if (parser.destroy) await parser.destroy();
        return result.text;
    }
    // v1 API: function
    const data = await pdfParseModule(buffer);
    return data.text;
}

async function extractText(file) {
    const name = file.originalname.toLowerCase();
    if (file.mimetype === 'application/pdf' || name.endsWith('.pdf')) {
        return extractPdf(file.buffer);
    }
    if (name.endsWith('.txt') || name.endsWith('.md')) {
        return file.buffer.toString('utf-8');
    }
    const err = new Error('Only PDF, TXT or MD files are allowed');
    err.status = 400;
    throw err;
}

module.exports = extractText;