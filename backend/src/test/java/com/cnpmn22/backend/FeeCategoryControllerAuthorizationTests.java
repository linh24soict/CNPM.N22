package com.cnpmn22.backend;

import java.lang.reflect.Method;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PatchMapping;
import com.cnpmn22.backend.controller.FeeCategoryController;
import com.cnpmn22.backend.dto.FeeCategoryCancellationRequest;
import static org.assertj.core.api.Assertions.assertThat;

class FeeCategoryControllerAuthorizationTests {
    @Test
    void cancellationEndpointIsLimitedToAdministratorsManagersAndAccountants() throws Exception {
        Method cancel = FeeCategoryController.class.getMethod("cancel", long.class,
                FeeCategoryCancellationRequest.class);
        assertThat(cancel.getAnnotation(PatchMapping.class).value()).containsExactly("/{id}/cancel");
        assertThat(cancel.getAnnotation(PreAuthorize.class).value())
                .isEqualTo("hasAnyRole('ADMIN', 'MANAGER', 'ACCOUNTANT')");
    }
}
