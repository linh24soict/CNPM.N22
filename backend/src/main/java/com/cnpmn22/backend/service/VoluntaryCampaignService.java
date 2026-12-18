package com.cnpmn22.backend.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import com.cnpmn22.backend.dto.VoluntaryCampaignRequest;
import com.cnpmn22.backend.dto.VoluntaryCampaignResponse;
import com.cnpmn22.backend.dto.VoluntaryContributionRequest;
import com.cnpmn22.backend.dto.VoluntaryContributionResponse;
import com.cnpmn22.backend.repository.VoluntaryCampaignRepository;
import com.cnpmn22.backend.repository.VoluntaryCampaignRepository.Campaign;

@Service
public class VoluntaryCampaignService {
    private final VoluntaryCampaignRepository repository;
    private final ObjectMapper objectMapper;

    public VoluntaryCampaignService(VoluntaryCampaignRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public VoluntaryCampaignResponse create(VoluntaryCampaignRequest request, long accountId) {
        if (accountId <= 0 || !request.endDate().isAfter(request.startDate())
                || request.dueDate().isBefore(request.startDate())
                || request.dueDate().isAfter(request.endDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thời gian đợt vận động không hợp lệ");
        }
        String code = request.code().trim().toUpperCase();
        if (repository.codeExists(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã đợt vận động đã tồn tại");
        }
        long id = repository.create(request, accountId);
        return repository.getCampaign(id);
    }

    @Transactional(readOnly = true)
    public List<VoluntaryCampaignResponse> list() {
        return repository.listCampaigns();
    }

    @Transactional(readOnly = true)
    public VoluntaryCampaignResponse get(long campaignId) {
        if (campaignId <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã đợt không hợp lệ");
        var campaign = repository.getCampaign(campaignId);
        if (campaign == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đợt vận động");
        return campaign;
    }

    @Transactional
    public VoluntaryContributionResponse register(long campaignId, VoluntaryContributionRequest request,
            long accountId, boolean resident) {
        if (campaignId <= 0 || accountId <= 0 || request.apartmentId() <= 0
                || request.amount().signum() <= 0 || request.amount().scale() > 2
                || request.amount().precision() > 14) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thông tin đóng góp không hợp lệ");
        }
        Campaign campaign = repository.findCampaignForUpdate(campaignId);
        if (campaign == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đợt vận động");
        LocalDate today = LocalDate.now();
        if (!"DANG_MO".equals(campaign.status()) || today.isBefore(campaign.startDate())
                || today.isAfter(campaign.dueDate()) || today.isAfter(campaign.endExclusive().minusDays(1))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Đợt vận động không nhận đăng ký vào thời điểm này");
        }
        if (!repository.hasApartment(request.apartmentId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy căn hộ");
        }
        if (resident && !repository.residentCanAccess(accountId, request.apartmentId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền với căn hộ này");
        }
        if (repository.hasContribution(campaignId, request.apartmentId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Căn hộ đã đăng ký đóng góp trong đợt vận động này");
        }
        long applicationId = repository.insertApplication(campaign.configurationId(), request.apartmentId(),
                campaign.startDate(), campaign.endExclusive());
        long payableId = repository.insertPayable(applicationId, campaign.periodId(), request.amount(),
                snapshot(campaign, request));
        long contributionId = repository.insertContribution(campaignId, request.apartmentId(), accountId,
                applicationId, payableId, request.amount(), resident ? "CU_DAN" : "NHAN_VIEN");
        return repository.listContributions(campaignId).stream()
                .filter(row -> row.contributionId() == contributionId).findFirst().orElseThrow();
    }

    @Transactional(readOnly = true)
    public List<VoluntaryContributionResponse> listContributions(long campaignId) {
        get(campaignId);
        return repository.listContributions(campaignId);
    }

    @Transactional
    public VoluntaryCampaignResponse close(long campaignId) {
        get(campaignId);
        if (!repository.close(campaignId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Đợt vận động đã đóng");
        }
        if (repository.closePeriod(campaignId) != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Không thể chốt kỳ của đợt vận động");
        }
        return get(campaignId);
    }

    private String snapshot(Campaign campaign, VoluntaryContributionRequest request) {
        try {
            return objectMapper.writeValueAsString(java.util.Map.of(
                    "nguon", "TU_NGUYEN",
                    "id_dot", campaign.id(),
                    "id_cau_hinh", campaign.configurationId(),
                    "id_can_ho", request.apartmentId(),
                    "so_tien", request.amount()));
        } catch (JacksonException exception) {
            throw new IllegalStateException("Không thể tạo căn cứ khoản đóng góp", exception);
        }
    }
}
