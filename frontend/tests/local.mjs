import { chromium } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { createServer, preview } from 'vite'
import { setTimeout as wait } from 'node:timers/promises'
import { createServer as netServer } from 'node:net'
const free = () =>
  new Promise((resolve) => {
    const sock = netServer().listen(0, '127.0.0.1', () => {
      const port = sock.address().port
      sock.close(() => resolve(port))
    })
  })
export async function runLocal(run, production = false) {
  const port = await free(),
    web = await free()
  const jar = readdirSync('../backend/build/libs').find(
    (f) => f.endsWith('.jar') && !f.endsWith('-plain.jar'),
  )
  const secret = randomUUID()
  const backend = spawn(
    'java',
    [
      '-jar',
      '../backend/build/libs/' + jar,
      '--spring.profiles.active=local',
      '--server.port=' + port,
      '--spring.datasource.url=jdbc:h2:mem:browser;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE',
    ],
    {
      windowsHide: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        ADMIN_USERNAME: 'test-editor',
        ADMIN_PASSWORD: secret,
      },
    },
  )
  let browser, vite
  try {
    const target = 'http://127.0.0.1:' + port
    for (let i = 0; i < 90; i++) {
      if (backend.exitCode !== null) throw Error('Test backend exited')
      if (
        await fetch(target + '/api/auth/me')
          .then((r) => r.ok)
          .catch(() => false)
      )
        break
      await wait(500)
    }
    if (production) {
      const server = await preview({
        preview: {
          host: '127.0.0.1',
          port: web,
          strictPort: true,
          proxy: { '/api': { target, changeOrigin: true } },
        },
        logLevel: 'error',
      })
      vite = { close: () => server.httpServer.close() }
    } else {
      vite = await createServer({
        server: { port: web, proxy: { '/api': { target, changeOrigin: true } } },
        logLevel: 'error',
      })
      await vite.listen()
    }
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || 'chrome',
      headless: true,
    })
    const base = 'http://127.0.0.1:' + web

    await run({ browser, base, secret })
  } finally {
    backend.kill()
    await browser?.close()
    await vite?.close()
  }
}
