package dev.axiomatlas.dto;

import java.util.List;

public final class LayoutDto {
    private LayoutDto() {}

    public record Block(String id, String type, String label) {}
    public record LayoutDraft(String name, String section, List<Block> blocks) {}
}
