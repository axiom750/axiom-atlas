# containers | Run an image and inspect a container

**Goal:** Learn the difference between an image and a running container. An image packages files and metadata. A container starts a process from an image with runtime configuration.

~~~bash
docker version
docker run --rm hello-world
docker run --rm -d --name study-web -p 127.0.0.1:8080:80 nginx:alpine
docker ps
docker logs study-web
docker stop study-web
~~~

Visit `http://127.0.0.1:8080` before stopping the container. The left port is on your computer. The right port is where Nginx listens inside the container. Binding the published port to loopback limits access to this machine. `--rm` removes the container when it stops. The downloaded image remains available to start another container.

### Practice

Run it again with host port 8083. Predict which URL works. If Docker reports that a port is already allocated, choose an unused host port and inspect the running containers.

### Reference

[Docker learning paths](https://docs.docker.com/learn/).

# dockerfile | Build an image for your Boot API

Build a Spring Boot JAR using the previous chapter. Copy the executable JAR to `app.jar` inside a fresh image build directory. Create this Dockerfile beside it.

~~~dockerfile
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY app.jar .
USER 10001:10001
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
~~~

~~~bash
docker build -t study-api:local .
docker run --rm -p 127.0.0.1:8080:8080 study-api:local
~~~

The final dot is the build context. `COPY` takes its source from that context. Add a `.dockerignore` when building from your repository so secrets and generated files aren't transferred unnecessarily. In a multi-stage build, compile with a JDK in one stage and copy the JAR into a runtime JRE stage. Pass database settings when the container starts.

### Practice

Change a response, rebuild your JAR and image, and compare the old running container with a new one. Rebuilding a tag doesn't replace containers already running from it.

### Reference

[Docker multi-stage builds](https://docs.docker.com/build/building/multi-stage/).

# storage-network | Persist data and connect containers

A database should store its data on durable storage. A container's writable layer disappears when the container is removed. A named volume has a separate lifecycle. Backups still matter if a volume is lost or data is changed accidentally.

With Docker Compose, containers on the same project network can usually resolve each other by service name. If your database service is called `db`, the application container can connect to `db:5432`. `localhost` inside that container refers to the application container itself. A database can stay on the private network with no published host port.

### Practice

Use a local Compose file with an API and a disposable PostgreSQL service, a named volume for database data, and no published PostgreSQL port. Start the stack, make a test record, stop it, and start it again. Check that it remains. Use readiness checks or retries to handle the database taking longer to start than the API. Keep development secrets out of Git.

### Reference

[Networking in Compose](https://docs.docker.com/compose/how-tos/networking/) and [Docker volumes](https://docs.docker.com/engine/storage/volumes/).

# docker-lab | Diagnose a containerized API

Run the study API using the correct internal port and a different host port. Verify its endpoint with a request and locate the matching startup port in `docker logs`. Use `docker ps -a` if it exited immediately. Check the earliest meaningful error in the logs.

Try one mistake at a time in this local lab. Publish the wrong internal port, then fix it. Set an invalid database hostname in a database-enabled build, then fix it. Explain why a successful image build doesn't prove the container can start or serve traffic.

### Check your work

Given a new environment, identify the image tag, runtime configuration, listening address, health check, and data that must persist.
