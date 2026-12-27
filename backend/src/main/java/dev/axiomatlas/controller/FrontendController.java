package dev.axiomatlas.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class FrontendController {
    @GetMapping({"/", "/admin", "/admin/", "/admin/design"})
    String application() {
        return "forward:/index.html";
    }
}
