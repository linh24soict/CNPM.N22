package com.cnpmn22.backend;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.cnpmn22.backend.dto.FeeCategoryResponse;
import com.cnpmn22.backend.dto.FeeConfigurationRequest;
import com.cnpmn22.backend.dto.FeeConfigurationResponse;
import com.cnpmn22.backend.repository.FeeCategoryRepository;
import com.cnpmn22.backend.repository.FeeCategoryRepository.RegistrationTarget;
import com.cnpmn22.backend.service.FeeCategoryService;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.anyLong;

class FeeCategoryServiceTests {
    private final FeeCategoryRepository repository = mock(FeeCategoryRepository.class);
    private final FeeCategoryService service = new FeeCategoryService(repository);
    private final LocalDate start = LocalDate.now().plusDays(1);

    @BeforeEach
    void defaultFeeCategoryIsActive() {
        when(repository.lockStatus(anyLong())).thenReturn(Optional.of("HOAT_DONG"));
    }

    @Test
    void voluntaryAmountChosenByResidentCreatesPayableWithRequestedAmount() {
        var target = target("SO_TIEN_TU_NGUYEN", BigDecimal.ZERO);
        when(repository.registrationTarget(3, 4, 5)).thenReturn(target);
        when(repository.residentCanAccess(90, 7)).thenReturn(true);
        when(repository.hasRegistration(4, 5, 7)).thenReturn(false);
        when(repository.register(3, 4, 5, 7, new BigDecimal("25000.00"), target)).thenReturn(81L);

        var result = service.registerVoluntary(3, 4, 5, 7, new BigDecimal("25000.00"), 90);

        assertThat(result).containsEntry("payableId", "81").containsEntry("amount", new BigDecimal("25000.00"));
        verify(repository).register(3, 4, 5, 7, new BigDecimal("25000.00"), target);
    }

    @Test
    void fixedVoluntaryAmountUsesConfiguredPrice() {
        var target = target("SO_TIEN_CO_DINH", new BigDecimal("15000.00"));
        when(repository.registrationTarget(3, 4, 5)).thenReturn(target);
        when(repository.residentCanAccess(90, 7)).thenReturn(true);
        when(repository.hasRegistration(4, 5, 7)).thenReturn(false);
        when(repository.register(3, 4, 5, 7, new BigDecimal("15000.00"), target)).thenReturn(82L);

        var result = service.registerVoluntary(3, 4, 5, 7, null, 90);

        assertThat(result).containsEntry("amount", new BigDecimal("15000.00"));
        verify(repository).register(3, 4, 5, 7, new BigDecimal("15000.00"), target);
    }

    @Test
    void voluntaryConfigurationDoesNotApplyToEveryApartment() {
        var category = new FeeCategoryResponse(3L, "QUY", "Quỹ cư dân", "TU_NGUYEN", null);
        var saved = new FeeConfigurationResponse(4L, 1, BigDecimal.ZERO, "SO_TIEN_TU_NGUYEN", null,
                "THANG", "LAM_TRON_DONG", start, null, List.of());
        when(repository.findById(3)).thenReturn(Optional.of(category));
        when(repository.nextConfigurationVersion(3)).thenReturn(1);
        when(repository.createConfiguration(3, 1, voluntaryRequest("SO_TIEN_TU_NGUYEN", BigDecimal.ZERO)))
                .thenReturn(4L);
        when(repository.findConfigurations(3)).thenReturn(List.of(saved));

        assertThat(service.createConfiguration(3, voluntaryRequest("SO_TIEN_TU_NGUYEN", BigDecimal.ZERO)))
                .isEqualTo(saved);
        verify(repository, never()).applyConfigurationToExistingApartments(3, 4, start, null);
    }

    @Test
    void fixedVoluntaryConfigurationRequiresPositiveConfiguredAmount() {
        var category = new FeeCategoryResponse(3L, "QUY", "Quỹ cư dân", "TU_NGUYEN", null);
        when(repository.findById(3)).thenReturn(Optional.of(category));

        assertThatThrownBy(() -> service.createConfiguration(3,
                voluntaryRequest("SO_TIEN_CO_DINH", BigDecimal.ZERO)))
                .hasMessageContaining("đơn giá 0 hoặc đơn giá cố định lớn hơn 0");
    }

    @Test
    void mandatoryFixedConfigurationAcceptsPositivePriceAndAppliesToApartments() {
        var category = new FeeCategoryResponse(3L, "WIFI", "Phí Wi-Fi", "DINH_KY", null);
        var request = new FeeConfigurationRequest(new BigDecimal("300000"), "CO_DINH", null,
                "THANG", "LAM_TRON_DONG", start, null, List.of());
        var saved = new FeeConfigurationResponse(4L, 1, new BigDecimal("300000"), "CO_DINH", null,
                "THANG", "LAM_TRON_DONG", start, null, List.of());
        when(repository.findById(3)).thenReturn(Optional.of(category));
        when(repository.nextConfigurationVersion(3)).thenReturn(1);
        when(repository.createConfiguration(3, 1, request)).thenReturn(4L);
        when(repository.findConfigurations(3)).thenReturn(List.of(saved));

        assertThat(service.createConfiguration(3, request)).isEqualTo(saved);

        verify(repository).applyConfigurationToExistingApartments(3, 4, start, null);
    }

    @Test
    void mandatoryFixedConfigurationRejectsZeroPrice() {
        var category = new FeeCategoryResponse(3L, "WIFI", "Phí Wi-Fi", "DINH_KY", null);
        when(repository.findById(3)).thenReturn(Optional.of(category));

        assertThatThrownBy(() -> service.createConfiguration(3,
                new FeeConfigurationRequest(BigDecimal.ZERO, "CO_DINH", null, "THANG",
                        "LAM_TRON_DONG", start, null, List.of())))
                .hasMessageContaining("Phí cố định bắt buộc cần đơn giá lớn hơn 0");

        verify(repository, never()).createConfiguration(org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyInt(), org.mockito.ArgumentMatchers.any());
    }

