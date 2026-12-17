-- UC18 requires account contact emails to be unique. NULL remains allowed.
CREATE UNIQUE INDEX uq_ca_nhan_email ON CA_NHAN (email);
