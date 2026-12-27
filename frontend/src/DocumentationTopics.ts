export const topicGroups = [
  { title: 'Application development', topics: ['Java', 'Spring', 'Spring Boot'] },
  { title: 'Build and runtime', topics: ['Maven', 'Gradle', 'Docker'] },
  { title: 'Version control and CI', topics: ['Git', 'GitHub', 'GitLab'] },
] as const

export function groupTopics<T extends { name: string }>(topics: T[]) {
  const grouped: { title: string; items: T[] }[] = topicGroups.map(({ title, topics: names }) => ({
    title,
    items: names.flatMap((name) => topics.filter((topic) => topic.name === name)),
  }))
  const extras = topics.filter((topic) => !grouped.some(({ items }) => items.includes(topic)))
  if (extras.length) grouped.push({ title: 'More topics', items: extras })
  return grouped.filter(({ items }) => items.length > 0)
}

export const references: Record<string, { label: string; href: string }> = {
  Java: { label: 'Dev.java tutorials', href: 'https://dev.java/learn/' },
  Spring: {
    label: 'Spring Framework reference',
    href: 'https://docs.spring.io/spring-framework/reference/',
  },
  'Spring Boot': {
    label: 'Spring Boot reference',
    href: 'https://docs.spring.io/spring-boot/reference/',
  },
  Maven: {
    label: 'Maven getting started guide',
    href: 'https://maven.apache.org/guides/getting-started/index.html',
  },
  Gradle: {
    label: 'Gradle user manual',
    href: 'https://docs.gradle.org/current/userguide/userguide.html',
  },
  Docker: { label: 'Docker learning paths', href: 'https://docs.docker.com/learn/' },
  Git: { label: 'Pro Git book', href: 'https://git-scm.com/book/en/v2' },
  GitHub: {
    label: 'GitHub Actions quickstart',
    href: 'https://docs.github.com/en/actions/get-started/quickstart',
  },
  GitLab: { label: 'GitLab CI/CD tutorial', href: 'https://docs.gitlab.com/ci/quick_start/' },
}
