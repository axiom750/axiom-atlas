package dev.axiomatlas.dto;

import java.util.List;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class LayoutDto {
    private LayoutDto() {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Block(String id, String type, String label, @Valid Settings settings) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Settings(
        @Pattern(regexp = "hero|metadata|split|definition|notes|recall|terminal|command|info|warning|practice") String variant,
        @Pattern(regexp = "full|half") String span,
        @Size(max = 300) String placeholder,
        @Size(max = 200000) String initial,
        Boolean required,
        @Size(max = 40) String language,
        @Min(0) @Max(48) Integer padding,
        @Min(0) @Max(36) Integer radius,
        @Pattern(regexp = "plain|subtle|accent|warm") String tint,
        @Pattern(regexp = "left|center|right") String align,
        Boolean outline
    ) {}
    public record LayoutDraft(String name, String section, List<@Valid Block> blocks) {}
}
