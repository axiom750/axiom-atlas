# project | Create a project and open a merge request

**Goal:** Put a Java project and its review in GitLab. Start with your local repository and add an empty project as a remote. Verify its name and URL with `git remote -v`. You can add GitLab as a second remote if you still want the original GitHub remote.

Push a feature branch, open a merge request into the default branch and explain both the change and its verification. Review the target branch and the diff before assigning a reviewer. A draft merge request is useful when you want feedback before the work is ready to merge.

**Practice:** Make a small change to the study API's summary output. Use a test to record its intended behavior. Start a merge request and identify where GitLab displays its diff, discussion and pipeline.

**Reference:** [GitLab merge requests](https://docs.gitlab.com/user/project/merge_requests/).

# pipelines | Run and read your first pipeline

A pipeline contains jobs. Jobs run on runners. A runner with a Docker-compatible executor can prepare the job in the image specified below. Store this in `.gitlab-ci.yml` at the repository root of your Gradle-based practice project.

~~~yaml
stages: [test]

test:
  stage: test
  image: eclipse-temurin:21-jdk
  script:
    - bash ./gradlew test
~~~

Push a commit and use the pipeline view to open the job log. If the job stays pending, check for an eligible runner and matching runner tags. If it runs and fails, locate the first failing command. An assertion failure calls for a different fix than a missing dependency or absent runner. Maven projects can run `bash ./mvnw test`.

**Practice:** Compare the CI job log to a local wrapper run. Deliberately fail a test on a practice branch, record how the failure is shown in the merge request and fix it.

**Reference:** [Create and run a GitLab pipeline](https://docs.gitlab.com/ci/quick_start/).

# artifacts | Keep reports and separate build output from cache

Use job artifacts for outputs you want to inspect or hand to later jobs, such as a JAR or test reports. A cache helps reuse dependencies between jobs. A build should remain correct when its cache is empty.

Add artifact collection to the test job from the previous lesson. This example assumes the tested project is at the repository root. Adjust the paths if your sources are in an `app` subproject.

~~~yaml
  artifacts:
    when: always
    expire_in: 1 week
    reports:
      junit: build/test-results/test/*.xml
~~~

Re-run a failing test and verify the report is available. Use stages or explicit job dependencies to capture the order in which work may run. Store sensitive deployment values in guarded CI settings and avoid passing production secrets to jobs that run unreviewed code.

**Reference:** [GitLab job artifacts](https://docs.gitlab.com/ci/jobs/job_artifacts/).

# gitlab-lab | Review and package the study API

Add a packaging job that runs after tests and uses the wrapper to build the executable Boot JAR. Collect the JAR from `build/libs` as an artifact. Keep the test job focused on testing and the package job focused on producing a release file. If you skip dually running tests inside packaging, ensure the pipeline still requires a successful test job first.

**Check your work:** A failed test blocks packaging. A passing pipeline yields a downloadable JAR. From the merge request you can find the exact commit, the pipeline result, and the artifact. Run the JAR locally with `java -jar` before planning a deployment.

You've taken the study log from Java source through version control, builds, web APIs, containers and CI. Pick one chapter to reproduce from a clean checkout without copying your old environment.
