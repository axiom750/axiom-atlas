# first-api | Run your first HTTP endpoint

**Goal:** Start a web service and make a request to it. Generate a Java 21 project in [Spring Initializr](https://start.spring.io/) with Spring Web and either Maven or Gradle. Keep this controller in the application package or a child package so component scanning can find it.

~~~java
package example.study;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class StudyController {
    record Summary(String topic, int minutes) {}

    @GetMapping("/api/summary")
    Summary summary() {
        return new Summary("Java", 30);
    }
}
~~~

Adjust the package to match your project. Run `./mvnw spring-boot:run` or `./gradlew bootRun`. On Windows use the matching `.cmd` or `.bat` wrapper. Open `http://localhost:8080/api/summary` or run `curl -i http://localhost:8080/api/summary` (use `curl.exe` in PowerShell). Expect HTTP 200 and JSON with the topic and minutes. An HTTP 404 means a server answered and the path wasn't found. A refused connection points first to whether the server started and which port it uses.

**Reference:** [Developing your first Spring Boot application](https://docs.spring.io/spring-boot/tutorial/first-application/index.html).

# configuration | Run one artifact in different environments

Boot auto-configuration configures infrastructure from the dependencies and settings it finds. You can override settings without rebuilding. Keep a sensible default locally and let the deployment platform supply its port.

~~~properties
server.port=${PORT:8080}
~~~

Use profiles for meaningful environment differences, such as a local test database versus managed PostgreSQL. Keep passwords in environment variables provided at runtime. Read the startup log for the active profile and bound port when an environment behaves unexpectedly. On a hosting platform an app must listen on the interface the platform reaches, commonly `0.0.0.0`.

**Practice:** Build a JAR, run it with `PORT=8082`, and request the same endpoint on port 8082. In PowerShell set `$env:PORT = '8082'` before running Java. Stop the process and clear the variable when finished.

**Reference:** [Spring Boot externalized configuration](https://docs.spring.io/spring-boot/reference/features/external-config.html).

# validation | Validate input and test responses

Extend the study API using Spring Web and Validation. Define a request record for the public API, separate from any database entity.

~~~java
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

record NewSession(@NotBlank String topic, @Positive int minutes) {}
~~~

Use `@Valid @RequestBody NewSession` on a POST handler and return HTTP 201 when a session is created. Invalid input should return 400. Move calculations into a service so you can test them without HTTP. When adding database storage, use a migration tool such as Flyway, commit schema changes as new versioned migrations, and test against the database engine you plan to deploy.

**Practice:** Add a web test for one valid POST and one with zero minutes. Assert the status and a meaningful response body for each. Also test missing content and the wrong Content-Type so you can distinguish validation from decoding errors.

**Reference:** [Spring MVC validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html).

# boot-lab | Package the API and verify a release

Package with `./gradlew bootJar` or `./mvnw package` in a Boot project. Run the executable JAR with `java -jar PATH_TO_JAR`. Request the API from a second terminal. Try a custom port and inspect the response headers with `curl -i`.

Before putting the service on the internet, define which endpoints are public and who can make changes. Learn authentication, CSRF for cookie-based writes, and migration verification on a test database before opening write endpoints. For this lesson, exercise the unauthenticated write endpoint only on your local machine.

**Check your work:** Can another person build and start the service from the README? Can you distinguish a failed build, failed startup, unhealthy database and a bad HTTP route from their symptoms? The Docker course packages this working JAR.
