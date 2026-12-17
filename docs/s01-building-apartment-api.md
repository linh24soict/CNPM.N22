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
DANG_HOAT_DONG, TAM_NGUNG or NGUNG_HOAT_DONG. POST defaults to CHUA_HOAT_DONG.
PUT keeps the existing status if omitted. Occupied apartments require an
operating building. Vacant and maintenance apartments can be saved in a
building that has not opened or is temporarily paused. A stopped building
blocks apartment creation, updates and deletion. Its apartments remain
readable. A building with occupied apartments cannot transition to
CHUA_HOAT_DONG or NGUNG_HOAT_DONG.

A building update may omit buildingCode or totalFloors to keep the existing
value. On creation, omit totalFloors if the building limit is unknown.
Lists accept keyword, page and size. Apartment lists also accept
buildingId, floor and status. For the resident view, apartment responses include
building {id, code, name, address, status} from TOA_NHA. Resident list and detail
also return grantedAt from the current QUYEN_CAN_HO.cap_luc of the signed-in
account. Staff responses have no account-specific grant timestamp. Map those
fields to the resident page before replacing its sample data. Page defaults to 1 and size defaults to 20, with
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
