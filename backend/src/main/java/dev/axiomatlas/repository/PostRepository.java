package dev.axiomatlas.repository;

import dev.axiomatlas.entity.Post;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostRepository extends JpaRepository<Post, Long> {
    List<Post> findByVisibilityOrderByCreatedAtDesc(Post.Visibility visibility);
    List<Post> findAllByOrderByCreatedAtDesc();
    Optional<Post> findBySlugAndVisibility(String slug, Post.Visibility visibility);
    Optional<Post> findBySlug(String slug);
    boolean existsBySlug(String slug);
}
