FROM eclipse-temurin:21-jdk AS build
WORKDIR /build
COPY settings.gradle build.gradle gradlew ./
COPY gradle/wrapper/ ./gradle/wrapper/
COPY src/main/ ./src/main/
RUN chmod +x gradlew \
    && ./gradlew --no-daemon bootJar \
    && cp build/libs/axiom-atlas-*.jar /app.jar

FROM eclipse-temurin:21-jre
WORKDIR /app
ENV SPRING_PROFILES_ACTIVE=prod \
    SERVER_ADDRESS=0.0.0.0
COPY --from=build /app.jar ./app.jar
USER 10001:10001
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
