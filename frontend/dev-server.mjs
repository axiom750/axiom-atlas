import { createServer, request as httpRequest } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(fileURLToPath(import.meta.url))
const port = 5173
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (path === '/api' || path.startsWith('/api/')) {
    const upstream = httpRequest({ hostname: '127.0.0.1', port: 8081, path: req.url,
      method: req.method, headers: { ...req.headers, host: 'localhost:8081' } }, response => {
      res.writeHead(response.statusCode, response.headers)
      response.pipe(res)
    })
    upstream.on('error', () => { res.writeHead(502); res.end('Backend unavailable') })
    req.pipe(upstream)
    return
  }
  const file = path === '/app.js' ? 'app.js' : path === '/style.css' ? 'style.css' : 'index.html'
  try {
    const body = await readFile(join(root, file))
    res.writeHead(200, { 'Content-Type': types[file.slice(file.lastIndexOf('.'))] + '; charset=utf-8',
      'Cache-Control': 'no-store' })
    res.end(body)
  } catch {
    res.writeHead(404); res.end('Not found')
  }
}).listen(port, '127.0.0.1', () => console.log(`AxiomAtlas frontend: http://localhost:${port}`))
