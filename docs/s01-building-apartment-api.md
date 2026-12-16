# S01 Building and apartment API

Use the S00 Bearer token and the existing response envelope. IDs are decimal
strings in responses and numeric path parameters. List responses contain
data.items and data.pagination (page, size, totalItems, totalPages).

| Methods | Endpoint | Access |
| --- | --- | --- |
| GET | /api/v1/buildings and /api/v1/buildings/{id} | ADMIN, MANAGER, ACCOUNTANT |
| POST, PUT | /api/v1/buildings and /api/v1/buildings/{id} | ADMIN, MANAGER |
| DELETE | /api/v1/buildings/{id} | ADMIN |
| GET | /api/v1/apartments | Staff see all matching apartments. RESIDENT sees only apartments with a current grant. |
| GET | /api/v1/apartments/{id} | Staff and RESIDENT with a current grant for that apartment |
| POST, PUT | /api/v1/apartments and /api/v1/apartments/{id} | ADMIN, MANAGER |
| DELETE | /api/v1/apartments/{id} | ADMIN |

Building bodies use buildingCode, name, address, totalFloors and description.
Building responses also include status. POST and PUT accept CHUA_HOAT_DONG,
DANG_HOAT_DONG, TAM_NGUNG or NGUNG_HOAT_DONG. Omitting status on POST defaults
to DANG_HOAT_DONG. Omitting it on PUT keeps the existing status. Creating an
apartment or transferring it to another building requires the destination to
be DANG_HOAT_DONG. Other statuses return HTTP 409 for those operations.
Building status changes preserve existing apartment occupancy, and apartments
in that building remain readable and editable in place.

A building update may omit buildingCode to keep it. The UI needs a totalFloors
input. Lists accept keyword, page and size. Apartment lists also accept
buildingId, floor and status. Page defaults to 1 and size defaults to 20, with
a maximum size of 100.

Apartment bodies use buildingId, apartmentCode, floor, area, apartmentType,
status and note. An apartment update may omit buildingId and apartmentCode to
keep their current values. A new apartment defaults to VACANT. Other accepted
states are OCCUPIED and MAINTENANCE. Apartment detail includes
residents. Duplicate codes return 409. Apartment codes are unique within each
building. Linked database records block deletes. An apartment must be vacant
to delete, and an active household member blocks a change to VACANT.

For frontend integration, buildingId and buildingCode map to the building
model's id and code. apartmentId and apartmentCode map to the apartment model's
id and code. Apartment responses also expose id and code for the account
management selector. The backend accepts code as a request alias on both models
and note as an alias for the building description.

Flyway V5 adds metadata columns to the existing tables. Buildings imported
before V5 can have a null totalFloors until a manager sets it. An apartment
floor is checked against the configured limit when that limit is available.
Existing DANG_SU_DUNG, RENTED and CHO_THUE rows are returned as OCCUPIED.
New requests accept only the three supported statuses.
