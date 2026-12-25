package com.cnpmn22.backend.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/me/payment-evidences")
@PreAuthorize("hasRole('RESIDENT')")
public class PaymentEvidenceUploadController {
    private static final long MAX_FILE_SIZE = 5L * 1024 * 1024;
    private static final Path UPLOAD_DIRECTORY = Path.of("uploads", "evidences");

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AuthController.ApiResponse<Map<String, String>> upload(
            @RequestPart("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Vui lòng chọn ảnh minh chứng");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.PAYLOAD_TOO_LARGE, "Ảnh minh chứng tối đa 5MB");
        }

        String contentType = file.getContentType() == null
                ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        String extension = switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Chỉ chấp nhận ảnh JPEG, PNG hoặc WEBP");
        };

        try {
            Path uploadRoot = UPLOAD_DIRECTORY.toAbsolutePath().normalize();
            Files.createDirectories(uploadRoot);

            String fileName = UUID.randomUUID() + extension;
            Path destination = uploadRoot.resolve(fileName).normalize();
            if (!destination.startsWith(uploadRoot)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Đường dẫn tệp không hợp lệ");
            }

            Files.copy(file.getInputStream(), destination);
            String fileUrl = "/uploads/evidences/" + fileName;

            return AuthController.ApiResponse.ok(
                    "Evidence image uploaded",
                    Map.of("fileUrl", fileUrl));
        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không thể lưu ảnh minh chứng", exception);
        }
    }
}