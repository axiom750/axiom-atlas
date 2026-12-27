import { references } from './DocumentationTopics'
import { courseHref, courseOrder } from './courses'
import { ReaderTools } from './ReaderTools'
import type { Row } from './api'

type Subject = (typeof courseOrder)[number]

const overview: Record<
  Subject,
  {
    description: string
    walkthrough: string
    features: string[]
    result: string
  }
> = {
  Java: {
    description:
      'Java is a programming language and a runtime for building applications. The compiler checks your source code and translates it into bytecode that a Java virtual machine can run.',
    walkthrough:
      'Start with a study log that runs in a terminal. Give it a topic and a number of minutes, then turn those inputs into a collection of sessions you can search and summarize.',
    features: [
      'Use types to catch mistakes before the program runs.',
      'Put decisions and calculations in small, testable methods.',
      'Represent a study session with a record.',
      'Group sessions by topic with lists and maps.',
      'Compile, run and debug the program with the JDK.',
    ],
    result:
      'The terminal prints “Hello, Java!” and the program exits. Change the greeting, save the file and run it again.',
  },
  Spring: {
    description:
      'Spring Framework connects the objects in a Java application. You describe what each class needs in its constructor, and the Spring container supplies matching objects called beans.',
    walkthrough:
      'Consider a service that timestamps every study session. Give it a clock through its constructor. The running application can use the system clock, while a test can supply a fixed time and get a predictable result.',
    features: [
      'Register components through Java configuration or component scanning.',
      'Make dependencies visible through constructors.',
      'Choose between implementations with qualifiers.',
      'Keep web requests, application rules and persistence separate.',
      'Test business rules with ordinary Java objects.',
    ],
    result:
      'A component can now request a Clock in its constructor. In a unit test, pass it a fixed clock and verify the timestamp it produces.',
  },
  'Spring Boot': {
    description:
      'Spring Boot turns a Spring application into a service you can start from a terminal. A typical web project includes its own HTTP server, so a single executable JAR can serve requests.',
    walkthrough:
      'Add Spring Web to a project and Boot uses the libraries on the classpath to configure web request handling. Write a controller to return a study summary, then change the server port without recompiling the application.',
    features: [
      'Choose starters to bring related dependencies into your build.',
      'Use auto-configuration for common application components.',
      'Run an embedded server from your application’s main method.',
      'Supply configuration through properties, profiles and environment variables.',
      'Validate incoming requests and test the responses your API returns.',
      'Package the service and check its health with Actuator.',
    ],
    result:
      'A GET request to /hello returns HTTP 200 with the text “Hello, Spring!”. If you see 404, check the controller package and the request path.',
  },
  Maven: {
    description:
      'Apache Maven describes a Java project in a pom.xml file. The project model brings together its name, dependencies, packaging and the plugins that do the work.',
    walkthrough:
      'When you ask Maven to package the study log, it first compiles your code and runs the tests. Following those phases makes it easier to distinguish a compilation error from a failing test.',
    features: [
      'Use standard locations for application and test code.',
      'Identify libraries by group, artifact and version.',
      'Keep test dependencies off the production classpath.',
      'Inspect transitive dependencies with the dependency tree.',
      'Run a reproducible sequence of build phases with the Maven wrapper.',
    ],
    result:
      'Look for the test count and BUILD SUCCESS. A successful build with no tests is a reason to check the test class names and source directory.',
  },
  Gradle: {
    description:
      'Gradle builds software by running tasks. A build script applies plugins, declares dependencies and configures which inputs and outputs each task uses.',
    walkthrough:
      'Ask Gradle to test your study log. It works out which compilation tasks must run first. Run the same command again and inspect which tasks can reuse their previous output.',
    features: [
      'Use the project wrapper to run a consistent Gradle version.',
      'Apply the Java plugin to add compilation, testing and packaging tasks.',
      'Configure repositories and dependency scopes.',
      'Select a Java toolchain independently of the shell default.',
      'Trace task dependencies and inspect build reports.',
    ],
    result:
      'Gradle groups available tasks by purpose. Look for build and test in a Java project, then use ./gradlew help --task test to inspect the test task.',
  },
  Docker: {
    description:
      'Docker packages an application and its runtime into an image. Starting that image creates a container with its own filesystem and process environment.',
    walkthrough:
      'Package the study API once, then run two containers from the same image on different host ports. Each container can use its own configuration while both run the same application code.',
    features: [
      'Describe repeatable image builds in a Dockerfile.',
      'Map a host port to the server inside a container.',
      'Use volumes to keep data across container replacements.',
      'Connect services by name on a user-defined network.',
      'Inspect logs, exit codes and port mappings to diagnose failures.',
    ],
    result:
      'Each row identifies a running container. Check PORTS to find the address to open. If there are no rows, docker ps -a also shows stopped containers.',
  },
  Git: {
    description:
      'Git records the history of a project as linked snapshots called commits. A branch is a movable name for a commit, which lets you explore a change while keeping the original line of work available.',
    walkthrough:
      'Change a file in your study log, stage just the lines that belong together and inspect the staged diff. That diff tells you what the next commit will change.',
    features: [
      'Compare the working tree, staging area and last commit.',
      'Record a focused change with an explanatory message.',
      'Use branches to work on features independently.',
      'Resolve conflicting edits and review the merge result.',
      'Fetch remote changes and inspect history before sharing work.',
    ],
    result:
      'Each line shows a short commit ID and its subject. The labels show where branches and tags point. HEAD identifies your current position.',
  },
  GitHub: {
    description:
      'GitHub hosts Git repositories and connects code changes to discussions, reviews and automated checks. A pull request gives collaborators a place to review the difference between two branches.',
    walkthrough:
      'Open an issue for a study log feature, implement it on a branch and link the pull request to the issue. A workflow can run the tests against the proposed change before a reviewer merges it.',
    features: [
      'Publish a local repository and track its remote branch.',
      'Define the expected behavior in an issue.',
      'Review a diff and respond to feedback in a pull request.',
      'Run tests automatically with GitHub Actions.',
      'Find the failing step in a workflow run and verify a fix.',
    ],
    result:
      'The CLI lists open pull requests for the repository. Use gh pr view followed by a pull request number to read its description and status.',
  },
  GitLab: {
    description:
      'GitLab connects a Git repository to merge requests and CI/CD pipelines. A pipeline describes the jobs to run for a change, and runners supply the environments that execute them.',
    walkthrough:
      'Push a branch that changes the study API. A test job can check the change and save a report for reviewers. A later job can package the application after those tests pass.',
    features: [
      'Review proposed code changes in merge requests.',
      'Define jobs and stages in .gitlab-ci.yml.',
      'Trace a failed job through its runner log.',
      'Retain reports and build outputs as artifacts.',
      'Use caches for reusable dependencies across runs.',
    ],
    result:
      'The check job prints “Pipeline running” in its log. If the job stays pending, check whether a runner is available for this project and its job tags.',
  },
}

