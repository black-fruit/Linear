'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button, Flash, TextInput, IconButton, Dialog, FormControl, ActionMenu, ActionList, Tooltip } from '@primer/react'
import { PlayIcon, TableIcon, CodeIcon, DownloadIcon, ArrowLeftIcon, CheckIcon, XIcon, PlusIcon, TrashIcon, SearchIcon, SyncIcon, CopyIcon } from '@primer/octicons-react'

interface Table {
  name: string
  rowCount: number
  columns: Array<{
    column_name: string
    data_type: string
    is_nullable: string
    column_default: string | null
  }>
}

interface Database {
  id: string
  name: string
  host: string
  port: number
}

export default function EditorPage() {
  const params = useParams()
  const router = useRouter()
  const [database, setDatabase] = useState<Database | null>(null)
  const [tables, setTables] = useState<Table[]>([])
  const [selectedTable, setSelectedTable] = useState<string>('')
  const [tableData, setTableData] = useState<any[]>([])
  const [columns, setColumns] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [view, setView] = useState<'table' | 'sql'>('table')
  const [sqlQuery, setSqlQuery] = useState('SELECT * FROM table_name LIMIT 10;')
  const [queryResult, setQueryResult] = useState<any>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [editingCell, setEditingCell] = useState<{row: number, col: string} | null>(null)
  const [editValue, setEditValue] = useState('')
  const [showInsertDialog, setShowInsertDialog] = useState(false)
  const [insertData, setInsertData] = useState<Record<string, string>>({})
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set())
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showStructureDialog, setShowStructureDialog] = useState(false)

  const pageSize = 50

  useEffect(() => {
    fetchDatabase()
    fetchTables()
  }, [params.id])

  useEffect(() => {
    if (selectedTable) {
      fetchTableData()
    }
  }, [selectedTable, page])

  const fetchDatabase = async () => {
    try {
      const res = await fetch(`/api/databases/${params.id}`)
      const data = await res.json()
      setDatabase(data)
    } catch (err) {
      setError('加载数据库信息失败')
    }
  }

  const fetchTables = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/databases/${params.id}/tables`)
      const data = await res.json()
      if (res.ok) {
        setTables(data)
        if (data.length > 0 && !selectedTable) {
          setSelectedTable(data[0].name)
        }
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('加载表列表失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchTableData = async () => {
    if (!selectedTable) return
    
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`/api/databases/${params.id}/table-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableName: selectedTable, page, pageSize })
      })
      const data = await res.json()
      if (res.ok) {
        setTableData(data.data || [])
        setColumns(data.columns || [])
        setTotal(data.total || 0)
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('加载表数据失败')
    } finally {
      setLoading(false)
    }
  }

  const executeSQL = async () => {
    setLoading(true)
    setError('')
    setSuccess('')
    setQueryResult(null)
    
    try {
      const res = await fetch(`/api/databases/${params.id}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: sqlQuery })
      })
      
      const data = await res.json()
      
      if (res.ok) {
        setQueryResult(data)
        setSuccess(`查询成功！返回 ${data.rowCount || 0} 行`)
        
        const upperQuery = sqlQuery.trim().toUpperCase()
        if (upperQuery.startsWith('INSERT') || upperQuery.startsWith('UPDATE') || 
            upperQuery.startsWith('DELETE') || upperQuery.startsWith('CREATE') || 
            upperQuery.startsWith('ALTER') || upperQuery.startsWith('DROP')) {
          setTimeout(() => {
            fetchTableData()
            fetchTables()
          }, 500)
        }
      } else {
        setError(data.error)
      }
    } catch (err) {
      setError('查询执行失败')
    } finally {
      setLoading(false)
    }
  }

  const exportToCSV = () => {
    if (tableData.length === 0) return
    const headers = Object.keys(tableData[0])
    const csv = [headers.join(','), ...tableData.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${selectedTable}_${Date.now()}.csv`
    a.click()
  }

  const startEdit = (rowIndex: number, colName: string, currentValue: any) => {
    setEditingCell({ row: rowIndex, col: colName })
    setEditValue(currentValue?.toString() || '')
  }

  const saveEdit = async (rowIndex: number, colName: string) => {
    const row = tableData[rowIndex]
    const primaryKey = Object.keys(row).find(key => key === 'id' || key.endsWith('_id') || key === 'uuid')
    
    if (!primaryKey) {
      setError('无法找到主键')
      setEditingCell(null)
      return
    }

    const updateQuery = `UPDATE "${selectedTable}" SET "${colName}" = '${editValue}' WHERE "${primaryKey}" = '${row[primaryKey]}'`
    
    try {
      const res = await fetch(`/api/databases/${params.id}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: updateQuery })
      })

      if (res.ok) {
        setSuccess('更新成功')
        setEditingCell(null)
        fetchTableData()
      } else {
        const data = await res.json()
        setError(data.error)
      }
    } catch (err) {
      setError('更新失败')
    }
  }

  const deleteSelectedRows = async () => {
    if (selectedRows.size === 0) return
    
    const rowsToDelete = Array.from(selectedRows).map(idx => tableData[idx])
    const primaryKey = Object.keys(rowsToDelete[0]).find(key => key === 'id' || key.endsWith('_id') || key === 'uuid')
    
    if (!primaryKey) {
      setError('无法找到主键')
      return
    }

    const ids = rowsToDelete.map(row => `'${row[primaryKey]}'`).join(',')
    const deleteQuery = `DELETE FROM "${selectedTable}" WHERE "${primaryKey}" IN (${ids})`
    
    try {
      const res = await fetch(`/api/databases/${params.id}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: deleteQuery })
      })

      if (res.ok) {
        setSuccess(`删除了 ${selectedRows.size} 行`)
        setSelectedRows(new Set())
        setShowDeleteDialog(false)
        fetchTableData()
        fetchTables()
      } else {
        const data = await res.json()
        setError(data.error)
      }
    } catch (err) {
      setError('删除失败')
    }
  }

  const filteredTableData = tableData.filter(row => {
    if (!searchTerm) return true
    return Object.values(row).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    )
  })

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div style={{ padding: '32px', maxWidth: '1600px' }}>
      <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '24px', marginBottom: '24px', border: '1px solid #d0d7de', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <IconButton icon={ArrowLeftIcon} aria-label="返回" onClick={() => router.push('/dashboard')} />
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '600', margin: 0 }}>{database?.name}</h1>
            <p style={{ color: '#656d76', marginTop: '4px', marginBottom: 0, fontSize: '14px' }}>数据库编辑器</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant={view === 'table' ? 'primary' : 'default'} leadingVisual={TableIcon} onClick={() => setView('table')}>表格视图</Button>
          <Button variant={view === 'sql' ? 'primary' : 'default'} leadingVisual={CodeIcon} onClick={() => setView('sql')}>SQL 编辑器</Button>
        </div>
      </div>

      {error && <div style={{ marginBottom: '24px' }}><Flash variant="danger">{error}</Flash></div>}
      {success && <div style={{ marginBottom: '24px' }}><Flash variant="success">{success}</Flash></div>}

      {view === 'table' ? (
        <>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '20px', marginBottom: '24px', border: '1px solid #d0d7de', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flex: 1 }}>
              <div style={{ minWidth: '300px' }}>
                <ActionMenu>
                  <ActionMenu.Button block>{selectedTable ? `${selectedTable} (${tables.find(t => t.name === selectedTable)?.rowCount || 0} 行)` : '选择表'}</ActionMenu.Button>
                  <ActionMenu.Overlay width="large">
                    <ActionList>
                      {tables.map(table => (
                        <ActionList.Item key={table.name} selected={selectedTable === table.name} onSelect={() => { setSelectedTable(table.name); setPage(1); setSelectedRows(new Set()) }}>
                          {table.name} ({table.rowCount} 行)
                        </ActionList.Item>
                      ))}
                    </ActionList>
                  </ActionMenu.Overlay>
                </ActionMenu>
              </div>
              <TextInput leadingVisual={SearchIcon} placeholder="搜索..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              <Button size="small" leadingVisual={SyncIcon} onClick={() => { fetchTableData(); fetchTables() }} disabled={loading}>{loading ? '刷新中...' : '刷新'}</Button>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button leadingVisual={PlusIcon} onClick={() => { if (selectedTable) { const table = tables.find(t => t.name === selectedTable); if (table) { const initialData: Record<string, string> = {}; table.columns.forEach(col => { initialData[col.column_name] = '' }); setInsertData(initialData); setShowInsertDialog(true) } } }} disabled={!selectedTable}>插入</Button>
              <Button leadingVisual={TrashIcon} variant="danger" onClick={() => setShowDeleteDialog(true)} disabled={selectedRows.size === 0}>删除 ({selectedRows.size})</Button>
              <Button leadingVisual={TableIcon} onClick={() => setShowStructureDialog(true)} disabled={!selectedTable}>表结构</Button>
              <Button leadingVisual={DownloadIcon} onClick={exportToCSV} disabled={tableData.length === 0}>导出 CSV</Button>
            </div>
          </div>

          {loading ? (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '48px', textAlign: 'center', border: '1px solid #d0d7de' }}>加载中...</div>
          ) : filteredTableData.length > 0 ? (
            <>
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #d0d7de', borderRadius: '12px', overflow: 'auto', maxHeight: '600px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead style={{ backgroundColor: '#f6f8fa', position: 'sticky', top: 0, zIndex: 1 }}>
                    <tr>
                      <th style={{ padding: '12px', width: '40px', borderBottom: '2px solid #d0d7de' }}>
                        <input type="checkbox" checked={selectedRows.size === filteredTableData.length && filteredTableData.length > 0} onChange={(e) => { if (e.target.checked) { setSelectedRows(new Set(filteredTableData.map((_, idx) => idx))) } else { setSelectedRows(new Set()) } }} />
                      </th>
                      {filteredTableData[0] && Object.keys(filteredTableData[0]).map(key => (
                        <th key={key} style={{ padding: '12px', textAlign: 'left', borderBottom: '2px solid #d0d7de', fontWeight: '600', fontSize: '14px' }}>{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTableData.map((row, rowIndex) => (
                      <tr key={rowIndex} style={{ borderBottom: '1px solid #d0d7de', backgroundColor: selectedRows.has(rowIndex) ? '#ddf4ff' : 'transparent' }}>
                        <td style={{ padding: '12px' }}>
                          <input type="checkbox" checked={selectedRows.has(rowIndex)} onChange={(e) => { const newSelected = new Set(selectedRows); if (e.target.checked) { newSelected.add(rowIndex) } else { newSelected.delete(rowIndex) }; setSelectedRows(newSelected) }} />
                        </td>
                        {Object.entries(row).map(([key, value]) => (
                          <td key={key} style={{ padding: '12px', fontSize: '14px', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {editingCell?.row === rowIndex && editingCell?.col === key ? (
                              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                <TextInput value={editValue} onChange={(e) => setEditValue(e.target.value)} size="small" style={{ flex: 1 }} />
                                <IconButton icon={CheckIcon} size="small" aria-label="保存" onClick={() => saveEdit(rowIndex, key)} />
                                <IconButton icon={XIcon} size="small" aria-label="取消" onClick={() => setEditingCell(null)} />
                              </div>
                            ) : (
                              <span onDoubleClick={() => startEdit(rowIndex, key, value)} style={{ cursor: 'pointer' }} title={String(value)}>
                                {value === null ? <span style={{ color: '#656d76', fontStyle: 'italic' }}>NULL</span> : String(value)}
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '16px', marginTop: '16px', border: '1px solid #d0d7de', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '14px', color: '#656d76' }}>显示 {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)} / 共 {total} 行</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button size="small" disabled={page === 1} onClick={() => setPage(p => p - 1)}>上一页</Button>
                  <span style={{ padding: '0 12px', lineHeight: '28px', fontSize: '14px' }}>{page} / {totalPages}</span>
                  <Button size="small" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>下一页</Button>
                </div>
              </div>
            </>
          ) : (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '48px', textAlign: 'center', border: '1px solid #d0d7de', color: '#656d76' }}>{selectedTable ? '表为空或无匹配结果' : '请选择一个表'}</div>
          )}
        </>
      ) : (
        <>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '24px', marginBottom: '24px', border: '1px solid #d0d7de' }}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', fontSize: '14px' }}>SQL 查询</label>
              <textarea value={sqlQuery} onChange={(e) => setSqlQuery(e.target.value)} style={{ width: '100%', height: '200px', padding: '12px', fontFamily: 'monospace', fontSize: '14px', border: '1px solid #d0d7de', borderRadius: '6px', outline: 'none', resize: 'vertical', backgroundColor: '#f6f8fa' }} />
            </div>
            <Button variant="primary" leadingVisual={PlayIcon} onClick={executeSQL} disabled={loading}>{loading ? '执行中...' : '执行查询'}</Button>
          </div>
          {queryResult && (
            <div style={{ backgroundColor: '#ffffff', borderRadius: '12px', padding: '24px', border: '1px solid #d0d7de' }}>
              <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>查询结果 ({queryResult.rowCount} 行)</h3>
              <div style={{ overflow: 'auto', maxHeight: '500px', border: '1px solid #d0d7de', borderRadius: '6px' }}>
                <pre style={{ margin: 0, padding: '16px', fontSize: '13px', fontFamily: 'monospace', backgroundColor: '#f6f8fa' }}>{JSON.stringify(queryResult.rows, null, 2)}</pre>
              </div>
            </div>
          )}
        </>
      )}

      {showInsertDialog && selectedTable && (
        <Dialog title={`插入数据到 ${selectedTable}`} onClose={() => setShowInsertDialog(false)} width="large">
          <div style={{ padding: '24px' }}>
            <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '16px' }}>
              {tables.find(t => t.name === selectedTable)?.columns?.map((col) => (
                <FormControl key={col.column_name} style={{ marginBottom: '16px' }}>
                  <FormControl.Label>{col.column_name} <span style={{ marginLeft: '8px', fontSize: '12px', color: '#656d76' }}>({col.data_type}){col.is_nullable === 'NO' && <span style={{ color: '#d1242f', marginLeft: '4px' }}>*</span>}</span></FormControl.Label>
                  <TextInput value={insertData[col.column_name] || ''} onChange={(e) => setInsertData({ ...insertData, [col.column_name]: e.target.value })} placeholder={col.column_default || ''} block />
                  {col.column_default && <FormControl.Caption>默认值: {col.column_default}</FormControl.Caption>}
                </FormControl>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <Button onClick={() => setShowInsertDialog(false)}>取消</Button>
              <Button variant="primary" onClick={async () => { const columns = Object.keys(insertData).filter(k => insertData[k]); const values = columns.map(k => `'${insertData[k].replace(/'/g, "''")}'`); const insertQuery = `INSERT INTO "${selectedTable}" (${columns.map(c => `"${c}"`).join(', ')}) VALUES (${values.join(', ')})`; try { const res = await fetch(`/api/databases/${params.id}/query`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: insertQuery }) }); if (res.ok) { setSuccess('插入成功'); setShowInsertDialog(false); setTimeout(() => { fetchTableData(); fetchTables() }, 500) } else { const data = await res.json(); setError(data.error) } } catch (err) { setError('插入失败') } }}>插入</Button>
            </div>
          </div>
        </Dialog>
      )}

      {showDeleteDialog && (
        <Dialog title="确认删除" onClose={() => setShowDeleteDialog(false)}>
          <div style={{ padding: '24px' }}>
            <p style={{ marginBottom: '24px' }}>确定要删除选中的 {selectedRows.size} 行数据吗？此操作不可撤销。</p>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <Button onClick={() => setShowDeleteDialog(false)}>取消</Button>
              <Button variant="danger" onClick={deleteSelectedRows}>删除</Button>
            </div>
          </div>
        </Dialog>
      )}

      {showStructureDialog && selectedTable && (
        <Dialog title={`表结构: ${selectedTable}`} onClose={() => setShowStructureDialog(false)} width="large">
          <div style={{ padding: '24px' }}>
            <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#ddf4ff', borderRadius: '6px', fontSize: '14px' }}>💡 提示：双击单元格可以编辑数据</div>
            <div style={{ overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ backgroundColor: '#f6f8fa' }}>
                  <tr>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>列名</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>类型</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>可空</th>
                    <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #d0d7de' }}>默认值</th>
                  </tr>
                </thead>
                <tbody>
                  {tables.find(t => t.name === selectedTable)?.columns?.map((col, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #d0d7de' }}>
                      <td style={{ padding: '12px', fontFamily: 'monospace', fontSize: '13px' }}>{col.column_name}</td>
                      <td style={{ padding: '12px', fontSize: '13px' }}>{col.data_type}</td>
                      <td style={{ padding: '12px', fontSize: '13px' }}>{col.is_nullable}</td>
                      <td style={{ padding: '12px', fontSize: '13px', fontFamily: 'monospace' }}>{col.column_default || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  )
}
