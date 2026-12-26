package dev.axiomatlas.util;

import java.util.List;
import org.commonmark.ext.gfm.tables.TablesExtension;
import org.commonmark.parser.Parser;
import org.commonmark.renderer.html.HtmlRenderer;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.safety.Safelist;
import org.springframework.stereotype.Component;

@Component
public class MarkdownRenderer {
    private final Parser parser = Parser.builder().extensions(List.of(TablesExtension.create())).build();
    private final HtmlRenderer renderer = HtmlRenderer.builder()
        .extensions(List.of(TablesExtension.create()))
        .escapeHtml(true).sanitizeUrls(true).softbreak("<br>\n").build();
    private final Safelist allowed = new Safelist()
        .addTags("p", "br", "hr", "h1", "h2", "h3", "h4", "h5", "h6", "em", "strong",
            "blockquote", "ul", "ol", "li", "a", "pre", "code", "table", "thead", "tbody", "tr", "th", "td")
        .addAttributes("a", "href", "title").addProtocols("a", "href", "https", "http", "mailto", "#")
        .addAttributes("ol", "start");

    public String render(String body) {
        String html = renderer.render(parser.parse(body));
        return Jsoup.clean(html, "", allowed, new Document.OutputSettings().prettyPrint(false));
    }
}
