"""Import source CSV files into DuckDB without silently replacing data."""

from __future__ import annotations

import os
from pathlib import Path

import duckdb

from config import DATABASE_PATH
from database import DATA_DIR, connect_database


def quote_identifier(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def sql_string(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def csv_relation(csv_path: Path) -> str:
    return (
        f"read_csv_auto({sql_string(str(csv_path))}, "
        "header=true, sample_size=-1, ignore_errors=false)"
    )


def discover_csv_files() -> list[Path]:
    data_dir = Path(DATA_DIR)
    if not data_dir.is_dir():
        raise FileNotFoundError(f"CSV data directory does not exist: {data_dir}")

    csv_files = sorted(path for path in data_dir.iterdir() if path.is_file() and path.suffix.lower() == ".csv")
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in: {data_dir}")

    table_names = [path.stem.casefold() for path in csv_files]
    if len(table_names) != len(set(table_names)):
        raise ValueError("CSV filenames collide as DuckDB table names (case-insensitive).")
    return csv_files


def table_schema(connection: duckdb.DuckDBPyConnection, relation: str) -> list[tuple[str, str]]:
    return [
        (row[0], row[1])
        for row in connection.execute(f"DESCRIBE SELECT * FROM {relation}").fetchall()
    ]


def source_schema(connection: duckdb.DuckDBPyConnection, csv_path: Path) -> list[tuple[str, str]]:
    return table_schema(connection, csv_relation(csv_path))


def assert_csv_matches_table(
    connection: duckdb.DuckDBPyConnection,
    csv_path: Path,
    table_name: str,
) -> int:
    table = f"main.{quote_identifier(table_name)}"
    source = csv_relation(csv_path)
    expected_schema = source_schema(connection, csv_path)
    actual_schema = table_schema(connection, table)
    if actual_schema != expected_schema:
        raise ValueError(
            f"Schema mismatch for {csv_path.name}: "
            f"CSV={expected_schema!r}, table={actual_schema!r}"
        )

    source_rows = connection.execute(f"SELECT count(*) FROM {source}").fetchone()[0]
    table_rows = connection.execute(f"SELECT count(*) FROM {table}").fetchone()[0]
    if source_rows != table_rows:
        raise ValueError(
            f"Record count mismatch for {csv_path.name}: "
            f"CSV={source_rows}, table={table_rows}"
        )

    differences = connection.execute(
        f"""
        SELECT count(*)
        FROM (
            (SELECT * FROM {table} EXCEPT ALL SELECT * FROM {source})
            UNION ALL
            (SELECT * FROM {source} EXCEPT ALL SELECT * FROM {table})
        ) AS differences
        """
    ).fetchone()[0]
    if differences:
        raise ValueError(
            f"Content mismatch for {csv_path.name}: {differences} differing rows."
        )
    return table_rows


def existing_database_is_identical(
    csv_files: list[Path],
) -> bool:
    connection = connect_database(read_only=True)
    try:
        existing_tables = {
            row[0]
            for row in connection.execute(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'main' AND table_type = 'BASE TABLE'
                """
            ).fetchall()
        }
        expected_tables = {path.stem for path in csv_files}
        if existing_tables != expected_tables:
            return False

        for csv_path in csv_files:
            assert_csv_matches_table(connection, csv_path, csv_path.stem)
        return True
    finally:
        connection.close()


def print_database_report(database_path: Path, csv_files: list[Path]) -> None:
    connection = connect_database(read_only=True)
    try:
        print(f"Database: {database_path}")
        print(f"CSV files: {len(csv_files)}")
        for csv_path in csv_files:
            table = f"main.{quote_identifier(csv_path.stem)}"
            row_count = connection.execute(f"SELECT count(*) FROM {table}").fetchone()[0]
            columns = table_schema(connection, table)
            print(f"\n{csv_path.name} -> {csv_path.stem}: {row_count} records")
            for name, data_type in columns:
                print(f"  {name}: {data_type}")
    finally:
        connection.close()


def main() -> None:
    csv_files = discover_csv_files()
    database_path = Path(DATABASE_PATH)
    if database_path.exists():
        if existing_database_is_identical(csv_files):
            print("Existing database exactly matches all source CSV files; no import performed.")
            print_database_report(database_path, csv_files)
            return
        raise FileExistsError(
            f"Refusing to overwrite existing database with different tables or data: "
            f"{database_path}. Review/audit it manually before taking any replacement action."
        )

    if not database_path.parent.is_dir():
        raise FileNotFoundError(f"Project directory does not exist: {database_path.parent}")

    staging_path = database_path.with_name(database_path.name + ".staging")
    if staging_path.exists():
        raise FileExistsError(
            f"Staging database already exists and was left untouched: {staging_path}"
        )

    connection = duckdb.connect(str(staging_path))
    try:
        imported = []
        for csv_path in csv_files:
            table_name = csv_path.stem
            table = f"main.{quote_identifier(table_name)}"
            source = csv_relation(csv_path)
            connection.execute(f"CREATE TABLE {table} AS SELECT * FROM {source}")
            row_count = assert_csv_matches_table(connection, csv_path, table_name)
            imported.append((csv_path, row_count))
            print(f"Imported {csv_path.name} -> {table_name}: {row_count} records")
    finally:
        connection.close()

    # On Windows, os.rename fails if another process created the destination meanwhile.
    os.rename(staging_path, database_path)

    reopened = connect_database(read_only=True)
    try:
        actual_tables = {
            row[0]
            for row in reopened.execute(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'main' AND table_type = 'BASE TABLE'
                """
            ).fetchall()
        }
        if actual_tables != {path.stem for path in csv_files}:
            raise RuntimeError(
                f"Reopened database table list differs from CSV files: {actual_tables!r}"
            )
        for csv_path, expected_rows in imported:
            actual_rows = reopened.execute(
                f"SELECT count(*) FROM main.{quote_identifier(csv_path.stem)}"
            ).fetchone()[0]
            if actual_rows != expected_rows:
                raise RuntimeError(
                    f"Reopen validation failed for {csv_path.name}: "
                    f"expected {expected_rows}, found {actual_rows}"
                )
    finally:
        reopened.close()

    print(f"\nDatabase created and reopened successfully: {database_path}")
    print_database_report(database_path, csv_files)


if __name__ == "__main__":
    main()
