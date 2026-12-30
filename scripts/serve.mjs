// A tiny static server for working on the site: node scripts/serve.mjs, then open localhost:5173
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2' }
const root = process.cwd(), port = +process.env.PORT || 5173
createServer(async (req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  const path = normalize(join(root, url === '/' ? 'index.html' : url))
  if (!path.startsWith(root)) { res.writeHead(403).end(); return }
  try { const body = await readFile(path); res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' }).end(body) }
  catch { res.writeHead(404).end('Not found') }
}).listen(port, () => console.log(`http://localhost:${port}`))
