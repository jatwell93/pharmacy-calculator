// Minimal static server for local development. Serves the built dist/ folder
// only, and listens on localhost only.

const fs = require("fs");
const http = require("http");
const path = require("path");

const ROOT_DIR = path.join(__dirname, "..", "dist");
const HOST = "127.0.0.1";
const PORT = process.env.PORT || 8888;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
};

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, `http://${HOST}`);
  const filePath = path.join(
    ROOT_DIR,
    pathname === "/" ? "index.html" : pathname,
  );

  if (!filePath.startsWith(ROOT_DIR + path.sep)) {
    res.writeHead(403).end("403 Forbidden");
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404).end("404 Not Found");
      return;
    }
    res.writeHead(200, {
      "Content-Type":
        MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
    });
    res.end(content);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Serving ${ROOT_DIR} at http://localhost:${PORT}`);
});
