# project | Create a Maven Java project

**Goal:** Replace manual compilation with a repeatable build. Maven reads the project object model in `pom.xml`. The coordinates `groupId`, `artifactId` and `version` identify an artifact. Build settings and dependencies also belong there.

Start with the [Maven quickstart](https://maven.apache.org/guides/getting-started/maven-in-five-minutes.html) and create a Java project named `study-log`. Set `maven.compiler.release` to 21 in the POM properties and use a compiler plugin version that supports the release setting. Move your sources to `src/main/java` and keep the directories aligned with their Java packages. Put test code in `src/test/java`.

~~~bash
mvn -v
mvn compile
~~~

Inspect `target/classes`. Maven compiled the sources it found under its standard source root. If it reports that release 21 is unsupported, check the Java home reported by `mvn -v`.

### Practice

Add a second class in the correct package. Move it temporarily outside the source root and observe what the build sees after running `mvn clean compile`. Put it back before continuing.

### Reference

[Maven Getting Started](https://maven.apache.org/guides/getting-started/index.html).

# lifecycle | Follow the lifecycle from test to package

A lifecycle is an ordered sequence of phases. Running `mvn package` executes earlier phases in that lifecycle, including compilation and tests. Plugins provide the goals that actually perform the work at those phases. The separate `clean` lifecycle removes prior output.

| Command | Result |
| --- | --- |
| `mvn test` | Compile and run unit tests |
| `mvn package` | Run earlier phases and package the project |
| `mvn verify` | Run through verification, including any checks configured there |
| `mvn install` | Install the artifact in the local Maven repository for other local builds |

A plain JAR isn't automatically an executable or self-contained JAR. In the Spring Boot course, the Boot Maven plugin handles executable packaging.

### Practice

Add a failing test for the 25-minute threshold. Run `mvn test`, inspect the first assertion failure and the test reports, then fix it. Run `mvn package` and find the JAR under `target`.

### Reference

[Maven build lifecycle](https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html).

# dependencies | Understand dependencies and their scope

A dependency can bring other dependencies transitively. Run `mvn dependency:tree` before guessing why a library was included. Use `test` scope for libraries needed only to compile and run tests. The default scope is `compile`.

Declaration and version management are separate. A library under `dependencyManagement` supplies defaults such as version for matching dependencies. Declare the library under `dependencies` to use it. A BOM is a POM that supplies a coordinated set of versions.

### Practice

Inspect the tree for your test framework. Identify which dependency was declared directly and which came along with it. If importing a BOM, inspect `mvn help:effective-pom` to see the resulting configuration. Keep private package repository credentials in per-user or CI settings.

### Reference

[Maven dependency mechanism](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html).

# maven-lab | Produce a repeatable build

Turn the Java study-log aggregation into a tested Maven project. Add tests for empty input, repeated topics and invalid minutes using the test framework from your generated project. Check that `mvn clean verify` passes from a clean checkout.

If the project includes a Maven Wrapper, run `./mvnw clean verify` on macOS or Linux or `mvnw.cmd clean verify` on Windows. Commit the wrapper with the build definition so CI and contributors can use the selected Maven version. Ignore `target/` and publish build output through an artifact store when you need to share it.

### Check your work

Point to the source root, test root and output JAR. Describe the difference between a dependency used by your application and a plugin that builds it.
