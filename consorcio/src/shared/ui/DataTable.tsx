import { useState, type ReactNode } from 'react'
import {
  Box,
  Button,
  InputAdornment,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  useMediaQuery,
} from '@mui/material'
import type { Theme } from '@mui/material/styles'
import SearchIcon from '@mui/icons-material/Search'
import { EmptyState, ErrorState, Loading } from './Feedback'

export interface Column<T> {
  label: string
  render: (row: T) => ReactNode
  /** Habilita ordenar por esta columna. */
  sortBy?: (row: T) => string | number
  numeric?: boolean
}

interface DataTableProps<T> {
  /** Nombre de la tabla para lectores de pantalla. */
  label: string
  query: { data: T[] | undefined; error: unknown; refetch: () => unknown }
  columns: Column<T>[]
  searchText: (row: T) => string
  searchLabel: string
  filter?: {
    label: string
    options: { value: string; label: string }[]
    valueOf: (row: T) => string
  }
  actions?: (row: T) => ReactNode
  empty: { title: string; text: string }
  /** Columna por la que se ordena al entrar; si falta, primero lo más nuevo. */
  defaultSort?: number
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const compare = (a: string | number, b: string | number) =>
  typeof a === 'number' && typeof b === 'number'
    ? a - b
    : String(a).localeCompare(String(b), 'es', { numeric: true })

export function DataTable<T extends { id: number }>({
  label,
  query,
  columns,
  searchText,
  searchLabel,
  filter,
  actions,
  empty,
  defaultSort,
}: DataTableProps<T>) {
  const isMobile = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'))
  const [search, setSearch] = useState('')
  const [filterValue, setFilterValue] = useState('')
  const [sort, setSort] = useState<{ column: number; descending: boolean } | null>(
    defaultSort === undefined ? null : { column: defaultSort, descending: false },
  )
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)

  // Si ya hay datos, un error al refrescar no los oculta.
  if (!query.data) {
    return query.error ? (
      <ErrorState error={query.error} onRetry={() => void query.refetch()} />
    ) : (
      <Loading />
    )
  }
  if (query.data.length === 0) {
    return (
      <Paper variant="outlined">
        <EmptyState title={empty.title}>{empty.text}</EmptyState>
      </Paper>
    )
  }

  const words = normalize(search).split(/\s+/).filter(Boolean)
  const rows = query.data.filter((row) => {
    const text = normalize(searchText(row))
    return (
      words.every((word) => text.includes(word)) &&
      (!filterValue || filter?.valueOf(row) === filterValue)
    )
  })
  const sortBy = sort && columns[sort.column]?.sortBy
  if (sort && sortBy) {
    rows.sort((a, b) => compare(sortBy(a), sortBy(b)) * (sort.descending ? -1 : 1))
  }
  // Al borrar filas la página actual puede dejar de existir.
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / pageSize) - 1))
  const visible = rows.slice(currentPage * pageSize, (currentPage + 1) * pageSize)

  const toggleSort = (column: number) => {
    setSort({ column, descending: sort?.column === column && !sort.descending })
    setPage(0)
  }
  const clearFilters = () => {
    setSearch('')
    setFilterValue('')
  }

  return (
    <Paper variant="outlined">
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, p: 2 }}>
        <TextField
          type="search"
          label={searchLabel}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(0)
          }}
          sx={{ flex: '1 1 220px', maxWidth: { sm: 360 } }}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        {filter && (
          <TextField
            select
            label={filter.label}
            value={filterValue}
            onChange={(event) => {
              setFilterValue(event.target.value)
              setPage(0)
            }}
            sx={{ flex: '0 1 200px' }}
            slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          >
            <MenuItem value="">Todos</MenuItem>
            {filter.options.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Box>

      {rows.length === 0 ? (
        <EmptyState
          title="No hay resultados"
          action={<Button onClick={clearFilters}>Limpiar búsqueda</Button>}
        >
          Ningún registro coincide con lo que buscás.
        </EmptyState>
      ) : isMobile ? (
        <Box component="ul" aria-label={label} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {visible.map((row) => (
            <Box
              component="li"
              key={row.id}
              sx={{ p: 2, borderTop: 1, borderColor: 'divider', overflowWrap: 'anywhere' }}
            >
              <Box sx={{ fontWeight: 600, mb: 1 }}>{columns[0]?.render(row)}</Box>
              <Box
                component="dl"
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(96px, auto) 1fr',
                  gap: '6px 16px',
                  m: 0,
                  fontSize: '0.875rem',
                }}
              >
                {columns.slice(1).map((column) => (
                  <Box key={column.label} sx={{ display: 'contents' }}>
                    <Box component="dt" sx={{ color: 'text.secondary' }}>
                      {column.label}
                    </Box>
                    <Box component="dd" sx={{ m: 0 }}>
                      {column.render(row)}
                    </Box>
                  </Box>
                ))}
              </Box>
              {actions && <Box sx={{ mt: 1, ml: -1 }}>{actions(row)}</Box>}
            </Box>
          ))}
        </Box>
      ) : (
        <TableContainer>
          <Table aria-label={label}>
            <TableHead>
              <TableRow>
                {columns.map((column, index) => (
                  <TableCell
                    key={column.label}
                    align={column.numeric ? 'right' : 'left'}
                    sortDirection={
                      sort?.column === index ? (sort.descending ? 'desc' : 'asc') : false
                    }
                  >
                    {column.sortBy ? (
                      <TableSortLabel
                        active={sort?.column === index}
                        direction={sort?.column === index && sort.descending ? 'desc' : 'asc'}
                        onClick={() => toggleSort(index)}
                      >
                        {column.label}
                      </TableSortLabel>
                    ) : (
                      column.label
                    )}
                  </TableCell>
                ))}
                {actions && <TableCell align="right">Acciones</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((row) => (
                <TableRow key={row.id} hover>
                  {columns.map((column, index) => (
                    <TableCell
                      key={column.label}
                      align={column.numeric ? 'right' : 'left'}
                      sx={{
                        fontWeight: index === 0 ? 600 : 400,
                        ...(column.numeric && {
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                        }),
                      }}
                    >
                      {column.render(row)}
                    </TableCell>
                  ))}
                  {actions && (
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', py: 0.5 }}>
                      {actions(row)}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {rows.length > 10 && (
        <TablePagination
          component="div"
          count={rows.length}
          page={currentPage}
          onPageChange={(_, next) => setPage(next)}
          rowsPerPage={pageSize}
          rowsPerPageOptions={[10, 25, 50, 100]}
          onRowsPerPageChange={(event) => {
            setPageSize(Number(event.target.value))
            setPage(0)
          }}
          labelRowsPerPage={isMobile ? 'Filas' : 'Filas por página'}
        />
      )}
    </Paper>
  )
}
