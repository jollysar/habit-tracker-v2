# Security

## Reporting a vulnerability

Please do not open a public issue for a suspected security vulnerability. Email
`sargaur03@gmail.com` with a clear description, the affected version, and steps
to reproduce it. You should receive an acknowledgement within seven days.

## Supported version

Security fixes are made for the latest release of Habitree.

## Temporary advisory exception

The automated Rust audit temporarily ignores `RUSTSEC-2026-0459`, which affects
SQLite when a database is opened together with a specially crafted sibling
`-wal` file that uses a different page size.

Habitree's user-facing restore flow validates and copies only the database file
selected by the user into the private application data directory. It does not
copy a sibling `-wal` or `-shm` file, and it removes existing auxiliary files
before the restored database is opened. Legacy migration can only read files
already inside Habitree's private application container.

The exception should be removed when the stable Tauri SQL dependency chain
supports `libsqlite3-sys` 0.39 or later. All other Rust and JavaScript security
advisories continue to fail the release check.
