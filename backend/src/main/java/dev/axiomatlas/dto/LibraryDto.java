package dev.axiomatlas.dto;

import jakarta.validation.constraints.*;
import java.util.Map;

public final class LibraryDto {
    private LibraryDto() {}

    public record Draft(
        @NotBlank @Pattern(regexp="directory|digest|cheatsheets") String section,
        @NotBlank @Size(max=80) String topic,
        @NotBlank @Size(max=180) String title,
        @Size(max=200000) String body,
        @Size(max=300) String tags, Boolean published,
        String layoutId, Map<String,String> content,
        @Size(max=2000000) String designJson, Boolean stageOnly, @PositiveOrZero Long revision) {}
}
