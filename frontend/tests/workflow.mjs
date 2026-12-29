import { expect } from '@playwright/test'
import { setTimeout as wait } from 'node:timers/promises'
import { runLocal } from './local.mjs'
await runLocal(async ({ browser, base, secret }) => {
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
  const click = async (name) =>
    ['Source', 'Preview', 'Write'].includes(name)
      ? p.getByRole('tab', { name, exact: true }).click()
      : btn(name).first().click()
  p.on('dialog', async (d) => {
    errors.push(d.type())
    await d.dismiss()
  })
  async function choose(label, name) {
    await p.getByRole('combobox', { name: label }).click()
    await p.getByRole('option', { name, exact: true }).click()
  }
  const title = (name) => p.getByRole('heading', { name, exact: true }).first().waitFor()
  const publicRequests = []
  p.on('request', (r) => {
    const path = new URL(r.url()).pathname
    if (path.startsWith('/api/')) publicRequests.push(path)
  })
  await p.addInitScript(() => {
    window.atlasShift = 0
    new PerformanceObserver((list) => {
      for (const item of list.getEntries())
        if (!item.hadRecentInput) window.atlasShift += item.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await p.goto(base)
  await title('Documentation')
  for (const name of [
    'Java',
    'Spring',
    'Spring Boot',
    'Maven',
    'Gradle',
    'Docker',
    'Git',
    'GitLab',
    'GitHub',
  ])
    await title(name)
  await expect(p.locator('body')).not.toContainText(
    /sign in|admin|digest|cheatsheets|notes|template studio/i,
  )
  await p.locator('.recent-docs a').first().waitFor()
  await p.evaluate(() => document.fonts.ready)
  console.log(
    'Documentation FCP in ms',
    await p.evaluate(() =>
      Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
    ),
  )
  await p.screenshot({ path: 'test-results/docs.png' })
  console.log('Homepage layout shift before resizing', await p.evaluate(() => window.atlasShift))
  for (const width of [1920, 1440, 1366, 1024, 768, 390, 360]) {
    await p.setViewportSize({ width, height: 900 })
    await expect
      .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width)
  }
  const mode = (name) => p.getByRole('radio', { name, exact: true }).check()
  await expect(p.getByRole('button', { name: /appearance/i })).toHaveCount(0)
  await mode('Dark')
  await expect(p.locator('html')).toHaveClass(/dark/)
  await p.setViewportSize({ width: 1440, height: 970 })
  await p.screenshot({ path: 'test-results/docs-dark.png' })
  const second = await ctx.newPage()
  await second.goto(base)
  await expect(second.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await mode('Light')
  await expect(second.getByRole('radio', { name: 'Light' })).toBeChecked()
  await second.close()
  await mode('Dark')
  await p.reload()
  await title('Documentation')
  await expect(p.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await mode('System')
  await p.emulateMedia({ colorScheme: 'light' })
  await expect(p.locator('html')).not.toHaveClass(/dark/)
  await p.emulateMedia({ colorScheme: 'dark' })
  await expect(p.locator('html')).toHaveClass(/dark/)
  await mode('Light')
  await expect(p.locator('html')).not.toHaveClass(/dark/)
  await p.emulateMedia({ colorScheme: 'light' })
  await p.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(() => p.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390)
  await p.setViewportSize({ width: 1440, height: 970 })
  const firstDocument = await p.evaluate(() => performance.timeOrigin)
  await p.getByRole('heading', { name: 'Spring Boot', exact: true }).click()
  await title('Features')
  await btn('On this page').waitFor()
  await p.getByRole('button', { name: 'Topics', exact: true }).click()
  await expect(p.locator('.doc-menu a').first()).toBeVisible()
  await p.keyboard.press('Escape')
  for (const width of [320, 390, 768, 925, 1248, 1440]) {
    await p.setViewportSize({ width, height: 970 })
    expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (width === 390) await p.screenshot({ path: 'test-results/boot-mobile.png' })
  }
  await title('Getting started')
  await expect(p.locator('.doc-tabs [aria-current]')).toHaveText('Overview')
  await expect(p.locator('.topic-overview ol a')).toHaveCount(4)
  await expect(p.locator('.doc-nav-item > a[aria-current]')).toHaveText('Spring Boot')
  await p.screenshot({ path: 'test-results/boot.png' })
  await mode('Dark')
  await p.screenshot({ path: 'test-results/boot-dark.png' })
  await mode('Light')
  await p.locator('.doc-tabs').getByText('Guides').click()
  await title('Hands-on guides')
  await p.locator('.doc-tabs').getByText('Samples').click()
  await title('Expected result')
  await expect(p.locator('article pre')).toContainText('GreetingController')
  expect(await p.evaluate(() => performance.timeOrigin)).toBe(firstDocument)
  await p.goto(base + '/?entry=doc-0')
  await title('Reading commit history')
  await p.evaluate(() => document.fonts.ready)
  await btn('On this page').waitFor()
  await p.screenshot({ path: 'test-results/reader.png' })
  await click('On this page')
  await expect(p.locator('.reader-outline')).toContainText('Practical notes')
  await p.keyboard.press('Escape')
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
  await p.getByRole('link', { name: 'All topics' }).click()
  await p.getByRole('link', { name: 'Start with Java' }).click()
  await title('Run your first Java program')
  await expect(p.locator('.course-index a')).toHaveCount(4)
  await expect(p.locator('.doc-sidebar .course-index [aria-current=page]')).toContainText(
    'Run your first Java program',
  )
  await expect(p.locator('.course-lesson')).toContainText('javac StudyLog.java')
  const courseTimeOrigin = await p.evaluate(() => performance.timeOrigin)
  await click('On this page')
  await p.locator('.reader-outline').getByRole('link', { name: 'Practice', exact: true }).click()
  expect(new URL(p.url()).hash).toBe('#practice')
  await p.locator('.course-index a').nth(1).click()
  await title('Values, conditions and methods')
  expect(await p.evaluate(() => performance.timeOrigin)).toBe(courseTimeOrigin)
  await p.reload()
  await title('Values, conditions and methods')
  await p.screenshot({ path: 'test-results/docs-reader.png' })
  await mode('Dark')
  await p.screenshot({ path: 'test-results/docs-reader-dark.png' })
  await mode('Light')
  await p.keyboard.press('Control+K')
  await p.locator('[cmdk-input]').fill('Spring endpoint')
  await p.getByRole('option', { name: /Run your first HTTP endpoint/ }).click()
  await title('Run your first HTTP endpoint')
  const courseCheck = await ctx.newPage()
  const courseRequests = []
  courseCheck.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) courseRequests.push(r.method())
  })
  await courseCheck.route('**/api/learn', (route) => route.abort())
  for (const [topic, heading] of [
    ['Java', 'Run your first Java program'],
    ['Git', 'Track a project from the first commit'],
    ['Maven', 'Create a Maven Java project'],
    ['Gradle', 'Start a Gradle project and run the wrapper'],
    ['Spring', 'Build a dependency graph'],
    ['Spring Boot', 'Run your first HTTP endpoint'],
    ['Docker', 'Run an image and inspect a container'],
    ['GitHub', 'Share a project on GitHub'],
    ['GitLab', 'Create a project and open a merge request'],
  ]) {
    await courseCheck.goto(base + '/?' + new URLSearchParams({ topic, tab: 'Course' }))
    await expect(courseCheck.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    await expect(courseCheck.locator('.course-index a')).toHaveCount(4)
    await courseCheck.locator('.course-index a').last().click()
    await expect(courseCheck.locator('.course-lesson')).toContainText('Check your work')
  }
  await courseCheck.setViewportSize({ width: 390, height: 844 })
  await expect(courseCheck.getByRole('button', { name: 'Browse topics' })).toBeVisible()
  await courseCheck.getByRole('button', { name: 'Browse topics' }).click()
  await expect(
    courseCheck.locator('.doc-sidebar').getByRole('link', { name: 'Docker' }),
  ).toBeVisible()
  await courseCheck.locator('.doc-sidebar').getByRole('link', { name: 'Docker' }).click()
  await expect(
    courseCheck.getByRole('heading', { name: 'Run an image and inspect a container' }),
  ).toBeVisible()
  await expect(courseCheck.locator('.course .course-index a')).toHaveCount(4)
  expect(
    await courseCheck.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390)
  await courseCheck.screenshot({ path: 'test-results/docs-reader-mobile.png' })
  await courseCheck.locator('.lesson-menu summary').click()
  await courseCheck.locator('.course-index a').nth(1).click()
  await expect(
    courseCheck.getByRole('heading', { name: 'Build an image for your Boot API' }),
  ).toBeVisible()
  expect(courseRequests).toEqual([])
  await courseCheck.close()

  // Keep A visible during a slow B, then open C and release B last.
  // Playwright's simulated clock affects the entire browser context.
  const race = await browser.newPage()
  const initialTime = new Date('2026-12-01T12:00:00Z')
  await race.clock.install({ time: initialTime })
  await race.goto(base)
  const recent = race.locator('.recent-docs a')
  await recent.first().waitFor()
  const slowPath = await recent.first().getAttribute('href')
  const fastPath = await recent.nth(1).getAttribute('href')
  let release
  const hold = new Promise((resolve) => {
    release = resolve
  })
  await race.route(
    '**/api/learn/*',
    async (route) => {
      await hold
      await route.continue().catch(() => {})
    },
    { times: 1 },
  )
  await race.clock.pauseAt(new Date(initialTime.getTime() + 60_000))
  await recent.first().evaluate((a) => a.click())
  await expect(recent.first()).toHaveAttribute('aria-busy', 'true')
  await race.clock.runFor(159)
  await expect(race.locator('.doc-opening .atlas-loader')).toHaveCount(0)
  await race.clock.runFor(1)
  await expect(race.locator('.doc-hero')).toBeVisible()
  await expect(race.locator('.doc-opening .atlas-loader')).toBeVisible()
  await race.clock.runFor(3840)
  await expect(race.locator('.doc-opening .loading-message')).toBeVisible()
  await race.clock.resume()
  await recent.nth(1).click()
  await race.waitForURL(base + fastPath)
  release()
  await expect(race.locator('.doc-opening')).toHaveCount(0)
  await race.goBack()
  await expect(recent.first()).toBeVisible()
  await race.route('**/api/learn/*', (route) => route.abort(), { times: 1 })
  await recent.first().click()
  await expect(race.locator('.doc-hero')).toBeVisible()
  await race.getByRole('button', { name: 'Retry', exact: true }).click()
  await race.waitForURL(base + slowPath)
  await race.goBack()
  await expect(recent.first()).toBeVisible()
  await race.goForward()
  await expect(race.locator('article')).toBeVisible()
  await race.close()
  console.log('Reader, copy, topic digest, focus and mobile passed')
  expect(publicRequests.every((path) => path.startsWith('/api/learn'))).toBe(true)
  let releaseSession
  const sessionGate = new Promise((resolve) => {
    releaseSession = resolve
  })
  await p.route(
    '**/api/auth/me',
    async (request) => {
      await sessionGate
      await request.continue()
    },
    { times: 1 },
  )
  await p.goto(base + '/admin')
  const loader = p.locator('.atlas-loader.page-loader')
  await expect(loader).toBeVisible()
  await expect(loader).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(loader).toHaveCSS('box-shadow', 'none')
  await expect(loader.locator('svg')).toHaveCSS('animation-name', 'atlas-spin')
  for (const [width, height] of [
    [1440, 970],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await expect
      .poll(() => loader.boundingBox())
      .toEqual({
        x: (width - 28) / 2,
        y: (height - 28) / 2,
        width: 28,
        height: 28,
      })
  }
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await expect(loader.locator('svg')).toHaveCSS('animation-name', 'none')
  await p.screenshot({ path: 'test-results/loader.png' })
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.setViewportSize({ width: 1440, height: 970 })
  releaseSession()
  await p.getByLabel('Username').waitFor()
  await expect(p.locator('.sign-in')).toHaveCSS('opacity', '1')
  await p.screenshot({ path: 'test-results/login.png' })
  await p.getByLabel('Username').fill('test-editor')
  await expect(loader).toHaveCount(0)
  await p.getByLabel('Password').fill(secret)
  await click('Sign in')
  await title('Reading commit history')
  const digestPage = await ctx.newPage()
  const calls = []
  digestPage.on('request', (r) => {
    const u = new URL(r.url())
    if (u.pathname.startsWith('/api/')) calls.push(u.pathname + u.search)
  })
  await digestPage.goto(base + '/admin?digest=e')
  await digestPage.locator('.digest section button').first().waitFor()
  await digestPage.waitForLoadState('networkidle')
  expect(calls.filter((path) => path.includes('?q='))).toEqual(['/api/library?q=e'])
  expect(calls.filter((path) => path.startsWith('/api/library/'))).toHaveLength(3)
  expect(calls).toHaveLength(6)
  await digestPage.getByRole('button', { name: 'Show preview', exact: true }).first().click()
  await expect.poll(() => calls.length).toBe(7)
  await digestPage.close()
  await click('Study desk')
  await title('Study desk')
  await expect(p.locator('.desk-grid')).toContainText('Reading commit history')
  await mode('Dark')
  await expect(p.locator('.desk-0')).toHaveCSS('background-color', 'rgb(42, 45, 50)')
  await expect(p.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#1b1e23')
  await p.screenshot({ path: 'test-results/study-desk.png' })
  await p.setViewportSize({ width: 390, height: 844 })
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await p.screenshot({ path: 'test-results/study-desk-mobile.png' })
  await p.setViewportSize({ width: 1440, height: 970 })
  await p.reload()
  await title('Reading commit history')
  await expect(p.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await mode('Light')
  await p.locator('a[href="/admin/design"]').click()
  await p.getByRole('link', { name: 'New document' }).click()
  await p.getByLabel('Document title').fill('A visual guide')
  await p.locator('.part-form .tiptap').fill('Read this first')
  await expect(p.getByTitle('Add Sticky', { exact: true })).toHaveCount(0)
  const gripTool = btn('Move toolbar')
  const viewport = p.viewportSize()
  const mx = viewport.width / 2,
    my = viewport.height / 2
  async function dragToolbar(x, y) {
    const rect = await gripTool.boundingBox()
    await p.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2)
    await p.mouse.down()
    await p.mouse.move(x, y, { steps: 9 })
  }
  await gripTool.press('ArrowUp')
  await expect(p.locator('.designer')).toHaveAttribute('data-dock', 'Top')
  await dragToolbar(18, my)
  await p.keyboard.press('Escape')
  await p.mouse.up()
  await expect(p.locator('.designer')).toHaveAttribute('data-dock', 'Top')
  for (const [edge, x, y] of [
    ['Left', 15, my],
    ['Top', mx, 20],
    ['Bottom', mx, viewport.height - 12],
    ['Right', viewport.width - 20, my],
  ]) {
    await dragToolbar(x, y)
    await expect(p.locator('.dock-target')).toHaveAttribute('data-edge', edge)
    await p.mouse.up()
    await expect(p.locator('.dock-target')).toHaveCount(0)
    await expect(p.locator('.designer')).toHaveAttribute('data-dock', edge)
    const box = await p.locator('.insert-dock').boundingBox()
    expect(
      edge === 'Left' || edge === 'Right' ? box.height > box.width : box.width > box.height,
    ).toBe(true)
  }
  async function dragSection(label, x, y, target, cancel = false) {
    const tool = await p.getByTitle('Add ' + label, { exact: true }).boundingBox()
    const cell = p.locator('.design-part').first()
    await cell.scrollIntoViewIfNeeded()
    const box = await cell.boundingBox()
    await p.mouse.move(tool.x + tool.width / 2, tool.y + tool.height / 2)
    await p.mouse.down()
    await p.mouse.move(box.x + box.width * x, box.y + box.height * y, {
      steps: 12,
    })
    await expect(p.locator('.part-ghost')).toHaveText(new RegExp(target))
    if (cancel) await p.keyboard.press('Escape')
    await p.mouse.up()
    await expect(p.locator('.part-ghost')).toHaveCount(0)
  }
  await dragSection('Heading', 0.5, 0.05, 'Insert above', true)
  await expect(p.locator('.design-part')).toHaveCount(1)
  await dragSection('Divider', 0.5, 0.05, 'Insert above')
  await expect(p.locator('.design-part')).toHaveCount(2)
  await expect(p.locator('.design-part').first().locator('hr')).toHaveCount(1)
  await p.getByTitle('Remove section').click()
  await dragSection('Restore', 0.91, 0.5, 'Place right')
  await expect(p.locator('.doc-part.pair')).toHaveCount(2)
  await expect(p.locator('.design-part').last().locator('hr')).toHaveCount(1)
  await p.getByTitle('Remove section').click()
  await p.getByTitle('Full width', { exact: true }).click()
  await click('Drag sky sticky onto the page')
  await p.getByLabel('Sticky note', { exact: true }).fill('Remember this')
  await dragSection('Reference', 0.5, 0.93, 'Insert below')
  await expect(p.locator('.design-part')).toHaveCount(2)
  await p.getByLabel('Reference URL').fill('https://example.org/read')
  await p.getByPlaceholder('Display title').fill('Further reading')
  await p.getByTitle('Add Video').click()
  await p.getByLabel('Reference URL').fill('https://example.org/watch')
  await click('More blocks')
  await p.getByRole('menuitem', { name: 'Callout' }).click()
  await p.getByLabel('Section content').fill('Production tip')
  await p.locator('.part-properties summary').click()
  await choose('Section tint', 'Accent')
  await p.getByLabel('Border', { exact: true }).check()
  await p.getByTitle('Add Image', { exact: true }).click()
  await p.locator('.part-form input[type=file]').setInputFiles('test-results/mobile.png')
  await p.getByLabel('Image description').fill('Concept map')
  await click('Insert image')
  await click('Save draft')
  await expect(p.locator('.design-bar small')).toHaveText('Draft saved')
  const designerUrl = p.url()
  const publicDesign = designerUrl.replace('/admin/design?', '/?')
  const designGuest = await browser.newPage()
  await designGuest.goto(publicDesign)
  await designGuest.getByText('Page unavailable', { exact: true }).waitFor()
  await p.reload()
  await expect(p.locator('.designer')).toHaveAttribute('data-dock', 'Right')
  await click('Visitor preview')
  await choose('Preview size', 'Mobile')
  await expect
    .poll(() => p.locator('.preview-surface').evaluate((el) => el.scrollWidth))
    .toBeLessThanOrEqual(390)
  await choose('Preview size', 'Desktop')
  await expect(p.locator('.posted-note.sky')).toContainText('Remember this')
  await expect(p.locator('.doc-canvas img')).toHaveAttribute('alt', 'Concept map')
  await click('Publish')
  await expect(p.locator('.design-bar small')).toHaveText('Published')
  await designGuest.reload()
  await expect(designGuest.locator('.doc-canvas')).toContainText('Read this first')
  await expect(designGuest.locator('.reference-card')).toHaveCount(2)
  await expect(designGuest.locator('.doc-part').filter({ hasText: 'Production tip' })).toHaveCSS(
    'border-top-width',
    '1px',
  )
  await click('Edit page')
  await p.locator('.doc-part').first().getByRole('button', { name: 'Edit', exact: true }).click()
  await p.locator('.part-form .tiptap').evaluate((node) => {
    window.inputPaint = []
    node.addEventListener('input', () => {
      const start = performance.now()
      requestAnimationFrame(() =>
        requestAnimationFrame(() => window.inputPaint.push(performance.now() - start)),
      )
    })
  })
  await p.locator('.part-form .tiptap').fill('Unpublished')
  await p.keyboard.press('End')
  await p.keyboard.type(' revision', { delay: 30 })
  await p.screenshot({ path: 'test-results/design.png' })
  console.log(
    'Input to second frame median ms',
    await p.evaluate(() =>
      Math.round(window.inputPaint.sort((a, b) => a - b)[Math.floor(window.inputPaint.length / 2)]),
    ),
  )
  await expect(p.locator('.design-bar small')).toHaveText('Draft saved')
  await designGuest.reload()
  await expect(designGuest.locator('.doc-canvas')).toContainText('Read this first')
  await p.reload()
  await expect(p.locator('.doc-canvas')).toContainText('Unpublished revision')
  await click('Publish')
  await expect(p.locator('.design-bar small')).toHaveText('Published')
  await designGuest.reload()
  await expect(designGuest.locator('.doc-canvas')).toContainText('Unpublished revision')
  const designSession = await p.evaluate(() => performance.timeOrigin)
  async function designTab(name) {
    const link = p.locator('.doc-tabs').getByRole('link', { name, exact: true })
    await expect(link).toHaveAttribute('href', /^\/admin\/design\?/)
    await link.click()
    await expect(p.locator('.doc-tabs [aria-current=page]')).toHaveText(name)
    await expect(p.getByLabel('Document topic')).toHaveValue('Java')
    await expect(btn('Save draft')).toBeVisible()
    expect(new URL(p.url()).pathname).toBe('/admin/design')
    expect(await p.evaluate(() => performance.timeOrigin)).toBe(designSession)
  }
  await designTab('Overview')
  await p.locator('.part-form .tiptap').fill('Private Java overview')
  await designTab('Examples')
  await expect(p.getByLabel('Document title')).toHaveValue('Java examples')
  await designTab('Guides')
  await expect(p.getByLabel('Document title')).toHaveValue('A visual guide')
  await designTab('Overview')
  await expect(p.locator('.doc-canvas')).toContainText('Private Java overview')
  await p.goBack()
  await expect(p.getByLabel('Document title')).toHaveValue('A visual guide')
  await p.goForward()
  await expect(p.locator('.doc-canvas')).toContainText('Private Java overview')
  await designGuest.goto(base + '/?topic=Java')
  await expect(designGuest.locator('.doc-intro')).toBeVisible()
  await expect(designGuest.locator('body')).not.toContainText('Private Java overview')
  await expect(designGuest.locator('.doc-tabs a').last()).toHaveAttribute('href', /^\/\?topic=/)
  await designGuest.close()
  console.log('Design, preview, media, draft isolation and republish passed')
  await p.goto(base + '/admin?entry=doc-0')
  await title('Reading commit history')
  await click('New page')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.getByPlaceholder('Untitled').fill('Browser note')
  await p.locator('.tiptap').first().click()
  await p.keyboard.type('/head')
  await p.keyboard.press('Enter')
  await p.keyboard.type('Revision')
  await p.keyboard.press('Enter')
  await p.keyboard.type('[[Systems]]')
  await expect(p.getByRole('tab', { name: 'Write' })).toHaveCSS('border-top-width', '4px')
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
  await mode('Dark')
  await expect(p.locator('html')).toHaveClass(/dark/)
  await wait(260)
  await p.setViewportSize({ width: 1320, height: 710 })
  await p.locator('.sidebar.desktop').screenshot({ path: 'test-results/sidebar.png' })
  await click('Collapse topics')
  await expect(p.locator('.page-tree')).toHaveCount(0)
  await click('Expand topics')
  await p.setViewportSize({ width: 1440, height: 970 })
  await expect(p.locator('.page-tree .reading')).toHaveText('Browser note')
  await expect(p.locator('.library-article')).toHaveCSS('background-color', 'rgb(42, 45, 50)')
  await p.screenshot({ path: 'test-results/dark.png' })
  await mode('Light')
  const visitor = await browser.newPage()
  await visitor.goto(privateUrl.replace('/admin?', '/?'))
  await visitor.getByText('Page unavailable', { exact: true }).waitFor()
  await visitor.close()
  console.log('Login, slash commands, Markdown preview, save and privacy passed')
  await click('New page')
  await p.locator('.tiptap').first().click()
  await p.keyboard.type('Example')
  await p.keyboard.press('Shift+Home')
  await p.getByTitle('Link', { exact: true }).click()
  await p.getByLabel('Link URL').fill('javascript:alert')
  await expect(btn('Apply')).toBeDisabled()
  await p.getByLabel('Link URL').fill('https://example.com')
  await click('Apply')
  await click('Source')
  await expect(source).toHaveValue(/example.com/)
  await click('Close')
  await click('Discard changes')
  await click('Notes')
  await p.locator('main .notebook').waitFor()
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await expect(btn('Edit')).toHaveCount(0)
  const diaryWrites = []
  const trackDiaryWrites = (request) => {
    if (
      new URL(request.url()).pathname.startsWith('/api/library') &&
      ['POST', 'PUT'].includes(request.method())
    )
      diaryWrites.push(Date.now())
  }
  p.on('request', trackDiaryWrites)
  await p.getByPlaceholder('Untitled').fill('Field diary')
  await p.locator('.tiptap').click()
  const beganTyping = Date.now()
  await p.keyboard.type('Today I learned about git.')
  await wait(1_100)
  expect(diaryWrites).toHaveLength(0)
  await expect(p.locator('.sync')).toHaveText('Saved', { timeout: 10_000 })
  expect(diaryWrites).toHaveLength(1)
  expect(diaryWrites[0] - beganTyping).toBeGreaterThanOrEqual(4_900)
  await p.keyboard.type(' I practiced a branch.')
  await wait(5_400)
  expect(diaryWrites).toHaveLength(1)
  await p.keyboard.press('Control+s')
  await expect(p.locator('.sync')).toHaveText('Saved')
  expect(diaryWrites).toHaveLength(2)
  p.off('request', trackDiaryWrites)
  await p.keyboard.type(' Keep this draft.')
  await btn('Source').click()
  await expect(p.getByLabel('Markdown source')).toHaveValue(/Keep this draft/)
  await btn('Write').click()
  const failWrite = async (status) => {
    await p.route('**/api/library/*', (route) => route.fulfill({ status }), { times: 1 })
    await p.keyboard.press('Control+s')
    await expect(p.locator('.sync')).toHaveText('Retry save')
  }
  await failWrite(409)
  await expect(p.locator('.notebook .tiptap')).toContainText('Keep this draft')
  await click('Directory')
  await expect(p.locator('.notebook .tiptap')).toContainText('Keep this draft')
  await ctx.setOffline(true)
  await btn('Retry save').click()
  await expect(p.locator('.sync')).toHaveText('Retry save')
  await ctx.setOffline(false)
  await failWrite(401)
  await expect(p.locator('.notebook')).toBeHidden()
  await btn('Resume workspace').click()
  await expect(p.locator('.notebook .tiptap')).toContainText('Keep this draft')
  await btn('Retry save').click()
  await expect(p.locator('.sync')).toHaveText('Saved')
  await p.reload()
  await expect(p.locator('.notebook .tiptap')).toContainText('Keep this draft')
  for (const color of ['lemon', 'mint', 'rose', 'sky'])
    await expect(btn('Drag ' + color + ' sticky onto the page')).toBeVisible()
  const pad = btn('Drag rose sticky onto the page')
  const paper = p.locator('.paper-body')
  await expect(btn('Add sticky')).toHaveCount(0)
  await pad.dragTo(paper, { targetPosition: { x: 360, y: 130 } })
  await p.getByLabel('Sticky note', { exact: true }).fill('Review the diagram')
  await expect(p.locator('.sticky-paper.rose')).toHaveCount(1)
  await click('mint')
  const handle = p.getByRole('button', { name: 'Move sticky' }).first()
  const start = await handle.boundingBox()
  expect(start.height).toBeLessThan(32)
  await p.mouse.move(start.x + 30, start.y + 10)
  await p.mouse.down()
  await p.mouse.move(start.x + 120, start.y + 85, { steps: 12 })
  await p.mouse.up()
  const sticky = p.locator('.sticky-paper').first()
  const size = () => sticky.evaluate((el) => [el.offsetWidth, el.offsetHeight])
  const grip = await btn('Resize sticky se').boundingBox()
  await p.mouse.move(grip.x + 10, grip.y + 10)
  await p.mouse.down()
  await p.mouse.move(grip.x + 68, grip.y + 50, { steps: 10 })
  await p.mouse.up()
  const resized = await size()
  expect(resized[0]).toBeGreaterThan(245)
  expect(resized[1]).toBeGreaterThan(170)
  const moved = await p
    .locator('.sticky-paper')
    .first()
    .evaluate((el) => [el.style.left, el.style.top])
  expect(parseFloat(moved[1])).toBeGreaterThan(155)
  await p.locator('.notebook input[type=file]').setInputFiles('test-results/mobile.png')
  await p.getByLabel('Image description').fill('Reading view')
  await click('Insert image')
  await expect(p.locator('.tiptap img')).toHaveCount(1)
  const photo = p.locator('.note-photo')
  const photoBox = () =>
    photo.evaluate((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight])
  await expect(photo).toHaveClass(/floating/)
  await p.locator('.tiptap img').evaluate((img) => img.decode())
  const beforeMove = await photoBox()
  async function moveControl(name, dx, dy) {
    const control = btn(name)
    await control.scrollIntoViewIfNeeded()
    const b = await control.boundingBox()
    const x = b.x + b.width / 2,
      y = b.y + b.height / 2
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + dx, y + dy, { steps: 8 })
    await p.mouse.up()
  }
  await moveControl('Move image', 46, 65)
  const dragged = await photoBox()
  expect(dragged[1]).toBeGreaterThan(beforeMove[1] + 50)
  expect(dragged[0]).toBeGreaterThan(beforeMove[0] + 35)
  await moveControl('Resize image se', -72, -50)
  const smaller = await photoBox()
  expect(smaller[2]).toBeLessThan(dragged[2] - 60)
  expect(Math.abs(smaller[2] - (dragged[2] - 72))).toBeLessThanOrEqual(1)
  expect(Math.abs(smaller[2] / smaller[3] - dragged[2] / dragged[3])).toBeLessThan(0.01)
  await btn('Move image').press('ArrowDown')
  const placed = await photoBox()
  expect(placed[1]).toBe(smaller[1] + 10)
  await p.keyboard.press('Control+s')
  await expect(p.locator('.sync')).toHaveText('Saved')
  await p.reload()
  await expect(p.locator('.notebook .page-title')).toHaveValue('Field diary')
  expect(
    await p
      .locator('.sticky-paper')
      .first()
      .evaluate((el) => [el.style.left, el.style.top]),
  ).toEqual(moved)
  expect(
    await p.locator('.paper-body').evaluate((el) => getComputedStyle(el).backgroundImage),
  ).toContain('repeating-linear-gradient')
  expect(await size()).toEqual(resized)
  await expect(p.locator('.diary .stamp')).toContainText('Page 01')
  await p.locator('.tiptap img').evaluate((img) => img.decode())
  expect(await photoBox()).toEqual(placed)
  await p.setViewportSize({ width: 390, height: 844 })
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await p.setViewportSize({ width: 1440, height: 970 })
  await photo.hover()
  await click('Return image to text')
  await expect(photo).not.toHaveClass(/floating/)
  await btn('Move image').press('ArrowRight')
  await expect(photo).toHaveClass(/floating/)
  await photo.hover()
  await btn('Resize image se').press('ArrowLeft')
  await moveControl('Resize image se', -180, -32)
  await p.keyboard.press('Control+s')
  await expect(p.locator('.sync')).toHaveText('Saved')
  await p.evaluate(() => window.scrollTo(0, 0))
  await photo.hover()
  await p.screenshot({ path: 'test-results/diary-photo.png' })
  await expect(p.locator('.diary .mint textarea')).toHaveValue('Review the diagram')
  await expect(p.locator('.diary img')).toHaveAttribute('alt', 'Reading view')
  await pad.dragTo(paper, { targetPosition: { x: 115, y: 340 } })
  await p.getByLabel('Sticky note', { exact: true }).last().fill('Remember this')
  await p.keyboard.press('Control+s')
  await expect(p.locator('.sync')).toHaveText('Saved')
  await expect(p.locator('.diary .sticky-paper')).toHaveCount(2)
  await expect(p.locator('.diary img')).toHaveAttribute('alt', 'Reading view')
  await wait(400)
  await p.locator('.stamp').click()
  await p.evaluate(() => window.scrollTo(0, 0))
  await wait(250)
  await p.screenshot({ path: 'test-results/diary.png' })
  const guest = await browser.newPage()
  const pageId = new URL(p.url()).searchParams.get('entry')
  expect((await guest.request.get(base + '/api/learn/' + pageId)).status()).toBe(404)
  await guest.close()
  console.log('Diary, sticky and image persisted privately')
  let releasePage
  const delayed = new Promise((resolve) => {
    releasePage = resolve
  })
  await p.route(
    '**/api/library/*',
    async (route) => {
      await delayed
      await route.continue()
    },
    { times: 1 },
  )
  await click('Directory')
  await wait(160)
  await expect(p.locator('.diary .stamp')).toBeVisible()
  await expect(p.locator('.workspace')).not.toContainText('Loading…')
  releasePage()
  await title('Browser note')
  await click('Notes')
  await expect(p.locator('.diary .sticky-paper')).toHaveCount(2)
  await p.locator('.tiptap').click({ position: { x: 24, y: 14 } })
  await p.keyboard.press('Control+Home')
  await p.keyboard.type('More text. ')
  await click('New diary page')
  await expect(p.locator('.stamp')).toContainText('Page 02')
  await p.locator('.tiptap').click()
  await p.keyboard.type('Second page')
  await p.keyboard.press('Control+s')
  await expect(p.locator('.sync')).toHaveText('Saved')
  await p.locator('.page-tree button').filter({ hasText: 'Field diary' }).click()
  await expect(p.locator('.tiptap')).toContainText('More text.')
  await p.locator('.tiptap').fill('Diary text should stay readable beside each sticky. '.repeat(65))
  const diaryTextPlacement = () =>
    p.locator('.tiptap').evaluate((editor) => {
      const notes = Array.from(document.querySelectorAll('.notebook .sticky-paper'), (note) =>
        note.getBoundingClientRect(),
      )
      const range = document.createRange()
      const lines = []
      const text = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT)
      while (text.nextNode()) {
        range.selectNodeContents(text.currentNode)
        lines.push(...Array.from(range.getClientRects()).filter((rect) => rect.width > 0))
      }
      const beside = lines.some((line) =>
        notes.some((note) => line.bottom > note.top && line.top < note.bottom),
      )
      const hidden = lines.some((line) =>
        notes.some(
          (note) =>
            line.left < note.right &&
            line.right > note.left &&
            line.top < note.bottom &&
            line.bottom > note.top,
        ),
      )
      return { beside, hidden }
    })
  await expect.poll(diaryTextPlacement).toEqual({ beside: true, hidden: false })
  await btn('Move sticky').first().press('ArrowUp')
  await expect.poll(diaryTextPlacement).toEqual({ beside: true, hidden: false })
  await p.setViewportSize({ width: 390, height: 844 })
  await expect.poll(async () => (await diaryTextPlacement()).hidden).toBe(false)
  await p.setViewportSize({ width: 1440, height: 970 })
  await click('Directory')
  await title('Browser note')
  await click('Template Studio')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await p.getByPlaceholder('Template name').fill('Reference')
  const drag = async (from, to, x = 0.5, y = 0.5, edge = '') => {
    const a = await from.boundingBox(),
      b = await to.boundingBox()
    await p.mouse.move(a.x + 10, a.y + a.height / 2)
    await p.mouse.down()
    await p.mouse.move(b.x + b.width * x, b.y + b.height * y, { steps: 20 })
    await wait(200)
    if (edge) await expect(to.locator('.snap-' + edge + '.targeted')).toHaveCount(1)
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
  await drag(btn('Paragraph'), p.locator('.tile').last(), 0.9, 0.5, 'right')
  await sameRow('.tile.half')
  await drag(p.getByTitle('Move block').last(), p.locator('.tile').nth(1), 0.1, 0.5, 'left')
  await expect(p.locator('.tile').nth(1)).toContainText('Paragraph')
  await drag(p.getByTitle('Move block').nth(1), p.locator('.tile').first(), 0.5, 0.1, 'above')
  await expect(p.locator('.tile').first()).toContainText('Paragraph')
  await drag(p.getByTitle('Move block').first(), p.locator('.tile').last(), 0.5, 0.95, 'below')
  await expect(p.locator('.tile').last()).toContainText('Paragraph')
  await expect(p.locator('.lift')).toHaveCount(0)
  // The drag sensor suppresses the trailing click immediately after pointerup.
  await wait(110)
  await click('Remove')
  await p.getByRole('alertdialog').waitFor()
  await p.keyboard.press('Escape')
  await expect(p.locator('.tile').last()).toContainText('Paragraph')
  await click('Remove')
  await click('Remove block')
  await p.locator('.tile').last().locator('button').last().click()
  await choose('Width', 'Half')
  await click('Divider')
  await click('Section heading')
  await p.getByLabel('Default content').fill('Paired heading')
  await choose('Width', 'Half')
  await drag(p.getByTitle('Move block').last(), p.locator('.empty-cell').first())
  await expect(p.locator('.tile').nth(2)).toContainText('Section heading')
  async function sameRow(selector) {
    const cells = p.locator(selector)
    await expect(cells).toHaveCount(2)
    await expect
      .poll(async () => {
        const [a, b] = await cells.evaluateAll((nodes) =>
          nodes.map((n) => n.getBoundingClientRect()),
        )
        return a.top === b.top && a.right < b.left
      })
      .toBe(true)
  }
  await sameRow('.tile.half')
  await p.screenshot({ path: 'test-results/studio.png' })
  await click('Image')
  await p.locator('.studio input[type=file]').setInputFiles('test-results/mobile.png')
  await p.getByLabel('Image description').fill('Template diagram')
  await click('Insert image')
  await click('Save draft')
  await p.getByText('Draft saved').waitFor()
  await click('Live preview')
  await sameRow('.studio-preview .half')
  await expect(p.locator('.studio pre')).toHaveText('echo hello')
  await click('Edit layout')
  await click('Publish layout')
  await p.getByRole('alertdialog').waitFor()
  await p.keyboard.press('Enter')
  await p.getByText('Layout published').waitFor()
  await click('Close')
  await click('New page')
  await choose('Template', 'Reference')
  await sameRow('.writer .field.half')
  await p.getByPlaceholder('Untitled').fill('Published example')
  await p.getByLabel('Public lesson').check()
  await p.locator('footer button[type=submit]').click()
  await title('Published example')
  await expect(p.locator('article pre')).toHaveText('echo hello')
  const publicUrl = p.url().replace('/admin?', '/?')
  await click('New page')
  await p.getByPlaceholder('Untitled').fill('Spring overview')
  await p.getByPlaceholder('Topic', { exact: true }).fill('Spring Boot')
  await choose('Documentation placement', 'Topic overview')
  await click('Source')
  await source.fill('Custom getting started instructions')
  await p.getByLabel('Public lesson').check()
  await p.locator('footer button[type=submit]').click()
  await title('Spring overview')
  const docs = await ctx.newPage()
  await docs.goto(base + '/?topic=Spring%20Boot')
  await expect(docs.locator('article')).toContainText('Custom getting started instructions')
  await expect(docs.locator('body')).not.toContainText(
    /sign out|admin|digest|cheatsheets|notes|template studio/i,
  )
  await p.reload()
  await title('Spring overview')
  await click('Edit')
  await choose('Documentation placement', 'Examples')
  await p.locator('footer button[type=submit]').click()
  await title('Spring overview')
  await docs.goto(base + '/?topic=Spring%20Boot&tab=Examples')
  await expect(docs.locator('article')).toContainText('Custom getting started instructions')
  await click('Edit')
  await p.getByLabel('Public lesson').uncheck()
  await p.locator('footer button[type=submit]').click()
  await title('Spring overview')
  await docs.reload()
  await expect(docs.locator('article pre')).toContainText('GreetingController')
  await docs.close()
  const signedInTab = await ctx.newPage()
  await signedInTab.goto(base + '/admin?entry=doc-0')
  await expect(signedInTab.locator('article.library-article')).toBeVisible()
  await Promise.all([p.waitForURL(base + '/'), click('Sign out')])
  await expect(signedInTab.locator('.session-lock')).toBeVisible()
  await expect(signedInTab.locator('article.library-article')).toBeHidden()
  await signedInTab.close()
  await p.goto(publicUrl)
  await title('Published example')
  await sameRow('article .half')
  await expect(p.locator('article img')).toHaveAttribute('alt', 'Template diagram')
  await expect(p.locator('article pre')).toHaveText('echo hello')
  expect(errors).toEqual([])
  console.log('Layout draft, preview, publish, creation and anonymous read passed')
})
