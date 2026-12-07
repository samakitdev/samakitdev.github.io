import { format, type SqlLanguage } from 'sql-formatter'

export const SQL_DIALECTS: { value: SqlLanguage; label: string }[] = [
  { value: 'sql', label: 'Standard SQL' },
  { value: 'postgresql', label: 'PostgreSQL' },
  { value: 'mysql', label: 'MySQL' },
  { value: 'mariadb', label: 'MariaDB' },
  { value: 'sqlite', label: 'SQLite' },
  { value: 'transactsql', label: 'SQL Server' },
  { value: 'plsql', label: 'Oracle PL/SQL' },
  { value: 'bigquery', label: 'BigQuery' },
  { value: 'snowflake', label: 'Snowflake' },
  { value: 'redshift', label: 'Redshift' },
]

export type KeywordCase = 'preserve' | 'upper' | 'lower'

export function formatSql(sql: string, language: SqlLanguage, keywordCase: KeywordCase, tabWidth: number): string {
  try {
    return format(sql, { language, keywordCase, tabWidth, linesBetweenQueries: 1 })
  } catch (e) {
    // The library appends a long grammar dump after the first line.
    throw new Error((e as Error).message.split('\n')[0], { cause: e })
  }
}
