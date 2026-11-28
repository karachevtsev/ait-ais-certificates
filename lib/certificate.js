// Спільна логіка для Node-скрипта (generate.js) і веб-сторінки (web/).
// Модуль не має імпортів: pdf-lib і fontkit передаються параметрами,
// бо в Node і в браузері вони підключаються по-різному.

/** Розбирає текст (одне ім'я на рядок). Прибирає лапки й коми, якщо список скопійовано з JS-масиву. */
export function parseNames(text) {
    return text
        .split(/\r?\n/)
        .map((line) => line.trim())
        // рядки на кшталт "export const participants = [" і "];"
        .filter((line) => !/[[\]]/.test(line))
        .map((line) => line.replace(/^["'`]+|["'`]*,?$/g, ""));
}

/** Обрізає пробіли, прибирає порожні рядки й дублікати. */
export function normalizeParticipants(list) {
    const seen = new Set();
    const names = [];
    const duplicates = [];

    for (const raw of list) {
        const name = String(raw).trim().replace(/\s+/g, " ");
        if (!name) continue;

        if (seen.has(name)) {
            duplicates.push(name);
            continue;
        }

        seen.add(name);
        names.push(name);
    }

    return { names, duplicates };
}

export function toFileName(fullName, prefix) {
    const safeName = fullName
        .replace(/[\\/:*?"<>|]/g, "")
        .replace(/\s+/g, "_");

    return `${prefix}${safeName}.pdf`;
}

/**
 * Створює PDF-сертифікат для одного учасника.
 * @param {object} p
 * @param {object} p.pdfLib       модуль pdf-lib ({ PDFDocument, rgb })
 * @param {object} p.fontkit      модуль fontkit
 * @param {object} p.templatePdf  завантажений PDFDocument шаблону
 * @param {Uint8Array|ArrayBuffer} p.fontBytes
 * @param {string} p.fullName
 * @param {object} p.text         config.text
 * @returns {Promise<Uint8Array>}
 */
export async function createCertificate({ pdfLib, fontkit, templatePdf, fontBytes, fullName, text }) {
    const { PDFDocument, rgb } = pdfLib;

    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);

    const [templatePage] = await pdf.copyPages(templatePdf, [0]);
    const page = pdf.addPage(templatePage);
    const font = await pdf.embedFont(fontBytes);

    const [r, g, b] = text.color;
    const textWidth = font.widthOfTextAtSize(fullName, text.size);

    page.drawText(fullName, {
        x: text.centerX - textWidth / 2,
        y: text.y,
        size: text.size,
        font,
        color: rgb(r / 255, g / 255, b / 255),
    });

    return pdf.save();
}
