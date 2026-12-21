package com.cnpmn22.backend.service;

import com.cnpmn22.backend.repository.ResidencyRepository;
import com.cnpmn22.backend.repository.ResidencyRepository.Apartment;
import com.cnpmn22.backend.repository.ResidencyRepository.Event;
import com.cnpmn22.backend.repository.ResidencyRepository.Household;
import com.cnpmn22.backend.repository.ResidencyRepository.Membership;
import com.cnpmn22.backend.repository.ResidencyRepository.Profile;
import com.cnpmn22.backend.repository.ResidencyRepository.Ownership;
import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ResidencyService {
    public enum ProfileStatus { ACTIVE, INACTIVE }
    public enum ResidencyStatus { THUONG_TRU, TAM_TRU, TAM_VANG }
    public enum ChangeType {
        @JsonAlias("CHUYEN_DEN") MOVE_IN,
        @JsonAlias("CHUYEN_DI") MOVE_OUT,
        @JsonAlias("TEMP_ABSENCE") TEMPORARY_ABSENCE,
        @JsonAlias("TEMP_RESIDENCE") TEMPORARY_RESIDENCE,
        UPDATE_MEMBER, CHANGE_HEAD,
        @JsonAlias("CAP_NHAT_TRANG_THAI") UPDATE_STATUS
    }

    public record CreateResident(@NotNull @Positive Long apartmentId, @Positive Long householdId,
            @Size(max = 30) String householdCode, @NotBlank @Size(max = 120) String fullName,
            @JsonAlias("cccd") @NotBlank @Size(max = 25) String nationalId, LocalDate dateOfBirth,
            @Size(max = 12) String gender, @Size(max = 20) String phone, @Email @Size(max = 150) String email,
            @JsonAlias("relationshipToHead") @NotBlank @Size(max = 40) String relationship,
            @JsonAlias("registrationDate") @NotNull LocalDate moveInDate,
            ResidencyStatus residencyStatus, LocalDate validTo) {}
    public record UpdateResident(@Size(max = 120) String fullName,
            @JsonAlias("cccd") @Size(max = 25) String nationalId, LocalDate dateOfBirth,
            @Size(max = 12) String gender, @Size(max = 20) String phone, @Email @Size(max = 150) String email,
            @JsonAlias("relationshipToHead") @Size(max = 40) String relationship) {}
    public record ChangeRequest(@NotNull @Positive Long residentId, @NotNull @Positive Long apartmentId,
            @Positive Long householdId, @NotNull ChangeType changeType, @NotNull LocalDate effectiveDate,
            LocalDate endDate, ResidencyStatus residencyStatus, @Size(max = 500) String reason,
            @JsonAlias("relationshipToHead") @Size(max = 40) String relationship,
            @Size(max = 40) String previousHeadRelationship, @Positive Long replacementHeadId) {}
    public record HouseholdMoveOut(@NotNull LocalDate effectiveDate, @Size(max = 500) String reason) {}
    public record ChangeResult(String changeId, String residentId, ChangeType changeType, LocalDate effectiveDate,
            LocalDateTime recordedAt) {}
    public record HouseholdDetails(Household household, List<Profile> members) {}
    public record OwnerPerson(@NotBlank @Size(max = 120) String fullName,
            @NotBlank @Size(max = 25) String nationalId, LocalDate dateOfBirth, @Size(max = 12) String gender,
            @Size(max = 20) String phone, @Email @Size(max = 150) String email) {}
    public record CreateOwnership(@Positive Long personId, @Valid OwnerPerson person,
            @NotNull LocalDate startDate, LocalDate endDate, @Positive Long replacesOwnershipId) {}
    public record EndOwnership(@NotNull LocalDate endDate) {}
    public record Deleted(String deletedId) {}

    private final ResidencyRepository records;

    public ResidencyService(ResidencyRepository records) {
        this.records = records;
    }

    @Transactional(readOnly = true)
    public PropertyService.Page<Profile> profiles(String keyword, Long building, Long apartment, ProfileStatus status,
            int page, int size) {
        Map<String,Object> filters = new HashMap<>();
        filters.put("keyword",keyword.strip());
        if (building != null) filters.put("buildingId",building);
        if (apartment != null) filters.put("apartmentId",apartment);
        if (status != null) filters.put("status",status.name());
        setPage(filters,page,size);
        long total = records.profileCount(filters);
        return new PropertyService.Page<>(records.profiles(filters),
                new PropertyService.Pagination(page,size,total,(total+size-1)/size));
    }

    public Profile profile(long id,Long accountId) {
        if(accountId != null && !records.ownsProfile(accountId,id)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Resident profile access denied");
        }
        return profile(id);
    }

    public List<Household> households(Long apartment,int page,int size) {
        return records.households(apartment,size,(page-1)*size);
    }

    @Transactional(readOnly = true)
    public HouseholdDetails householdDetails(long id) {
        return new HouseholdDetails(household(id),records.householdMembers(id));
    }

    @Transactional(readOnly = true)
    public List<Ownership> owners(long apartment, LocalDate asOf) {
        if (!records.apartmentExists(apartment)) throw notFound("Apartment");
        return records.owners(apartment, asOf);
    }

    public Ownership ownership(long apartment, long id) {
        return records.ownership(apartment, id).orElseThrow(() -> notFound("Ownership"));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Ownership createOwnership(long apartment, CreateOwnership input) {
        validateDates(input.startDate(), input.endDate());
        if ((input.personId() == null) == (input.person() == null)) {
            throw bad("Provide either personId or person");
        }
        lockApartment(apartment);
        try {
            long personId = input.personId() == null ? createOwnerPerson(input.person()) : input.personId();
            lockPerson(personId);
            if (input.replacesOwnershipId() != null) {
                Ownership previous = ownership(apartment, input.replacesOwnershipId());
                if (Long.parseLong(previous.personId()) == personId) {
                    throw bad("The replacement owner must be a different person");
                }
                endOwnership(previous, input.startDate());
            }
            if (records.overlapsOwnership(apartment, personId, input.startDate(), input.endDate())) {
                throw conflict("This person already has overlapping ownership of the apartment");
            }
            long created = records.createOwnership(apartment, personId, input.startDate(), input.endDate());
            return ownership(apartment, created);
        } catch (DuplicateKeyException ex) {
            throw conflict("National ID, email or ownership period already exists");
        }
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Ownership endOwnership(long apartment, long id, EndOwnership input) {
        lockApartment(apartment);
        endOwnership(ownership(apartment, id), input.endDate());
        return ownership(apartment, id);
    }

    private long createOwnerPerson(OwnerPerson person) {
        if (person.dateOfBirth() != null && person.dateOfBirth().isAfter(records.today())) {
            throw bad("Date of birth is in the future");
        }
        return records.createPerson(person.fullName().strip(), person.nationalId().strip(),
                person.dateOfBirth(), person.gender(), person.phone(), person.email());
    }

    private void endOwnership(Ownership ownership, LocalDate end) {
        validateDates(ownership.startDate(), end);
        if (ownership.endDate() != null && end.isAfter(ownership.endDate())) {
            throw conflict("The ownership period has already ended or has an earlier end date");
        }
        if (!end.equals(ownership.endDate())) records.endOwnership(Long.parseLong(ownership.ownershipId()), end);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Profile create(CreateResident input,long actor) {
        LocalDate today = records.today();
        validateDates(input.moveInDate(),input.validTo());
        if(input.dateOfBirth()!=null && input.dateOfBirth().isAfter(today)) throw bad("Date of birth is in the future");
        Apartment apartment = lockApartment(input.apartmentId());
        validateMoveIn(apartment);
        try {
            long person = records.createPerson(input.fullName().strip(),input.nationalId().strip(),
                    input.dateOfBirth(),input.gender(),input.phone(),input.email());
            long household = targetHousehold(input.apartmentId(),input.householdId(),input.householdCode(),input.moveInDate());
            long membership = addMembership(household,person,input.relationship(),input.moveInDate(),input.validTo());
            records.recordEvent(membership,actor,ChangeType.MOVE_IN.name(),input.moveInDate(),null,
                    (input.residencyStatus()==null ? ResidencyStatus.THUONG_TRU : input.residencyStatus()).name(),
                    input.validTo());
            synchronizeOccupancy(apartment,today);
            return profile(person);
        } catch (DuplicateKeyException ex) {
            throw conflict("National ID, email or household code already exists");
        } catch (DataIntegrityViolationException ex) {
            throw conflict("Resident or household data conflicts with the database");
        }
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Profile update(long id, UpdateResident input, long actor) {
        LocalDate today = records.today();
        Profile before = profile(id);
        if (input.relationship() != null) {
            if (!"ACTIVE".equals(before.status())) throw conflict("Resident has no active membership to update");
            lockApartment(Long.parseLong(before.apartmentId()));
        }
        lockPerson(id);
        Profile current=profile(id);
        if (input.dateOfBirth() != null && input.dateOfBirth().isAfter(today)) {
            throw bad("Date of birth is in the future");
        }
        try {
            records.updatePerson(id,text(input.fullName(),current.fullName()),text(input.nationalId(),current.nationalId()),
                    input.dateOfBirth()==null ? current.dateOfBirth() : input.dateOfBirth(),
                    value(input.gender(),current.gender()),value(input.phone(),current.phone()),value(input.email(),current.email()));
            if (input.relationship() != null) {
                if (!"ACTIVE".equals(current.status()) || !before.apartmentId().equals(current.apartmentId())) {
                    throw conflict("Resident membership changed. Reload the profile and retry");
                }
                Membership member = records.activeMembership(id, Long.parseLong(current.apartmentId()), today)
                        .orElseThrow(() -> conflict("Resident has no active membership to update"));
                String relationship = text(input.relationship(), member.relationship());
                if (!relationship.equals(member.relationship())) {
                    reviseMember(member, today, relationship, member.head(), actor, ChangeType.UPDATE_MEMBER, null);
                }
            }
            return profile(id);
        } catch(DuplicateKeyException ex) {
            throw conflict("National ID or email already exists");
        }
    }

    @Transactional
    public Deleted delete(long id) {
        lockPerson(id);
        LocalDate today = records.today();
        if (records.hasAccountOrPendingProof(id) || records.hasOverlappingMembership(id, today)
                || records.hasCurrentOrFutureOwnership(id, today)) {
            throw conflict("Person has an account, pending proof, current or scheduled residence or ownership");
        }
        records.softDelete(id);
        return new Deleted(Long.toString(id));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ChangeResult change(ChangeRequest input,long actor) {
        LocalDate today=records.today();
        validateDates(input.effectiveDate(),input.endDate());
        Apartment apartment=lockApartment(input.apartmentId());
        lockPerson(input.residentId());
        long member;
        String status=null;
        try {
            if(input.changeType()==ChangeType.MOVE_IN) {
                validateMoveIn(apartment);
                if(records.hasOverlappingMembership(input.residentId(),input.effectiveDate())) {
                    throw conflict("Resident already has an overlapping membership");
                }
                long household=targetHousehold(input.apartmentId(),input.householdId(),null,input.effectiveDate());
                member=addMembership(household,input.residentId(),"MEMBER",input.effectiveDate(),input.endDate());
                status=(input.residencyStatus()==null ? ResidencyStatus.THUONG_TRU : input.residencyStatus()).name();
            } else {
                Membership current=records.activeMembership(input.residentId(),input.apartmentId(),input.effectiveDate())
                        .orElseThrow(()->conflict("Resident has no effective membership in this apartment on that date"));
                if(input.householdId()!=null && current.householdId()!=input.householdId()) {
                    throw bad("Resident does not belong to this household");
                }
                member=current.id();
                if (input.changeType() == ChangeType.UPDATE_MEMBER || input.changeType() == ChangeType.CHANGE_HEAD) {
                    long event = amendMembership(input, current, actor);
                    return changeResult(event, input);
                }
                if(input.changeType()==ChangeType.MOVE_OUT) {
                    if(input.endDate()!=null) throw bad("Move-out takes a single effective date");
                    if (records.hasLaterMembershipInHousehold(current, input.effectiveDate())) {
                        throw conflict("Resident has a later membership change in this household");
                    }
                    moveOutMember(current, input, actor);
                } else {
                    status=switch(input.changeType()) {
                        case TEMPORARY_ABSENCE -> ResidencyStatus.TAM_VANG.name();
                        case TEMPORARY_RESIDENCE -> ResidencyStatus.TAM_TRU.name();
                        case UPDATE_STATUS -> {
                            if(input.residencyStatus()==null) throw bad("residencyStatus is required");
                            yield input.residencyStatus().name();
                        }
                        default -> throw bad("Unsupported change type");
                    };
                }
            }
            long event=records.recordEvent(member,actor,input.changeType().name(),input.effectiveDate(),
                    input.reason(),status,input.endDate());
            if(input.changeType()==ChangeType.MOVE_IN || input.changeType()==ChangeType.MOVE_OUT) {
                synchronizeOccupancy(apartment,today);
            }
            return changeResult(event, input);
        } catch (DataIntegrityViolationException ex) {
            throw conflict("Residency dates or household links conflict with existing data");
        }
    }

    private void moveOutMember(Membership member, ChangeRequest input, long actor) {
        LocalDate date = input.effectiveDate();
        List<Membership> remaining = records.activeHouseholdMemberships(member.householdId(), date).stream()
                .filter(candidate -> candidate.id() != member.id()).toList();
        if (member.head() && !remaining.isEmpty()) {
            Membership successor = remaining.stream()
                    .filter(candidate -> input.replacementHeadId() != null && candidate.personId() == input.replacementHeadId())
                    .findFirst().orElseThrow(() -> bad("Select a remaining household member as replacement head"));
            lockPerson(successor.personId());
            close(member, date);
            reviseMember(successor, date, text(input.relationship(), "SELF"), true, actor,
                    ChangeType.CHANGE_HEAD, input.reason());
        } else {
            if (input.replacementHeadId() != null) throw bad("A replacement head is not applicable");
            close(member, date);
        }
        if (!records.householdHasMembersAfter(member.householdId(), date)) {
            records.endHousehold(member.householdId(), date);
        }
    }

    private ChangeResult changeResult(long event, ChangeRequest input) {
        return new ChangeResult(Long.toString(event), Long.toString(input.residentId()), input.changeType(),
                input.effectiveDate(), records.recordedAt(event));
    }

    private long amendMembership(ChangeRequest input, Membership member, long actor) {
        LocalDate date = input.effectiveDate();
        if (input.endDate() != null || input.residencyStatus() != null) {
            throw bad("Membership changes take a single effective date and no residency status");
        }
        if (input.changeType() == ChangeType.UPDATE_MEMBER) {
            if (input.relationship() == null) throw bad("relationship is required");
            String relationship = text(input.relationship(), member.relationship());
            if (relationship.equals(member.relationship())) throw conflict("Membership relationship is unchanged");
            return reviseMember(member, date, relationship, member.head(), actor, ChangeType.UPDATE_MEMBER, input.reason());
        }
        if (member.head()) throw conflict("Resident is already the household head");
        if (input.relationship() == null) throw bad("relationship is required for the new head");
        for (Membership previous : records.activeHouseholdMemberships(member.householdId(), date)) {
            if (previous.head()) {
                if (input.previousHeadRelationship() == null) throw bad("previousHeadRelationship is required");
                lockPerson(previous.personId());
                reviseMember(previous, date, text(input.previousHeadRelationship(), previous.relationship()),
                        false, actor, ChangeType.CHANGE_HEAD, input.reason());
            }
        }
        return reviseMember(member, date, text(input.relationship(), member.relationship()), true, actor,
                ChangeType.CHANGE_HEAD, input.reason());
    }

    private long reviseMember(Membership member, LocalDate date, String relationship, boolean head,
            long actor, ChangeType type, String reason) {
        long revised = member.id();
        if (date.isAfter(member.start())) {
            records.endMembership(member.id(), date);
            revised = records.addMember(member.householdId(), member.personId(), relationship, head, date, member.end());
        } else {
            records.updateMembership(member.id(), relationship, head);
        }
        return records.recordMemberChange(revised, actor, type.name(), date, reason, member, relationship, head);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public List<String> moveOutHousehold(long householdId,HouseholdMoveOut input,long actor) {
        LocalDate today=records.today();
        validateDates(input.effectiveDate(),null);
        Household info=household(householdId);
        Apartment apartment=lockApartment(Long.parseLong(info.apartmentId()));
        List<Membership> members=records.activeHouseholdMemberships(householdId,input.effectiveDate());
        if(members.isEmpty()) throw conflict("No effective household members on that date");
        var events=new java.util.ArrayList<String>();
        for(Membership member:members) {
            lockPerson(member.personId());
            close(member,input.effectiveDate());
            events.add(Long.toString(records.recordEvent(member.id(),actor,ChangeType.MOVE_OUT.name(),
                    input.effectiveDate(),input.reason(),null,null)));
        }
        if(records.householdHasMembersAfter(householdId,input.effectiveDate())) {
            throw conflict("Household has future memberships");
        }
        records.endHousehold(householdId,input.effectiveDate());
        synchronizeOccupancy(apartment,today);
        return List.copyOf(events);
    }

    public List<Event> history(Long resident,Long household,Long apartment,ChangeType type,LocalDate from,
            LocalDate to,int page,int size,Long accountId) {
        if(accountId!=null && (resident==null || !records.ownsProfile(accountId,resident))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Resident history access denied");
        }
        if(from!=null && to!=null && from.isAfter(to)) throw bad("Date range is reversed");
        Map<String,Object> filters=new HashMap<>();
        if(resident!=null) filters.put("residentId",resident);
        if(household!=null) filters.put("householdId",household);
        if(apartment!=null) filters.put("apartmentId",apartment);
        if(type!=null) filters.put("type",type.name());
        if(from!=null) filters.put("from",from.atStartOfDay());
        if(to!=null) filters.put("to",to.plusDays(1).atStartOfDay());
        setPage(filters,page,size);
        return records.events(filters);
    }

    private long targetHousehold(long apartment,Long specified,String code,LocalDate date) {
        if(specified!=null) {
            var existing=household(specified);
            if(Long.parseLong(existing.apartmentId())!=apartment || existing.registrationDate().isAfter(date)
                    || (existing.endDate()!=null && !existing.endDate().isAfter(date))) {
                throw conflict("Household is not effective in this apartment on that date");
            }
            return specified;
        }
        if(code!=null && !code.isBlank()) return records.createHousehold(apartment,code.strip(),date);
        List<Long> active = records.activeHouseholds(apartment, date);
        if (active.size() > 1) throw conflict("Select a household for this apartment");
        if (active.size() == 1) return active.getFirst();
        return records.createHousehold(apartment, "HO-" + UUID.randomUUID().toString().substring(0, 18), date);
    }

    private long addMembership(long household,long person,String relationship,LocalDate date,LocalDate end) {
        var info=household(household);
        if(info.endDate()!=null && (end==null || end.isAfter(info.endDate()))) {
            throw conflict("Membership must end within the household's effective period");
        }
        boolean head=!records.activeHead(household,date);
        return records.addMember(household,person,relationship.strip(),head,date,end);
    }

    private void synchronizeOccupancy(Apartment apartment,LocalDate today) {
        boolean occupied=records.activeApartmentMembers(apartment.id(),today);
        if(occupied && ("VACANT".equals(apartment.status()) || "TRONG".equals(apartment.status()))) {
            records.setApartmentStatus(apartment.id(),"OCCUPIED");
        } else if(!occupied && List.of("OCCUPIED","DANG_SU_DUNG","RENTED","CHO_THUE").contains(apartment.status())) {
            records.setApartmentStatus(apartment.id(),"VACANT");
        }
    }

    private static void validateMoveIn(Apartment apartment) {
        if(!"DANG_HOAT_DONG".equals(apartment.buildingStatus()) || List.of("MAINTENANCE","BAO_TRI").contains(apartment.status())) {
            throw conflict("Move-in requires an operating building and an apartment available for residence");
        }
    }

    private void close(Membership member,LocalDate date) {
        if(!date.isAfter(member.start())) throw conflict("Move-out must be after move-in");
        records.endMembership(member.id(),date);
    }

    private static void validateDates(LocalDate effective, LocalDate end) {
        if(end!=null && !end.isAfter(effective)) throw bad("End date must follow the effective date");
    }

    private Profile profile(long id) {
        return records.profile(id).orElseThrow(()->notFound("Resident"));
    }

    private Household household(long id) {
        return records.household(id).orElseThrow(()->notFound("Household"));
    }

    private Apartment lockApartment(long id) {
        return records.lockApartment(id).orElseThrow(()->notFound("Apartment"));
    }

    private void lockPerson(long id) {
        if(!records.lockPerson(id)) throw notFound("Resident");
    }

    private static String text(String input,String existing) {
        if(input==null) return existing;
        if(input.isBlank()) throw bad("Required text cannot be blank");
        return input.strip();
    }

    private static String value(String input,String existing) {
        return input==null ? existing : input.isBlank() ? null : input.strip();
    }

    private static void setPage(Map<String,Object> filters,int page,int size) {
        filters.put("size",size);
        filters.put("offset",(page-1)*size);
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,message);
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT,message);
    }

    private static ResponseStatusException notFound(String entity) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND,entity+" was not found");
    }
}
