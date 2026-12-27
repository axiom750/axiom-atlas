import {
  Coffee,
  Leaf,
  Power,
  Package,
  Layers,
  Container,
  GitBranch,
  GitMerge,
  GitPullRequest,
  BookOpen,
  type LucideIcon,
} from 'lucide-react'
import type { Row } from './api'
type Topic = {
  name: string
  icon: LucideIcon
  color: string
  intro: string
  sample?: string
  task?: string
}
export const topics: Topic[] = [
  {
    name: 'Java',
    icon: Coffee,
    color: '#d35724',
    intro: 'Build applications with classes, collections and the Java runtime.',
    task: 'Save this as Hello.java and run java Hello.java with JDK 21.',
    sample:
      'class Hello {\n    public static void main(String[] args) {\n        System.out.println("Hello, Java!");\n    }\n}',
  },
  {
    name: 'Spring',
    icon: Leaf,
    color: '#428419',
    intro: 'Connect application components with dependency injection and configuration.',
    task: 'Declare a bean in a Spring configuration class to make a UTC clock available for injection.',
    sample: '@Bean\nClock clock() {\n    return Clock.systemUTC();\n}',
  },
  {
    name: 'Spring Boot',
    icon: Power,
    color: '#298238',
    intro: 'Create stand-alone Spring services with auto-configuration and embedded servers.',
    task: 'Add this controller under the application package of a Spring Web project. Start the app and visit /hello.',
    sample:
      '@RestController\nclass GreetingController {\n    @GetMapping("/hello")\n    String hello() { return "Hello, Spring!"; }\n}',
  },
  {
    name: 'Maven',
    icon: Package,
    color: '#af366b',
    intro: 'Manage dependencies and move from project configuration to packaged builds.',
    task: 'Run the test lifecycle from the directory containing pom.xml.',
    sample: 'mvn test',
  },
  {
    name: 'Gradle',
    icon: Layers,
    color: '#107976',
    intro: 'Define build tasks, run tests and automate multi-project builds.',
    task: 'List the tasks available in a project with the Gradle wrapper.',
    sample: './gradlew tasks',
  },
  {
    name: 'Docker',
    icon: Container,
    color: '#1675cb',
    intro: 'Package applications in images and operate containers locally.',
    task: 'List running containers and their exposed ports.',
    sample: 'docker ps',
  },
  {
    name: 'Git',
    icon: GitBranch,
    color: '#d84b23',
    intro: 'Track changes, compare branches and navigate commit history.',
    task: 'Inspect the latest ten commits with their branch labels.',
    sample: 'git log --oneline --decorate -10',
  },
  {
    name: 'GitLab',
    icon: GitMerge,
    color: '#c25817',
    intro: 'Review merge requests and automate delivery with CI/CD pipelines.',
    task: 'Define a simple test job in .gitlab-ci.yml for a project with a runner.',
    sample: 'check:\n  stage: test\n  script:\n    - echo "Pipeline running"',
  },
  {
    name: 'GitHub',
    icon: GitPullRequest,
    color: '#684dc0',
    intro: 'Collaborate through issues, pull requests and GitHub Actions.',
    task: 'Use the authenticated GitHub CLI in a repository to find open pull requests.',
    sample: 'gh pr list --state open',
  },
]
export const key = (name: string) => name.trim().toLowerCase()
export function catalog(rows: Row[]) {
  const all = new Map(topics.map((t) => [key(t.name), t]))
  for (const { topic } of rows)
    if (!all.has(key(topic)))
      all.set(key(topic), {
        name: topic,
        icon: BookOpen,
        color: '#107976',
        intro: 'Explore guides and examples for ' + topic + '.',
      })
  return [...all.values()]
}
export const placements: [string, string][] = [
  ['guide', 'Guide'],
  ['atlas:overview', 'Topic overview'],
  ['atlas:examples', 'Examples'],
]
export function placementFor(tags: string) {
  const list = (tags || '').split(',').map((t) => t.trim())
  return placements.slice(1).find(([id]) => list.includes(id))?.[0] || 'guide'
}
export function pageTags(tags: string) {
  return (tags || '')
    .split(',')
    .filter((t) => t.trim() && placementFor(t) === 'guide')
    .join(',')
}
