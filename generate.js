import { PDFDocument, rgb } from "pdf-lib";
import fs from "fs";
import * as fontkit from "fontkit";

const FONT_SIZE = 26;
const TEXT_X = 400;
const TEXT_Y = 335;

const participants = [
    "Zhengbing Hu",
    "Dmytro Uhryn",
    "Artem Kalancha",
    "Viktor Ivashko",
    "Viktor Ilin",
    "Tetiana Hovorushchenko",
    "Olha Hovorushchenko",
    "Yurii Voichur",
    "Oleg Voichur",
    "Houda El Bouhissi",
    "Igor Boyko",
    "Marharyta Prachuk",
    "Olga Artemenko",
    "Oleksandr Dorenskyi",
    "Taras Terletskyi",
    "Oleh Kaidyk",
    "Andriy Kramar",
    "Oleh Pastukh",
    "Ivan Stefanyshyn",
    "Oleh Lyashuk",
    "Svetlana Antoshchuk",
    "Olena Arsirii",
    "Mykola Hodovychenko",
    "Anatolii Nikolenko",
    "Oksana Babilunha",
    "Nataliia Bahniuk",
    "Serhii Kostiuchko",
    "Inna Kondius",
    "Serhii Puhach",
    "Nina Zdolbitska",
    "Serhii Lupenko",
    "Maksym Klishch",
    "Vasyl Yatsyshyn",
    "Tetyana Honcharenko",
    "Olga Solovei",
    "Oleg Savenko",
    "Serhiy Balovsyak",
    "Oleksandr Derevyanchuk",
    "Mykola Ilashchuk",
    "Stepan Melnychuka",
    "Nataliia Lishchyna",
    "Valerii Lishchyna",
    "Lesia Kozubtsova",
    "Igor Kozubtsov",
    "Andrii Yashchuk",
    "Waldemar Wójcik",
    "Oleksandr Poplavskyi",
    "Sergii Pavlov",
    "Oksana Olenich",
    "Pavlo Yakovyshen",
    "Stanislav Tuzhanskyi",
    "Anatoliy Sachenko",
    "Oksana Chereshnyuk",
    "Svitlana Sachenko",
    "Ruslan Brukhanskyi",
    "Aleksandra Czupryna-Nowak",
];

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

        fs.writeFileSync(
            `./certificates/AIT_&_AIS_Workshop_Certificate_${fullName.replace(/\s+/g, "_")}.pdf`,
            await pdf.save()
        );
    }
}

await generate();
