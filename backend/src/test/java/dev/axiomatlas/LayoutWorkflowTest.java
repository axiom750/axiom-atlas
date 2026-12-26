package dev.axiomatlas;

import tools.jackson.databind.JsonNode;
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
class LayoutWorkflowTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    @Test void publishedLayoutCreatesSearchablePageWithStableSnapshot() throws Exception {
        mvc.perform(get("/api/layouts")).andExpect(status().isUnauthorized());
        String draft="""
            {"name":"Command reference","section":"directory","blocks":[
              {"id":"intro","type":"heading","label":"Section"},
              {"id":"command","type":"code","label":"Command","settings":{"span":"half","required":true,"language":"bash","initial":"ls"}}]}
            """;
        String created=mvc.perform(post("/api/layouts").with(user("admin").roles("ADMIN")).with(csrf())
            .contentType(MediaType.APPLICATION_JSON).content(draft))
            .andExpect(status().isOk()).andExpect(jsonPath("$.published_json").isEmpty())
            .andReturn().getResponse().getContentAsString();
        String layoutId=json.readTree(created).get("id").asText();
        String page="""
            {"section":"directory","topic":"Docker","title":"Inspecting services","body":"",
             "layoutId":"%s","content":{"intro":"Inspect a container","command":"docker ps --all"}}
            """.formatted(layoutId);
        mvc.perform(post("/api/library").with(user("admin").roles("ADMIN")).with(csrf())
            .contentType(MediaType.APPLICATION_JSON).content(page)).andExpect(status().isBadRequest());
        mvc.perform(post("/api/layouts/"+layoutId+"/publish").with(user("admin").roles("ADMIN")).with(csrf()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.published_json").isNotEmpty());
        mvc.perform(post("/api/library").with(user("admin").roles("ADMIN")).with(csrf())
            .contentType(MediaType.APPLICATION_JSON).content(page.replace("docker ps --all", "")))
            .andExpect(status().isBadRequest());
        String entry=mvc.perform(post("/api/library").with(user("admin").roles("ADMIN")).with(csrf())
            .contentType(MediaType.APPLICATION_JSON).content(page))
            .andExpect(status().isOk()).andExpect(jsonPath("$.published").value(true))
            .andReturn().getResponse().getContentAsString();
        JsonNode saved=json.readTree(entry);
        String entryId=saved.get("id").asText();
        String snapshot=saved.get("layout_json").asText();
        org.junit.jupiter.api.Assertions.assertEquals("half",
            json.readTree(snapshot).get(1).get("settings").get("span").asText());
        mvc.perform(get("/api/learn/"+entryId)).andExpect(status().isOk())
            .andExpect(jsonPath("$.content_type").value("LAYOUT"))
            .andExpect(jsonPath("$.rendered_html").doesNotExist())
            .andExpect(jsonPath("$.content_json").isNotEmpty());
        mvc.perform(get("/api/learn").param("q","docker ps --all"))
            .andExpect(jsonPath("$[*].id").value(org.hamcrest.Matchers.hasItem(entryId)));
        String revised=draft.replace("Command reference","Revised reference").replace("Section","New heading");
        mvc.perform(put("/api/layouts/"+layoutId).with(user("admin").roles("ADMIN")).with(csrf())
            .contentType(MediaType.APPLICATION_JSON).content(revised)).andExpect(status().isOk());
        mvc.perform(post("/api/layouts/"+layoutId+"/publish").with(user("admin").roles("ADMIN")).with(csrf()))
            .andExpect(status().isOk());
        mvc.perform(get("/api/learn/"+entryId)).andExpect(status().isOk())
            .andExpect(jsonPath("$.layout_json").value(snapshot));
    }
}
