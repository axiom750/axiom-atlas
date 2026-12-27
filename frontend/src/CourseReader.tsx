import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react'
import { createPortal } from 'react-dom'
import { courseHref, courseOrder } from './courses'
import { Markdown } from './Reading'
import { ReaderTools } from './ReaderTools'
import java from './lessons/java.md?raw'
import git from './lessons/git.md?raw'
import maven from './lessons/maven.md?raw'
import gradle from './lessons/gradle.md?raw'
import spring from './lessons/spring.md?raw'
import boot from './lessons/spring-boot.md?raw'
import docker from './lessons/docker.md?raw'
import github from './lessons/github.md?raw'
import gitlab from './lessons/gitlab.md?raw'

const content: Record<(typeof courseOrder)[number], string> = {
  Java: java,
  Git: git,
  Maven: maven,
  Gradle: gradle,
  Spring: spring,
  'Spring Boot': boot,
  Docker: docker,
  GitHub: github,
  GitLab: gitlab,
}
export const courses = Object.fromEntries(
  courseOrder.map((topic) => [
    topic,
    content[topic]
      .trim()
      .split(/^# /m)
      .filter(Boolean)
      .map((section) => {
        const end = section.indexOf('\n')
        const [id, title] = section.slice(0, end).trim().split(' | ')
        return { id, title, body: section.slice(end + 1).trim() }
      }),
  ]),
)

export function findCourseLessons(query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return courseOrder
    .flatMap((topic) =>
      courses[topic]
        .filter(({ title }) =>
          words.every((word) => (topic + ' ' + title).toLowerCase().includes(word)),
        )
        .map(({ id, title }) => ({ topic, title, href: courseHref(topic, id) })),
    )
    .slice(0, 8)
}

export default function CourseReader({
  topic,
  selected,
  rail,
  outline,
}: {
  topic: string
  selected: string | null
  rail?: HTMLElement | null
  outline?: HTMLElement | null
}) {
  const lessons = courses[topic]
  const index = selected ? lessons.findIndex(({ id }) => id === selected) : 0
  const lesson = lessons[index]
  const previous = lessons[index - 1]
  const next = lessons[index + 1]
  const nextTopic = courseOrder[courseOrder.findIndex((name) => name === topic) + 1]
  const indexLinks = (
    <nav className="course-index" aria-label={topic + ' course lessons'}>
      {lessons.map(({ id, title }, i) => (
        <a
          key={id}
          href={courseHref(topic, id)}
          aria-current={lesson?.id === id ? 'page' : undefined}
        >
          <span>{i + 1}</span>
          {title}
        </a>
      ))}
    </nav>
  )
  return (
    <div className="course">
      {rail ? (
        createPortal(indexLinks, rail)
      ) : (
        <details key={lesson?.id} className="lesson-menu">
          <summary>
            {lesson ? 'Lesson ' + (index + 1) + ' of ' + lessons.length : 'Choose a lesson'}
          </summary>
          {indexLinks}
        </details>
      )}
      {lesson ? (
        <>
          <div className="prose course-lesson" key={lesson.id}>
            <h2>{lesson.title}</h2>
            <ReaderTools outline={outline} />
            <Markdown body={lesson.body} />
          </div>
          <div className="doc-pager">
            {previous && (
              <a href={courseHref(topic, previous.id)}>
                <ArrowLeft /> {previous.title}
              </a>
            )}
            {next ? (
              <a href={courseHref(topic, next.id)}>
                {next.title} <ArrowRight />
              </a>
            ) : (
              nextTopic && (
                <a href={courseHref(nextTopic)}>
                  Continue with {nextTopic} <ArrowRight />
                </a>
              )
            )}
          </div>
        </>
      ) : (
        <p>
          This lesson was not found. Choose a lesson from the course list. <BookOpen />
        </p>
      )}
    </div>
  )
}
