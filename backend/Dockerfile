FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY gradle gradle
COPY gradlew build.gradle settings.gradle ./
COPY src src
RUN sh gradlew --no-daemon bootJar

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /src/build/libs/*.jar /app/api.jar
USER 10001
ENTRYPOINT ["java","-XX:MaxRAMPercentage=50","-XX:+UseSerialGC","-jar","/app/api.jar"]
