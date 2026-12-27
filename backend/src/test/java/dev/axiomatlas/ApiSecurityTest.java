package dev.axiomatlas;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
    "spring.datasource.username=sa","spring.datasource.password=","ADMIN_PASSWORD=test-admin-password"})
@AutoConfigureMockMvc
class ApiSecurityTest {
    @Autowired MockMvc mvc;

    @Test
    void readinessIsAvailableWithoutAnAdminSession() throws Exception {
        mvc.perform(get("/api/health")).andExpect(status().isNoContent());
    }

    @Test
    @org.springframework.transaction.annotation.Transactional
    void stagedChangesStayPrivateUntilPublished() throws Exception {
        String payload = """
            {"section":"directory","title":"Revised","topic":"Git","body":"private-revision",
             "designJson":"{}","published":true,"stageOnly":true}
            """;
        var admin = user("admin").roles("ADMIN");
        var token = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf();
        mvc.perform(put("/api/library/doc-0").with(admin).contentType("application/json").content(payload))
            .andExpect(status().isForbidden());
        mvc.perform(put("/api/library/doc-0").with(admin).with(token).contentType("application/json").content(payload))
            .andExpect(status().isOk()).andExpect(jsonPath("$.design_draft").isNotEmpty());
        mvc.perform(get("/api/learn/doc-0")).andExpect(jsonPath("$.design_draft").doesNotExist())
            .andExpect(jsonPath("$.title").value("Reading commit history"));
        mvc.perform(get("/api/learn").param("q","private-revision")).andExpect(jsonPath("$").isEmpty());
        mvc.perform(put("/api/library/doc-0").with(admin).with(token).contentType("application/json")
            .content(payload.replace("\"stageOnly\":true","\"stageOnly\":false")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.design_draft").isEmpty());
        mvc.perform(get("/api/learn/doc-0")).andExpect(jsonPath("$.title").value("Revised"))
            .andExpect(jsonPath("$.design_json").value("{}"));
    }
    @Test
    @org.springframework.transaction.annotation.Transactional
    void staleWriterCannotReplaceANewerDraft() throws Exception {
        var token = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf();
        var admin = user("admin").roles("ADMIN");
        String change = """
            {"section":"directory","title":"Git","topic":"Git","body":"Updated","revision":0,
             "designJson":"{}","stageOnly":true,"published":false}
            """;
        mvc.perform(put("/api/library/doc-0").with(admin).with(token).contentType("application/json").content(change))
            .andExpect(status().isOk()).andExpect(jsonPath("$.revision").value(1));
        mvc.perform(put("/api/library/doc-0").with(admin).with(token).contentType("application/json").content(change))
            .andExpect(status().isConflict());
        mvc.perform(get("/api/learn/doc-0")).andExpect(jsonPath("$.revision").doesNotExist())
            .andExpect(jsonPath("$.title").value("Reading commit history"));
    }

    @Test void invalidPublishedDesignIsRejected() throws Exception {
        var token = org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf();
        var admin = user("admin").roles("ADMIN");
        for (String design : new String[]{"broken", "null", "{\\\"parts\\\":[{\\\"id\\\":\\\"a\\\",\\\"kind\\\":\\\"video\\\",\\\"value\\\":\\\"javascript:invalid\\\"}],\\\"notes\\\":[]}"}) {
            String payload = """
                {"section":"directory","title":"Demo","topic":"Git","body":"Text",
                  "designJson":"%s","published":true}
                """.formatted(design);
            mvc.perform(post("/api/library").with(admin).with(token).contentType("application/json").content(payload))
                .andExpect(status().isBadRequest());
        }
    }

    @Test void publicReadingIsLimitedToPublishedLessons() throws Exception {
        mvc.perform(get("/api/learn/doc-0")).andExpect(status().isOk())
            .andExpect(jsonPath("$.bookmarked").doesNotExist());
        mvc.perform(get("/api/learn/git-log")).andExpect(status().isNotFound());
        mvc.perform(get("/api/learn").param("q","Show branch history"))
            .andExpect(jsonPath("$[*].section").value(org.hamcrest.Matchers.everyItem(org.hamcrest.Matchers.is("directory"))));
        mvc.perform(post("/api/learn")).andExpect(status().isForbidden());
    }
    @Test void privateLibrary() throws Exception {
        for(String path : new String[]{"/api/posts","/api/projects","/api/library","/api/library/git-log","/api/admin/posts"})
            mvc.perform(get(path)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/library").param("q","git log").with(user("admin").roles("ADMIN")))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].title").exists());
        mvc.perform(delete("/api/library/git-log").with(user("admin").roles("ADMIN")))
            .andExpect(status().isForbidden());
    }
}
