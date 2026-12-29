# Only the database changes and the script that runs them, for ops/db-migrate.sh on the server. Published as
# capybaroar-web:db, in the same package as the app, so whatever lets the server pull one lets it pull the other.
FROM scratch
COPY supabase/migrations /db/migrations
COPY ops/db-migrate.sh /db/db-migrate.sh
CMD ["none"]
