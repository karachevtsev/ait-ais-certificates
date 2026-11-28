import fs from "fs";
import path from "path";
import * as fontkit from "fontkit";
import * as pdfLib from "pdf-lib";

import { config } from "./config.js";
import { createCertificate, normalizeParticipants, toFileName } from "./lib/certificate.js";
import { participants } from "./participants.js";

const args = new Set(process.argv.slice(2));
const shouldClean = !args.has("--no-clean");
const cleanOnly = args.has("--clean");

function cleanOutputDir() {
    fs.rmSync(config.outputDir, { recursive: true, force: true });
    console.log(`Cleaned ${config.outputDir}`);
}

async function generate() {
    const { names, duplicates } = normalizeParticipants(participants);
    for (const name of duplicates) console.warn(`Duplicate participant skipped: "${name}"`);
    console.log(`Participants: ${names.length}`);

    const templatePdf = await pdfLib.PDFDocument.load(fs.readFileSync(config.templatePath));
    const fontBytes = fs.readFileSync(config.fontPath);

    fs.mkdirSync(config.outputDir, { recursive: true });

    let failed = 0;
    for (const fullName of names) {
        try {
            const bytes = await createCertificate({
                pdfLib,
                fontkit,
                templatePdf,
                fontBytes,
                fullName,
                text: config.text,
            });
            fs.writeFileSync(path.join(config.outputDir, toFileName(fullName, config.fileNamePrefix)), bytes);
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
