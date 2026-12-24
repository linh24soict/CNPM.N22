package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.repository.ResidentFinanceRepository.Filters;
import com.cnpmn22.backend.repository.ResidentFinanceRepository.HistoryStatus;
import com.cnpmn22.backend.repository.ResidentFinanceRepository.Payment;
import com.cnpmn22.backend.service.PropertyService.Page;
import com.cnpmn22.backend.service.ResidentFinanceService;
import com.cnpmn22.backend.service.ResidentFinanceService.DebtSummary;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/resident")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT','RESIDENT')")
public class ResidentFinanceController {
    private final ResidentFinanceService finances;

    public ResidentFinanceController(ResidentFinanceService finances) {
        this.finances = finances;
    }

    @GetMapping("/debt")
    public ApiResponse<DebtSummary> debt(@RequestParam(required = false) @Positive Long apartmentId,
            @RequestParam(required = false) @Positive Long periodId,
            @RequestParam(required = false) @Size(max = 30) String feeCode,
            @RequestParam(defaultValue = "false") boolean overdueOnly, JwtAuthenticationToken auth) {
        return ApiResponse.ok("Resident debt loaded",
                finances.debt(filters(auth, apartmentId, periodId, feeCode), overdueOnly));
    }

    @GetMapping("/payment-history")
    public ApiResponse<Page<Payment>> history(@RequestParam(required = false) @Positive Long apartmentId,
            @RequestParam(required = false) @Positive Long periodId,
            @RequestParam(required = false) @Size(max = 30) String feeCode,
            @RequestParam(required = false) HistoryStatus status,
            @RequestParam(defaultValue = "1") @Min(1) @Max(1000000) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size, JwtAuthenticationToken auth) {
        return ApiResponse.ok("Resident payment history loaded",
                finances.history(filters(auth, apartmentId, periodId, feeCode), status, page, size));
    }

    private static Filters filters(JwtAuthenticationToken auth, Long apartmentId, Long periodId, String feeCode) {
        boolean staff = auth.getAuthorities().stream().anyMatch(authority ->
                "ROLE_ADMIN".equals(authority.getAuthority()) || "ROLE_ACCOUNTANT".equals(authority.getAuthority()));
        Long account = staff ? null : Long.parseLong(auth.getToken().getSubject());
        return new Filters(account, apartmentId, periodId, feeCode == null || feeCode.isBlank() ? null : feeCode.strip());
    }
}