export function SampleResult({ topic }: { topic: Subject }) {
  return (
    <>
      <h2>Expected result</h2>
      <p>{overview[topic].result}</p>
    </>
  )
}

export function TopicOverview({
  topic,
  lessons,
  guides,
  guideUrl,
  outline,
  guidesOnly,
}: {
  topic: Subject
  lessons: { id: string; title: string }[]
  guides: Row[]
  guideUrl: (id: string) => string
  outline: HTMLElement | null
  guidesOnly: boolean
}) {
  const data = overview[topic]
  const reference = references[topic]
  return (
    <div className="prose topic-overview">
      <ReaderTools outline={outline} />
      {!guidesOnly && (
        <>
          <p className="doc-intro">{data.description}</p>
          <p>{data.walkthrough}</p>
          <p>
            For more detail, see the <a href={reference.href}>{reference.label}</a>.
          </p>
          <h2>Features</h2>
          <ul>
            {data.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </>
      )}
      {guidesOnly && guides.length > 0 && (
        <>
          <h2>Published guides</h2>
          <ul>
            {guides.map((guide) => (
              <li key={guide.id}>
                <a href={guideUrl(guide.id)}>{guide.title}</a>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>{guidesOnly ? 'Hands-on guides' : 'Getting started'}</h2>
      <ol>
        {lessons.map(({ id, title }) => (
          <li key={id}>
            <a href={courseHref(topic, id)}>{title}</a>
          </li>
        ))}
      </ol>
      {!guidesOnly && guides.length > 0 && (
        <>
          <h2>Related guides</h2>
          <ul>
            {guides.map((guide) => (
              <li key={guide.id}>
                <a href={guideUrl(guide.id)}>{guide.title}</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