    @Test
    void rejectsDecimalRoundingThatIsNoLongerSupported() {
        var category = new FeeCategoryResponse(3L, "QUY", "Quỹ cư dân", "TU_NGUYEN", null);
        when(repository.findById(3)).thenReturn(Optional.of(category));

        assertThatThrownBy(() -> service.createConfiguration(3,
                new FeeConfigurationRequest(BigDecimal.ZERO, "SO_TIEN_TU_NGUYEN", null,
                        "THANG", "LAM_TRON_2_SO", start, null, List.of())))
                .hasMessageContaining("Quy tắc làm tròn không được hỗ trợ");
    }

    @Test
    void acceptsNearestThousandRoundingForNewConfiguration() {
        var category = new FeeCategoryResponse(3L, "QUY", "Quỹ cư dân", "TU_NGUYEN", null);
        var request = new FeeConfigurationRequest(BigDecimal.ZERO, "SO_TIEN_TU_NGUYEN", null,
                "THANG", "LAM_TRON_NGHIN", start, null, List.of());
        var saved = new FeeConfigurationResponse(4L, 1, BigDecimal.ZERO, "SO_TIEN_TU_NGUYEN", null,
                "THANG", "LAM_TRON_NGHIN", start, null, List.of());
        when(repository.findById(3)).thenReturn(Optional.of(category));
        when(repository.nextConfigurationVersion(3)).thenReturn(1);
        when(repository.createConfiguration(3, 1, request)).thenReturn(4L);
        when(repository.findConfigurations(3)).thenReturn(List.of(saved));

        assertThat(service.createConfiguration(3, request)).isEqualTo(saved);
    }

    @Test
    void cancelsCategoryWithoutConfigurationOrDebt() {
        when(repository.findById(30)).thenReturn(Optional.of(
                new FeeCategoryResponse(30L, "TEST_EMPTY", "Khoản thu tạo nhầm", "DINH_KY", null)));
        when(repository.cancel(30, "Tạo nhầm loại khoản thu")).thenReturn(1);
        service.cancel(30, " Tạo nhầm loại khoản thu ");
        verify(repository).hasPayables(30);
        verify(repository).cancel(30, "Tạo nhầm loại khoản thu");
    }

    @Test
    void cancelsCategoryWithConfigurationWhenItHasNoDebt() {
        when(repository.findById(31)).thenReturn(Optional.of(
                new FeeCategoryResponse(31L, "TEST_CONFIG", "Phí thử", "DINH_KY", null)));
        when(repository.cancel(31, "Cấu hình sai")).thenReturn(1);
        service.cancel(31, "Cấu hình sai");
        verify(repository).hasPayables(31);
        verify(repository).cancel(31, "Cấu hình sai");
    }

    @Test
    void rejectsCancellationWhenCategoryHasAnyPayable() {
        when(repository.hasPayables(32)).thenReturn(true);
        assertThatThrownBy(() -> service.cancel(32, "Tạo nhầm"))
                .isInstanceOfSatisfying(ResponseStatusException.class, error -> {
                    assertThat(error.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(error.getReason())
                            .isEqualTo("Không thể hủy khoản thu vì đã phát sinh công nợ");
                });
        verify(repository, never()).cancel(org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void rejectsRepeatedCancellation() {
        when(repository.lockStatus(33)).thenReturn(Optional.of("DA_HUY"));
        assertThatThrownBy(() -> service.cancel(33, "Lặp lại"))
                .hasMessageContaining("Khoản thu đã được hủy");
        verify(repository, never()).hasPayables(33);
    }

    @Test
    void rejectsNewConfigurationForCancelledCategory() {
        when(repository.findById(34)).thenReturn(Optional.of(
                new FeeCategoryResponse(34L, "TEST_CANCELLED", "Đã hủy", "DINH_KY", null,
                        "DA_HUY", "Tạo nhầm", java.time.LocalDateTime.now())));
        when(repository.lockStatus(34)).thenReturn(Optional.of("DA_HUY"));
        assertThatThrownBy(() -> service.createConfiguration(34,
                new FeeConfigurationRequest(BigDecimal.ONE, "CO_DINH", null, "THANG",
                        "LAM_TRON_DONG", start, null, List.of())))
                .hasMessageContaining("Khoản thu đã bị hủy");
        verify(repository, never()).createConfiguration(org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyInt(), org.mockito.ArgumentMatchers.any());
    }

    @Test
    void rejectsVoluntaryRegistrationForCancelledCategory() {
        when(repository.lockStatus(35)).thenReturn(Optional.of("DA_HUY"));
        assertThatThrownBy(() -> service.registerVoluntary(35, 1, 2, 3, BigDecimal.TEN, 4))
                .hasMessageContaining("Khoản thu đã bị hủy");
        verify(repository, never()).registrationTarget(35, 1, 2);
    }

    private RegistrationTarget target(String method, BigDecimal fixedAmount) {
        return new RegistrationTarget("TU_NGUYEN", method, fixedAmount, start.minusDays(1),
                start.plusMonths(1), start, start.plusMonths(1), start.plusMonths(1).minusDays(1), false);
    }

    private FeeConfigurationRequest voluntaryRequest(String method, BigDecimal amount) {
        return new FeeConfigurationRequest(amount, method, null, "THANG", "LAM_TRON_DONG", start,
                null, List.of());
    }
}
