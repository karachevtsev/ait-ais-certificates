import { PDFDocument, rgb } from "pdf-lib";
import fs from "fs";
import * as fontkit from "fontkit";
import { participants } from "./participants.js"

const FONT_SIZE = 26;
const TEXT_X = 400;
const TEXT_Y = 335;
const dist = './certificates';

async function createOutputDirectory() {
    try {
        if (!fs.existsSync(dist)) {
            fs.mkdirSync(dist);
            console.log('Directory created successfully!');
        } else {
            console.log('Directory already exists!');
        }
    } catch (err) {
        console.error(err);
    }
}

async function generate() {
    const templateBytes = fs.readFileSync("./certificate-template.pdf");
    const fontBytes = fs.readFileSync("./Roboto-Italic.ttf");

    for (const fullName of participants) {
        const templatePdf = await PDFDocument.load(templateBytes);
        const pdf = await PDFDocument.create();

        pdf.registerFontkit(fontkit);

        const [templatePage] = await pdf.copyPages(templatePdf, [0]);
        const customPage = pdf.addPage(templatePage);

        const font = await pdf.embedFont(fontBytes);

        const textWidth = font.widthOfTextAtSize(fullName, FONT_SIZE);

        customPage.drawText(fullName, {
            x: TEXT_X - textWidth / 2,
            y: TEXT_Y,
            size: FONT_SIZE,
            font,
            color: rgb(0 / 255, 50 / 255, 107 / 255),
        });

        try {
            fs.writeFileSync(
                `${dist}/AIT_&_AIS_Workshop_Certificate_${fullName.replace(/\s+/g, "_")}.pdf`,
                await pdf.save()
            );
        } catch (err) {
            console.error(err);
        }
    }
}

console.log("Participants count: ", participants.length);
await createOutputDirectory();
await generate();
console.log('Participants generated successfully!');
