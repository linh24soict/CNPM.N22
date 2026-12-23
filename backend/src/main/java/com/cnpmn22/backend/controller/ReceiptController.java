package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.service.ReceiptService;
import com.cnpmn22.backend.service.ReceiptService.Details;
import com.cnpmn22.backend.service.ReceiptService.ReceiptPage;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/receipts")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT','RESIDENT')")
public class ReceiptController {
    private final ReceiptService receipts;

    public ReceiptController(ReceiptService receipts) {
        this.receipts = receipts;
    }

    @GetMapping
    public ApiResponse<ReceiptPage> list(@RequestParam(required = false) @Positive Long apartmentId,
            @RequestParam(required = false) @Positive Long periodId,
            @RequestParam(defaultValue = "") @Size(max = 100) String keyword,
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size, JwtAuthenticationToken auth) {
        return ApiResponse.ok("Receipts loaded", receipts.list(scope(auth), apartmentId, periodId, keyword, page, size));
    }

    @GetMapping("/{number}/details")
    public ApiResponse<Details> details(@PathVariable @Pattern(regexp = "[A-Za-z0-9._-]{1,40}") String number,
            JwtAuthenticationToken auth) {
        return ApiResponse.ok("Receipt loaded", receipts.details(number, scope(auth)));
    }

    @GetMapping(value = "/{number}/download", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> download(@PathVariable @Pattern(regexp = "[A-Za-z0-9._-]{1,40}") String number,
            JwtAuthenticationToken auth) {
        Details details = receipts.details(number, scope(auth));
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("receipt-" + number + ".pdf").build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(receipts.pdf(details));
    }

    private static Long scope(JwtAuthenticationToken auth) {
        boolean staff = auth.getAuthorities().stream().anyMatch(authority ->
                "ROLE_ADMIN".equals(authority.getAuthority()) || "ROLE_ACCOUNTANT".equals(authority.getAuthority()));
        return staff ? null : Long.parseLong(auth.getToken().getSubject());
    }
}
