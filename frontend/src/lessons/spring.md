# container | Build a dependency graph

**Goal:** See what Spring wires together. A bean is an object the Spring container creates or manages. Constructor injection puts the object's requirements in its constructor, so you can see them and supply test doubles without starting Spring.

Create a Java 21 project with `org.springframework:spring-context`, using a supported version compatible with the JDK. Place this example in one file named `StudyContainer.java`.

~~~java
import java.time.Clock;
import java.time.LocalDate;
import org.springframework.context.annotation.*;

public class StudyContainer {
    record StudyService(Clock clock) {
        LocalDate today() { return LocalDate.now(clock); }
    }

    @Configuration
    static class AppConfig {
        @Bean Clock clock() { return Clock.systemUTC(); }
        @Bean StudyService service(Clock clock) { return new StudyService(clock); }
    }

    public static void main(String[] args) {
        try (var context = new AnnotationConfigApplicationContext(AppConfig.class)) {
            System.out.println(context.getBean(StudyService.class).today());
        }
    }
}
~~~

Run it with your IDE or build tool. The container creates the clock before passing it into the service. Business logic can still call the service directly, without asking the container for anything.

### Practice

Supply `Clock.fixed` with an explicit instant and UTC in a test. Check that the result stays the same on different days.

### Reference

[Spring IoC container](https://docs.spring.io/spring-framework/reference/core/beans.html).

# beans | Register and choose beans

Use `@Bean` methods to construct objects that need explicit setup, including library types you don't control. Use `@Component` or a stereotype like `@Service` for your own classes when component scanning covers their packages. A singleton bean normally has one instance per container. Keep request-specific state in local variables or explicitly scoped objects.

When two beans have the same type, Spring needs a way to choose one for a single injection point. A `@Qualifier` can select the intended bean. A `@Primary` bean is preferred for an otherwise ambiguous single dependency.

### Practice

In the clock example, add a second bean named `londonClock` with the Europe/London zone. Then choose it for the service using `@Qualifier("londonClock")` on the factory method argument. Check the bean IDs and scanned packages when debugging a missing dependency. Check competing candidates when debugging ambiguity.

### Reference

[Annotation-based container configuration](https://docs.spring.io/spring-framework/reference/core/beans/annotation-config.html).

# layers | Separate HTTP, business rules and storage

A controller translates HTTP input and output. A service owns the use-case decisions. A repository handles persistence. A small app doesn't need an interface for every class. Introduce one at a boundary when it gives you a useful substitute, such as a storage implementation for tests.

In a study-log app, a controller can receive a request to record minutes. The service checks that the minutes are positive and that the topic is supported. The repository writes them. Return a suitable response when a request is invalid rather than making the repository interpret incomplete data.

For a use case that performs several related writes, place the transaction boundary around the service operation. Spring's typical proxy-based transaction setup intercepts calls from outside the transactional bean. Calling another method directly on the same object bypasses that proxy. Test transaction behavior with a real test database when verifying rollback.

### Practice

Draw the call flow for recording a session and listing a weekly total. Mark the exact layer where invalid minutes are rejected.

### Reference

[Spring transaction management](https://docs.spring.io/spring-framework/reference/data-access/transaction.html).

# spring-lab | Test a use case without starting Spring

Write a `RecordStudySession` service that takes a clock and a repository in its constructor. Test it once with a fixed clock and an in-memory repository. Verify the correct date is stored. Test invalid minutes and verify that the repository receives no save.

Create a second test that starts a small Spring context. It should check wiring between the concrete components rather than repeat every unit test. If the unit test passes but the context test fails, inspect how your beans are registered.

### Check your work

Explain which classes are created by the container, what part is plain Java and where you would place a transaction when adding persistent storage.
