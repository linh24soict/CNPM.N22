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
    void fixedVoluntaryConfigurationAllowsZeroConfiguredAmount() {
        var category = new FeeCategoryResponse(3L, "QUY", "Quỹ cư dân", "TU_NGUYEN", null);
        var request = voluntaryRequest("SO_TIEN_CO_DINH", BigDecimal.ZERO);
        var saved = new FeeConfigurationResponse(4L, 1, BigDecimal.ZERO, "SO_TIEN_CO_DINH", null,
                "THANG", "LAM_TRON_DONG", start, null, List.of());
        when(repository.findById(3)).thenReturn(Optional.of(category));
        when(repository.nextConfigurationVersion(3)).thenReturn(1);
        when(repository.createConfiguration(3, 1, request)).thenReturn(4L);
        when(repository.findConfigurations(3)).thenReturn(List.of(saved));

        assertThat(service.createConfiguration(3, request)).isEqualTo(saved);
        verify(repository, never()).applyConfigurationToExistingApartments(3, 4, start, null);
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
    void mandatoryFixedConfigurationAllowsZeroPriceAndAppliesToApartments() {
        var category = new FeeCategoryResponse(3L, "WIFI", "Phí Wi-Fi", "DINH_KY", null);
        var request = new FeeConfigurationRequest(BigDecimal.ZERO, "CO_DINH", null, "THANG",
                "LAM_TRON_DONG", start, null, List.of());
        var saved = new FeeConfigurationResponse(4L, 1, BigDecimal.ZERO, "CO_DINH", null,
                "THANG", "LAM_TRON_DONG", start, null, List.of());
        when(repository.findById(3)).thenReturn(Optional.of(category));
        when(repository.nextConfigurationVersion(3)).thenReturn(1);
        when(repository.createConfiguration(3, 1, request)).thenReturn(4L);
        when(repository.findConfigurations(3)).thenReturn(List.of(saved));

        assertThat(service.createConfiguration(3, request)).isEqualTo(saved);

        verify(repository).applyConfigurationToExistingApartments(3, 4, start, null);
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

    private RegistrationTarget target(String method, BigDecimal fixedAmount) {
        return new RegistrationTarget("TU_NGUYEN", method, fixedAmount, start.minusDays(1),
                start.plusMonths(1), start, start.plusMonths(1), start.plusMonths(1).minusDays(1), false);
    }

    private FeeConfigurationRequest voluntaryRequest(String method, BigDecimal amount) {
        return new FeeConfigurationRequest(amount, method, null, "THANG", "LAM_TRON_DONG", start,
                null, List.of());
    }
}
