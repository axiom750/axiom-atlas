package dev.axiomatlas.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "projects")
public class Project {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(nullable = false, unique = true, length = 160)
    public String slug;
    @Column(nullable = false, length = 200)
    public String name;
    @Column(nullable = false, length = 500)
    public String summary;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public Status status;
    @Column(length = 500)
    public String repositoryUrl;
    @Column(nullable = false)
    public Instant createdAt;

    public enum Status { PLANNED, IN_PROGRESS, COMPLETED }
}
