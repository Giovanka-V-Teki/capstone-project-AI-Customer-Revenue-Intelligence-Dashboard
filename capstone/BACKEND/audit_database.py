"""Read-only audit for the imported V-TEKI DuckDB database."""

from __future__ import annotations

from pathlib import Path

import duckdb

from database import DATA_DIR, connect_database


def quote_identifier(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def is_named_parent_table(table_name: str, column_name: str) -> bool:
    if not column_name.lower().endswith("_id"):
        return False
    table_base = table_name.lower()
    if table_base.startswith("crm_"):
        table_base = table_base[4:]
    entity_base = column_name[:-3].lower()
    return table_base in {entity_base, entity_base + "s", entity_base + "es"}


def source_date_formats(
    connection: duckdb.DuckDBPyConnection,
    table_name: str,
    date_columns: list[str],
) -> list[tuple[str, dict[str, int]]]:
    csv_path = Path(DATA_DIR) / f"{table_name}.csv"
    if not csv_path.is_file():
        return []

    path_literal = "'" + str(csv_path).replace("'", "''") + "'"
    source = f"read_csv_auto({path_literal}, header=true, all_varchar=true)"
    formats = [
        ("YYYY-MM-DD", r"^[0-9]{4}-[0-9]{2}-[0-9]{2}$"),
        ("YYYY-MM-DD time", r"^[0-9]{4}-[0-9]{2}-[0-9]{2}[ T]"),
        ("YYYY/MM/DD", r"^[0-9]{4}/[0-9]{2}/[0-9]{2}$"),
        ("DD/MM/YYYY or MM/DD/YYYY", r"^[0-9]{2}/[0-9]{2}/[0-9]{4}$"),
    ]
    summaries = []
    for column in date_columns:
        identifier = quote_identifier(column)
        expressions = [
            f"count(*) FILTER (WHERE {identifier} IS NULL OR trim({identifier}) = '')"
        ]
        labels = ["NULL/blank"]
        for label, pattern in formats:
            escaped_pattern = pattern.replace("'", "''")
            expressions.append(
                f"count(*) FILTER (WHERE regexp_matches({identifier}, '{escaped_pattern}'))"
            )
            labels.append(label)
        expressions.append(
            "count(*) FILTER (WHERE "
            + identifier
            + " IS NOT NULL AND trim("
            + identifier
            + ") <> '' AND NOT ("
            + " OR ".join(
                f"regexp_matches({identifier}, '{pattern.replace(chr(39), chr(39) * 2)}')"
                for _, pattern in formats
            )
            + "))"
        )
        labels.append("other")
        counts = connection.execute(
            "SELECT " + ", ".join(expressions) + f" FROM {source}"
        ).fetchone()
        summaries.append(
            (column, {label: count for label, count in zip(labels, counts) if count})
        )
    return summaries


def main() -> None:
    connection = connect_database(read_only=True)
    try:
        tables = [
            row[0]
            for row in connection.execute(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'main' AND table_type = 'BASE TABLE'
                ORDER BY table_name
                """
            ).fetchall()
        ]
        if not tables:
            raise RuntimeError("The database contains no base tables.")

        print(f"Tables found: {len(tables)}")
        candidate_keys: list[tuple[str, str]] = []
        table_columns: dict[str, list[str]] = {}

        for table_name in tables:
            table = f"main.{quote_identifier(table_name)}"
            description = connection.execute(f"DESCRIBE SELECT * FROM {table}").fetchall()
            columns = [(row[0], row[1]) for row in description]
            table_columns[table_name] = [column for column, _ in columns]
            date_columns = [
                column
                for column, data_type in columns
                if data_type.upper().startswith(("DATE", "TIMESTAMP"))
            ]
            column_sql = [quote_identifier(column) for column, _ in columns]
            row_count = connection.execute(f"SELECT count(*) FROM {table}").fetchone()[0]
            duplicate_rows = row_count - connection.execute(
                f"SELECT count(DISTINCT ({', '.join(column_sql)})) FROM {table}"
            ).fetchone()[0]

            nulls = connection.execute(
                "SELECT "
                + ", ".join(
                    f"count(*) FILTER (WHERE {quote_identifier(column)} IS NULL)"
                    for column, _ in columns
                )
                + f" FROM {table}"
            ).fetchone()

            print(f"\nTable: {table_name} | records: {row_count} | duplicate full rows: {duplicate_rows}")
            for index, (column, data_type) in enumerate(columns):
                print(f"  {column}: {data_type} | NULL: {nulls[index]}")

                if column.lower() == "id" or column.lower().endswith("_id"):
                    identifier = quote_identifier(column)
                    key_rows, distinct_values, null_values = connection.execute(
                        f"""
                        SELECT count(*), count(DISTINCT {identifier}),
                               count(*) FILTER (WHERE {identifier} IS NULL)
                        FROM {table}
                        """
                    ).fetchone()
                    if key_rows == distinct_values and null_values == 0:
                        candidate_keys.append((table_name, column))

            for column, formats in source_date_formats(connection, table_name, date_columns):
                print(f"  source date format {column}: {formats}")

        print("\nPotential unique non-NULL identifier keys:")
        if candidate_keys:
            for table_name, column in candidate_keys:
                print(f"  {table_name}.{column}")
        else:
            print("  None detected")

        print("\nChecked same-name candidate relationships:")
        relationships_found = False
        for parent_table, parent_column in candidate_keys:
            if not is_named_parent_table(parent_table, parent_column):
                continue
            parent = f"main.{quote_identifier(parent_table)}"
            parent_key = quote_identifier(parent_column)
            for child_table, child_columns in table_columns.items():
                if child_table == parent_table or parent_column not in child_columns:
                    continue
                child = f"main.{quote_identifier(child_table)}"
                child_key = quote_identifier(parent_column)
                orphan_count = connection.execute(
                    f"""
                    SELECT count(*)
                    FROM {child} AS child
                    LEFT JOIN {parent} AS parent
                      ON child.{child_key} = parent.{parent_key}
                    WHERE child.{child_key} IS NOT NULL
                      AND parent.{parent_key} IS NULL
                    """
                ).fetchone()[0]
                relationships_found = True
                print(
                    f"  {child_table}.{parent_column} -> "
                    f"{parent_table}.{parent_column} | non-NULL unmatched rows: {orphan_count}"
                )
        if not relationships_found:
            print("  No same-name candidate relationships found")

        item_table = next(
            (
                table_name
                for table_name, columns in table_columns.items()
                if {"item_type", "item_code"}.issubset(columns)
            ),
            None,
        )
        print("\nChecked item-code candidates by matching item type and values:")
        item_relationships_found = False
        if item_table is not None:
            child = f"main.{quote_identifier(item_table)}"
            for parent_table, parent_column in candidate_keys:
                if not is_named_parent_table(parent_table, parent_column):
                    continue
                item_type = parent_column[:-3]
                parent = f"main.{quote_identifier(parent_table)}"
                parent_key = quote_identifier(parent_column)
                total_rows, matched_rows = connection.execute(
                    f"""
                    SELECT count(*), count(parent.{parent_key})
                    FROM {child} AS child
                    LEFT JOIN {parent} AS parent
                      ON child.item_code = parent.{parent_key}
                    WHERE lower(trim(child.item_type)) = lower('{item_type}')
                    """
                ).fetchone()
                if total_rows:
                    item_relationships_found = True
                    print(
                        f"  {item_table}.item_code -> {parent_table}.{parent_column} "
                        f"(item_type={item_type.upper()}) | rows: {total_rows}, "
                        f"matched: {matched_rows}, unmatched: {total_rows - matched_rows}"
                    )
        if not item_relationships_found:
            print("  No item-code candidates matched")

        print(
            "\nNote: key and relationship candidates are evidence-based checks, "
            "not enforced constraints or confirmation of business meaning."
        )
    finally:
        connection.close()


if __name__ == "__main__":
    main()
