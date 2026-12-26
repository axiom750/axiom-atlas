const root = document.querySelector('#root')

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

function link(text, href, className) {
  const node = element('a', className, text)
  node.href = href
  return node
}

function add(parent, ...children) {
  parent.append(...children)
  return parent
}

function header() {
  const head = element('header')
  const brand = link('Axiom', '/', 'brand')
  brand.append(element('span', '', 'Atlas'))
  const nav = add(element('nav'), link('Projects', '/projects'), link('Writing', '/posts'), link('Owner', '/admin'))
  return add(head, brand, nav)
}

function footer() {
  return add(element('footer'), element('span', '', 'AxiomAtlas'),
    element('span', '', 'Projects, writing, and the work ahead.'))
}

async function csrf() {
  const response = await fetch('/api/auth/csrf')
  if (!response.ok) throw new Error('Could not prepare a secure request.')
  return response.json()
}

async function api(path, options = {}) {
  const headers = new Headers(options.headers)
  if (options.method && options.method !== 'GET') {
    const token = await csrf()
    headers.set(token.headerName, token.token)
  }
  if (options.body && !(options.body instanceof URLSearchParams)) headers.set('Content-Type', 'application/json')
  const response = await fetch('/api' + path, { ...options, headers })
  if (!response.ok) throw new Error(response.status === 401 || response.status === 403
    ? 'Please sign in to continue.' : `Request failed (${response.status}).`)
  const body = await response.text()
  if (!body) return null
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The API is starting. Please try again in a minute.')
  }
  return JSON.parse(body)
}

function heading(label, title, intro) {
  const main = element('main', 'page')
  add(main, element('span', 'eyebrow', label), element('h1', '', title))
  if (intro) main.append(element('p', 'intro', intro))
  return main
}

function projectCard(project) {
  const card = element('div', 'card')
  add(card, element('span', 'tag', project.status.replace('_', ' ')),
    element('h2', '', project.name), element('p', '', project.summary))
  if (project.repositoryUrl) {
    const repo = link('View repository ↗', project.repositoryUrl)
    repo.target = '_blank'
    repo.rel = 'noopener noreferrer'
    card.append(repo)
  }
  return card
}

function postCard(post) {
  return add(link('', '/posts/' + encodeURIComponent(post.slug), 'card'),
    element('span', 'tag', 'Article'), element('h2', '', post.title),
    element('p', '', post.summary))
}

function section(number, title, href, label) {
  const section = element('section', 'section')
  const titleArea = add(element('div'), element('span', 'eyebrow', number), element('h2', '', title))
  section.append(add(element('div', 'section-title'), titleArea, link(label, href)))
  return section
}

function list(parent, entries, card, emptyText) {
  if (entries.length === 0) parent.append(element('p', 'empty', emptyText))
  else parent.append(add(element('div', 'grid'), ...entries.map(card)))
}

async function home() {
  const main = element('main')
  const hero = element('section', 'hero')
  const title = element('h1')
  add(title, document.createTextNode('Build thoughtfully.'), element('br'), element('em', '', 'Keep learning.'))
  add(hero, element('span', 'eyebrow', "A developer's working atlas"), title,
    element('p', '', 'A home for backend projects, practical notes, and the work ahead.'),
    add(element('div', 'actions'), link('Explore projects', '/projects', 'button'),
      link('Read the writing →', '/posts', 'text-link')))
  const work = section('01 / The work', 'Projects', '/projects', 'View directory →')
  const writing = section('02 / Field notes', 'Writing', '/posts', 'All posts →')
  add(main, hero, work, writing)
  root.append(main)
  try {
    const [projects, posts] = await Promise.all([api('/projects'), api('/posts')])
    list(work, projects.slice(0, 3), projectCard, 'The project directory is ready for its first entry.')
    list(writing, posts.slice(0, 3), postCard, 'The first public post will appear here.')
  } catch (error) { work.append(element('p', 'error', error.message)) }
}

async function postsPage() {
  const main = heading('Field notes', 'Writing', 'Thoughts and lessons from building software.')
  root.append(main)
  try { list(main, await api('/posts'), postCard, 'No public posts yet.') }
  catch (error) { main.append(element('p', 'error', error.message)) }
}

async function postPage(slug) {
  const main = heading('Field note', '', '')
  main.classList.add('narrow')
  main.prepend(link('← All writing', '/posts', 'back'))
  root.append(main)
  try {
    const post = await api('/posts/' + encodeURIComponent(slug))
    main.querySelector('h1').textContent = post.title
    add(main, element('p', 'intro', post.summary), element('article', 'article', post.body))
    document.title = post.title + ' · AxiomAtlas'
  } catch (error) { main.append(element('p', 'error', error.message)) }
}

async function projectsPage() {
  const main = heading('The directory', 'Projects',
    'A living record of what I am planning, building, and finishing.')
  root.append(main)
  try { list(main, await api('/projects'), projectCard, 'No projects listed yet.') }
  catch (error) { main.append(element('p', 'error', error.message)) }
}

