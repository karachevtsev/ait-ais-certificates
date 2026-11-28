import { rgb } from "pdf-lib";

export const config = {
    templatePath: "./certificate-template.pdf",
    fontPath: "./Roboto-Italic.ttf",
    outputDir: "./certificates",
    fileNamePrefix: "AIT_&_AIS_Workshop_Certificate_",

    text: {
        size: 26,
        centerX: 400,
        y: 335,
        color: rgb(0 / 255, 50 / 255, 107 / 255),
    },
};
