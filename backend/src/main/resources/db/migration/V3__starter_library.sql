INSERT INTO library(id, section, topic, title, body) VALUES
('doc-0','directory','Git','Reading commit history','Each line represents a commit. Branch names mark the tips and the graph shows where histories diverged or merged.

## Example
```
git log --oneline --graph --decorate --all
```

## Practical notes
Append -- path/to/file to narrow the history. Use git show with a commit hash to inspect the patch.'),
('git-log','cheatsheets','Git','Show branch history','```
git log --oneline --graph --decorate --all
```
Each line represents a commit. Branch names mark the tips and the graph shows where histories diverged or merged.'),
('doc-1','directory','Docker','Reading container logs','Start with the last 100 lines and follow new output. Replace api with your container name.

## Example
```
docker logs --tail 100 --follow api
```

## Practical notes
Find the deepest Caused by line in a Java stack trace. Ctrl+C stops following logs without stopping the container.'),
('cmd-1','cheatsheets','Docker','Follow container logs','```
docker logs --tail 100 --follow api
```
Start with the last 100 lines and follow new output. Replace api with your container name.'),
('doc-2','directory','Gradle','Resolving dependency conflicts','The report explains version selection and shows which libraries requested the dependency.

## Example
```
./gradlew dependencyInsight --dependency jackson-core --configuration runtimeClasspath
```

## Practical notes
Compare the selected version with the Spring Boot platform before overriding it. On Windows use gradlew.bat.'),
('cmd-2','cheatsheets','Gradle','Inspect a dependency','```
./gradlew dependencyInsight --dependency jackson-core --configuration runtimeClasspath
```
The report explains version selection and shows which libraries requested the dependency.'),
('doc-3','directory','PostgreSQL','Understanding query plans','EXPLAIN displays a plan without running the query. Compare scan types and estimated row counts.

## Example
```
EXPLAIN SELECT * FROM posts WHERE slug = ''intro'';
```

## Practical notes
Small tables often benefit from a sequential scan. EXPLAIN ANALYZE actually executes the statement.'),
('cmd-3','cheatsheets','PostgreSQL','Preview a query plan','```
EXPLAIN SELECT * FROM posts WHERE slug = ''intro'';
```
EXPLAIN displays a plan without running the query. Compare scan types and estimated row counts.'),
('doc-4','directory','Spring Boot','Transaction boundaries','A transaction groups writes into one unit. Place the boundary on a service method called through the Spring proxy.

## Example
```
@Transactional
public void transfer() {
    debit();
    credit();
}
```

## Practical notes
An unchecked exception normally triggers rollback. A direct call between methods on the same instance bypasses proxy interception.'),
('cmd-4','cheatsheets','Spring Boot','Group service writes','```
@Transactional
public void transfer() {
    debit();
    credit();
}
```
A transaction groups writes into one unit. Place the boundary on a service method called through the Spring proxy.'),
('doc-5','directory','Java','Working with streams','A stream describes a sequence of operations. The terminal operation toList triggers traversal.

## Example
```
var names = users.stream()
    .map(User::name)
    .distinct()
    .toList();
```

## Practical notes
The resulting list is unmodifiable. Wrap it in a new ArrayList if you need to add elements later.'),
('cmd-5','cheatsheets','Java','Collect unique names','```
var names = users.stream()
    .map(User::name)
    .distinct()
    .toList();
```
A stream describes a sequence of operations. The terminal operation toList triggers traversal.'),
('doc-6','directory','GitLab','Understanding CI jobs','Pipelines group jobs into stages. Jobs in a stage can run in parallel when runners are available.

## Example
```
git show HEAD:.gitlab-ci.yml
```

## Practical notes
For missing jobs check workflow rules, then job rules. Compare the branch and pipeline source with each condition.'),
('cmd-6','cheatsheets','GitLab','Read the CI configuration','```
git show HEAD:.gitlab-ci.yml
```
Pipelines group jobs into stages. Jobs in a stage can run in parallel when runners are available.'),
('doc-7','directory','Linux','Finding network listeners','Check the local address and port to identify listening TCP sockets. Process information depends on your permissions.

## Example
```
ss -ltnp
```

## Practical notes
Services bound to 127.0.0.1 accept local connections. Check this when debugging a proxy.'),
('cmd-7','cheatsheets','Linux','List listening ports','```
ss -ltnp
```
Check the local address and port to identify listening TCP sockets. Process information depends on your permissions.');
