// Suggested order. Build tools and Git hosts can also be studied independently.
export const courseOrder = [
  'Java',
  'Git',
  'Maven',
  'Gradle',
  'Spring',
  'Spring Boot',
  'Docker',
  'GitHub',
  'GitLab',
] as const

export function courseHref(topic: string, lesson?: string) {
  const query = new URLSearchParams({ topic, tab: 'Course' })
  if (lesson) query.set('lesson', lesson)
  return '/?' + query.toString()
}
