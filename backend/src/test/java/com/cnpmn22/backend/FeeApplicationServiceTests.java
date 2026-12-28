package com.cnpmn22.backend;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import com.cnpmn22.backend.repository.FeeApplicationRepository;
import com.cnpmn22.backend.repository.FeeApplicationRepository.Configuration;
import com.cnpmn22.backend.service.FeeApplicationService;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class FeeApplicationServiceTests {
    private final FeeApplicationRepository repository = mock(FeeApplicationRepository.class);
    private final FeeApplicationService service = new FeeApplicationService(repository);

    @Test
    void cancelledFeeConfigurationCannotBeAppliedToApartments() {
        when(repository.findConfiguration(12))
                .thenReturn(new Configuration(12, LocalDate.of(2026, 1, 1), "DA_HUY", null));
        assertThatThrownBy(() -> service.apply(12, null)).hasMessageContaining("Khoản thu đã bị hủy");
        verify(repository, never()).insert(12, 1, LocalDate.of(2026, 1, 1), null);
    }
}
