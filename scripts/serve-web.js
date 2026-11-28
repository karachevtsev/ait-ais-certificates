// Мінімальний статичний сервер для локальної перевірки dist-web/ (без залежностей).
import fs from "fs";
import http from "http";
import path from "path";

const root = path.resolve("dist-web");
const port = Number(process.env.PORT) || 8080;

const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".pdf": "application/pdf",
    ".ttf": "font/ttf",
    ".png": "image/png",
};

http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const file = path.join(root, urlPath.endsWith("/") ? `${urlPath}index.html` : urlPath);

    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404).end("Not found");
        return;
    }

    res.writeHead(200, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
