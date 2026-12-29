// Run from frontend after npm run build. Only synthetic data and local H2 are used.
import { runLocal } from './local.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'

const median = (xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]
const trials = 5
mkdirSync('test-results', { recursive: true })
const runs = []
const label = process.argv[2] === 'before' ? 'before' : 'after'
await runLocal(async ({ browser, base, secret }) => {
  const seed = await browser.newContext()
  async function post(path, options) {
    const csrf = await (await seed.request.get(base + '/api/auth/csrf')).json()
    const res = await seed.request.post(base + '/api/' + path, {
      ...options,
      headers: { [csrf.headerName]: csrf.token },
    })
    if (!res.ok()) throw Error(path + ' ' + res.status())
    return res
  }
  await post('auth/login', { form: { username: 'test-editor', password: secret } })
  const meta = {
    browser: browser.version(),
    head: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
    trials,
  }
  const rows = Array.from({ length: 40 }, (_, i) => ({
    section: 'directory',
    published: true,
    title: 'Test guide ' + i,
    topic: 'Topic ' + i,
    tags: 'AtlasBench',
    body:
      '## First steps\n\n' +
      'Explain this study exercise. '.repeat(100) +
      '\n\n~~~java\nint answer = 42;\n~~~',
  }))
  for (const data of rows) await post('library', { data })
  const notes = ['mint', 'rose', 'sky'].map((color, i) => ({
    id: 's' + i,
    color,
    x: i / 3,
    y: 130 + i * 230,
    text: 'Reminder ' + i,
    width: 160,
    height: 128,
  }))
  const fixture =
    '![Image](data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII= "atlas-photo:6000,870,180")\n\n' +
    ('A long paragraph about a project. '.repeat(6) + '\n\n').repeat(300) +
    '<!--atlas-stickies:' +
    JSON.stringify(notes) +
    '-->'
  const note = await (
    await post('library', {
      data: {
        section: 'digest',
        published: false,
        title: 'Bench diary',
        topic: 'Journal',
        tags: 'atlas:diary:2026-01-02:1',
        body: fixture,
      },
    })
  ).json()
  const cookies = await seed.cookies()
  await seed.close()
  console.log(meta, 'fixture chars', fixture.length)
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 970 }
    for (let i = 0; i < trials; i++) {
      const ctx = await browser.newContext({ viewport })
      const page = await ctx.newPage()
      page.setDefaultTimeout(25000)
      const cdp = await ctx.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Performance.enable')
      if (mobile) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 3 })
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 60,
          downloadThroughput: 1000000,
          uploadThroughput: 500000,
        })
      }
      await page.addInitScript(() => {
        const data = (window.bench = { cls: 0, lcp: 0, long: 0, commits: 0, frames: [] })
        window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
          supportsFiber: true,
          inject: () => 1,
          onCommitFiberRoot: () => data.commits++,
          onCommitFiberUnmount: () => {},
        }
        for (const type of ['layout-shift', 'largest-contentful-paint', 'longtask'])
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (type === 'layout-shift' && !e.hadRecentInput) data.cls += e.value
              if (type === 'largest-contentful-paint') data.lcp = e.startTime
              if (type === 'longtask') data.long++
            }
          }).observe({ type, buffered: true })
      })
      const timings = async () =>
        Object.fromEntries(
          (await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [
            name,
            value,
          ]),
        )
      async function sample(name, start = 0) {
        const data = await page.evaluate((start) => {
          const entries = [
            ...performance.getEntriesByType('navigation'),
            ...performance.getEntriesByType('resource'),
          ].filter((e) => e.startTime >= start)
          const api = entries.filter((e) => new URL(e.name).pathname.startsWith('/api/'))
          const bytes = (list) => list.reduce((sum, e) => sum + e.transferSize, 0)
          return {
            lcp: Math.round(bench.lcp),
            cls: +bench.cls.toFixed(4),
            long: bench.long,
            commits: bench.commits,
            bytes: bytes(entries),
            api: api.length,
            apiBytes: bytes(api),
            apiWait: Math.round(
              api.reduce((sum, e) => sum + Math.max(0, e.responseStart - e.requestStart), 0),
            ),
            font: bytes(entries.filter((e) => e.name.includes('woff'))),
          }
        }, start)
        const t = await timings()
        runs.push({
          mobile,
          i,
          name,
          ...data,
          script: Math.round(1000 * t.ScriptDuration),
          layout: Math.round(1000 * t.LayoutDuration),
        })
      }
      const goto = async (path, selector) => {
        await page.goto(base + path, { waitUntil: 'domcontentloaded' })
        await page.locator(selector).first().waitFor()
        await page.evaluate(() => document.fonts.ready)
        await wait(120)
      }
      if (process.argv.includes('--diagnose-notes')) {
        await ctx.addCookies(cookies)
        await page.addInitScript(() => {
          window.shiftSources = []
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput && entry.value > 0.01)
                window.shiftSources.push(
                  entry.sources.map(({ node, previousRect, currentRect }) => [
                    node?.nodeName,
                    node?.className,
                    node?.parentElement?.className,
                    previousRect.x,
                    previousRect.y,
                    currentRect.x,
                    currentRect.y,
                  ]),
                )
            }
          }).observe({ type: 'layout-shift', buffered: true })
        })
        await goto('/admin?section=notes&entry=' + note.id, '.notebook .tiptap')
        console.log(
          'Shifted elements',
          JSON.stringify(await page.evaluate(() => window.shiftSources)),
        )
        await ctx.close()
        return
      }
      await goto('/?topic=Java&tab=Course', '.course-lesson pre')
      await sample('lesson')
      await goto('/?topic=Java&tab=Course', '.course-lesson pre')
      await sample('lesson-repeat')
      await goto('/', '.recent-docs a')
      await sample('home')
      await goto('/?entry=doc-0', 'article pre')
      await sample('guide')
      await goto('/?entry=doc-0', 'article pre')
      await sample('guide-repeat')
      await ctx.addCookies(cookies)
      await goto('/admin?digest=AtlasBench', '.digest section button')
      await page.waitForLoadState('networkidle')
      await sample('digest')
      await goto('/admin?section=notes&entry=' + note.id, '.notebook .tiptap')
      await sample('notes')
      await page
        .locator('.notebook .tiptap p')
        .nth(30)
        .click({ position: { x: 10, y: 10 } })
      const start = await page.evaluate(() => {
        bench.keyFrames = []
        document.addEventListener('keydown', () => {
          const t = performance.now()
          requestAnimationFrame(() =>
            requestAnimationFrame(() => bench.keyFrames.push(performance.now() - t)),
          )
        })
        bench.commits = 0
        bench.long = 0
        let last = performance.now()
        function frame(now) {
          if (now > last) bench.frames.push(now - last)
          last = now
          if (!bench.stop) requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
        return performance.now()
      })
      const t = await timings()
      await page.keyboard.type('Twelve words')
      const frames = await page.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        bench.stop = true
        return bench.frames
      })
      await sample('typing', start)
      const run = runs.at(-1)
      run.script -= Math.round(t.ScriptDuration * 1000)
      run.layout -= Math.round(t.LayoutDuration * 1000)
      run.keyToSecondFrame = Math.round(median(await page.evaluate(() => bench.keyFrames)))
      run.maxFrame = Math.round(Math.max(...frames))
      run.dropped = frames.filter((n) => n > 25).length
      await page.keyboard.press('Control+s')
      await page.waitForFunction(() => document.querySelector('.sync')?.textContent === 'Saved')
      await sample('save', start)
      const digestCount = runs.at(-4).api
      // Additional trace samples run after the matched journeys to avoid changing their timings.
      // Only keep durations. Trace arguments and screenshots must never be written to disk.
      const trace = { paint: 0, layout: 0, parse: 0 }
      const collect = ({ value }) => {
        for (const item of value) {
          if (item.ph !== 'X') continue
          if (item.name === 'Paint') trace.paint += item.dur / 1000
          if (item.name === 'Layout') trace.layout += item.dur / 1000
          if (item.name === 'ParseHTML') trace.parse += item.dur / 1000
        }
      }
      const grip = page.locator('.sticky-paper .grip').first()
      await grip.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await grip.hover()
      const rect = await grip.boundingBox()
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2
      await page.mouse.move(x, y)
      cdp.on('Tracing.dataCollected', collect)
      await cdp.send('Tracing.start', {
        categories: 'devtools.timeline',
        transferMode: 'ReportEvents',
      })
      await page.evaluate(() => {
        bench.frames = []
        bench.long = 0
        bench.stop = false
        let last = performance.now()
        function frame(t) {
          if (t > last) bench.frames.push(t - last)
          last = t
          if (!bench.stop) requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      })
      let writes = 0
      page.on('request', (r) => {
        if (r.method() !== 'GET') writes++
      })
      await page.mouse.down()
      // Trials share one diary. Alternate directions so the first sticky never covers another.
      const direction = (i + (mobile ? trials : 0)) % 2 === 0 ? 1 : -1
      await page.mouse.move(x + direction * 42, y + direction * 50, { steps: 20 })
      await page.mouse.up()
      await page.waitForFunction(
        () => document.querySelector('.sync')?.textContent === 'Unsaved',
        null,
        { timeout: 2000 },
      )
      const dragFrames = await page.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
        bench.stop = true
        return {
          long: bench.long,
          maxFrame: Math.round(Math.max(...bench.frames)),
          dropped: bench.frames.filter((ms) => ms > 25).length,
        }
      })
      const end = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve))
      await cdp.send('Tracing.end')
      await end
      cdp.off('Tracing.dataCollected', collect)
      runs.push({
        mobile,
        i,
        name: 'drag',
        ...dragFrames,
        writes,
        paint: Math.round(trace.paint),
        layout: Math.round(trace.layout),
      })
      await page.keyboard.press('Control+s')
      await page.waitForFunction(() => document.querySelector('.sync')?.textContent === 'Saved')
      await ctx.clearCookies()
      for (const [name, path, selector] of [
        ['home', '/', '.recent-docs a'],
        ['guide', '/?entry=doc-0', 'article pre'],
      ]) {
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
        await goto(path, selector)
        await sample(name + '-uncached')
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: false })
      }
      await ctx.close()
      writeFileSync('test-results/' + label + '.json', JSON.stringify({ meta, runs }, null, 2))
      console.log(
        mobile ? 'mobile' : 'desktop',
        i + 1,
        'digest requests',
        digestCount,
        'typing script ms',
        run.script,
      )
    }
    for (const name of new Set(runs.map((r) => r.name))) {
      const rows = runs.filter((r) => r.name === name && r.mobile === mobile)
      const values = Object.keys(rows[0])
        .slice(3)
        .map((k) => k + '=' + median(rows.map((r) => r[k])))
      console.log(name, values.join(' '))
    }
  }
}, true)
