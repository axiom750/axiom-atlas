import { chromium, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { createServer } from 'vite'
import { setTimeout as wait } from 'node:timers/promises'
import { createServer as netServer } from 'node:net'
const free = () =>
  new Promise((resolve) => {
    const sock = netServer().listen(0, '127.0.0.1', () => {
      const port = sock.address().port
      sock.close(() => resolve(port))
    })
  })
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
    env: { ...process.env, ADMIN_USERNAME: 'test-editor', ADMIN_PASSWORD: secret },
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
  vite = await createServer({
    server: { port: web, proxy: { '/api': { target, changeOrigin: true } } },
    logLevel: 'error',
  })
  await vite.listen()
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  const base = 'http://127.0.0.1:' + web
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 970 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message.slice(0, 150))
  })
  const btn = (name) => p.getByRole('button', { name, exact: true })
  const click = async (name) => btn(name).first().click()
  const title = (name) => p.getByRole('heading', { name, exact: true }).first().waitFor()
  await p.goto(base)
  await title('Reading commit history')
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: 'test-results/reader.png' })
  await click('Copy')
  await expect.poll(() => p.evaluate(() => navigator.clipboard.readText())).toContain('git log')
  await p.keyboard.press('Control+K')
  await p.locator('[cmdk-input]').fill('Docker')
  await p.locator('[cmdk-item]').first().click()
  await title('Docker')
  await p.goBack()
  await title('Reading commit history')
  await p.keyboard.press('Control+Backslash')
  await expect(p.locator('.sidebar')).toHaveCount(0)
  await p.keyboard.press('Escape')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.screenshot({ path: 'test-results/mobile.png' })
  await expect
    .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390)
  await p.setViewportSize({ width: 1440, height: 970 })
  console.log('Reader, copy, topic digest, focus and mobile passed')
  await click('Admin sign in')
  await p.getByLabel('Username').fill('test-editor')
  await p.getByLabel('Password').fill(secret)
  await click('Sign in')
  await click('New page')
  await p.getByPlaceholder('Untitled').fill('Browser note')
  await p.locator('.tiptap').first().click()
  await p.keyboard.type('/head')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Revision')
  await p.keyboard.press('Enter')
  await p.keyboard.type('[[Systems]]')
  await p.screenshot({ path: 'test-results/writer.png' })
  await click('Source')
  const source = p.getByLabel('Markdown source')
  await expect(source).toHaveValue(/# Revision/)
  await source.fill(
    '# Revision\n\n[[Systems]]\n\n<script>alert(1)</script>\n\n|A|B|\n|---|---|\n|1|2|',
  )
  await click('Preview')
  await expect(p.locator('.writer table')).toHaveCount(1)
  await expect(p.locator('.writer script')).toHaveCount(0)
  await p.keyboard.press('Control+s')
  await title('Browser note')
  await click('Edit')
  await click('Source')
  await expect(source).toHaveValue(/# Revision/)
  await click('Close')
  await click('Bookmark')
  await btn('Remove bookmark').waitFor()
  await p.keyboard.press('Control+k')
  await p.locator('[cmdk-input]').fill('Systems')
  await p.locator('[cmdk-item]').filter({ hasText: 'Systems' }).first().click()
  await title('Systems')
  await p.goBack()
  await title('Browser note')
  const privateUrl = p.url()
  await p.locator('.account button').last().click()
  await expect(p.locator('html')).toHaveClass(/dark/)
  await p.screenshot({ path: 'test-results/dark.png' })
  await p.locator('.account button').last().click()
  const visitor = await browser.newPage()
  await visitor.goto(privateUrl)
  await visitor.getByText('Page unavailable', { exact: true }).waitFor()
  await visitor.close()
  console.log('Login, slash commands, Markdown preview, save and privacy passed')
  await click('Template Studio')
  await p.getByPlaceholder('Template name').fill('Reference')
  const drag = async (from, to) => {
    const a = await from.boundingBox(),
      b = await to.boundingBox()
    await p.mouse.move(a.x + 10, a.y + a.height / 2)
    await p.mouse.down()
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 20 })
    await wait(200)
    await p.mouse.up()
  }
  await drag(btn('Terminal'), p.locator('.drop'))
  await p.screenshot({ path: 'test-results/drop.png' })
  await p.getByLabel('Default content').waitFor()
  await click('Divider')
  await drag(p.getByTitle('Move block').last(), p.locator('.tile').first())
  await expect(p.locator('.tile').first()).toContainText('Divider')
  await p.locator('.tile').last().locator('button').last().click()
  await p.getByLabel('Default content').fill('echo hello')
  await p.getByLabel('Required').check()
  await p.screenshot({ path: 'test-results/studio.png' })
  await click('Save draft')
  await p.getByText('Draft saved').waitFor()
  await click('Live preview')
  await expect(p.locator('.studio pre')).toHaveText('echo hello')
  await click('Edit layout')
  await click('Publish layout')
  await p.getByText('Layout published').waitFor()
  await click('Close')
  await click('New page')
  await p.getByLabel('Template', { exact: true }).selectOption({ label: 'Reference' })
  await p.getByPlaceholder('Untitled').fill('Published example')
  await p.getByLabel('Public lesson').check()
  await p.locator('footer button[type=submit]').click()
  await title('Published example')
  await expect(p.locator('article pre')).toHaveText('echo hello')
  const publicUrl = p.url()
  await Promise.all([p.waitForURL(base + '/'), click('Sign out')])
  await p.goto(publicUrl)
  await title('Published example')
  await expect(p.locator('article pre')).toHaveText('echo hello')
  expect(errors).toEqual([])
  console.log('Layout draft, preview, publish, creation and anonymous read passed')
} finally {
  backend.kill()
  await browser?.close()
  await vite?.close()
}
