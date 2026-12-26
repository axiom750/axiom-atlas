package dev.axiomatlas;

import java.util.Map;
import org.jsoup.Jsoup;
import static org.assertj.core.api.Assertions.assertThat;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:layouttest;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
    "spring.datasource.username=sa","spring.datasource.password=","ADMIN_PASSWORD=test-admin-password"})
@AutoConfigureMockMvc
class MarkdownWorkflowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test void previewMatchesPublishedHtmlAndPreservesSource() throws Exception {
        String body = """
            # Commands

            - [Guide](https://example.org)
            - [Unsafe](javascript:alert(1))

            | Command | Use |
            | --- | --- |
            | git | history |

            <img src=x onerror=alert(1)>

            <script>alert(1)</script>

            ```html
            <b>literal</b>
            ```
            """;
        String preview = mvc.perform(post("/api/library/preview").with(user("admin").roles("ADMIN")).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(Map.of("body", body))))
            .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String html = json.readTree(preview).get("rendered_html").asText();
        var doc = Jsoup.parseBodyFragment(html);
        assertThat(doc.select("h1").text()).isEqualTo("Commands");
        assertThat(doc.select("table td").text()).isEqualTo("git history");
        assertThat(doc.select("li a[href]").eachAttr("href")).containsExactly("https://example.org");
        assertThat(doc.select("script,img,[onerror],b")).isEmpty();
        assertThat(doc.select("pre code").text().strip()).isEqualTo("<b>literal</b>");

        for (String section : new String[]{"directory", "digest", "cheatsheets"}) {
            String draft = json.writeValueAsString(Map.of("section", section, "title", "Example",
                "topic", "Markdown", "published", true, "body", body));
            String saved = mvc.perform(post("/api/library").with(user("admin").roles("ADMIN")).with(csrf())
                    .contentType(MediaType.APPLICATION_JSON).content(draft))
                .andExpect(status().isOk()).andExpect(jsonPath("$.body").value(body))
                .andExpect(jsonPath("$.content_type").value("MARKDOWN"))
                .andExpect(jsonPath("$.rendered_html").value(html))
                .andReturn().getResponse().getContentAsString();
            String id = json.readTree(saved).get("id").asText();
            var read = mvc.perform(get("/api/learn/" + id));
            if (section.equals("directory")) {
                read.andExpect(status().isOk()).andExpect(jsonPath("$.rendered_html").value(html));
            } else {
                read.andExpect(status().isNotFound());
            }
        }
    }

    @Test void previewRequiresAdminCsrfAndBoundedBody() throws Exception {
        String path = "/api/library/preview";
        mvc.perform(post(path).with(csrf())).andExpect(status().isUnauthorized());
        mvc.perform(post(path).with(user("reader")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/posts").with(user("reader"))).andExpect(status().isForbidden());
        mvc.perform(post(path).with(user("admin").roles("ADMIN"))).andExpect(status().isForbidden());
        mvc.perform(post(path).with(user("admin").roles("ADMIN")).with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content(json.writeValueAsString(Map.of("body", "a".repeat(200001)))))
            .andExpect(status().isBadRequest());
    }
}
