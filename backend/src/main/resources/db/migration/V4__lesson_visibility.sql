ALTER TABLE library ADD COLUMN published BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE library ADD CONSTRAINT lessons_only CHECK (NOT published OR section='directory');
-- Preserve the privacy of all customized and owner-written entries.
UPDATE library SET published=true WHERE id='doc-0' AND section='directory'
AND topic='Git' AND title='Reading commit history' AND tags='' AND body='Each line represents a commit. Branch names mark the tips and the graph shows where histories diverged or merged.

## Example
```
git log --oneline --graph --decorate --all
```

## Practical notes
Append -- path/to/file to narrow the history. Use git show with a commit hash to inspect the patch.';
UPDATE library SET published=true WHERE id='doc-1' AND section='directory'
AND topic='Docker' AND title='Reading container logs' AND tags='' AND body='Start with the last 100 lines and follow new output. Replace api with your container name.

## Example
```
docker logs --tail 100 --follow api
```

## Practical notes
Find the deepest Caused by line in a Java stack trace. Ctrl+C stops following logs without stopping the container.';
UPDATE library SET published=true WHERE id='doc-2' AND section='directory'
AND topic='Gradle' AND title='Resolving dependency conflicts' AND tags='' AND body='The report explains version selection and shows which libraries requested the dependency.

## Example
```
./gradlew dependencyInsight --dependency jackson-core --configuration runtimeClasspath
```

## Practical notes
Compare the selected version with the Spring Boot platform before overriding it. On Windows use gradlew.bat.';
UPDATE library SET published=true WHERE id='doc-3' AND section='directory'
AND topic='PostgreSQL' AND title='Understanding query plans' AND tags='' AND body='EXPLAIN displays a plan without running the query. Compare scan types and estimated row counts.

## Example
```
EXPLAIN SELECT * FROM posts WHERE slug = ''intro'';
```

## Practical notes
Small tables often benefit from a sequential scan. EXPLAIN ANALYZE actually executes the statement.';
UPDATE library SET published=true WHERE id='doc-4' AND section='directory'
AND topic='Spring Boot' AND title='Transaction boundaries' AND tags='' AND body='A transaction groups writes into one unit. Place the boundary on a service method called through the Spring proxy.

## Example
```
@Transactional
public void transfer() {
    debit();
    credit();
}
```

## Practical notes
An unchecked exception normally triggers rollback. A direct call between methods on the same instance bypasses proxy interception.';
UPDATE library SET published=true WHERE id='doc-5' AND section='directory'
AND topic='Java' AND title='Working with streams' AND tags='' AND body='A stream describes a sequence of operations. The terminal operation toList triggers traversal.

## Example
```
var names = users.stream()
    .map(User::name)
    .distinct()
    .toList();
```

## Practical notes
The resulting list is unmodifiable. Wrap it in a new ArrayList if you need to add elements later.';
UPDATE library SET published=true WHERE id='doc-6' AND section='directory'
AND topic='GitLab' AND title='Understanding CI jobs' AND tags='' AND body='Pipelines group jobs into stages. Jobs in a stage can run in parallel when runners are available.

## Example
```
git show HEAD:.gitlab-ci.yml
```

## Practical notes
For missing jobs check workflow rules, then job rules. Compare the branch and pipeline source with each condition.';
UPDATE library SET published=true WHERE id='doc-7' AND section='directory'
AND topic='Linux' AND title='Finding network listeners' AND tags='' AND body='Check the local address and port to identify listening TCP sockets. Process information depends on your permissions.

## Example
```
ss -ltnp
```

## Practical notes
Services bound to 127.0.0.1 accept local connections. Check this when debugging a proxy.';
