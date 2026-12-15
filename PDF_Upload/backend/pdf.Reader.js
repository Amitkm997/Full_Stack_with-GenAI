import { readFile } from 'node:fs/promises';
import { PDFParse } from 'pdf-parse';

const buffer = await readFile("./resume-pdf");

const parser = new PDFParse({
    data: buffer
})
try {
    const result = await parser.getText();
    console.log(result.text);
} finally {
    await parser.destroy();
}

