package com.cnpmn22.backend;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;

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

class FeeCategoryServiceTests {
    private final FeeCategoryRepository repository = mock(FeeCategoryRepository.class);
    private final FeeCategoryService service = new FeeCategoryService(repository);
    private final LocalDate start = LocalDate.now().plusDays(1);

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
    void staffCanRecordVoluntaryRegistrationForAnExistingApartmentAndAuditActor() {
        var target = target("SO_TIEN_TU_NGUYEN", BigDecimal.ZERO);
        when(repository.registrationTarget(3, 4, 5)).thenReturn(target);
        when(repository.apartmentExists(7)).thenReturn(true);
        when(repository.hasRegistration(4, 5, 7)).thenReturn(false);
        when(repository.register(3, 4, 5, 7, new BigDecimal("25000.00"), target)).thenReturn(83L);

        var result = service.registerVoluntary(3, 4, 5, 7, new BigDecimal("25000.00"), 99, true);

        assertThat(result).containsEntry("payableId", "83").containsEntry("amount", new BigDecimal("25000.00"));
        verify(repository).register(3, 4, 5, 7, new BigDecimal("25000.00"), target);
        verify(repository).logVoluntaryRegistration(99, 83, 3, 4, 5, 7, new BigDecimal("25000.00"), true);
        verify(repository, never()).residentCanAccess(99, 7);
    }

    @Test
    void staffCannotRecordVoluntaryRegistrationForMissingApartment() {
        var target = target("SO_TIEN_TU_NGUYEN", BigDecimal.ZERO);
        when(repository.registrationTarget(3, 4, 5)).thenReturn(target);
        when(repository.apartmentExists(7)).thenReturn(false);

        assertThatThrownBy(() -> service.registerVoluntary(3, 4, 5, 7,
                new BigDecimal("25000.00"), 99, true))
                .hasMessageContaining("Không tìm thấy căn hộ");
        verify(repository, never()).register(org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyLong(), org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyLong(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any());
    }

    @Test
    void residentStillNeedsActiveApartmentAccessForRegistration() {
        var target = target("SO_TIEN_TU_NGUYEN", BigDecimal.ZERO);
        when(repository.registrationTarget(3, 4, 5)).thenReturn(target);
        when(repository.residentCanAccess(90, 7)).thenReturn(false);

        assertThatThrownBy(() -> service.registerVoluntary(3, 4, 5, 7,
                new BigDecimal("25000.00"), 90, false))
                .hasMessageContaining("Bạn không có quyền với căn hộ này");
        verify(repository, never()).register(org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyLong(), org.mockito.ArgumentMatchers.anyLong(),
                org.mockito.ArgumentMatchers.anyLong(), org.mockito.ArgumentMatchers.any(),
                org.mockito.ArgumentMatchers.any());
    }

    @Test
    void residentCategoryListingIsRestrictedToActiveVoluntaryCategories() {
        var voluntary = new FeeCategoryResponse(3L, "QUY", "Quỹ cư dân", "TU_NGUYEN", null);
        when(repository.findActiveVoluntaryCategories(LocalDate.now())).thenReturn(List.of(voluntary));

        assertThat(service.listActiveVoluntaryCategories()).containsExactly(voluntary);
        verify(repository).findActiveVoluntaryCategories(LocalDate.now());
    }

    @Test
    void residentConfigurationListingOnlyReturnsCurrentVoluntaryMethods() {
        LocalDate today = LocalDate.now();
        var category = new FeeCategoryResponse(3L, "QUY", "Quỹ cư dân", "TU_NGUYEN", null);
        var active = new FeeConfigurationResponse(4L, 2, new BigDecimal("15000"), "SO_TIEN_CO_DINH", null,
                "THANG", "LAM_TRON_DONG", today.minusDays(1), null, List.of());
        var future = new FeeConfigurationResponse(5L, 3, BigDecimal.ZERO, "SO_TIEN_TU_NGUYEN", null,
                "THANG", "LAM_TRON_DONG", today.plusDays(1), null, List.of());
        var expired = new FeeConfigurationResponse(6L, 1, BigDecimal.ZERO, "SO_TIEN_TU_NGUYEN", null,
                "THANG", "LAM_TRON_DONG", today.minusDays(5), today.minusDays(1), List.of());
        var nonVoluntaryMethod = new FeeConfigurationResponse(7L, 1, BigDecimal.ONE, "DIEN_TICH", null,
                "THANG", "LAM_TRON_DONG", today.minusDays(1), null, List.of());
        when(repository.findById(3)).thenReturn(Optional.of(category));
        when(repository.findConfigurations(3)).thenReturn(List.of(active, future, expired, nonVoluntaryMethod));

        assertThat(service.listActiveVoluntaryConfigurations(3)).containsExactly(active);
    }

    @Test
    void residentCannotReadConfigurationForMandatoryCategoryThroughVoluntaryView() {
        when(repository.findById(3)).thenReturn(Optional.of(
                new FeeCategoryResponse(3L, "WIFI", "Wi-Fi", "DINH_KY", null)));

        assertThatThrownBy(() -> service.listActiveVoluntaryConfigurations(3))
                .hasMessageContaining("Không tìm thấy khoản thu tự nguyện");
        verify(repository, never()).findConfigurations(3);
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
<<<<<<< HEAD
=======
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
>>>>>>> origin/develop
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

    private RegistrationTarget target(String method, BigDecimal fixedAmount) {
        return new RegistrationTarget("TU_NGUYEN", method, fixedAmount, start.minusDays(1),
                start.plusMonths(1), start, start.plusMonths(1), start.plusMonths(1).minusDays(1), false);
    }

    private FeeConfigurationRequest voluntaryRequest(String method, BigDecimal amount) {
        return new FeeConfigurationRequest(amount, method, null, "THANG", "LAM_TRON_DONG", start,
                null, List.of());
    }
}
