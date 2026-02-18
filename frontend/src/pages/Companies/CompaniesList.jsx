import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Alert from '@mui/material/Alert'
import { getMyCompanies } from '../../api/companies'

export default function CompaniesList() {
  const [companies, setCompanies] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    getMyCompanies().then((data) => setCompanies(Array.isArray(data) ? data : [])).catch(() => setError('No se pudo cargar. ¿Tienes empresas creadas?'))
  }, [])

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">Empresas</Typography>
        <Button variant="contained" component={Link} to="/companies/new">Crear empresa</Button>
      </Box>
      {error && <Alert severity="info" sx={{ mb: 2 }}>{error}</Alert>}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>RUC</TableCell>
              <TableCell>Razón social</TableCell>
              <TableCell>Nombre comercial</TableCell>
              <TableCell>Estado verificación</TableCell>
              <TableCell></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {companies.length === 0 && !error && (
              <TableRow><TableCell colSpan={5}>Cargando...</TableCell></TableRow>
            )}
            {companies.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.ruc}</TableCell>
                <TableCell>{c.legalName}</TableCell>
                <TableCell>{c.tradeName ?? '-'}</TableCell>
                <TableCell>{c.verificationStatus}</TableCell>
                <TableCell>
                  <Button size="small" component={Link} to={`/companies/${c.id}`}>Ver</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}
