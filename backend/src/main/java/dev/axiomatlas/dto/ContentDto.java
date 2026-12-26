package dev.axiomatlas.dto;

import dev.axiomatlas.entity.Post;
import dev.axiomatlas.entity.Project;
import jakarta.validation.constraints.*;

public final class ContentDto {
    private ContentDto() {}

    public record PostSummary(Long id, String slug, String title, String summary, String createdAt) {}

    public record PostDetail(Long id, String slug, String title, String summary, String body,
                             String visibility, String createdAt) {}

    public record ProjectView(Long id, String slug, String name, String summary, String status,
                              String repositoryUrl) {}

    public record PostInput(@NotBlank @Size(max = 200) String title,
                            @NotBlank @Size(max = 500) String summary,
                            @NotBlank @Size(max = 100000) String body,
                            @NotNull Post.Visibility visibility) { }

    public record ProjectInput(@NotBlank @Size(max = 200) String name,
                               @NotBlank @Size(max = 500) String summary,
                               @NotNull Project.Status status,
                               @Size(max = 500) String repositoryUrl) { }
}
