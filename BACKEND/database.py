"""Shared DuckDB connection settings for the V-TEKI backend."""

from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator, Sequence

import duckdb

from config import DATABASE_PATH, validate_database_path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def connect_database(*, read_only: bool = True) -> duckdb.DuckDBPyConnection:
    """Open the configured database without creating it implicitly."""
    database_path = validate_database_path(DATABASE_PATH)
    return duckdb.connect(str(database_path), read_only=read_only)


@contextmanager
def read_only_connection() -> Iterator[duckdb.DuckDBPyConnection]:
    """Open and always close a read-only connection for one API operation."""
    connection = connect_database(read_only=True)
    try:
        yield connection
    finally:
        connection.close()


def load_query_file(filename: str) -> str:
    """Read one SQL file from the configured query directory."""
    from config import QUERIES_DIR

    query_path = (QUERIES_DIR / filename).resolve()
    if query_path.parent != QUERIES_DIR.resolve() or not query_path.is_file():
        raise FileNotFoundError(f"SQL query file is unavailable: {filename}")
    return query_path.read_text(encoding="utf-8")


def load_query_section(filename: str, marker: str) -> str:
    """Extract one named query block from an existing analytics SQL file."""
    lines = load_query_file(filename).splitlines()
    marker_text = f"-- {marker}".casefold()
    start = next(
        (
            index + 1
            for index, line in enumerate(lines)
            if line.strip().casefold() == marker_text
        ),
        None,
    )
    if start is None:
        raise ValueError(f"SQL query marker {marker!r} was not found in {filename}.")

    end = len(lines)
    for index in range(start, len(lines)):
        stripped = lines[index].strip().casefold()
        if stripped.startswith(
            ("-- kpi:", "-- validation:", "-- not available:", "-- api query:")
        ):
            end = index
            break
    query = "\n".join(lines[start:end]).strip()
    if not query:
        raise ValueError(f"SQL query marker {marker!r} has no query in {filename}.")
    return query


def query_rows(
    query: str,
    parameters: Sequence[Any] = (),
) -> list[dict[str, Any]]:
    """Execute a parameterized SELECT and return rows keyed by column name."""
    with read_only_connection() as connection:
        cursor = connection.execute(query, list(parameters))
        column_names = [description[0] for description in cursor.description or ()]
        return [
            dict(zip(column_names, row))
            for row in cursor.fetchall()
        ]


def add_date_filter(
    query: str,
    *,
    column: str,
    anchor: str,
    start_date: Any = None,
    end_date: Any = None,
    has_where: bool = True,
) -> tuple[str, list[Any]]:
    """Add trusted date-column predicates while binding all user-supplied values."""
    predicates: list[str] = []
    parameters: list[Any] = []
    if start_date is not None:
        predicates.append(f"{column} >= CAST(? AS DATE)")
        parameters.append(start_date)
    if end_date is not None:
        predicates.append(f"{column} <= CAST(? AS DATE)")
        parameters.append(end_date)
    if not predicates:
        return query, parameters

    conjunction = " AND " if has_where else " WHERE "
    replacement = anchor + conjunction + " AND ".join(predicates)
    if query.count(anchor) != 1:
        raise RuntimeError("The expected date-filter insertion point changed in SQL.")
    return query.replace(anchor, replacement, 1), parameters


def append_pagination(
    query: str,
    *,
    limit: int,
    offset: int,
) -> tuple[str, list[int]]:
    """Add parameterized pagination to an already ordered SQL statement."""
    return query.rstrip().rstrip(";") + "\nLIMIT ? OFFSET ?", [limit, offset]
