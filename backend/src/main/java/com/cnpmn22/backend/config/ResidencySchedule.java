package com.cnpmn22.backend.config;

import com.cnpmn22.backend.repository.ResidencyRepository;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration(proxyBeanMethods = false)
@EnableScheduling
@Profile("!test")
public class ResidencySchedule {
    private final ResidencyRepository records;

    public ResidencySchedule(ResidencyRepository records) {
        this.records = records;
    }

    @Scheduled(fixedDelayString = "${app.residency.occupancy-refresh-ms:60000}")
    public void applyEffectiveOccupancy() {
        records.applyEffectiveOccupancy();
    }
}
