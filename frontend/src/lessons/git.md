# snapshots | Track a project from the first commit

**Goal:** Understand the three places you work with in Git. Your working tree has the files you're editing. The index holds the changes selected for the next snapshot. A commit records that snapshot in repository history.

Start in a disposable copy of the study log so you can experiment. If Git asks for an identity, set `user.name` and `user.email` for this repository first.

~~~bash
git init
git status --short
git add StudyLog.java
git diff --cached
git commit -m "Add study log"
~~~

Change a line and use `git diff` to inspect the working tree. Stage the change and run the same command again. An empty ordinary diff means the working tree matches the index. Use `git diff --cached` to compare the index with the last commit.

Add a `.gitignore` for generated class files and build directories. Inspect the staged files for secrets before each commit. An ignore rule does not remove a file already tracked.

### Practice

Make two distinct changes, stage one with `git add -p`, and verify what will be committed. Explain why a clean working tree does not tell you whether a commit has been pushed.

### Reference

[Recording changes](https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository).

# branches | Branch, merge and resolve a conflict

A branch is a movable name for a commit. Create a branch before changing the command-line output so you can work on the feature without moving the default branch.

~~~bash
git switch -c study/totals
git branch --show-current
git log --oneline --decorate --graph --all
~~~

Commit an improvement, switch back to the default branch, and merge `study/totals`. Check the default branch name with `git branch` first. Git can fast-forward when the target hasn't added its own commits. Diverging histories may require a merge commit.

### Practice

In two practice branches, change the same line differently and commit each change. Merge them. Open the conflicted file, choose or combine the intended lines, remove the markers, and stage the resolution. Run the program before completing the merge. Use `git status` to find files that still need attention. If you want to restart the practice merge, `git merge --abort` returns you to its pre-merge state when possible.

### Reference

[Basic branching and merging](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging).

# remotes | Fetch, track and share work

A remote is a name for another repository URL. `origin/main` is your local record of the remote branch from the last fetch. Fetching refreshes that record without merging into your working branch.

~~~bash
git remote -v
git fetch origin
git branch -vv
git log --oneline HEAD..origin/main
~~~

Run these after connecting a practice repository to a remote. Replace `main` if the remote uses a different branch name. The log range shows commits reachable from the remote-tracking branch that your current branch lacks. Inspect those changes before integrating them.

Use `git push -u origin study/totals` to publish a feature branch and record its upstream. If a push is rejected because the remote advanced, fetch and inspect the differences. Integrate the changes according to your team's policy before retrying. If you need to undo a shared commit, `git revert` records a new commit that reverses it.

### Reference

[Working with remotes](https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes).

# git-lab | Review a feature before sharing it

Start from your clean default branch. Create `study/weekly-report`, add a weekly summary, and make one commit with a clear message. Inspect just the branch's change against its shared base.

~~~bash
git diff main...HEAD
git log --oneline main..HEAD
~~~

Open your GitHub pull request or GitLab merge request when you're ready to share. Write how to reproduce the behavior and what you checked. If you don't have a remote yet, the local diff and log are enough for this lab.

### Check your work

Identify the current branch, the commits unique to it and the exact files a reviewer will see. Explain whether you would amend an unshared commit or revert an already published one.
