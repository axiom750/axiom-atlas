package dev.axiomatlas;

import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:atlas;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.flyway.enabled=false",
    "ADMIN_PASSWORD=test-admin-password"
})
@AutoConfigureMockMvc
class ApiSecurityTest {
    @Autowired MockMvc mvc;
    @Autowired PostRepository posts;

    @BeforeEach
    void clean() { posts.deleteAll(); }

    @Test
    void publicEndpointsNeverReturnPrivatePosts() throws Exception {
        posts.save(makePost("public-note", Post.Visibility.PUBLIC));
        posts.save(makePost("private-note", Post.Visibility.PRIVATE));

        mvc.perform(get("/api/posts"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].slug").value("public-note"))
            .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/posts/private-note")).andExpect(status().isNotFound());
    }

    @Test
    void ownerRoutesRequireAuthenticationAndCsrf() throws Exception {
        mvc.perform(get("/api/admin/posts")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/posts")
            .with(user("owner").roles("ADMIN"))
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"title\":\"Draft\",\"summary\":\"Note\",\"body\":\"Private body\",\"visibility\":\"PRIVATE\"}"))
            .andExpect(status().isForbidden());
        mvc.perform(post("/api/admin/posts")
            .with(user("owner").roles("ADMIN"))
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"title\":\"Draft\",\"summary\":\"Note\",\"body\":\"Private body\",\"visibility\":\"PRIVATE\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.visibility").value("PRIVATE"));
    }

    private Post makePost(String slug, Post.Visibility visibility) {
        Post post = new Post();
        post.slug = slug;
        post.title = slug;
        post.summary = slug;
        post.body = slug;
        post.visibility = visibility;
        post.createdAt = Instant.now();
        post.updatedAt = post.createdAt;
        return post;
    }
}