function field(form, labelText, name, value = '', type = 'text', maxLength = 500) {
  const label = element('label', '', labelText)
  const input = name === 'summary' || name === 'body' ? element('textarea') : element('input')
  input.name = name
  input.value = value ?? ''
  input.required = name !== 'repositoryUrl'
  input.maxLength = maxLength
  if (input.tagName === 'INPUT') input.type = type
  if (name === 'body') input.rows = 16
  if (name === 'summary') input.rows = 4
  form.append(add(label, input))
}

function selectField(form, labelText, name, values, current) {
  const select = element('select')
  select.name = name
  for (const [value, text] of values) {
    const option = element('option', '', text)
    option.value = value
    option.selected = value === current
    select.append(option)
  }
  form.append(add(element('label', '', labelText), select))
}

async function adminPage() {
  const main = heading('Owner area', 'Dashboard')
  root.append(main)
  const message = element('p', 'error')
  main.append(message)
  const showError = error => { message.textContent = error.message }

  async function dashboard() {
    main.querySelectorAll('.admin-content').forEach(node => node.remove())
    const content = element('div', 'admin-content')
    main.append(content)
    try {
      const [posts, projects] = await Promise.all([api('/admin/posts'), api('/admin/projects')])
      const signOut = element('button', 'nav-button', 'Sign out')
      signOut.onclick = async () => {
        try { await api('/auth/logout', { method: 'POST' }); location.reload() } catch (error) { showError(error) }
      }
      content.append(signOut)
      renderGroup(content, 'Posts', 'post', posts)
      renderGroup(content, 'Projects', 'project', projects)
    } catch (error) { showError(error) }
  }

  function renderGroup(content, title, kind, entries) {
    const addButton = element('button', 'button', `New ${kind}`)
    addButton.onclick = () => editor(kind)
    content.append(add(element('div', 'section-title'), element('h2', '', title), addButton))
    if (!entries.length) content.append(element('p', 'empty', `No ${title.toLowerCase()} yet.`))
    for (const entry of entries) {
      const row = element('div', 'admin-row')
      const details = add(element('div'), element('strong', '', entry.title ?? entry.name),
        element('small', '', entry.visibility ?? entry.status.replace('_', ' ')))
      const edit = element('button', '', 'Edit')
      edit.onclick = () => editor(kind, entry)
      const remove = element('button', '', 'Delete')
      remove.onclick = async () => {
        if (!confirm(`Delete this ${kind}?`)) return
        try { await api(`/admin/${kind}s/${entry.id}`, { method: 'DELETE' }); await dashboard() }
        catch (error) { showError(error) }
      }
      content.append(add(row, details, add(element('div', 'row-actions'), edit, remove)))
    }
  }

  function editor(kind, entry) {
    main.querySelectorAll('.admin-content').forEach(node => node.remove())
    const content = element('div', 'admin-content')
    const back = element('button', 'back', '← Dashboard')
    back.type = 'button'
    back.onclick = dashboard
    const form = element('form', 'editor narrow')
    form.append(back)
    if (kind === 'post') {
      field(form, 'Title', 'title', entry?.title, 'text', 200)
      field(form, 'Summary', 'summary', entry?.summary)
      field(form, 'Body', 'body', entry?.body, 'text', 100000)
      selectField(form, 'Visibility', 'visibility', [['PRIVATE', 'Private'], ['PUBLIC', 'Public']], entry?.visibility ?? 'PRIVATE')
    } else {
      field(form, 'Name', 'name', entry?.name, 'text', 200)
      field(form, 'Summary', 'summary', entry?.summary)
      selectField(form, 'Status', 'status', [['PLANNED', 'Planned'], ['IN_PROGRESS', 'In progress'], ['COMPLETED', 'Completed']], entry?.status ?? 'PLANNED')
      field(form, 'Repository URL', 'repositoryUrl', entry?.repositoryUrl, 'url')
    }
    form.append(element('button', 'button', `Save ${kind}`))
    form.onsubmit = async event => {
      event.preventDefault()
      message.textContent = ''
      const values = Object.fromEntries(new FormData(form))
      try {
        await api(`/admin/${kind}s${entry ? '/' + entry.id : ''}`, {
          method: entry ? 'PUT' : 'POST', body: JSON.stringify(values),
        })
        await dashboard()
      } catch (error) { showError(error) }
    }
    main.append(add(content, element('h2', '', `${entry ? 'Edit' : 'New'} ${kind}`), form))
  }

  try {
    const me = await api('/auth/me')
    if (me.authenticated) return dashboard()
    const form = element('form', 'editor narrow')
    field(form, 'Username', 'username', '', 'text', 100)
    field(form, 'Password', 'password', '', 'password', 200)
    form.append(element('button', 'button', 'Sign in'))
    form.onsubmit = async event => {
      event.preventDefault()
      const values = new FormData(form)
      try {
        await api('/auth/login', { method: 'POST', body: new URLSearchParams(values) })
        form.remove()
        await dashboard()
      } catch (error) { showError(error) }
    }
    main.append(form)
  } catch (error) { showError(error) }
}

async function start() {
  root.append(header())
  const path = location.pathname
  if (path === '/') await home()
  else if (path === '/posts') await postsPage()
  else if (path.startsWith('/posts/')) await postPage(decodeURIComponent(path.slice(7)))
  else if (path === '/projects') await projectsPage()
  else if (path === '/admin') await adminPage()
  else root.append(heading('', 'Page not found'))
  root.append(footer())
}

start()
