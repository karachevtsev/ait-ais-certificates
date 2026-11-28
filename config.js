// Спільні налаштування для generate.js і веб-сторінки.
export const config = {
    templatePath: "./certificate-template.pdf",
    fontPath: "./Roboto-Italic.ttf",
    outputDir: "./certificates",
    fileNamePrefix: "AIT_&_AIS_Workshop_Certificate_",

    text: {
        size: 26,
        centerX: 400,
        y: 335,
        // RGB, 0–255
        color: [0, 50, 107],
    },
};
