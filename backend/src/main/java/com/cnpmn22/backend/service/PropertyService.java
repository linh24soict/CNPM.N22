package com.cnpmn22.backend.service;

import com.cnpmn22.backend.repository.PropertyRepository;
import com.cnpmn22.backend.repository.PropertyRepository.Apartment;
import com.cnpmn22.backend.repository.PropertyRepository.Building;
import com.cnpmn22.backend.repository.PropertyRepository.Resident;
import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PropertyService {
    public enum BuildingStatus { CHUA_HOAT_DONG, DANG_HOAT_DONG, TAM_NGUNG, NGUNG_HOAT_DONG }

    public enum ApartmentStatus { VACANT, OCCUPIED, MAINTENANCE }

    public record BuildingCreate(@JsonAlias("code") @NotBlank @Size(max = 20) String buildingCode,
            @NotBlank @Size(max = 100) String name, @Size(max = 255) String address,
            @Positive Integer totalFloors, @JsonAlias("note") @Size(max = 500) String description,
            BuildingStatus status) {}
    public record BuildingUpdate(@JsonAlias("code") @Size(max = 20) String buildingCode,
            @NotBlank @Size(max = 100) String name, @Size(max = 255) String address,
            @Positive Integer totalFloors, @JsonAlias("note") @Size(max = 500) String description,
            BuildingStatus status) {}
    public record ApartmentCreate(@NotNull @Positive Long buildingId,
            @JsonAlias("code") @NotBlank @Size(max = 30) String apartmentCode,
            @NotNull @Positive Integer floor, @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal area,
            @Size(max = 30) String apartmentType, ApartmentStatus status, @Size(max = 500) String note) {}
    public record ApartmentUpdate(@Positive Long buildingId, @JsonAlias("code") @Size(max = 30) String apartmentCode,
            @NotNull @Positive Integer floor, @NotNull @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal area,
            @Size(max = 30) String apartmentType, @NotNull ApartmentStatus status, @Size(max = 500) String note) {}
    public record Pagination(int page, int size, long totalItems, long totalPages) {}
    public record Page<T>(List<T> items, Pagination pagination) {}
    public record ApartmentDetails(@JsonUnwrapped Apartment apartment, List<Resident> residents) {}
    public record Deleted(String deletedId) {}

    private final PropertyRepository properties;

    public PropertyService(PropertyRepository properties) {
        this.properties = properties;
    }

    @Transactional(readOnly = true)
    public Page<Building> buildings(String keyword, int page, int size) {
        String search = keyword.strip();
        return page(properties.buildings(search, size, (page - 1) * size), page, size, properties.buildingCount(search));
    }

    public Building building(long id) {
        return properties.building(id).orElseThrow(() -> notFound("Building"));
    }

    @Transactional
    public Building createBuilding(BuildingCreate input) {
        try {
            long id = properties.createBuilding(input.buildingCode().strip(), input.name().strip(), input.address(),
                    input.totalFloors(), input.description(),
                    input.status() == null ? BuildingStatus.CHUA_HOAT_DONG.name() : input.status().name());
            return building(id);
        } catch (DuplicateKeyException error) {
            throw conflict("Building code already exists");
        }
    }

    @Transactional
    public Building updateBuilding(long id, BuildingUpdate input) {
        Building current = lockBuilding(id);
        Integer totalFloors = input.totalFloors() == null ? current.totalFloors() : input.totalFloors();
        if (totalFloors != null && totalFloors < properties.highestFloor(id)) {
            throw conflict("Floor limit is below an existing apartment");
        }
        BuildingStatus status = input.status();
        if (status != null && !status.name().equals(current.status())
                && (status == BuildingStatus.CHUA_HOAT_DONG || status == BuildingStatus.NGUNG_HOAT_DONG)
                && current.occupiedApartments() > 0) {
            throw conflict("Building still has occupied apartments");
        }
        String code = optionalCode(input.buildingCode(), current.buildingCode());
        try {
            properties.updateBuilding(id, code, input.name().strip(), input.address(), totalFloors,
                    input.description(), status == null ? current.status() : status.name());
            return building(id);
        } catch (DuplicateKeyException error) {
            throw conflict("Building code already exists");
        }
    }

    @Transactional
    public Deleted deleteBuilding(long id) {
        try {
            if (properties.deleteBuilding(id) == 0) {
                throw notFound("Building");
            }
            return new Deleted(Long.toString(id));
        } catch (DataIntegrityViolationException error) {
            throw conflict("Building has linked apartments");
        }
    }

    @Transactional(readOnly = true)
    public Page<Apartment> apartments(String keyword, Long buildingId, Integer floor, ApartmentStatus status,
            int page, int size, Long scopedAccountId) {
        Map<String, Object> filters = new HashMap<>();
        filters.put("keyword", keyword.strip());
        if (buildingId != null) filters.put("buildingId", buildingId);
        if (floor != null) filters.put("floor", floor);
        if (status != null) filters.put("status", status.name());
        if (scopedAccountId != null) filters.put("accountId", scopedAccountId);
        return page(properties.apartments(filters, size, (page - 1) * size), page, size, properties.apartmentCount(filters));
    }

    @Transactional(readOnly = true)
    public ApartmentDetails apartmentDetails(long id, long accountId, boolean staff) {
        Apartment visible = staff ? apartment(id) : properties.grantedApartment(id, accountId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Apartment access denied"));
        return new ApartmentDetails(visible, properties.residents(id));
    }

    @Transactional
    public Apartment createApartment(ApartmentCreate input) {
        Building destination = lockBuilding(input.buildingId());
        var status = input.status() == null ? ApartmentStatus.VACANT : input.status();
        checkPlacement(destination, status);
        checkFloor(destination, input.floor());
        try {
            long id = properties.createApartment(input.buildingId(), input.apartmentCode().strip().toUpperCase(Locale.ROOT),
                    input.floor(), input.area(), input.apartmentType(), status.name(), input.note());
            return apartment(id);
        } catch (DuplicateKeyException error) {
            throw conflict("Apartment code already exists in this building");
        }
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Apartment updateApartment(long id, ApartmentUpdate input) {
        Apartment current = lockApartment(id);
        long currentBuilding = Long.parseLong(current.buildingId());
        long destination = input.buildingId() == null ? currentBuilding : input.buildingId();
        Building building = lockBuilding(destination);
        checkPlacement(building, input.status());
        checkFloor(building, input.floor());
        if (input.status() == ApartmentStatus.VACANT && properties.hasResidents(id)) {
            throw conflict("Apartment still has active residents");
        }
        String code = optionalCode(input.apartmentCode(), current.apartmentCode());
        if (input.apartmentCode() != null) {
            code = code.toUpperCase(Locale.ROOT);
        }
        try {
            properties.updateApartment(id, destination, code, input.floor(), input.area(), input.apartmentType(),
                    input.status().name(), input.note());
            return apartment(id);
        } catch (DuplicateKeyException error) {
            throw conflict("Apartment code already exists in this building");
        }
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Deleted deleteApartment(long id) {
        Apartment current = lockApartment(id);
        rejectStoppedBuilding(lockBuilding(Long.parseLong(current.buildingId())));
        if (!ApartmentStatus.VACANT.name().equals(current.status()) || properties.hasResidents(id)) {
            throw conflict("Only vacant apartments without active residents can be removed");
        }
        try {
            properties.deleteApartment(id);
            return new Deleted(Long.toString(id));
        } catch (DataIntegrityViolationException error) {
            throw conflict("Apartment has linked records");
        }
    }

    private Building lockBuilding(long id) {
        if (!properties.lockBuilding(id)) throw notFound("Building");
        return building(id);
    }

    private Apartment lockApartment(long id) {
        if (!properties.lockApartment(id)) throw notFound("Apartment");
        return apartment(id);
    }

    private Apartment apartment(long id) {
        return properties.apartment(id).orElseThrow(() -> notFound("Apartment"));
    }

    private static void checkPlacement(Building building, ApartmentStatus apartmentStatus) {
        rejectStoppedBuilding(building);
        if (apartmentStatus == ApartmentStatus.OCCUPIED
                && !BuildingStatus.DANG_HOAT_DONG.name().equals(building.status())) {
            throw conflict("Only an operating building can accept an occupied apartment");
        }
    }

    private static void rejectStoppedBuilding(Building building) {
        if (BuildingStatus.NGUNG_HOAT_DONG.name().equals(building.status())) {
            throw conflict("Apartments in a stopped building are read-only");
        }
    }

    private static void checkFloor(Building building, int floor) {
        if (building.totalFloors() != null && floor > building.totalFloors()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Floor exceeds the building limit");
        }
    }

    private static String optionalCode(String code, String current) {
        if (code == null) return current;
        if (code.isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Code must not be blank");
        return code.strip();
    }

    private static <T> Page<T> page(List<T> items, int page, int size, long total) {
        return new Page<>(items, new Pagination(page, size, total, (total + size - 1) / size));
    }

    private static ResponseStatusException notFound(String resource) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, resource + " was not found");
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }
}
