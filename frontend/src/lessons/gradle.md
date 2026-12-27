# wrapper | Start a Gradle project and run the wrapper

**Goal:** Build the same study-log project with Gradle. Try this in a new directory so you can compare the two build tools. Follow the official initializer guide and choose a Java application and your preferred build-script DSL.

The wrapper scripts launch the Gradle version specified by the project's wrapper settings. Commit the wrapper files with the build. On PowerShell use `.\gradlew.bat` in place of `./gradlew` in the examples below.

~~~bash
./gradlew --version
./gradlew projects
./gradlew tasks
./gradlew test
~~~

If the initializer creates an `app` subproject, its sources live inside that directory. Check `settings.gradle` or `settings.gradle.kts` for the list of included projects. `gradlew --version` reports the JVM running Gradle. A Java toolchain can specify the compiler and test runtime separately.

**Practice:** Run the generated application and find both its entry point and its test source root. Then replace its logic with your study log.

**Reference:** [Initializing a Gradle project](https://docs.gradle.org/current/userguide/part1_gradle_init.html).

# tasks | Plugins, tasks and output

A Gradle plugin registers tasks and conventions. The Java plugin supplies Java compilation, tests and JAR packaging. The application plugin adds tasks to run and distribute an application. Gradle wires task dependencies into a graph, so requesting one task can cause its prerequisites to run.

~~~bash
./gradlew build --dry-run
./gradlew build
./gradlew build
~~~

The dry run lists tasks without executing their actions. On the second real build, unchanged tasks may report `UP-TO-DATE`. Check the build output and test reports. In a multi-project build, use a qualified task name such as `:app:test` when you want one subproject's tests.

**Practice:** Modify only a test and run the build again. Which tasks needed to rerun? If compilation always repeats, check whether the source or task inputs are changing on every run.

**Reference:** [Gradle Java plugin](https://docs.gradle.org/current/userguide/java_plugin.html).

# classpaths | Configure dependencies and toolchains

Dependencies belong to configurations. `implementation` contributes to the application's compile and runtime classpaths. `testImplementation` contributes to test classpaths. Use a Java toolchain to select Java 21 for compilation and tests.

~~~groovy
java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}
~~~

The example is for the Groovy DSL. Place it in the project that applies the Java or application plugin. Use `./gradlew dependencies --configuration runtimeClasspath` to inspect what's available at runtime. In a multi-project build, prefix the task with the project path when needed.

**Practice:** Inspect a library under `testRuntimeClasspath`, then confirm that it doesn't appear under `runtimeClasspath`. Ask `dependencyInsight` for a dependency when multiple version requests appear in the tree.

**Reference:** [Gradle dependency management](https://docs.gradle.org/current/userguide/core_dependency_management.html).

# gradle-lab | Build and test the study log

Run `./gradlew clean build`. Verify that the wrapper works from the repository root and identify the output JAR under the relevant project's `build/libs` directory. Run `./gradlew run` if you applied the application plugin and configured a main class.

Add tests for repeated topics and invalid input. Intentionally break one assertion and find the failed test in the HTML report. Fix it and rerun. The project is ready for CI when the documented wrapper commands work from a clean checkout and the tests fail for the expected reason.

**Check your work:** Explain the distinction between a Gradle task and the application it builds. Compare this project with your Maven version and pick one build tool for the Spring Boot chapters.
