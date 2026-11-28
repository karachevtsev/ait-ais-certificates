import * as pdfLib from "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm";
import fontkit from "https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/+esm";
import JSZip from "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm";

import { config } from "./config.js";
import { createCertificate, normalizeParticipants, parseNames, toFileName } from "./lib/certificate.js";

const DRAFT_KEY = "certificates:names";
const ZIP_NAME = "AIT_&_AIS_Workshop_Certificates.zip";

const $ = (id) => document.getElementById(id);
const ui = {
    names: $("names"),
    clear: $("clear"),
    count: $("count"),
    warnings: $("warnings"),
    previewName: $("preview-name"),
    preview: $("preview"),
    previewPlaceholder: $("preview-placeholder"),
    previewOpen: $("preview-open"),
    downloadOne: $("download-one"),
    downloadAll: $("download-all"),
    progress: $("progress"),
    status: $("status"),
};

const state = {
    templatePdf: null,
    fontBytes: null,
    names: [],
    previewUrl: null,
    busy: false,
};

// ---------- helpers ----------

function setStatus(text, isError = false) {
    ui.status.textContent = text;
    ui.status.classList.toggle("error", isError);
}

function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
}

function saveDraft(value) {
    try { localStorage.setItem(DRAFT_KEY, value); } catch { /* приватний режим тощо */ }
}

function loadDraft() {
    try { return localStorage.getItem(DRAFT_KEY) ?? ""; } catch { return ""; }
}

function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function debounce(fn, ms) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), ms);
    };
}

const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 0));

function render(fullName) {
    return createCertificate({
        pdfLib,
        fontkit,
        templatePdf: state.templatePdf,
        fontBytes: state.fontBytes,
        fullName,
        text: config.text,
    });
}

const ready = () => state.templatePdf && state.fontBytes;

/** Статус «у спокої»: відповідає поточному списку. Замінює повідомлення про попереднє завантаження. */
function showIdleStatus() {
    if (!ready() || state.busy) return;
    const n = state.names.length;
    setStatus(n
        ? `Готово до генерації: ${n} ${plural(n, "сертифікат", "сертифікати", "сертифікатів")}.`
        : "Додайте імена учасників.");
}

// ---------- names ----------

function updateNames() {
    const { names, duplicates } = normalizeParticipants(parseNames(ui.names.value));
    state.names = names;

    ui.count.textContent = `${names.length} ${plural(names.length, "учасник", "учасники", "учасників")}`;

    ui.warnings.hidden = duplicates.length === 0;
    ui.warnings.textContent = duplicates.length
        ? `Повтори пропущено (${duplicates.length}): ${[...new Set(duplicates)].join(", ")}`
        : "";

    updatePreviewOptions();
    updateButtons();
    showIdleStatus();
}

function updatePreviewOptions() {
    const previous = ui.previewName.value;
    ui.previewName.replaceChildren();

    if (state.names.length === 0) {
        ui.previewName.append(new Option("Спершу додайте імена"));
        ui.previewName.disabled = true;
        clearPreview();
        return;
    }

    // Найдовше ім'я першим: на ньому найлегше помітити, що текст не вміщається.
    const longest = state.names.reduce((a, b) => (b.length > a.length ? b : a));
    for (const name of state.names) {
        ui.previewName.append(new Option(name === longest ? `${name} (найдовше)` : name, name));
    }

    ui.previewName.disabled = false;
    ui.previewName.value = state.names.includes(previous) ? previous : longest;
    if (ui.previewName.value !== previous) showPreview();
}

function updateButtons() {
    const enabled = ready() && state.names.length > 0 && !state.busy;
    ui.downloadAll.disabled = !enabled;
    ui.downloadOne.disabled = !enabled;
    ui.downloadAll.textContent = state.names.length
        ? `Завантажити ZIP (${state.names.length} PDF)`
        : "Завантажити ZIP";
}

// ---------- preview ----------

function clearPreview() {
    if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
    state.previewUrl = null;
    ui.preview.hidden = true;
    ui.preview.removeAttribute("src");
    ui.previewOpen.hidden = true;
    ui.previewPlaceholder.hidden = false;
}

let previewToken = 0;

async function showPreview() {
    const name = ui.previewName.value;
    if (!ready() || !state.names.includes(name)) return;

    const token = ++previewToken;
    const bytes = await render(name);
    if (token !== previewToken) return; // поки рендерили, вибрали інше ім'я

    clearPreview();
    state.previewUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    ui.preview.src = `${state.previewUrl}#toolbar=0&navpanes=0&view=Fit`;
    ui.preview.hidden = false;
    ui.previewOpen.href = state.previewUrl;
    ui.previewOpen.hidden = false;
    ui.previewPlaceholder.hidden = true;
}

// ---------- downloads ----------

async function downloadOne() {
    const name = ui.previewName.value;
    const bytes = await render(name);
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), toFileName(name, config.fileNamePrefix));
}

async function downloadAll() {
    const names = [...state.names];
    state.busy = true;
    updateButtons();
    ui.progress.hidden = false;
    ui.progress.max = names.length;
    ui.progress.value = 0;

    const zip = new JSZip();
    const failed = [];

    try {
        for (const [i, name] of names.entries()) {
            setStatus(`Генерація ${i + 1} з ${names.length}: ${name}`);
            try {
                zip.file(toFileName(name, config.fileNamePrefix), await render(name));
            } catch (err) {
                console.error(name, err);
                failed.push(name);
            }
            ui.progress.value = i + 1;
            await nextFrame(); // даємо браузеру оновити прогрес
        }

        setStatus("Пакування ZIP…");
        const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
        downloadBlob(blob, ZIP_NAME);

        const ok = names.length - failed.length;
        setStatus(
            failed.length
                ? `Готово: ${ok}. Не вдалося: ${failed.join(", ")}`
                : `Готово: ${ok} ${plural(ok, "сертифікат", "сертифікати", "сертифікатів")} у ${ZIP_NAME}`,
            failed.length > 0,
        );
    } catch (err) {
        console.error(err);
        setStatus(`Помилка: ${err.message}`, true);
    } finally {
        state.busy = false;
        ui.progress.hidden = true;
        updateButtons();
    }
}

// ---------- init ----------

async function loadAssets() {
    try {
        const [templateBytes, fontBytes] = await Promise.all(
            [config.templatePath, config.fontPath].map(async (url) => {
                const res = await fetch(url);
                if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
                return res.arrayBuffer();
            }),
        );

        state.templatePdf = await pdfLib.PDFDocument.load(templateBytes);
        state.fontBytes = fontBytes;
        showIdleStatus();
    } catch (err) {
        console.error(err);
        const hint = location.protocol === "file:"
            ? " Сторінку треба відкривати через веб-сервер, а не як файл (див. README)."
            : "";
        setStatus(`Не вдалося завантажити шаблон або шрифт: ${err.message}.${hint}`, true);
    }
}

ui.names.value = loadDraft();

const onNamesInput = debounce(() => {
    saveDraft(ui.names.value);
    updateNames();
}, 300);

ui.names.addEventListener("input", onNamesInput);
ui.clear.addEventListener("click", () => {
    ui.names.value = "";
    saveDraft("");
    updateNames();
    ui.names.focus();
});
ui.previewName.addEventListener("change", showPreview);
ui.downloadOne.addEventListener("click", downloadOne);
ui.downloadAll.addEventListener("click", downloadAll);

updateNames();
await loadAssets();
updateButtons();
showPreview();
