package com.cnpmn22.backend.controller;

import com.cnpmn22.backend.controller.AuthController.ApiResponse;
import com.cnpmn22.backend.repository.AccountRepository;
import com.cnpmn22.backend.repository.AccountRepository.ApartmentOption;
import com.cnpmn22.backend.repository.AccountRepository.PersonOption;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
public class AccountPersonLookupController {
    public record PersonOptions(List<PersonOption> items) {}
    public record ApartmentOptions(List<ApartmentOption> items) {}

    private final AccountRepository accounts;

    public AccountPersonLookupController(AccountRepository accounts) {
        this.accounts = accounts;
    }

    @GetMapping("/api/v1/persons")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PersonOptions> persons(
            @RequestParam(defaultValue = "1") @Min(1) int page,
            @RequestParam(defaultValue = "100") @Min(1) @Max(100) int size) {
        return ApiResponse.ok("Persons loaded", new PersonOptions(accounts.personOptions(size, (page - 1) * size)));
    }

    @GetMapping("/api/v1/apartments")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ApartmentOptions> apartments() {
        return ApiResponse.ok("Apartments loaded", new ApartmentOptions(accounts.apartmentOptions()));
    }
}
