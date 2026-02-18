import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import Alert from '@mui/material/Alert'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import {
  getCompany,
  listMembers,
  inviteMember,
  approveMember,
  removeMember,
  leaveCompany,
  bulkImportMembers,
} from '../../api/companies'
import { useAuth } from '../../context/AuthContext'

export default function CompanyDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [company, setCompany] = useState(null)
  const [members, setMembers] = useState([])
  const [error, setError] = useState(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState(null)
  const [importDryRun, setImportDryRun] = useState(true)
  const [importResult, setImportResult] = useState(null)

  const load = () => {
    getCompany(id).then(setCompany).catch(() => setError('Empresa no encontrada'))
    listMembers(id).then(setMembers).catch(() => setMembers([]))
  }

  useEffect(() => {
    load()
  }, [id])

  const handleInvite = async () => {
    try {
      await inviteMember(id, { email: inviteEmail })
      setInviteOpen(false)
      setInviteEmail('')
      load()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error al invitar')
    }
  }

  const handleApprove = async (userId) => {
    try {
      await approveMember(id, userId)
      load()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error')
    }
  }

  const handleRemove = async (userId) => {
    try {
      await removeMember(id, userId)
      load()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error')
    }
  }

  const handleLeave = async () => {
    try {
      await leaveCompany(id, user.id)
      navigate('/companies')
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error')
    }
  }

  const handleImport = async () => {
    if (!importFile) return
    try {
      const result = await bulkImportMembers(id, importFile, importDryRun)
      setImportResult(result)
      if (!importDryRun) load()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error en importación')
    }
  }

  if (!company) return <Typography>Cargando...</Typography>

  return (
    <Box>
      <Typography variant="h5" gutterBottom>{company.legalName}</Typography>
      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction="row" spacing={2} flexWrap="wrap">
          <Typography>RUC: {company.ruc}</Typography>
          <Typography>Verificación: {company.verificationStatus}</Typography>
          <Button size="small" onClick={() => setInviteOpen(true)}>Invitar por email</Button>
          <Button size="small" variant="outlined" onClick={() => setImportOpen(true)}>Importar CSV/Excel</Button>
          <Button size="small" color="secondary" onClick={handleLeave}>Salir de la empresa</Button>
        </Stack>
      </Paper>

      <Typography variant="h6" gutterBottom>Miembros</Typography>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Email</TableCell>
              <TableCell>Nombre</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell>{m.user?.email}</TableCell>
                <TableCell>{m.user?.firstName} {m.user?.lastName}</TableCell>
                <TableCell>{m.membershipStatus}</TableCell>
                <TableCell>{m.memberType}</TableCell>
                <TableCell>
                  {m.membershipStatus === 'INVITED' && (
                    <Button size="small" onClick={() => handleApprove(m.userId)}>Aprobar</Button>
                  )}
                  {m.userId !== user?.id && m.membershipStatus === 'ACTIVE' && (
                    <Button size="small" color="error" onClick={() => handleRemove(m.userId)}>Remover</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={inviteOpen} onClose={() => setInviteOpen(false)}>
        <DialogTitle>Invitar por email</DialogTitle>
        <DialogContent>
          <TextField
            label="Email"
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setInviteOpen(false)}>Cancelar</Button>
          <Button onClick={handleInvite} variant="contained">Invitar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={importOpen} onClose={() => { setImportOpen(false); setImportResult(null) }} maxWidth="sm" fullWidth>
        <DialogTitle>Importar miembros (CSV/Excel)</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Button variant="outlined" component="label">
              Seleccionar archivo
              <input type="file" hidden accept=".csv,.xlsx,.xls" onChange={(e) => setImportFile(e.target.files?.[0])} />
            </Button>
            {importFile && <Typography variant="body2">{importFile.name}</Typography>}
            <label>
              <input type="checkbox" checked={importDryRun} onChange={(e) => setImportDryRun(e.target.checked)} />
              Dry run (solo validar)
            </label>
            {importResult && (
              <Alert severity="info">
                {importResult.summary}
                {importResult.invalidRows?.length > 0 && (
                  <Typography variant="body2">Filas inválidas: {importResult.invalidRows.length}</Typography>
                )}
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setImportOpen(false); setImportResult(null) }}>Cerrar</Button>
          <Button onClick={handleImport} variant="contained" disabled={!importFile}>Ejecutar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
