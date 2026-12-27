# first-program | Run your first Java program

**Goal:** Install a JDK and see how source code becomes a running program. Start with JDK 21 so your exercises match the AxiomAtlas backend.

A source file holds human-readable code. The Java compiler checks the code and produces bytecode. The Java virtual machine runs that bytecode. The JDK includes both the runtime and developer tools such as the compiler. Verify that both commands use the JDK you expect.

~~~bash
java -version
javac -version
~~~

Save this in a new directory as `StudyLog.java`.

~~~java
public class StudyLog {
    public static void main(String[] args) {
        String topic = args.length == 0 ? "Java" : args[0];
        System.out.println("Studying " + topic);
    }
}
~~~

Compile with `javac StudyLog.java` and run `java StudyLog Docker`. You should see `Studying Docker`. On JDK 21 you can also run this single source file with `java StudyLog.java Docker`. If you get a class-name error, check that the filename and public class name match exactly.

### Practice

Run it without an argument. Change the default topic, recompile, and run it again. Explain why running the already compiled class after editing source can produce old output.

### Read next

[Your first Java code](https://dev.java/learn/first-steps/first-java-code/getting-started/).

# language-basics | Values, conditions and methods

**Goal:** Give the study log a rule you can exercise without starting a web app. Java checks each expression's type at compile time. Use `int` for whole minutes, `boolean` for conditions and `String` for text.

~~~java
static String describe(int minutes) {
    if (minutes < 0) {
        throw new IllegalArgumentException("Minutes must be nonnegative");
    }
    return minutes >= 25 ? "Focus session" : "Short review";
}
~~~

Add this method inside `StudyLog`, then call `describe(25)` from `main`. Think through the cases before running them. Twenty-four is a short review, 25 is a focus session, and -1 is invalid. The return type says what successful calls produce. The exception tells callers why an input is rejected.

For user input from the command line, parse a number with `Integer.parseInt`. It throws `NumberFormatException` for inputs such as `ten`. Handle that error at the point where the user can correct the input. Use `.equals()` to compare the contents of strings. The `==` operator compares object references for strings.

### Practice

Add a goal argument and classify a session by comparing it against the given goal. Try one case below the goal, one exactly at it and an invalid string. Write down the expected result for each first.

### Reference

[Java language tutorials](https://dev.java/learn/).

# collections | Model and summarize study sessions

**Goal:** Store several sessions and compute a useful total. A record gives a small value its own type and named fields. A typed collection describes what it can contain.

~~~java
import java.util.List;

class Summary {
    record Session(String topic, int minutes) {}

    public static void main(String[] args) {
        var sessions = List.of(new Session("Java", 30), new Session("Git", 15));
        int total = sessions.stream()
            .filter(session -> session.topic().equals("Java"))
            .mapToInt(Session::minutes)
            .sum();
        System.out.println(total);
    }
}
~~~

Save and run `java Summary.java`. The result is 30. `filter` selects sessions, `mapToInt` converts each one to minutes, and `sum` produces the result. Write the same calculation with a loop if a stream feels harder to read. Use a `List` when order and repetition matter, a `Set` when uniqueness matters, and a `Map` for lookup by key.

### Practice

Add a second Java session and predict the total. Then use a `Map<String, Integer>` to accumulate minutes for every topic. Try the empty list and explain what result an empty total should have.

### Reference

[Java collections and streams](https://dev.java/learn/api/collections-and-streams/).

# java-lab | Build and check a command-line study log

Combine the earlier examples into a program that reads session arguments in the form `Java=30 Git=15 Java=10` and prints one total per topic. Keep parsing in its own method so the counting logic never needs to work with raw arguments.

1. Split each argument once on `=` with `split("=", 2)`. Reject missing names, missing numbers and negative minutes.
2. Store totals in a `LinkedHashMap<String,Integer>` so output follows the first occurrence of each topic.
3. Accumulate a validated session with `totals.merge(topic, minutes, Integer::sum)`.
4. Print one line per topic. Try `java StudyLog.java Java=30 Git=15 Java=10`. Java should total 40 and Git should total 15.

### Check your work

`Java=bad` should produce a useful error message. Try with no arguments and decide what help the user needs. Extract the aggregation into a method that accepts a list so the expected totals can become automated tests in the Maven or Gradle chapters.

### Continue

Use Git to capture this first working version, then pick a build tool to run repeatable tests.
