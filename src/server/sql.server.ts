import type { AnyColumn } from 'drizzle-orm'
import { sql } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'

/** A SUM of an integer column is a bigint. Kept wide, since a long period passes int4's RM 21,474,836.47. */
export function safeSum(column: AnyColumn) {
  return sql<number>`COALESCE(SUM(${column}), 0)`.mapWith(Number)
}

/** Drizzle keeps a varchar's declared length in the column type's third parameter. */
type ColumnLength<Column> =
  Column extends PgColumn<infer _Data, infer _Runtime, { length: infer L }> ? L : never

export type SameLength<Length extends number, Column> = [Length] extends [ColumnLength<Column>]
  ? [ColumnLength<Column>] extends [Length]
    ? true
    : false
  : false
