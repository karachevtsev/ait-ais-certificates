import fs from "fs";
import path from "path";
import * as fontkit from "fontkit";
import { PDFDocument } from "pdf-lib";

import { config } from "./config.js";
import { participants } from "./participants.js";

const args = new Set(process.argv.slice(2));
const shouldClean = !args.has("--no-clean");
const cleanOnly = args.has("--clean");

function cleanOutputDir() {
    fs.rmSync(config.outputDir, { recursive: true, force: true });
    console.log(`Cleaned ${config.outputDir}`);
}

function ensureOutputDir() {
    fs.mkdirSync(config.outputDir, { recursive: true });
}

/** Trims names, drops empty entries and reports duplicates. */
function normalizeParticipants(list) {
    const seen = new Set();
    const result = [];

    for (const raw of list) {
        const name = String(raw).trim().replace(/\s+/g, " ");
        if (!name) continue;

        if (seen.has(name)) {
            console.warn(`Duplicate participant skipped: "${name}"`);
            continue;
        }

        seen.add(name);
        result.push(name);
    }

    return result;
}

function toFileName(fullName) {
    const safeName = fullName
        .replace(/[\\/:*?"<>|]/g, "")
        .replace(/\s+/g, "_");

    return `${config.fileNamePrefix}${safeName}.pdf`;
}

async function createCertificate(templatePdf, fontBytes, fullName) {
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);

    const [templatePage] = await pdf.copyPages(templatePdf, [0]);
    const page = pdf.addPage(templatePage);
    const font = await pdf.embedFont(fontBytes);

    const { size, centerX, y, color } = config.text;
    const textWidth = font.widthOfTextAtSize(fullName, size);

    page.drawText(fullName, {
        x: centerX - textWidth / 2,
        y,
        size,
        font,
        color,
    });

    return pdf.save();
}

async function generate() {
    const names = normalizeParticipants(participants);
    console.log(`Participants: ${names.length}`);

    const templatePdf = await PDFDocument.load(fs.readFileSync(config.templatePath));
    const fontBytes = fs.readFileSync(config.fontPath);

    ensureOutputDir();

    let failed = 0;
    for (const fullName of names) {
        try {
            const bytes = await createCertificate(templatePdf, fontBytes, fullName);
            fs.writeFileSync(path.join(config.outputDir, toFileName(fullName)), bytes);
        } catch (err) {
            failed++;
            console.error(`Failed to generate certificate for "${fullName}":`, err);
        }
    }

    console.log(`Generated: ${names.length - failed}, failed: ${failed}, output: ${config.outputDir}`);
    if (failed > 0) process.exitCode = 1;
}

if (shouldClean || cleanOnly) cleanOutputDir();
if (!cleanOnly) await generate();
