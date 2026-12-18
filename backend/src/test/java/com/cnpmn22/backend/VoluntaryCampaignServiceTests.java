package com.cnpmn22.backend;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import tools.jackson.databind.ObjectMapper;

import com.cnpmn22.backend.dto.VoluntaryContributionRequest;
import com.cnpmn22.backend.dto.VoluntaryContributionResponse;
import com.cnpmn22.backend.repository.VoluntaryCampaignRepository;
import com.cnpmn22.backend.repository.VoluntaryCampaignRepository.Campaign;
import com.cnpmn22.backend.service.VoluntaryCampaignService;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class VoluntaryCampaignServiceTests {
    private final VoluntaryCampaignRepository repository = mock(VoluntaryCampaignRepository.class);
    private final ObjectMapper objectMapper = mock(ObjectMapper.class);
    private final VoluntaryCampaignService service = new VoluntaryCampaignService(repository, objectMapper);

    @Test
    void residentRegistrationCreatesPayableForChosenAmount() throws Exception {
        LocalDate today = LocalDate.now();
        Campaign campaign = new Campaign(2, 3, 4, 5, "DANG_MO", today.minusDays(1),
                today.plusDays(10), today.plusDays(8));
        var contribution = new VoluntaryContributionResponse(9L, 2L, 7L, "A101", 11L,
                new BigDecimal("25000.00"), "CU_DAN", LocalDateTime.now());
        when(repository.findCampaignForUpdate(2)).thenReturn(campaign);
        when(repository.hasApartment(7)).thenReturn(true);
        when(repository.residentCanAccess(90, 7)).thenReturn(true);
        when(repository.insertApplication(3, 7, campaign.startDate(), campaign.endExclusive())).thenReturn(10L);
        when(objectMapper.writeValueAsString(org.mockito.ArgumentMatchers.any())).thenReturn("{\"nguon\":\"TU_NGUYEN\"}");
        when(repository.insertPayable(10, 4, new BigDecimal("25000.00"), "{\"nguon\":\"TU_NGUYEN\"}"))
                .thenReturn(11L);
        when(repository.insertContribution(2, 7, 90, 10, 11, new BigDecimal("25000.00"), "CU_DAN"))
                .thenReturn(9L);
        when(repository.listContributions(2)).thenReturn(List.of(contribution));

        var result = service.register(2, new VoluntaryContributionRequest(7L, new BigDecimal("25000.00")),
                90, true);

        assertThat(result.amount()).isEqualByComparingTo("25000.00");
        assertThat(result.payableId()).isEqualTo(11L);
        verify(repository).insertPayable(10, 4, new BigDecimal("25000.00"), "{\"nguon\":\"TU_NGUYEN\"}");
    }
}
