package dev.axiomatlas.mapper;

import dev.axiomatlas.enums.ContentType;
import dev.axiomatlas.util.MarkdownRenderer;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class LibraryMapper {
    private final MarkdownRenderer markdown;

    public LibraryMapper(MarkdownRenderer markdown) {
        this.markdown = markdown;
    }

    public Map<String,Object> detail(Map<String,Object> row) {
        var result = new LinkedHashMap<>(row);
        ContentType type = row.get("layout_json") == null ? ContentType.MARKDOWN : ContentType.LAYOUT;
        result.put("content_type", type);
        if (type == ContentType.MARKDOWN) {
            result.put("rendered_html", markdown.render((String) row.get("body")));
        }
        return result;
    }
}
