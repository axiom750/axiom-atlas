# repository | Share a project on GitHub

**Goal:** Publish your project with enough context for someone else to run it. Create a practice repository and choose its visibility deliberately. For a public project include a README with setup, the required Java version, how to run tests and how to reproduce the sample result. Decide how people may reuse your code and include the license you've chosen.

If your local repo already has commits, create an empty GitHub repository and follow its instructions to add a remote. Check the remote URL with `git remote -v` before pushing. Keep local credentials, database files and generated output outside Git. If you're using HTTPS, use your credential manager or a token configured through the supported GitHub workflow.

**Practice:** Clone the repo into a new directory and follow your own README. Fix anything that depended on a file only present on your original machine.

**Reference:** [Adding locally hosted code to GitHub](https://docs.github.com/en/repositories/creating-and-managing-repositories/adding-locally-hosted-code-to-github).

# pull-request | Work through an issue and review

An issue records a task or problem. A branch holds the work. A pull request compares the change with the base branch and collects review, discussion and checks.

Create an issue for validating study minutes. Open a branch, implement a failing test followed by the fix, and push that branch. Open a pull request with the expected behavior and a command for reproducing it. Use the Files changed view to look for unrelated files and read the diff from a reviewer's perspective.

**Practice:** Check that the base branch is right and that the test proves the bug is fixed. Respond to a review comment with either a specific change or evidence that the current code is correct. Choose a merge strategy consistent with the project. Require passing checks or reviews on protected branches where available.

**Reference:** [About pull requests](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests).

# actions | Run tests with GitHub Actions

A workflow declares when work starts. Jobs run on runners and contain steps. Store this example in `.github/workflows/test.yml` at the repository root of your Gradle-based practice project.

~~~yaml
name: Verify study log
on: [push, pull_request]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '21'
      - run: bash ./gradlew test
~~~

The runner starts from a fresh checkout and uses the same wrapper as you do locally. A Maven project can run `bash ./mvnw test` instead. The example needs no deployment credentials. Review third-party actions and pin trusted actions to reviewed commit SHAs in production workflows. Keep CI logs free of secrets and limit job permissions to what each job actually uses.

**Practice:** Introduce a failing assertion on a practice branch. Find its job and first failing step in the Actions tab, then fix the test or implementation and watch the next run pass.

**Reference:** [GitHub Actions quickstart](https://docs.github.com/en/actions/get-started/quickstart).

# github-lab | Ship a reviewed change behind a check

Start with the study API repository. Create an issue for adding a read-only summary endpoint. Open a feature branch, add tests, push it and review the diff in a pull request. Check that the workflow ran for the pull request and that the result matches your local build.

**Check your work:** A new contributor can find the issue, the proposed code, the tests, and the result for the reviewed commit. Keep deployment credentials outside this workflow. If you later add a release job, use a separate deployment environment or appropriate protection rules for it.
