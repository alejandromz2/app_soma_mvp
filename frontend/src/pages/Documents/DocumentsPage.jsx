import { useState, useEffect } from 'react'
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
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Alert from '@mui/material/Alert'
import Stack from '@mui/material/Stack'
import { listDocuments, createDocument, updateDocument, deleteDocument } from '../../api/documents'

export default function DocumentsPage() {
  const [docs, setDocs] = useState([])
  const [scope, setScope] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadForm, setUploadForm] = useState({ scope: 'INDEPENDENT', docType: '', companyId: '' })
  const [uploadFile, setUploadFile] = useState(null)
  const [error, setError] = useState(null)

  const load = () => {
    const params = {}
    if (scope) params.scope = scope
    if (companyId) params.companyId = companyId
    listDocuments(params).then(setDocs).catch(() => setDocs([]))
  }

  useEffect(() => {
    load()
  }, [scope, companyId])

  const handleUpload = async () => {
    const formData = new FormData()
    formData.append('scope', uploadForm.scope)
    formData.append('docType', uploadForm.docType)
    if (uploadForm.companyId) formData.append('companyId', uploadForm.companyId)
    if (uploadFile) formData.append('file', uploadFile)
    try {
      await createDocument(formData)
      setUploadOpen(false)
      setUploadForm({ scope: 'INDEPENDENT', docType: '', companyId: '' })
      setUploadFile(null)
      load()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error al subir')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar documento?')) return
    try {
      await deleteDocument(id)
      load()
    } catch (err) {
      setError(err.response?.data?.message ?? 'Error')
    }
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h5">Documentos</Typography>
        <Stack direction="row" spacing={1}>
          <TextField select size="small" label="Scope" value={scope} onChange={(e) => setScope(e.target.value)} sx={{ minWidth: 140 }}>
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="INDEPENDENT">Independiente</MenuItem>
            <MenuItem value="COMPANY_DEPENDENT">Por empresa</MenuItem>
          </TextField>
          <TextField size="small" label="Company ID" value={companyId} onChange={(e) => setCompanyId(e.target.value)} placeholder="UUID" sx={{ minWidth: 200 }} />
          <Button variant="contained" onClick={() => setUploadOpen(true)}>Subir documento</Button>
        </Stack>
      </Box>
      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Tipo</TableCell>
              <TableCell>Scope</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Archivo</TableCell>
              <TableCell>Vencimiento</TableCell>
              <TableCell></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {docs.length === 0 && <TableRow><TableCell colSpan={6}>Sin documentos</TableCell></TableRow>}
            {docs.map((d) => (
              <TableRow key={d.id}>
                <TableCell>{d.docType}</TableCell>
                <TableCell>{d.scope}</TableCell>
                <TableCell>{d.status}</TableCell>
                <TableCell>{d.fileName}</TableCell>
                <TableCell>{d.expiresAt ? new Date(d.expiresAt).toLocaleDateString() : '-'}</TableCell>
                <TableCell>
                  <Button size="small" color="error" onClick={() => handleDelete(d.id)}>Eliminar</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Subir documento</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField select label="Scope" value={uploadForm.scope} onChange={(e) => setUploadForm((f) => ({ ...f, scope: e.target.value }))} fullWidth>
              <MenuItem value="INDEPENDENT">Independiente</MenuItem>
              <MenuItem value="COMPANY_DEPENDENT">Por empresa</MenuItem>
            </TextField>
            <TextField label="Tipo documento" value={uploadForm.docType} onChange={(e) => setUploadForm((f) => ({ ...f, docType: e.target.value }))} fullWidth />
            {uploadForm.scope === 'COMPANY_DEPENDENT' && (
              <TextField label="Company ID" value={uploadForm.companyId} onChange={(e) => setUploadForm((f) => ({ ...f, companyId: e.target.value }))} fullWidth />
            )}
            <Button variant="outlined" component="label">
              Archivo
              <input type="file" hidden onChange={(e) => setUploadFile(e.target.files?.[0])} />
            </Button>
            {uploadFile && <Typography variant="body2">{uploadFile.name}</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)}>Cancelar</Button>
          <Button onClick={handleUpload} variant="contained" disabled={!uploadForm.docType}>Subir</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
