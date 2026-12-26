package dev.axiomatlas.mapper;

import dev.axiomatlas.dto.ContentDto.*;
import dev.axiomatlas.entity.Post;
import dev.axiomatlas.entity.Project;

public final class ContentMapper {
    private ContentMapper() {}

    public static PostSummary summary(Post post) {
        return new PostSummary(post.id, post.slug, post.title, post.summary, post.createdAt.toString());
    }

    public static PostDetail detail(Post post) {
        return new PostDetail(post.id, post.slug, post.title, post.summary, post.body,
            post.visibility.name(), post.createdAt.toString());
    }

    public static ProjectView project(Project project) {
        return new ProjectView(project.id, project.slug, project.name, project.summary,
            project.status.name(), project.repositoryUrl);
    }
}
