package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.repository.PaymentReconciliationRepository;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PaymentEvidenceFileController {
    private final PaymentReconciliationRepository repository;

    public PaymentEvidenceFileController(PaymentReconciliationRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/api/v1/payment-evidence-files/{fileName:.+}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT','RESIDENT')")
    public ResponseEntity<Resource> file(@PathVariable String fileName, JwtAuthenticationToken auth) {
        if (!fileName.matches("[0-9a-fA-F-]{36}\\.(jpg|png|webp)")) throw missing();
        boolean staff = auth.getAuthorities().stream().anyMatch(a ->
                "ROLE_ADMIN".equals(a.getAuthority()) || "ROLE_ACCOUNTANT".equals(a.getAuthority()));
        if (!staff && !repository.evidenceFileSubmittedBy("/uploads/evidences/" + fileName,
                Long.parseLong(auth.getToken().getSubject()))) {
            throw missing();
        }
        Path file = Path.of("uploads", "evidences", fileName);
        if (!Files.isRegularFile(file)) throw missing();
        MediaType type = fileName.endsWith(".png") ? MediaType.IMAGE_PNG
                : fileName.endsWith(".jpg") ? MediaType.IMAGE_JPEG : MediaType.parseMediaType("image/webp");
        return ResponseEntity.ok().contentType(type).body(new FileSystemResource(file));
    }

    private static ResponseStatusException missing() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh minh chứng");
    }
}
