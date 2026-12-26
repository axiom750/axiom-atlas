// Use the assigned Render hostname. Never forward session cookies to an arbitrary URL.
const origin = process.env.RENDER_API_ORIGIN
if (!origin || !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin)) {
  throw new Error('Set RENDER_API_ORIGIN to the Render HTTPS origin without a trailing slash')
}

export const config = {
  buildCommand: 'node build.mjs',
  outputDirectory: 'dist',
  rewrites: [
    { source: '/api/:path*', destination: origin + '/api/:path*' },
    ...['/posts', '/posts/:slug', '/projects', '/admin'].map(source => ({
      source, destination: '/index.html'
    }))
  ]
}
