// Збирає статичний сайт у dist-web/: сторінку, спільний код, шаблон і шрифт.
import fs from "fs";

import { config } from "../config.js";

const out = "dist-web";

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync("web", out, { recursive: true });
fs.cpSync("lib", `${out}/lib`, { recursive: true });
fs.copyFileSync("config.js", `${out}/config.js`);
fs.copyFileSync(config.templatePath, `${out}/${config.templatePath}`);
fs.copyFileSync(config.fontPath, `${out}/${config.fontPath}`);
// GitHub Pages не має обробляти сайт через Jekyll
fs.writeFileSync(`${out}/.nojekyll`, "");

console.log(`Built ${out}/`);
