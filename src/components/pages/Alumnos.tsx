'use client'
import { marca } from '@/lib/brand'
import { renderPlantilla } from '@/lib/plantillas'
import { useState, useEffect, useRef } from 'react'
import { useAlumnos, usePagos, useMiProfesora, useHistorialCursos, useCuotasHistorial, useCursos, logActivity, apiHeaders } from '@/lib/hooks'
import { useAuth } from '@/lib/auth-context'
import { createClient } from '@/lib/supabase'
import { Skeleton } from '@/components/Skeleton'

function hoy() { return new Date().toISOString().split('T')[0] }
function fmtFecha(f: string) { if(!f)return'—'; const [y,m,d]=f.split('-'); return `${d}/${m}/${y}` }

const NIVELES = ['Básico','Intermedio','Advanced','Cambridge']
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
const COLORES = ['#652f8d','#2d7a4f','#1a6b8a','#c0392b','#b45309','#1B6B4A','#7d3aab','#2d5016','#5a3010','#1a4b8a']
const NIVEL_COL: Record<string,{bg:string,text:string}> = {
  'Básico':     {bg:'#FEF3CD',text:'#b45309'},
  'Intermedio': {bg:'#E0F0F7',text:'#1a6b8a'},
  'Advanced':   {bg:'#e6f4ec',text:'#2d7a4f'},
  'Cambridge':  {bg:'#f2e8f9',text:'#652f8d'},
}

const IS = { width:'100%', padding:'10px 12px', border:'1.5px solid var(--border)', borderRadius:'10px', fontSize:'14px', fontFamily:'Inter,sans-serif', outline:'none', color:'var(--text)', background:'var(--white)' } as const
const Input = ({value,onChange,type='text',placeholder=''}:any) => <input type={type} value={value} placeholder={placeholder} onChange={(e:any)=>onChange(e.target.value)} style={IS} />
const Loader = () => <Skeleton padding="24px" />
const SL = ({children,style}:any) => <div style={{fontSize:'11px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.07em',...style}}>{children}</div>
const BtnP = ({children,sm,onClick,style,disabled}:any) => <button onClick={onClick} disabled={disabled} style={{padding:sm?'9px 14px':'12px 20px',background:disabled?'#aaa':'var(--v)',color:'#fff',border:'none',borderRadius:'10px',fontSize:sm?'13px':'14px',fontWeight:600,cursor:disabled?'not-allowed':'pointer',...style}}>{children}</button>
const BtnG = ({children,sm,onClick,style}:any) => <button onClick={onClick} style={{padding:sm?'9px 14px':'12px 20px',background:'transparent',color:'var(--text2)',border:'1.5px solid var(--border)',borderRadius:'10px',fontSize:sm?'13px':'14px',fontWeight:600,cursor:'pointer',...style}}>{children}</button>
const BtnDanger = ({children,sm,onClick}:any) => <button onClick={onClick} style={{padding:sm?'7px 13px':'9px 14px',background:'var(--redl)',color:'var(--red)',border:'1.5px solid #f5c5c5',borderRadius:'10px',fontSize:sm?'12px':'13px',fontWeight:600,cursor:'pointer'}}>{children}</button>
const Badge = ({children,cls,style}:any) => { const s:Record<string,any>={'b-green':{bg:'var(--greenl)',c:'var(--green)'},'b-blue':{bg:'var(--bluel)',c:'var(--blue)'},'b-amber':{bg:'var(--amberl)',c:'var(--amber)'},'b-red':{bg:'var(--redl)',c:'var(--red)'},'b-purple':{bg:'var(--vl)',c:'var(--v)'}}; const t=s[cls]??s['b-purple']; return <span style={{display:'inline-flex',alignItems:'center',padding:'3px 10px',borderRadius:'20px',fontSize:'11.5px',fontWeight:600,background:t.bg,color:t.c,...style}}>{children}</span> }
const SearchBar = ({value,onChange}:any) => <div style={{position:'relative',marginBottom:'14px'}}><input type="text" value={value} onChange={(e:any)=>onChange(e.target.value)} placeholder="Buscar alumno..." style={{...IS,paddingLeft:'42px'}}/><svg style={{position:'absolute',left:'14px',top:'50%',transform:'translateY(-50%)',width:'16px',height:'16px'}} viewBox="0 0 20 20" fill="none" stroke="var(--text3)" strokeWidth="2"><circle cx="9" cy="9" r="6"/><path d="M15 15l3 3"/></svg></div>
const ListItem = ({children,onClick}:any) => <div onClick={onClick} style={{display:'flex',alignItems:'center',gap:'12px',padding:'14px 16px',background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'16px',marginBottom:'10px',cursor:'pointer'}} onMouseEnter={e=>(e.currentTarget.style.borderColor='var(--v)')} onMouseLeave={e=>(e.currentTarget.style.borderColor='var(--border)')}>{children}</div>
const Av = ({color,size,children}:any) => <div style={{width:size,height:size,borderRadius:Math.round(size*.32)+'px',background:color,display:'flex',alignItems:'center',justifyContent:'center',fontSize:size*.28+'px',fontWeight:700,color:'#fff',flexShrink:0}}>{children}</div>
const Kpi = ({val,label,color='var(--text)'}:any) => <div style={{background:'var(--white)',padding:'12px 8px',textAlign:'center'}}><div style={{fontSize:'18px',fontWeight:700,color}}>{val}</div><div style={{fontSize:'10px',color:'var(--text3)',marginTop:'2px'}}>{label}</div></div>
const TabBtn = ({children,active,onClick}:any) => <button onClick={onClick} style={{padding:'9px 16px',borderRadius:'20px',fontSize:'13px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:active?'var(--v)':'var(--border)',background:active?'var(--v)':'var(--white)',color:active?'#fff':'var(--text2)',whiteSpace:'nowrap'}}>{children}</button>
const Row2 = ({children}:any) => <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px'}}>{children}</div>
const Field2 = ({label,children}:any) => <div style={{marginBottom:'11px'}}><div style={{fontSize:'10.5px',fontWeight:600,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'3px'}}>{label}</div>{children}</div>
const FieldRO = ({label,value}:any) => <Field2 label={label}><div style={{padding:'8px 11px',border:'1.5px solid var(--border)',borderRadius:'10px',fontSize:'13px',background:'var(--bg)',color:'var(--text2)'}}>{value}</div></Field2>
const Card = ({children}:any) => <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'16px',padding:'18px',marginBottom:'14px'}}>{children}</div>
const Chevron = () => <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="var(--text3)" strokeWidth="2"><path d="M7 5l5 5-5 5"/></svg>
const ModalSheet = ({title,children,onClose}:any) => (
  <div style={{position:'fixed',inset:0,background:'rgba(20,0,40,.45)',display:'flex',alignItems:'flex-end',justifyContent:'center',zIndex:200}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <div style={{background:'var(--white)',borderRadius:'24px 24px 0 0',padding:'28px 20px 32px',width:'100%',maxWidth:'480px',maxHeight:'90vh',overflowY:'auto'}}>
      <div style={{width:'40px',height:'4px',background:'var(--border)',borderRadius:'2px',margin:'0 auto 20px'}} />
      <div style={{fontSize:'18px',fontWeight:700,marginBottom:'20px'}}>{title}</div>
      {children}
    </div>
  </div>
)


import { showToast } from '@/components/Toast'
import ImportarAlumnos from '@/components/ImportarAlumnos'
import { estadoPagoMes, type PagoAlumno } from '@/lib/pagos'

type Vista = 'lista' | 'detalle' | 'form' | 'baja' | 'bajas_historicas' | 'renovacion_matricula'

export default function Alumnos() {
  const { alumnos: todosAlumnos, loading, actualizar, agregar, recargar } = useAlumnos()
  const { usuario } = useAuth()
  const ocultarMontos = usuario?.rol === 'profesora' || usuario?.rol === 'coordinadora'
  // Reactivar un alumno implica cargar el monto de la deuda que trae —
  // por eso queda restringido a los roles que ya manejan montos (Coordinador
  // nunca ve montos en ningún otro lado de la app, ver ocultarMontos arriba).
  const puedeReactivar = usuario?.rol === 'director' || usuario?.rol === 'secretaria'
  const { miProfesora, loading: loadingProf } = useMiProfesora()

  // Si es profesora, mostrar solo alumnos de sus cursos
  const [alumnosDeProfesora, setAlumnosDeProfesora] = useState<string[]>([])
  useEffect(() => {
    if (usuario?.rol !== 'profesora' || !miProfesora) return
    const sb = createClient()
    sb.from('cursos').select('id').eq('profesora_id', miProfesora.id).then(({ data: cursosDatos }) => {
      if (!cursosDatos?.length) return
      const cursoIds = cursosDatos.map(c => c.id)
      sb.from('cursos_alumnos').select('alumno_id').in('curso_id', cursoIds).then(({ data }) => {
        const ids = [...new Set((data || []).map((r: any) => r.alumno_id))]
        setAlumnosDeProfesora(ids)
      })
    })
  }, [usuario?.rol, miProfesora?.id])

  const alumnos = usuario?.rol === 'profesora'
    ? todosAlumnos.filter(a => alumnosDeProfesora.includes(a.id))
    : todosAlumnos
  const [vista, setVista] = useState<Vista>('lista')
  const [selId, setSelId] = useState<string|null>(null)
  const [tab, setTab] = useState<'datos'|'pagos'>('datos')
  const [form, setForm] = useState<any>(null)
  const [formStep, setFormStep] = useState(0)
  const [guardando, setGuardando] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const [importarModal, setImportarModal] = useState(false)
  const [modalComprobante, setModalComprobante] = useState(false)
  const [comprobanteInfo, setComprobanteInfo] = useState<any>(null)
  const [busqueda, setBusqueda] = useState('')
  const [soloSinCurso, setSoloSinCurso] = useState(false)
  const [soloSinCuota, setSoloSinCuota] = useState(false)
  const [soloSinTel, setSoloSinTel] = useState(false)
  const [soloSinDni, setSoloSinDni] = useState(false)
  const [soloSinFecha, setSoloSinFecha] = useState(false)
  const [soloSinNota, setSoloSinNota] = useState(false)
  const [soloConNota, setSoloConNota] = useState(false)
  const [alumnosSinNota, setAlumnosSinNota] = useState<Set<string>>(new Set())
  const [alumnosConNota, setAlumnosConNota] = useState<Set<string>>(new Set())
  const [filtroPago, setFiltroPago] = useState<'todos'|'pagaron'|'no_pagaron'>('todos')
  const [mesFiltro, setMesFiltro] = useState(new Date().getMonth())
  const [alumnosSinCurso, setAlumnosSinCurso] = useState<Set<string>>(new Set())
  const [alumnosConPagoMes, setAlumnosConPagoMes] = useState<Set<string>>(new Set())

  const MESES_LISTA = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
  const mesActual = MESES_LISTA[new Date().getMonth()]
  const mesFiltroNombre = MESES_LISTA[mesFiltro]

  // Cargar pagos del mes, cursos y notas internas
  const cargarPagosYCursos = () => {
    if (!alumnos.length) return
    const sb = createClient()
    const anio = new Date().getFullYear()
    Promise.all([
      sb.from('pagos_alumnos').select('alumno_id, tipo, monto').eq('mes', mesFiltroNombre).eq('anio', anio),
      sb.from('cursos_alumnos').select('alumno_id'),
      sb.from('notas_alumnos').select('alumno_id'),
    ]).then(([pagosRes, cursosRes, notasRes]) => {
      const pagosPorAlumno: Record<string, PagoAlumno[]> = {}
      ;(pagosRes.data || []).forEach((r: any) => {
        if (!pagosPorAlumno[r.alumno_id]) pagosPorAlumno[r.alumno_id] = []
        pagosPorAlumno[r.alumno_id].push({ tipo: r.tipo, monto: r.monto })
      })
      const conCuotaSaldada = new Set(
        Object.keys(pagosPorAlumno).filter(id => {
          const a = alumnos.find(x => x.id === id)
          return estadoPagoMes(pagosPorAlumno[id], { esClaseParticular: !!a?.tarifa_clase }) === 'pagado'
        })
      )
      setAlumnosConPagoMes(conCuotaSaldada)
      const conCurso = new Set((cursosRes.data || []).map((r: any) => r.alumno_id))
      setAlumnosSinCurso(new Set(alumnos.map(a => a.id).filter(id => !conCurso.has(id))))
      const conNota = new Set((notasRes.data || []).map((r: any) => r.alumno_id))
      setAlumnosSinNota(new Set(alumnos.map(a => a.id).filter(id => !conNota.has(id))))
      setAlumnosConNota(conNota)
    }).catch(() => {})
  }

  useEffect(() => { cargarPagosYCursos() }, [mesFiltro, alumnos.length])

  // Refrescar lista cuando se registra un pago individual
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail
      // Agregar inmediatamente al set para que el filtro se actualice al instante
      if (detail?.alumno_id) setAlumnosConPagoMes(prev => new Set([...prev, detail.alumno_id]))
    }
    window.addEventListener('pago-registrado', handler)
    return () => window.removeEventListener('pago-registrado', handler)
  }, [])
  const [modalPago, setModalPago] = useState(false)
  const [motivoBaja, setMotivoBaja] = useState('')
  const [motivoLibre, setMotivoLibre] = useState('')
  const [guardandoBaja, setGuardandoBaja] = useState(false)
  const [bajas, setBajas] = useState<any[]>([])
  const [loadingBajas, setLoadingBajas] = useState(false)
  // Filtros para vista bajas_historicas (deben estar al nivel del componente — regla de hooks)
  const [filtroAnio, setFiltroAnio] = useState<string>(new Date().getFullYear().toString())
  const [filtroMes, setFiltroMes]   = useState<string>('todos')
  const [filtroMotivo, setFiltroMotivo] = useState<string>('todos')
  const [filtroRangoEdad, setFiltroRangoEdad] = useState<string>('todos')
  const [edadesPorAlumno, setEdadesPorAlumno] = useState<Record<string, number | null>>({})
  // Datos para los indicadores de decisión (alumnos, cursos, profesoras, totales de bajas)
  const [indicadoresDatos, setIndicadoresDatos] = useState<any>(null)
  // Reactivación de alumno dado de baja
  const [bajaAReactivar, setBajaAReactivar] = useState<any>(null) // fila de bajas_alumnos seleccionada, o null si el modal está cerrado
  const [cursoReactivar, setCursoReactivar] = useState('')
  const [montoDeudaReactivar, setMontoDeudaReactivar] = useState('')
  const [guardandoReactivacion, setGuardandoReactivacion] = useState(false)
  const { cursos: cursosParaReactivar } = useCursos()
  const [pago, setPago] = useState({ mes: MESES[new Date().getMonth()], anio: new Date().getFullYear(), monto: 0, metodo:'Efectivo', fecha_pago: new Date().toISOString().split('T')[0], observaciones:'' })

  const [renovacionMes, setRenovacionMes] = useState(new Date().getMonth())
  const [renovacionAnio, setRenovacionAnio] = useState(new Date().getFullYear())
  const [renovacionMonto, setRenovacionMonto] = useState('')
  const [renovacionMetodo, setRenovacionMetodo] = useState('Efectivo')
  const [renovacionSeleccionados, setRenovacionSeleccionados] = useState<Set<string>>(new Set())
  const [renovacionAplicando, setRenovacionAplicando] = useState(false)
  const [renovacionResultado, setRenovacionResultado] = useState<{ok:number;err:number}|null>(null)

  const puedeVerPagos = ['director','secretaria'].includes(usuario?.rol||'')
  const puedeEditar = usuario?.rol !== 'profesora'
  const selLive = alumnos.find(a => a.id === selId)
  const selRef = useRef<any>(null)
  if (selLive) selRef.current = selLive
  const sel = selLive ?? selRef.current

  const irADetalle = (id: string) => { setSelId(id); setTab('datos'); setVista('detalle') }
  const irALista = () => { setSelId(null); setVista('lista') }

  // ── Exportar lista de alumnos ────────────────────────────────────────────
  const exportarNotas = async () => {
    const ids = filtrados.map((a: any) => a.id)
    if (!ids.length) return
    try {
      // Traer notas y cursos en paralelo
      const [notasRes, cursosRes] = await Promise.all([
        fetch(`/api/notas-alumnos?alumno_ids=${ids.join(',')}`, { headers: apiHeaders() }),
        createClient().from('cursos_alumnos')
          .select('alumno_id, cursos(nombre)')
          .in('alumno_id', ids)
      ])
      const notasJson = await notasRes.json()
      if (notasJson.error) { alert('Error al traer notas: ' + notasJson.error); return }
      const notas = notasJson.data || []

      // Mapa alumno_id → nombre del curso
      const mapCurso: Record<string, string> = {}
      ;(cursosRes.data || []).forEach((r: any) => {
        mapCurso[r.alumno_id] = r.cursos?.nombre || '—'
      })

      const rows = filtrados.map((a: any) => {
        const notasAlumno = notas.filter((n: any) => n.alumno_id === a.id)
        const ultimaNota  = notasAlumno[0]
        return [
          `${a.apellido}, ${a.nombre}`,
          mapCurso[a.id] || '—',
          ultimaNota?.autor || '—',
          ultimaNota?.texto?.replace(/\n/g, ' ') || '',
          notasAlumno.length.toString(),
        ]
      })

      const headers = ['Alumno', 'Curso', 'Autor última nota', 'Última nota', 'Total notas']
      const bom = '\uFEFF'
      const csv = bom + [headers, ...rows]
        .map((row: any[]) => row.map((v: any) => `"${String(v||'').replace(/"/g, '""')}"`).join(','))
        .join('\n')
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `notas-internas-${new Date().toLocaleDateString('es-AR').replace(/\//g,'-')}.csv`
      link.click()
      URL.revokeObjectURL(url)
    } catch(e: any) { alert('Error al exportar: ' + e.message) }
  }

  const exportarPDF = () => {
    const fecha = new Date().toLocaleDateString('es-AR', { day:'2-digit', month:'long', year:'numeric' })
    const filas = filtrados.map((a:any) => {
      const pagado = alumnosConPagoMes.has(a.id)
      return `<tr>
        <td>${a.apellido}, ${a.nombre}</td>
        <td>${a.nivel || '—'}</td>
        ${!ocultarMontos ? `<td>${a.tarifa_clase ? '$'+a.tarifa_clase.toLocaleString('es-AR')+'/clase' : (a.cuota_mensual ? '$' + a.cuota_mensual.toLocaleString('es-AR') : '—')}</td>` : ''}
        <td style="color:${pagado?'#2d7a4f':'#c0392b'};font-weight:600">${pagado ? '✓ Pagó' : '✗ Debe'}</td>
        <td>${a.es_menor && a.padre_dni ? a.padre_dni + ' (tutor)' : a.dni || '—'}</td>
      </tr>`
    }).join('')
    const filtroLabel = [
      busqueda ? `Búsqueda: "${busqueda}"` : '',
      soloSinCurso ? 'Sin curso' : '',
      soloSinCuota ? 'Sin cuota' : '',
      filtroPago !== 'todos' ? (filtroPago === 'pagaron' ? `Pagaron ${mesFiltroNombre}` : `Deben ${mesFiltroNombre}`) : '',
    ].filter(Boolean).join(' · ')
    const win = window.open('', '_blank')!
    win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Alumnos</title>
    <style>
      body{font-family:Arial,sans-serif;padding:32px;color:#1a1020}
      h1{font-size:22px;font-weight:800;color:${marca().color};margin:0 0 4px}
      .sub{font-size:13px;color:#888;margin-bottom:24px}
      table{width:100%;border-collapse:collapse;font-size:13px}
      th{background:${marca().color};color:#fff;padding:9px 12px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
      td{padding:8px 12px;border-bottom:1px solid #f0edf5}
      tr:nth-child(even) td{background:#faf7fd}
      .total{margin-top:16px;font-size:13px;color:#888}
      @media print{body{padding:16px}}
    </style></head><body>
    <h1>Lista de alumnos</h1>
    <div class="sub">${fecha}${filtroLabel ? ' · ' + filtroLabel : ''}</div>
    <table>
      <thead><tr><th>Alumno</th><th>Nivel</th>${!ocultarMontos ? '<th>Cuota</th>' : ''}<th>${mesFiltroNombre}</th><th>DNI</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
    <div class="total">${filtrados.length} alumno${filtrados.length!==1?'s':''} · Generado por EduGest</div>
    <script>window.onload=()=>window.print()<\/script></body></html>`)
    win.document.close()
  }

  const exportarExcel = async () => {
    const ids = filtrados.map((a: any) => a.id)
    let mapCurso: Record<string, string> = {}
    if (ids.length) {
      try {
        const { data } = await createClient()
          .from('cursos_alumnos')
          .select('alumno_id, cursos(nombre)')
          .in('alumno_id', ids)
        ;(data || []).forEach((r: any) => {
          mapCurso[r.alumno_id] = r.cursos?.nombre || '—'
        })
      } catch { /* si falla, se exporta con Curso vacío */ }
    }

    const headers = ocultarMontos
      ? ['Apellido', 'Nombre', 'Nivel', 'Curso', mesFiltroNombre, 'DNI', 'Email', 'Fecha nacimiento']
      : ['Apellido', 'Nombre', 'Nivel', 'Curso', 'Cuota mensual', mesFiltroNombre, 'DNI', 'Email', 'Fecha nacimiento']
    const rows = filtrados.map((a:any) => ocultarMontos
      ? [a.apellido, a.nombre, a.nivel || '', mapCurso[a.id] || '—', alumnosConPagoMes.has(a.id) ? 'Pagó' : 'Debe', (a.es_menor && a.padre_dni ? a.padre_dni : a.dni) || '', a.email || '', a.fecha_nacimiento || '']
      : [a.apellido, a.nombre, a.nivel || '', mapCurso[a.id] || '—', a.tarifa_clase ? `${a.tarifa_clase}/clase` : (a.cuota_mensual || 0), alumnosConPagoMes.has(a.id) ? 'Pagó' : 'Debe', (a.es_menor && a.padre_dni ? a.padre_dni : a.dni) || '', a.email || '', a.fecha_nacimiento || '']
    )
    const bom = '\uFEFF'
    const csv = bom + [headers, ...rows]
      .map((row:any[]) => row.map((v:any) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `alumnos-${mesFiltroNombre.toLowerCase()}-${new Date().getFullYear()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }
  const irABaja = () => { setMotivoBaja(''); setMotivoLibre(''); setVista('baja') }
  const irABajasHistoricas = async () => {
    setVista('bajas_historicas')
    setLoadingBajas(true)
    const sb = createClient()
    const { data } = await sb.from('bajas_alumnos').select('*').order('fecha_baja', { ascending: false })
    // Las bajas reactivadas (el alumno volvió) quedan en la base para auditoría,
    // pero no deben contar en ningún reporte ni aparecer en el listado —
    // por eso se filtran acá, antes de que lleguen a los cálculos de abajo.
    setBajas((data || []).filter((b: any) => !b.reactivado))
    // Traer edad/fecha_nacimiento actual de los alumnos (activos o no) para poder
    // clasificar las bajas por rango de edad. Si el alumno fue eliminado
    // definitivamente de la tabla alumnos, se usa el nombre del curso como fallback.
    const alumnoIds = [...new Set((data || []).map((b: any) => b.alumno_id).filter(Boolean))]
    if (alumnoIds.length > 0) {
      const [{ data: alumnosData }, { data: cursosData }, { data: cursosAlumnosData }, { data: profData }] = await Promise.all([
        sb.from('alumnos').select('id, edad, fecha_nacimiento, fecha_alta, activo'),
        sb.from('cursos').select('id, nombre, profesora_id'),
        sb.from('cursos_alumnos').select('alumno_id, curso_id'),
        sb.from('profesoras').select('id, nombre, apellido'),
      ])
      const mapa: Record<string, number | null> = {}
      ;(alumnosData || []).forEach((a: any) => {
        let edad: number | null = a.edad || null
        if (!edad && a.fecha_nacimiento) {
          const nac = new Date(a.fecha_nacimiento + 'T12:00:00')
          const hoy = new Date()
          edad = hoy.getFullYear() - nac.getFullYear()
          const noCumplioAun = hoy.getMonth() < nac.getMonth() || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate())
          if (noCumplioAun) edad--
        }
        mapa[a.id] = edad
      })
      setEdadesPorAlumno(mapa)
      setIndicadoresDatos({
        alumnos: alumnosData || [],
        cursos: cursosData || [],
        cursosAlumnos: cursosAlumnosData || [],
        profesoras: profData || [],
        bajasTotales: (data || []).length,
        reactivadas: (data || []).filter((b: any) => b.reactivado).length,
      })
    } else {
      setEdadesPorAlumno({})
    }
    setLoadingBajas(false)
  }
  const irAFormNuevo = () => {
    setForm({
      nombre:'', apellido:'', dni:'', edad:0, fecha_nacimiento:'',
      fecha_alta: new Date().toISOString().split('T')[0],
      matricula:0, telefono:'', email:'', nivel:'Básico', cuota_mensual:0,
      es_menor:false, padre_nombre:'', padre_telefono:'', padre_email:'', padre_dni:'',
      color: COLORES[alumnos.length % COLORES.length],
      instituto_id: usuario?.instituto_id || null,
    })
    setFormStep(0)
    setVista('form')
  }
  const irAFormEditar = () => { if (sel) { setForm({...sel}); setFormStep(0); setVista('form') } }

  // Normalizar teléfono al formato wa.me (+54 9 11 XXXXXXXX)
  const normalizarTel = (tel: string) => {
    if (!tel) return ''
    let t = tel.replace(/\D/g, '')
    if (t.startsWith('0')) t = t.slice(1)
    if (t.startsWith('54')) t = t.slice(2)
    if (t.startsWith('9') && t.length > 10) t = t.slice(1)
    return '549' + t
  }
  const abrirWS = (tel: string, msg: string) => {
    const num = normalizarTel(tel)
    if (!num || num.length < 12) { showToast('No hay teléfono cargado para este contacto', 'warning'); return }
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  const guardar = async () => {
    if (!form?.nombre?.trim() || !form?.apellido?.trim()) {
      return showToast('Nombre y apellido son obligatorios', 'warning')
    }
    setGuardando(true)
    const { id, activo, ...datos } = form

    // Garantizar instituto_id siempre presente — fallback al usuario actual
    if (!datos.instituto_id && usuario?.instituto_id) {
      datos.instituto_id = usuario.instituto_id
    }

    // Timeout de seguridad — solo navega si no hubo respuesta, nunca confirma guardado
    const t = setTimeout(() => {
      setGuardando(false)
      showToast('La operación tardó demasiado. Revisá si se guardó.', 'error')
      irALista()
    }, 12000)

    try {
      if (!id) {
        // ── CREAR NUEVO ALUMNO ──
        const nuevo = await agregar(datos)
        clearTimeout(t)
        if (nuevo) {
          // La matrícula se guarda como referencia en el alumno pero NO se registra
          // automáticamente como pago — se cobra manualmente desde el módulo de Pagos
          showToast(`✓ ${datos.nombre} ${datos.apellido} creado correctamente`)
          const nuevoId = (nuevo as any).id

          // Comprobante de inscripción: se abre automáticamente (para guardar/imprimir)
          // y, si hay teléfono cargado, se ofrece enviarlo por WhatsApp al padre/alumno
          const urlComprobante = `${window.location.origin}/api/comprobante-inscripcion/${nuevoId}`
          window.open(urlComprobante, '_blank')

          const contacto = datos.es_menor ? (datos.padre_nombre || 'familia') : datos.nombre
          const telContacto = datos.es_menor ? datos.padre_telefono : datos.telefono
          const tel = normalizarTel(telContacto || '')
          if (tel && tel.length >= 12) {
            const msg = renderPlantilla('bienvenida', { alumno: `${datos.nombre} ${datos.apellido}`, nivel: datos.nivel, link: urlComprobante })
            setComprobanteInfo({ tel: telContacto, msg })
            setModalComprobante(true)
          }

          irADetalle(nuevoId)
        } else {
          showToast('No se pudo crear el alumno. Revisá los datos o la conexión.', 'error')
          irALista()
        }
      } else {
        // ── EDITAR ALUMNO EXISTENTE ──
        // actualizar() del hook ya llama /api/actualizar-alumno internamente
        const ok = await actualizar(id, datos)
        clearTimeout(t)
        if (ok) {
          showToast(`✓ Cambios guardados`)
        } else {
          showToast('Error al guardar los cambios', 'error')
        }
        irADetalle(id)
      }
    } catch (e) {
      clearTimeout(t)
      console.error('[guardar alumno]', e)
      showToast('Error inesperado al guardar', 'error')
      if (id) irADetalle(id)
      else irALista()
    }
    setGuardando(false)
  }

  const registrarBaja = async () => {
    if (!motivoBaja) return showToast('Seleccioná un motivo', 'warning')
    if (motivoBaja === 'Otro' && !motivoLibre.trim()) return showToast('Escribí el motivo de la baja', 'warning')
    if (!sel) return
    setGuardandoBaja(true)
    const sb = createClient()
    try {
      // Obtener nombre del curso actual del alumno
      const { data: cursoData } = await sb
        .from('cursos_alumnos')
        .select('cursos(nombre)')
        .eq('alumno_id', sel.id)
        .limit(1)
        .single()
      const cursoNombre = (cursoData as any)?.cursos?.nombre || '—'

      // Edad del alumno AL MOMENTO de la baja — se guarda fija en el registro
      // para que el reporte de "Bajas históricas" no la recalcule más adelante
      // (si no, un alumno dado de baja como Teen podría aparecer como Adulto
      // años después, cuando se mira el histórico).
      let edadAlBaja: number | null = (sel as any).edad || null
      if (!edadAlBaja && (sel as any).fecha_nacimiento) {
        const nac = new Date((sel as any).fecha_nacimiento + 'T12:00:00')
        const hoy = new Date()
        edadAlBaja = hoy.getFullYear() - nac.getFullYear()
        const noCumplioAun = hoy.getMonth() < nac.getMonth() || (hoy.getMonth() === nac.getMonth() && hoy.getDate() < nac.getDate())
        if (noCumplioAun) edadAlBaja--
      }

      const bajaInsert: any = {
        alumno_id:    sel.id,
        alumno_nombre: sel.nombre,
        alumno_apellido: sel.apellido,
        curso_nombre: cursoNombre,
        nivel:        sel.nivel,
        cuota_mensual: sel.cuota_mensual,
        motivo:       motivoBaja === 'Otro' ? motivoLibre : motivoBaja,
        fecha_baja:   new Date().toISOString().split('T')[0],
        edad_al_baja: edadAlBaja,
      }

      let bajasRes = await sb.from('bajas_alumnos').insert(bajaInsert)
      // Si la columna edad_al_baja no existe todavía (migración pendiente),
      // reintentar sin ella para no bloquear el registro de la baja
      if (bajasRes.error?.code === '42703') {
        const { edad_al_baja, ...sinEdad } = bajaInsert
        bajasRes = await sb.from('bajas_alumnos').insert(sinEdad)
      }

      const [, alumnoRes] = await Promise.all([
        sb.from('cursos_alumnos').delete().eq('alumno_id', sel.id),
        sb.from('alumnos').update({ activo: false }).eq('id', sel.id),
      ])
      if (bajasRes.error) throw new Error('Error registrando baja: ' + bajasRes.error.message)
      if (alumnoRes.error) throw new Error('Error desactivando alumno: ' + alumnoRes.error.message)
      logActivity('Dio de baja alumno', 'Alumnos', `${sel.nombre} ${sel.apellido} — ${motivoBaja === 'Otro' ? motivoLibre : motivoBaja}`)
      await recargar()
      setSelId(null)
      setVista('lista')
    } catch (e: any) {
      console.error('[registrarBaja]', e)
      showToast('Error al registrar la baja: ' + (e?.message || 'Error desconocido'), 'error')
    }
    setGuardandoBaja(false)
  }

  // Abre el modal de reactivación para una fila del listado de bajas históricas
  const abrirReactivar = (baja: any) => {
    setBajaAReactivar(baja)
    setCursoReactivar('')
    setMontoDeudaReactivar('')
  }

  const confirmarReactivacion = async () => {
    if (!bajaAReactivar) return
    if (!cursoReactivar) return showToast('Elegí el curso al que vuelve el alumno', 'warning')
    setGuardandoReactivacion(true)
    try {
      const res = await window.fetch('/api/reactivar-alumno', {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify({
          baja_id: bajaAReactivar.id,
          alumno_id: bajaAReactivar.alumno_id,
          curso_id: cursoReactivar,
          monto_deuda: montoDeudaReactivar ? Number(montoDeudaReactivar) : 0,
        }),
      })
      const json = await res.json()
      if (json.error) {
        showToast(json.error, 'error')
        setGuardandoReactivacion(false)
        return
      }
      logActivity('Reactivó alumno', 'Alumnos', `${bajaAReactivar.alumno_nombre} ${bajaAReactivar.alumno_apellido}${montoDeudaReactivar ? ` — deuda $${montoDeudaReactivar}` : ''}`)
      showToast(`✓ ${bajaAReactivar.alumno_nombre} ${bajaAReactivar.alumno_apellido} reactivado`)
      // Sacarlo de la lista local de bajas — ya no debe contar en los reportes
      setBajas(prev => prev.filter(b => b.id !== bajaAReactivar.id))
      setIndicadoresDatos((prev: any) => prev ? { ...prev, reactivadas: prev.reactivadas + 1 } : prev)
      setBajaAReactivar(null)
      await recargar()
    } catch (e: any) {
      console.error('[confirmarReactivacion]', e)
      showToast('Error al reactivar: ' + (e?.message || 'Error desconocido'), 'error')
    }
    setGuardandoReactivacion(false)
  }

  const eliminar = async () => {
    if (!selId) return
    setConfirmDelete(false)
    setEliminando(true)
    const sb = createClient()
    // BUGFIX (jul-2026): antes navegaba a la lista ANTES de confirmar el
    // resultado del update, sin chequear error. Si la desactivación fallaba
    // en el backend, el usuario ya estaba en la lista creyendo que el
    // alumno fue eliminado, sin ningún aviso — el alumno seguía activo.
    const { error } = await sb.from('alumnos').update({ activo: false }).eq('id', selId)
    setEliminando(false)
    if (error) {
      showToast('❌ No se pudo eliminar el alumno: ' + error.message, 'error')
      return
    }
    irALista()
    recargar().catch(() => {})
  }

  const filtrados = alumnos.filter(a => {
    const matchBusq = !busqueda || `${a.nombre} ${a.apellido} ${a.nivel} ${a.dni||''}`.toLowerCase().includes(busqueda.toLowerCase())
    const matchSinCurso = !soloSinCurso || alumnosSinCurso.has(a.id)
    const matchSinCuota = !soloSinCuota || ((!a.cuota_mensual || a.cuota_mensual === 0) && !a.tarifa_clase)
    const matchSinTel = !soloSinTel || (!a.telefono && !a.padre_telefono)
    const matchSinDni = !soloSinDni || (!a.dni)
    const matchSinFecha = !soloSinFecha || (!a.fecha_nacimiento)
    const matchPago = filtroPago === 'todos' ? true
      : filtroPago === 'pagaron' ? alumnosConPagoMes.has(a.id)
      : !alumnosConPagoMes.has(a.id)
    const matchSinNota  = !soloSinNota  || alumnosSinNota.has(a.id)
    const matchConNota  = !soloConNota  || alumnosConNota.has(a.id)
    // No mostrar alumnos cuya fecha_alta sea posterior al mes visualizado
    const primerDiaMesFiltro = new Date(new Date().getFullYear(), mesFiltro, 1)
    const matchFechaAlta = !a.fecha_alta || new Date(a.fecha_alta + 'T12:00:00') <= new Date(primerDiaMesFiltro.getFullYear(), primerDiaMesFiltro.getMonth() + 1, 0)
    return matchBusq && matchSinCurso && matchSinCuota && matchSinTel && matchSinDni && matchSinFecha && matchSinNota && matchConNota && matchPago && matchFechaAlta
  })

  // No bloquear con loading — mostrar contenido aunque esté cargando

  // ── LISTA ──
  if (vista === 'lista') return (
    <div className="fade-in">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'14px'}}>
        <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
          <SL>{alumnos.length} alumnos</SL>
          {puedeVerPagos && (
            <span style={{padding:'2px 9px',borderRadius:'20px',fontSize:'11px',fontWeight:600,background:'var(--vl)',color:'var(--v)',border:'1px solid #d4a8e8'}}>
              {mesFiltroNombre}
            </span>
          )}
        </div>
        <div style={{display:'flex',gap:'8px'}}>
          {(usuario?.rol === 'director' || usuario?.rol === 'secretaria') && (
            <button onClick={() => { setRenovacionSeleccionados(new Set()); setRenovacionResultado(null); setRenovacionMonto(''); setVista('renovacion_matricula') }} style={{padding:'9px 14px',background:'var(--white)',color:'#652f8d',border:'1.5px solid ' + marca().color + '',borderRadius:'10px',fontSize:'13px',fontWeight:600,cursor:'pointer',display:'flex',alignItems:'center',gap:'5px'}}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 9V7a5 5 0 00-10 0v2M5 9h10l1 9H4L5 9z"/></svg>
              Matrícula
            </button>
          )}
          {puedeEditar && (
            <button onClick={irABajasHistoricas} style={{padding:'9px 14px',background:'var(--white)',color:'var(--text2)',border:'1.5px solid var(--border)',borderRadius:'10px',fontSize:'13px',fontWeight:600,cursor:'pointer',display:'flex',alignItems:'center',gap:'5px'}}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 10a7 7 0 1014 0A7 7 0 003 10zM10 7v3l2 2"/></svg>
              Bajas
            </button>
          )}
          {puedeEditar && (
            <button onClick={() => setImportarModal(true)} style={{padding:'9px 14px',background:'var(--white)',color:'var(--text2)',border:'1.5px solid var(--border)',borderRadius:'10px',fontSize:'13px',fontWeight:600,cursor:'pointer',display:'flex',alignItems:'center',gap:'5px'}}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 2v12M5 9l5 5 5-5"/><rect x="3" y="15" width="14" height="2" rx="1"/></svg>
              Importar Excel
            </button>
          )}
          {puedeEditar && <BtnP sm onClick={irAFormNuevo}>+ Nuevo alumno</BtnP>}
        </div>
      </div>
      <SearchBar value={busqueda} onChange={setBusqueda} />

      {/* Filtro por estado de pago */}
      {puedeVerPagos && (
        <div style={{marginBottom:'12px'}}>
          <div style={{display:'flex',gap:'6px',alignItems:'center',marginBottom:'8px',flexWrap:'wrap'}}>
            <select value={mesFiltro} onChange={e=>setMesFiltro(+e.target.value)}
              style={{padding:'6px 10px',borderRadius:'20px',fontSize:'12px',fontWeight:600,border:'1.5px solid var(--border)',background:'var(--white)',color:'var(--text2)',cursor:'pointer',outline:'none'}}>
              {MESES_LISTA.map((m,i)=><option key={m} value={i}>{m}</option>)}
            </select>
            {(['todos','pagaron','no_pagaron'] as const).map(f => {
              const labels = {todos:'Todos',pagaron:'✓ Pagaron',no_pagaron:'✗ Sin pago'}
              const colors = {
                todos:{active:'var(--v)',bg:'var(--vl)',border:'var(--v)'},
                pagaron:{active:'var(--green)',bg:'var(--greenl)',border:'var(--green)'},
                no_pagaron:{active:'var(--red)',bg:'var(--redl)',border:'#f5c5c5'},
              }
              const c = colors[f]
              const activo = filtroPago === f
              return (
                <button key={f} onClick={() => setFiltroPago(f)} style={{padding:'6px 12px',borderRadius:'20px',fontSize:'12px',fontWeight:600,cursor:'pointer',border:`1.5px solid ${activo?c.border:'var(--border)'}`,background:activo?c.bg:'var(--white)',color:activo?c.active:'var(--text2)',transition:'all .15s'}}>
                  {labels[f]}
                </button>
              )
            })}
          </div>
          {filtroPago !== 'todos' && (
            <div style={{fontSize:'12px',color:'var(--text3)'}}>
              {filtrados.length} alumno{filtrados.length!==1?'s':''} · {mesFiltroNombre} {new Date().getFullYear()}
              <button onClick={() => setFiltroPago('todos')} style={{marginLeft:'8px',fontSize:'12px',color:'var(--text3)',background:'none',border:'none',cursor:'pointer'}}>✕ Limpiar</button>
            </div>
          )}
        </div>
      )}

      {/* Filtros rapidos */}
      <div style={{display:'flex',gap:'8px',marginBottom:'14px',alignItems:'center',flexWrap:'wrap'}}>
        <button onClick={() => setSoloSinCurso(!soloSinCurso)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'7px 14px',borderRadius:'20px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:soloSinCurso?'var(--amber)':'var(--border)',background:soloSinCurso?'var(--amberl)':'var(--white)',color:soloSinCurso?'var(--amber)':'var(--text2)',transition:'all .15s'}}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="8"/><path d="M10 6v4M10 14h.01"/></svg>
          Sin curso
          {alumnosSinCurso.size > 0 && <span style={{background:soloSinCurso?'var(--amber)':'var(--border)',color:soloSinCurso?'#fff':'var(--text2)',borderRadius:'20px',padding:'1px 7px',fontSize:'11px',fontWeight:700}}>{alumnosSinCurso.size}</span>}
        </button>
        {!ocultarMontos && <button onClick={() => setSoloSinCuota(!soloSinCuota)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'7px 14px',borderRadius:'20px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:soloSinCuota?'var(--red)':'var(--border)',background:soloSinCuota?'var(--redl)':'var(--white)',color:soloSinCuota?'var(--red)':'var(--text2)',transition:'all .15s'}}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2H4a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"/><path d="M14 2v6h6"/></svg>
          Sin cuota
          {alumnos.filter((a:any) => (!a.cuota_mensual || a.cuota_mensual === 0) && !a.tarifa_clase).length > 0 && (
            <span style={{background:soloSinCuota?'var(--red)':'var(--border)',color:soloSinCuota?'#fff':'var(--text2)',borderRadius:'20px',padding:'1px 7px',fontSize:'11px',fontWeight:700}}>
              {alumnos.filter((a:any) => (!a.cuota_mensual || a.cuota_mensual === 0) && !a.tarifa_clase).length}
            </span>
          )}
        </button>}
        <button onClick={() => setSoloSinTel(!soloSinTel)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'7px 14px',borderRadius:'20px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:soloSinTel?'#1a6b8a':'var(--border)',background:soloSinTel?'#e0f0f7':'var(--white)',color:soloSinTel?'#1a6b8a':'var(--text2)',transition:'all .15s'}}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 4a1 1 0 011-1h3l1 4-2 1a11 11 0 005 5l1-2 4 1v3a1 1 0 01-1 1C7 16 4 10 3 4z"/></svg>
          Sin teléfono
          {alumnos.filter((a:any) => !a.telefono && !a.padre_telefono).length > 0 && (
            <span style={{background:soloSinTel?'#1a6b8a':'var(--border)',color:soloSinTel?'#fff':'var(--text2)',borderRadius:'20px',padding:'1px 7px',fontSize:'11px',fontWeight:700}}>
              {alumnos.filter((a:any) => !a.telefono && !a.padre_telefono).length}
            </span>
          )}
        </button>
        <button onClick={() => setSoloSinDni(!soloSinDni)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'7px 14px',borderRadius:'20px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:soloSinDni?'#652f8d':'var(--border)',background:soloSinDni?'var(--vl)':'var(--white)',color:soloSinDni?'var(--v)':'var(--text2)',transition:'all .15s'}}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="4" width="16" height="12" rx="2"/><path d="M6 9h4M6 12h7"/></svg>
          Sin DNI
          {alumnos.filter((a:any) => !a.dni).length > 0 && (
            <span style={{background:soloSinDni?'var(--v)':'var(--border)',color:soloSinDni?'#fff':'var(--text2)',borderRadius:'20px',padding:'1px 7px',fontSize:'11px',fontWeight:700}}>
              {alumnos.filter((a:any) => !a.dni).length}
            </span>
          )}
        </button>
        <button onClick={() => setSoloSinFecha(!soloSinFecha)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'7px 14px',borderRadius:'20px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:soloSinFecha?'#1a6b8a':'var(--border)',background:soloSinFecha?'#e0f0f7':'var(--white)',color:soloSinFecha?'#1a6b8a':'var(--text2)',transition:'all .15s'}}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="14" height="13" rx="2"/><path d="M7 2v3M13 2v3M3 9h14"/></svg>
          Sin fecha de nac.
          {alumnos.filter((a:any) => !a.fecha_nacimiento).length > 0 && (
            <span style={{background:soloSinFecha?'#1a6b8a':'var(--border)',color:soloSinFecha?'#fff':'var(--text2)',borderRadius:'20px',padding:'1px 7px',fontSize:'11px',fontWeight:700}}>
              {alumnos.filter((a:any) => !a.fecha_nacimiento).length}
            </span>
          )}
        </button>
        <button onClick={() => setSoloSinNota(!soloSinNota)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'7px 14px',borderRadius:'20px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:soloSinNota?'#b45309':'var(--border)',background:soloSinNota?'var(--amberl)':'var(--white)',color:soloSinNota?'var(--amber)':'var(--text2)',transition:'all .15s'}}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h12v10a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/><path d="M8 9h4M8 12h2"/><path d="M8 4V2M12 4V2"/></svg>
          Sin nota interna
          {alumnosSinNota.size > 0 && (
            <span style={{background:soloSinNota?'var(--amber)':'var(--border)',color:soloSinNota?'#fff':'var(--text2)',borderRadius:'20px',padding:'1px 7px',fontSize:'11px',fontWeight:700}}>
              {alumnosSinNota.size}
            </span>
          )}
        </button>
        <button onClick={() => setSoloConNota(!soloConNota)} style={{display:'flex',alignItems:'center',gap:'6px',padding:'7px 14px',borderRadius:'20px',fontSize:'12.5px',fontWeight:600,cursor:'pointer',border:'1.5px solid',borderColor:soloConNota?'#2d7a4f':'var(--border)',background:soloConNota?'var(--greenl)':'var(--white)',color:soloConNota?'var(--green)':'var(--text2)',transition:'all .15s'}}>
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h12v10a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/><path d="M8 9h4M8 12h2"/><path d="M8 4V2M12 4V2"/><path d="M13 7l-4 4-2-2" stroke="currentColor" strokeWidth="2.5"/></svg>
          Con nota interna
          {alumnosConNota.size > 0 && (
            <span style={{background:soloConNota?'var(--green)':'var(--border)',color:soloConNota?'#fff':'var(--text2)',borderRadius:'20px',padding:'1px 7px',fontSize:'11px',fontWeight:700}}>
              {alumnosConNota.size}
            </span>
          )}
        </button>
        {(soloSinCurso || soloSinCuota || soloSinTel || soloSinDni || soloSinFecha) && (
          <button onClick={() => { setSoloSinCurso(false); setSoloSinCuota(false); setSoloSinTel(false); setSoloSinDni(false); setSoloSinFecha(false) }} style={{fontSize:'12px',color:'var(--text3)',background:'none',border:'none',cursor:'pointer'}}>✕ Limpiar</button>
        )}
      </div>
      {/* Barra de exportación */}
      {filtrados.length > 0 && (
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'10px'}}>
          <div style={{fontSize:'12px',color:'var(--text3)',fontWeight:500}}>
            {filtrados.length} alumno{filtrados.length!==1?'s':''}
          </div>
          <div style={{display:'flex',gap:'6px'}}>
            <button onClick={exportarExcel}
              style={{display:'flex',alignItems:'center',gap:'5px',padding:'7px 12px',background:'var(--white)',color:'var(--green)',border:'1.5px solid var(--green)',borderRadius:'8px',fontSize:'12px',fontWeight:600,cursor:'pointer'}}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 16v1a1 1 0 001 1h10a1 1 0 001-1v-1M7 10l3 3 3-3M10 3v10"/></svg>
              Excel
            </button>
            <button onClick={exportarNotas}
              style={{display:'flex',alignItems:'center',gap:'5px',padding:'7px 12px',background:'var(--white)',color:'var(--v)',border:'1.5px solid var(--v)',borderRadius:'8px',fontSize:'12px',fontWeight:600,cursor:'pointer'}}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h12v10a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/><path d="M8 9h4M8 12h2"/></svg>
              Notas
            </button>
            <button onClick={exportarPDF}
              style={{display:'flex',alignItems:'center',gap:'5px',padding:'7px 12px',background:'var(--white)',color:'var(--v)',border:'1.5px solid var(--v)',borderRadius:'8px',fontSize:'12px',fontWeight:600,cursor:'pointer'}}>
              <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 16v1a1 1 0 001 1h10a1 1 0 001-1v-1M7 10l3 3 3-3M10 3v10"/></svg>
              PDF
            </button>
          </div>
        </div>
      )}
      {filtrados.map(a => {
        const col = NIVEL_COL[a.nivel]
        const pagado = alumnosConPagoMes.has(a.id)
        const sinCurso = alumnosSinCurso.has(a.id)
        return (
          <ListItem key={a.id} onClick={() => irADetalle(a.id)}>
            <Av color={a.color} size={44}>{a.nombre[0]}{a.apellido[0]}</Av>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:'15px',fontWeight:600}}>{a.nombre} {a.apellido}</div>
              <div style={{display:'flex',gap:'5px',marginTop:'5px',flexWrap:'wrap',alignItems:'center'}}>
                {puedeVerPagos && (
                  <span style={{padding:'2px 8px',borderRadius:'10px',fontSize:'11px',fontWeight:700,
                    background: pagado ? 'var(--greenl)' : 'var(--redl)',
                    color: pagado ? 'var(--green)' : 'var(--red)',
                    border: `1px solid ${pagado ? 'var(--green)' : '#f5c5c5'}`
                  }}>
                    {pagado ? `✓ ${mesFiltroNombre}` : `✗ ${mesFiltroNombre}`}
                  </span>
                )}
                {a.es_menor && <span style={{padding:'2px 7px',borderRadius:'10px',fontSize:'11px',fontWeight:600,background:'#E0F0F7',color:'#1a6b8a'}}>Menor</span>}
                {sinCurso && <span style={{padding:'2px 7px',borderRadius:'10px',fontSize:'11px',fontWeight:600,background:'var(--amberl)',color:'var(--amber)'}}>Sin curso</span>}
              </div>
            </div>
            <Chevron />
          </ListItem>
        )
      })}
      {filtrados.length === 0 && !busqueda && usuario?.rol === 'profesora' && (
        <div style={{textAlign:'center',padding:'48px 24px',color:'var(--text3)'}}>
          <div style={{fontSize:'40px',marginBottom:'12px'}}>👩‍🎓</div>
          <div style={{fontSize:'16px',fontWeight:600,color:'var(--text2)',marginBottom:'6px'}}>No hay alumnos asignados</div>
          <div style={{fontSize:'13px',lineHeight:1.5}}>Cuando te asignen alumnos a tus cursos van a aparecer acá.</div>
        </div>
      )}
      {filtrados.length === 0 && !busqueda && usuario?.rol !== 'profesora' && (
        <div style={{textAlign:'center',padding:'40px',color:'var(--text3)'}}>No hay alumnos registrados</div>
      )}

      {importarModal && (
        <ImportarAlumnos
          onClose={() => setImportarModal(false)}
          onImportado={(cantidad) => {
            setImportarModal(false)
            recargar()
          }}
        />
      )}
    </div>
  )

  // ── FORMULARIO MULTI-STEP ──
  if (vista === 'form') {
    const esEdicion = !!form?.id
    const STEPS_NUEVO = ['Datos básicos', 'Contacto', 'Académico', ...(form?.es_menor ? ['Tutor'] : [])]
    const STEPS_EDICION = ['Datos']
    const steps = esEdicion ? STEPS_EDICION : STEPS_NUEVO
    const totalSteps = steps.length
    const isLastStep = formStep === totalSteps - 1

    const validarStep = () => {
      if (formStep === 0 && (!form?.nombre?.trim() || !form?.apellido?.trim())) {
        showToast('Nombre y apellido son obligatorios', 'warning'); return false
      }
      return true
    }
    const siguiente = () => { if (!validarStep()) return; if (isLastStep) guardar(); else setFormStep(s => s+1) }
    const anterior = () => { if (formStep === 0) { esEdicion ? irADetalle(form.id) : irALista() } else setFormStep(s => s-1) }

    return (
      <div className="fade-in">
        <BtnG sm onClick={anterior} style={{marginBottom:'16px'}}>← {formStep === 0 ? 'Cancelar' : 'Anterior'}</BtnG>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'20px'}}>
          <div style={{fontSize:'20px',fontWeight:700}}>{esEdicion ? 'Editar alumno' : `Nuevo alumno`}</div>
          {!esEdicion && (
            <div style={{display:'flex',gap:'5px',alignItems:'center'}}>
              {steps.map((_:any, i:number) => (
                <div key={i} style={{width: i===formStep?20:8, height:8, borderRadius:4, background: i<=formStep?'var(--v)':'var(--border)', transition:'all .2s'}} />
              ))}
              <span style={{fontSize:'11px',color:'var(--text3)',marginLeft:'6px'}}>{formStep+1}/{totalSteps}</span>
            </div>
          )}
        </div>
        {!esEdicion && <div style={{fontSize:'12px',color:'var(--text2)',fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',marginBottom:'14px'}}>{steps[formStep]}</div>}

        <Card>
          {/* STEP 0: Datos básicos */}
          {(formStep === 0) && <>
            <Row2>
              <Field2 label="Nombre *"><Input value={form?.nombre||''} onChange={(v:string)=>setForm({...form,nombre:v})} /></Field2>
              <Field2 label="Apellido *"><Input value={form?.apellido||''} onChange={(v:string)=>setForm({...form,apellido:v})} /></Field2>
            </Row2>
            <Row2>
              <Field2 label="Fecha de nacimiento (opcional)">
                <input type="date" style={IS} value={form?.fecha_nacimiento||''} onChange={(e:any)=>{
                  const fn = e.target.value
                  const edad = fn ? Math.floor((Date.now() - new Date(fn).getTime()) / (365.25*24*60*60*1000)) : 0
                  const esMenorAuto = edad < 18 && edad > 0
                  setForm({...form, fecha_nacimiento:fn, edad, es_menor: esMenorAuto})
                }} />
              </Field2>
              <Field2 label="DNI alumno (opcional)"><Input value={form?.dni||''} onChange={(v:string)=>setForm({...form,dni:v})} placeholder="Sin puntos..." /></Field2>
            </Row2>
            <Field2 label="Fecha de alta">
              <input type="date" style={IS} value={form?.fecha_alta||new Date().toISOString().split('T')[0]} onChange={(e:any)=>setForm({...form,fecha_alta:e.target.value})} />
            </Field2>
            {esEdicion && <>
              <Row2>
                <Field2 label="Teléfono"><Input value={form?.telefono||''} onChange={(v:string)=>setForm({...form,telefono:v})} /></Field2>
                <Field2 label="Email"><Input type="email" value={form?.email||''} onChange={(v:string)=>setForm({...form,email:v})} /></Field2>
              </Row2>
              {!ocultarMontos && <Row2>
                <Field2 label="Matrícula ($)"><Input type="number" value={form?.matricula||''} onChange={(v:string)=>setForm({...form,matricula:+v})} /></Field2>
                <Field2 label="Cuota mensual ($)"><Input type="number" value={form?.cuota_mensual||''} onChange={(v:string)=>setForm({...form,cuota_mensual:+v})} /></Field2>
              </Row2>}
              {!ocultarMontos && <Row2>
                <Field2 label="Tarifa por clase ($) — solo si el curso es particular">
                  <Input type="number" value={form?.tarifa_clase||''} onChange={(v:string)=>setForm({...form,tarifa_clase:+v})} placeholder="Ej: 8000" />
                </Field2>
              </Row2>}
              <Row2>
                
                <Field2 label="¿Es menor?"><select style={IS} value={form?.es_menor?'si':'no'} onChange={(e:any)=>setForm({...form,es_menor:e.target.value==='si'})}><option value="no">No</option><option value="si">Sí</option></select></Field2>
              </Row2>
              {form?.es_menor && <>
                <Row2>
                  <Field2 label="Nombre tutor"><Input value={form?.padre_nombre||''} onChange={(v:string)=>setForm({...form,padre_nombre:v})} /></Field2>
                  <Field2 label="DNI tutor"><Input value={form?.padre_dni||''} onChange={(v:string)=>setForm({...form,padre_dni:v})} /></Field2>
                </Row2>
                <Row2>
                  <Field2 label="Tel. tutor"><Input value={form?.padre_telefono||''} onChange={(v:string)=>setForm({...form,padre_telefono:v})} /></Field2>
                  <Field2 label="Email tutor"><Input value={form?.padre_email||''} onChange={(v:string)=>setForm({...form,padre_email:v})} /></Field2>
                </Row2>
              </>}
            </>}
          </>}

          {/* STEP 1 nuevo: Contacto */}
          {!esEdicion && formStep === 1 && <>
            <Row2>
              <Field2 label="Teléfono (opcional)"><Input value={form?.telefono||''} onChange={(v:string)=>setForm({...form,telefono:v})} /></Field2>
              <Field2 label="Email (opcional)"><Input type="email" value={form?.email||''} onChange={(v:string)=>setForm({...form,email:v})} /></Field2>
            </Row2>
            {form?.edad && form.edad > 0 && (
              <div style={{padding:'10px 14px',background: form.es_menor?'var(--amberl)':'var(--greenl)',borderRadius:'10px',fontSize:'13px',color:form.es_menor?'var(--amber)':'var(--green)',fontWeight:500,marginBottom:'8px'}}>
                {form.es_menor ? `⚠ Alumno menor de edad (${form.edad} años) — se pedirán datos del tutor` : `✓ Mayor de edad (${form.edad} años)`}
              </div>
            )}
            {!form?.fecha_nacimiento && <Field2 label="¿Es menor de edad?"><select style={IS} value={form?.es_menor?'si':'no'} onChange={(e:any)=>setForm({...form,es_menor:e.target.value==='si'})}><option value="no">No</option><option value="si">Sí</option></select></Field2>}
          </>}

          {/* STEP 2 nuevo: Académico */}
          {!esEdicion && formStep === 2 && <>
            {!ocultarMontos && <Row2>
              <Field2 label="Cuota mensual ($)"><Input type="number" value={form?.cuota_mensual||''} onChange={(v:string)=>setForm({...form,cuota_mensual:+v})} /></Field2>
            </Row2>}
            {!ocultarMontos && <><Field2 label="Matrícula de inscripción ($)"><Input type="number" value={form?.matricula||''} onChange={(v:string)=>setForm({...form,matricula:+v})} /></Field2>
            <div style={{padding:'10px 14px',background:'var(--vl)',borderRadius:'10px',fontSize:'12px',color:'var(--text2)',marginTop:'4px'}}>
              💡 El monto de matrícula queda registrado en el perfil del alumno. Para cobrarlo, usá el módulo de Pagos → Registrar pago → tipo Matrícula.
            </div></>}
          </>}

          {/* STEP 3 nuevo: Tutor (solo si es menor) */}
          {!esEdicion && formStep === 3 && form?.es_menor && <>
            <Row2>
              <Field2 label="Nombre padre/madre"><Input value={form?.padre_nombre||''} onChange={(v:string)=>setForm({...form,padre_nombre:v})} /></Field2>
              <Field2 label="DNI tutor (opcional)"><Input value={form?.padre_dni||''} onChange={(v:string)=>setForm({...form,padre_dni:v})} placeholder="Sin puntos..." /></Field2>
            </Row2>
            <Row2>
              <Field2 label="Tel. contacto"><Input value={form?.padre_telefono||''} onChange={(v:string)=>setForm({...form,padre_telefono:v})} /></Field2>
              <Field2 label="Email contacto (opcional)"><Input value={form?.padre_email||''} onChange={(v:string)=>setForm({...form,padre_email:v})} /></Field2>
            </Row2>
          </>}
        </Card>

        <div style={{display:'flex',gap:'10px',marginTop:'4px'}}>
          {formStep > 0 && <BtnG style={{flex:1}} onClick={() => setFormStep(s=>s-1)}>← Anterior</BtnG>}
          <BtnP style={{flex:2}} onClick={siguiente} disabled={guardando}>
            {guardando ? 'Guardando...' : isLastStep ? (esEdicion ? 'Guardar cambios' : 'Crear alumno') : 'Siguiente →'}
          </BtnP>
        </div>
      </div>
    )
  }

  // ── DETALLE ──
  if (vista === 'detalle') {
    if (!sel) return <div style={{padding:'40px',textAlign:'center',color:'var(--text3)'}}>Cargando...</div>
    return (
    <>
    <AlumnoDetalle
      alumno={sel}
      puedeVerPagos={puedeVerPagos}
      puedeEditar={puedeEditar}
      tab={tab}
      setTab={setTab}
      onVolver={irALista}
      onEditar={irAFormEditar}
      onEliminar={irABaja}
      confirmDelete={false}
      onCancelDelete={() => {}}
      onConfirmDelete={() => {}}
      modalPago={modalPago}
      setModalPago={setModalPago}
      pago={pago}
      setPago={setPago}
    />
    {modalComprobante && comprobanteInfo && (
      <ModalSheet title="Inscripción registrada ✓" onClose={() => setModalComprobante(false)}>
        <div style={{textAlign:'center',padding:'8px 0 16px'}}>
          <div style={{fontSize:'48px',marginBottom:'8px'}}>✅</div>
          <div style={{fontSize:'15px',fontWeight:700,color:'var(--text)',marginBottom:'4px'}}>Comprobante generado</div>
          <div style={{fontSize:'13px',color:'var(--text2)'}}>¿Querés enviarle el comprobante de inscripción por WhatsApp?</div>
        </div>
        <button onClick={() => { abrirWS(comprobanteInfo.tel, comprobanteInfo.msg); setModalComprobante(false) }}
          style={{width:'100%',padding:'13px',background:'#25d366',color:'white',border:'none',borderRadius:'12px',fontSize:'14px',fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'8px',marginBottom:'8px'}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.126.553 4.122 1.523 5.857L0 24l6.338-1.503A11.962 11.962 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.891 0-3.659-.5-5.191-1.375l-.371-.219-3.865.916.977-3.77-.24-.387A9.961 9.961 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/></svg>
          Enviar por WhatsApp
        </button>
        <BtnG style={{width:'100%'}} onClick={() => setModalComprobante(false)}>Cerrar</BtnG>
      </ModalSheet>
    )}
    </>
  )
  }

  // ── VISTA BAJA ──
  if (vista === 'baja') {
    if (!sel) return <div style={{padding:'40px',textAlign:'center',color:'var(--text3)'}}>Cargando...</div>
    return (
    <div className="fade-in">
      <BtnG sm onClick={() => setVista('detalle')} style={{marginBottom:'20px'}}>← Volver</BtnG>
      <div style={{fontSize:'20px',fontWeight:700,marginBottom:'6px'}}>Registrar baja</div>
      <div style={{fontSize:'13px',color:'var(--text2)',marginBottom:'20px'}}>Esta acción desactiva al alumno y queda registrada en el historial de bajas.</div>

      <div style={{background:'var(--vl)',borderRadius:'16px',padding:'16px',marginBottom:'16px',display:'flex',alignItems:'center',gap:'12px'}}>
        <Av color={sel.color} size={48}>{sel.nombre[0]}{sel.apellido[0]}</Av>
        <div>
          <div style={{fontSize:'16px',fontWeight:700}}>{sel.nombre} {sel.apellido}</div>
          {!ocultarMontos && <div style={{fontSize:'13px',color:'var(--text2)',marginTop:'2px'}}>${sel.cuota_mensual?.toLocaleString('es-AR')}/mes</div>}
        </div>
      </div>

      <Card>
        <Field2 label="Fecha de baja">
          <input style={IS} type="text" value={new Date().toLocaleDateString('es-AR')} readOnly />
        </Field2>
        <Field2 label="Motivo de la baja *">
          <select style={IS} value={motivoBaja} onChange={e => setMotivoBaja(e.target.value)}>
            <option value="">Seleccioná un motivo...</option>
            <option>Razones económicas</option>
            <option>Cambio de institución</option>
            <option>Mudanza</option>
            <option>Finalización del curso</option>
            <option>Problemas de horario</option>
            <option>Motivos personales</option>
            <option>Inasistencias reiteradas</option>
            <option>Otro</option>
          </select>
        </Field2>
        {motivoBaja === 'Otro' && (
          <Field2 label="Especificá el motivo">
            <textarea
              style={{...IS, resize:'none'}}
              rows={3}
              value={motivoLibre}
              placeholder="Describí el motivo de la baja..."
              onChange={e => setMotivoLibre(e.target.value)}
            />
          </Field2>
        )}
        <div style={{padding:'10px 12px',borderRadius:'10px',fontSize:'12.5px',color:'var(--amber)',background:'var(--amberl)',border:'1px solid #e8d080',marginTop:'4px',lineHeight:1.5}}>
          ⚠ Esta acción no se puede deshacer. El alumno quedará en el historial de bajas.
        </div>
      </Card>

      <div style={{display:'flex',gap:'10px',marginTop:'4px'}}>
        <BtnG style={{flex:1}} onClick={() => setVista('detalle')}>Cancelar</BtnG>
        <button onClick={registrarBaja} disabled={guardandoBaja || !motivoBaja || (motivoBaja==='Otro' && !motivoLibre.trim())}
          style={{flex:2,padding:'12px',background:guardandoBaja||!motivoBaja||(motivoBaja==='Otro'&&!motivoLibre.trim())?'#aaa':'var(--red)',color:'#fff',border:'none',borderRadius:'10px',fontSize:'14px',fontWeight:600,cursor:guardandoBaja||!motivoBaja||(motivoBaja==='Otro'&&!motivoLibre.trim())?'not-allowed':'pointer'}}>
          {guardandoBaja ? 'Registrando...' : 'Confirmar baja'}
        </button>
      </div>
    </div>
  )
  }

  // ── VISTA BAJAS HISTÓRICAS ──
  if (vista === 'bajas_historicas') {
    const MOTIVOS_COLORES: Record<string,{bg:string,color:string}> = {
      'Motivos personales':       {bg:'#f2e8f9',color:'#652f8d'},
      'Inasistencias reiteradas': {bg:'#fdeaea',color:'#c0392b'},
      'Razones económicas':       {bg:'#fff7ed',color:'#c2610f'},
      'Problemas de horario':     {bg:'#e8f4fe',color:'#1a73e8'},
      'Finalización del curso':   {bg:'#e6f4ec',color:'#2d7a4f'},
      'Cambio de institución':    {bg:'#fef3cd',color:'#b45309'},
      'Mudanza':                  {bg:'#f0f0ff',color:'#6366f1'},
      'No obtuvimos respuesta':   {bg:'#fdeaea',color:'#c0392b'},
    }
    const MOTIVO_DEFAULT = {bg:'var(--bg)',color:'var(--text2)'}

    const RANGOS_EDAD = ['Children', 'Juniors', 'Teens', 'Adultos'] as const
    const RANGO_EDAD_COLORES: Record<string,{bg:string,color:string}> = {
      'Children':      {bg:'#e6f4ec',color:'#2d7a4f'},
      'Juniors':       {bg:'#e0f0f7',color:'#1a6b8a'},
      'Teens':         {bg:'#f2e8f9',color:'#652f8d'},
      'Adultos':       {bg:'#fff7ed',color:'#c2610f'},
    }
    // Clasifica una baja por rango etario: prioriza la edad real del alumno
    // (calculada a partir de fecha_nacimiento/edad cargada en su ficha); si no
    // hay edad disponible (ej. el alumno fue eliminado de la base), infiere el
    // rango a partir del nombre del curso en el que estaba anotado.
    // Edad de cada baja: prioriza edad_al_baja (fija, guardada al dar de baja).
    // Si la baja es anterior a esa columna, usa la edad actual del alumno y la marca con *.
    const edadDeBaja = (b: any): { edad: number | null, esActual: boolean } => {
      if (b.edad_al_baja != null && b.edad_al_baja > 0) return { edad: b.edad_al_baja, esActual: false }
      const actual = b.alumno_id != null ? edadesPorAlumno[b.alumno_id] : null
      if (actual != null && actual > 0) return { edad: actual, esActual: true }
      return { edad: null, esActual: false }
    }
    const textoEdad = (b: any): string => {
      const { edad, esActual } = edadDeBaja(b)
      return edad != null ? `${edad} años${esActual ? '*' : ''}` : 'Sin edad'
    }
    // Clasifica una baja por rango etario. Prioridad:
    // 1) edad_al_baja — la edad fija guardada en el momento de la baja (no cambia con el tiempo).
    // 2) edadesPorAlumno — edad actual del alumno, solo como fallback para bajas
    //    registradas ANTES de que existiera la columna edad_al_baja.
    // 3) nombre del curso — último recurso si no hay ningún dato de edad.
    const categorizarRangoEdad = (b: any): typeof RANGOS_EDAD[number] => {
      const { edad } = edadDeBaja(b)
      if (edad != null) {
        if (edad <= 8) return 'Children'
        if (edad <= 11) return 'Juniors'
        if (edad <= 16) return 'Teens'
        return 'Adultos'
      }
      const c = (b.curso_nombre || b.nivel || '').toLowerCase()
      if (/child|niñ|kids/.test(c)) return 'Children'
      if (/junior/.test(c)) return 'Juniors'
      if (/teen/.test(c)) return 'Teens'
      // Sin edad y sin pista clara en el nombre del curso → se asume Adultos
      return 'Adultos'
    }

    // Años disponibles
    const aniosDisponibles = [...new Set(bajas.map(b => b.fecha_baja?.split('-')[0]).filter(Boolean))].sort().reverse() as string[]
    const MESES_NOMBRES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

    const bajasFiltradas = bajas.filter(b => {
      if (!b.fecha_baja) return false
      const [a, m] = b.fecha_baja.split('-')
      if (filtroAnio !== 'todos' && a !== filtroAnio) return false
      if (filtroMes !== 'todos' && m !== filtroMes) return false
      if (filtroMotivo !== 'todos' && b.motivo !== filtroMotivo) return false
      if (filtroRangoEdad !== 'todos' && categorizarRangoEdad(b) !== filtroRangoEdad) return false
      return true
    })

    // Resumen por motivo
    const porMotivo: Record<string,number> = {}
    bajasFiltradas.forEach(b => { porMotivo[b.motivo||'Sin motivo'] = (porMotivo[b.motivo||'Sin motivo'] || 0) + 1 })

    // Agrupar por mes para el resumen anual
    const porMes: Record<string, number> = {}
    bajasFiltradas.forEach(b => {
      const m = b.fecha_baja?.split('-')[1]
      if (m) porMes[m] = (porMes[m] || 0) + 1
    })

    // Resumen por rango de edad
    const porRangoEdad: Record<string, number> = {}
    bajasFiltradas.forEach(b => {
      const r = categorizarRangoEdad(b)
      porRangoEdad[r] = (porRangoEdad[r] || 0) + 1
    })

    // Total rápido: cantidad y cuota mensual total perdida en el período filtrado
    const cuotaMensualPerdida = bajasFiltradas.reduce((s, b) => s + (b.cuota_mensual || 0), 0)

    // Estadística de edades sobre las bajas filtradas (solo las que tienen edad)
    const edadesFiltradas: number[] = bajasFiltradas.map(b => edadDeBaja(b).edad).filter((e): e is number => e != null)
    const sinEdadCount = bajasFiltradas.length - edadesFiltradas.length
    const sumaEdades = edadesFiltradas.reduce((s, e) => s + e, 0)
    const edadPromedio = edadesFiltradas.length ? sumaEdades / edadesFiltradas.length : null
    const edadesOrdenadas = [...edadesFiltradas].sort((a, b) => a - b)
    const edadMediana = edadesOrdenadas.length
      ? (edadesOrdenadas.length % 2
          ? edadesOrdenadas[(edadesOrdenadas.length - 1) / 2]
          : (edadesOrdenadas[edadesOrdenadas.length / 2 - 1] + edadesOrdenadas[edadesOrdenadas.length / 2]) / 2)
      : null
    const edadMin = edadesOrdenadas.length ? edadesOrdenadas[0] : null
    const edadMax = edadesOrdenadas.length ? edadesOrdenadas[edadesOrdenadas.length - 1] : null
    const fmtNum = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 })
    const BANDAS_EDAD = [
      { label: 'Hasta 8',  min: 0,  max: 8 },
      { label: '9 a 11',   min: 9,  max: 11 },
      { label: '12 a 16',  min: 12, max: 16 },
      { label: '17 a 25',  min: 17, max: 25 },
      { label: '26 a 35',  min: 26, max: 35 },
      { label: '36 a 45',  min: 36, max: 45 },
      { label: '46 o más', min: 46, max: 200 },
    ]
    const bandasConCant = BANDAS_EDAD.map(bd => ({ ...bd, cant: edadesFiltradas.filter(e => e >= bd.min && e <= bd.max).length }))
    // Edades agrupadas por rango, para el promedio de cada rango
    const edadesPorRango: Record<string, number[]> = {}
    bajasFiltradas.forEach(b => {
      const { edad } = edadDeBaja(b)
      if (edad == null) return
      const r = categorizarRangoEdad(b)
      if (!edadesPorRango[r]) edadesPorRango[r] = []
      edadesPorRango[r].push(edad)
    })
    const promedioDeRango = (r: string): number | null => {
      const lista = edadesPorRango[r]
      return lista && lista.length ? lista.reduce((s, e) => s + e, 0) / lista.length : null
    }
    const hayEdadActual = bajasFiltradas.some(b => edadDeBaja(b).esActual)

    const motivosUnicos = [...new Set(bajas.map(b => b.motivo).filter(Boolean))] as string[]

    // ── Indicadores para decidir (solo director y secretaria) ──
    const verIndicadores = (usuario?.rol === 'director' || usuario?.rol === 'secretaria') && !!indicadoresDatos && bajasFiltradas.length > 0
    const ind: any = indicadoresDatos || { alumnos: [], cursos: [], cursosAlumnos: [], profesoras: [], bajasTotales: 0, reactivadas: 0 }
    const alumnoPorId = new Map<string, any>(ind.alumnos.map((a: any) => [a.id, a]))
    const activosIds = new Set<string>(todosAlumnos.map((a: any) => a.id))
    const anioRef = filtroAnio !== 'todos' ? parseInt(filtroAnio) : new Date().getFullYear()
    const fechaBajaDe = (b: any) => new Date(b.fecha_baja + 'T12:00:00')
    const MOTIVOS_EVITABLES = ['Inasistencias reiteradas', 'No responde los mensajes/Inasistencias reiteradas', 'Problemas de horario', 'Razones económicas', 'Problemas con sus tiempos y no hay respuesta de los mjes enviados']
    const IND_CARD = {background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'12px',padding:'14px'} as const
    const IND_TITULO = {fontSize:'11px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'8px'} as const
    const IND_NOTA = {fontSize:'10.5px',color:'var(--text3)',marginBottom:'8px',lineHeight:1.4} as const
    const IND_FILA = {display:'flex',justifyContent:'space-between',gap:'8px',fontSize:'11.5px',padding:'4px 0',borderBottom:'1px solid var(--border)'} as const

    // 1) Tasa de baja mensual (aprox.) del año: bajas del mes ÷ alumnos activos al inicio del mes.
    //    Usa todas las bajas del año (sin filtros de motivo ni edad).
    const hoyRef = new Date()
    const tasaMensual = MESES_NOMBRES.map((nombre, i) => {
      const inicio = new Date(anioRef, i, 1)
      const contarEnMes = (anio: number) => bajas.filter(b => {
        if (!b.fecha_baja) return false
        const d = fechaBajaDe(b)
        return d.getFullYear() === anio && d.getMonth() === i
      }).length
      const bajasAct = contarEnMes(anioRef)
      const bajasAnt = contarEnMes(anioRef - 1)
      // Activos al inicio del mes = activos hoy + bajas desde ese día − altas desde ese día
      const bajasDesde = bajas.filter(b => b.fecha_baja && fechaBajaDe(b) >= inicio).length
      const altasDesde = ind.alumnos.filter((a: any) => a.fecha_alta && new Date(a.fecha_alta + 'T12:00:00') >= inicio).length
      const base = todosAlumnos.length + bajasDesde - altasDesde
      const futuro = inicio > hoyRef
      return { nombre, bajasAct, bajasAnt, base, tasa: base > 0 ? bajasAct / base : null, futuro }
    })
    const tasasValidas = tasaMensual.filter(t => !t.futuro && t.tasa != null).map(t => t.tasa as number)
    const tasaPromedio = tasasValidas.length ? tasasValidas.reduce((s, t) => s + t, 0) / tasasValidas.length : null

    // 2) Bajas por curso y por profesora, normalizadas: bajas ÷ (bajas + alumnos activos del curso)
    const cursoInfo = (nombre: string) => ind.cursos.find((c: any) => c.nombre === nombre)
    const nombreProfesora = (id: string | null) => {
      const p = ind.profesoras.find((x: any) => x.id === id)
      return p ? `${p.nombre} ${p.apellido}` : '—'
    }
    const agrupCursos: Record<string, { bajas: number; activos: number; profesora: string }> = {}
    bajasFiltradas.forEach(b => {
      const k = b.curso_nombre || '—'
      if (!agrupCursos[k]) {
        const c = cursoInfo(k)
        const activos = c ? ind.cursosAlumnos.filter((ca: any) => ca.curso_id === c.id && activosIds.has(ca.alumno_id)).length : 0
        agrupCursos[k] = { bajas: 0, activos, profesora: nombreProfesora(c?.profesora_id ?? null) }
      }
      agrupCursos[k].bajas++
    })
    const cursosRanking = Object.entries(agrupCursos)
      .map(([curso, v]) => ({ curso, ...v, tasa: v.bajas / (v.bajas + v.activos) }))
      .sort((a, b) => b.bajas - a.bajas || b.tasa - a.tasa)
      .slice(0, 8)
    const agrupProf: Record<string, { bajas: number; activos: number }> = {}
    Object.values(agrupCursos).forEach(v => {
      if (!agrupProf[v.profesora]) agrupProf[v.profesora] = { bajas: 0, activos: 0 }
      agrupProf[v.profesora].bajas += v.bajas
      agrupProf[v.profesora].activos += v.activos
    })
    const profRanking = Object.entries(agrupProf)
      .map(([nombre, v]) => ({ nombre, ...v, tasa: v.bajas / (v.bajas + v.activos) }))
      .sort((a, b) => b.bajas - a.bajas || b.tasa - a.tasa)

    // 3) Permanencia (meses entre alta y baja) y valor de vida perdido por baja
    const permanencias = bajasFiltradas.map(b => {
      const al = alumnoPorId.get(b.alumno_id)
      if (!al?.fecha_alta || !b.fecha_baja) return null
      const meses = (fechaBajaDe(b).getTime() - new Date(al.fecha_alta + 'T12:00:00').getTime()) / (1000 * 60 * 60 * 24 * 30.44)
      return meses >= 0 ? { meses, cuota: b.cuota_mensual || 0 } : null
    }).filter((x): x is { meses: number; cuota: number } => x !== null)
    const mesesOrd = permanencias.map(x => x.meses).sort((a, b) => a - b)
    const permPromedio = mesesOrd.length ? mesesOrd.reduce((s, x) => s + x, 0) / mesesOrd.length : null
    const permMediana = mesesOrd.length
      ? (mesesOrd.length % 2 ? mesesOrd[(mesesOrd.length - 1) / 2] : (mesesOrd[mesesOrd.length / 2 - 1] + mesesOrd[mesesOrd.length / 2]) / 2)
      : null
    const bajasTempranas = mesesOrd.filter(x => x < 3).length
    const conCuota = permanencias.filter(x => x.cuota > 0)
    const valorVidaProm = conCuota.length ? conCuota.reduce((s, x) => s + x.cuota * x.meses, 0) / conCuota.length : null

    // 4) Motivos potencialmente recuperables
    const evitables = bajasFiltradas.filter(b => MOTIVOS_EVITABLES.includes(b.motivo)).length
    const pctEvitables = bajasFiltradas.length ? Math.round((evitables / bajasFiltradas.length) * 100) : 0

    // 5) Edad × motivo: motivo más frecuente por rango de edad
    const edadMotivo = RANGOS_EDAD.map(r => {
      const sub = bajasFiltradas.filter(b => categorizarRangoEdad(b) === r)
      const cont: Record<string, number> = {}
      sub.forEach(b => { const m = b.motivo || 'Sin motivo'; cont[m] = (cont[m] || 0) + 1 })
      const top = Object.entries(cont).sort((a, b) => b[1] - a[1])[0]
      return { rango: r, total: sub.length, topMotivo: top ? top[0] : '—', topCant: top ? top[1] : 0 }
    }).filter(x => x.total > 0)

    // 6) Recuperación: bajas que luego se reactivaron (histórico completo)
    const pctReactivadas = ind.bajasTotales > 0 ? Math.round((ind.reactivadas / ind.bajasTotales) * 100) : null

    const exportarPDF = () => {
      const win = window.open('','_blank')
      if (!win) return
      const titulo = filtroMes !== 'todos'
        ? `Bajas — ${MESES_NOMBRES[parseInt(filtroMes)-1]} ${filtroAnio}`
        : filtroAnio !== 'todos' ? `Bajas — ${filtroAnio}` : 'Bajas Históricas'
      win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${titulo}</title>
        <style>body{font-family:sans-serif;padding:24px;font-size:13px}h1{color:${marca().color};font-size:18px;margin-bottom:4px}
        .sub{color:#9b8eaa;font-size:12px;margin-bottom:20px}
        table{width:100%;border-collapse:collapse}th{border-bottom:2px solid ${marca().color};padding:8px;text-align:left;font-size:10px;text-transform:uppercase;color:${marca().color};letter-spacing:.05em}
        td{padding:10px 8px;border-bottom:1px solid #f0edf5;font-size:13px}
        .logo{font-size:18px;font-weight:700;margin-bottom:4px}.logo span{color:${marca().color}}
        .fecha{color:#9b8eaa;font-size:12px;text-align:right}
        </style></head><body>
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid ${marca().color};padding-bottom:14px;margin-bottom:20px">
          <div class="logo">${marca().logoHtml}</div>
          <div class="fecha">Generado: ${new Date().toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'})}</div>
        </div>
        <h1>${titulo}</h1>
        <div class="sub">${bajasFiltradas.length} baja${bajasFiltradas.length!==1?'s':''} registrada${bajasFiltradas.length!==1?'s':''}${!ocultarMontos?` · $${cuotaMensualPerdida.toLocaleString('es-AR')} de cuota mensual perdida`:''}${edadPromedio!=null&&edadMediana!=null?` · Edad promedio ${fmtNum(edadPromedio)} años · mediana ${fmtNum(edadMediana)} años`:''}</div>
        <table>
          <tr><th>Fecha</th><th>Alumno</th><th>Curso</th><th>Rango</th>${!ocultarMontos?'<th>Cuota</th>':''}<th>Motivo</th></tr>
          ${bajasFiltradas.map(b=>`<tr>
            <td>${b.fecha_baja?b.fecha_baja.split('-').reverse().join('/'):'—'}</td>
            <td>${b.alumno_nombre} ${b.alumno_apellido} <span style="color:#9b8eaa">· ${textoEdad(b)}</span></td>
            <td>${b.curso_nombre||'—'}</td>
            <td>${categorizarRangoEdad(b)}</td>
            ${!ocultarMontos?`<td>$${b.cuota_mensual?.toLocaleString('es-AR')||'—'}</td>`:''}
            <td>${b.motivo||'—'}</td>
          </tr>`).join('')}
        </table>
        <script>window.onload=()=>window.print()<\/script></body></html>`)
      win.document.close()
    }

    const IS2 = {padding:'8px 10px',border:'1.5px solid var(--border)',borderRadius:'8px',fontSize:'12px',fontFamily:'Inter,sans-serif',outline:'none',color:'var(--text)',background:'var(--white)',cursor:'pointer'} as const

    return (
      <div className="fade-in">
        {/* Header */}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'16px',flexWrap:'wrap',gap:'8px'}}>
          <div style={{display:'flex',alignItems:'center',gap:'10px'}}>
            <BtnG sm onClick={irALista}>← Volver</BtnG>
            <div>
              <div style={{fontSize:'18px',fontWeight:700}}>Bajas históricas</div>
              <div style={{fontSize:'12px',color:'var(--text2)',marginTop:'1px'}}>{bajas.length} bajas en total</div>
            </div>
          </div>
          {bajasFiltradas.length > 0 && (
            <button onClick={exportarPDF}
              style={{display:'flex',alignItems:'center',gap:'6px',padding:'9px 16px',background:'var(--v)',color:'#fff',border:'none',borderRadius:'10px',fontSize:'13px',fontWeight:600,cursor:'pointer'}}>
              <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 16v1a1 1 0 001 1h10a1 1 0 001-1v-1M7 10l3 3 3-3M10 3v10"/></svg>
              Exportar PDF
            </button>
          )}
        </div>

        {/* Filtros */}
        <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'12px',padding:'12px 16px',marginBottom:'16px',display:'flex',flexWrap:'wrap',gap:'10px',alignItems:'center'}}>
          <div style={{fontSize:'11px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',flexShrink:0}}>Filtrar por</div>
          <select value={filtroAnio} onChange={e=>setFiltroAnio(e.target.value)} style={IS2}>
            <option value="todos">Todos los años</option>
            {aniosDisponibles.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={filtroMes} onChange={e=>setFiltroMes(e.target.value)} style={IS2}>
            <option value="todos">Todos los meses</option>
            {MESES_NOMBRES.map((m,i) => <option key={i} value={String(i+1).padStart(2,'0')}>{m}</option>)}
          </select>
          <select value={filtroMotivo} onChange={e=>setFiltroMotivo(e.target.value)} style={IS2}>
            <option value="todos">Todos los motivos</option>
            {motivosUnicos.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={filtroRangoEdad} onChange={e=>setFiltroRangoEdad(e.target.value)} style={IS2}>
            <option value="todos">Todas las edades</option>
            {RANGOS_EDAD.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          {(filtroAnio !== new Date().getFullYear().toString() || filtroMes !== 'todos' || filtroMotivo !== 'todos' || filtroRangoEdad !== 'todos') && (
            <button onClick={() => { setFiltroAnio(new Date().getFullYear().toString()); setFiltroMes('todos'); setFiltroMotivo('todos'); setFiltroRangoEdad('todos') }}
              style={{...IS2,color:'var(--v)',borderColor:'var(--v)',fontWeight:600}}>
              Limpiar
            </button>
          )}
          <div style={{marginLeft:'auto',fontSize:'12px',fontWeight:700,color:'var(--text2)'}}>
            {bajasFiltradas.length} resultado{bajasFiltradas.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Total rápido */}
        {bajasFiltradas.length > 0 && (
          <div style={{display:'flex',gap:'10px',marginBottom:'16px',flexWrap:'wrap'}}>
            <div style={{flex:'1 1 160px',background:'#fdeaea',border:'1.5px solid #f5c2c2',borderRadius:'12px',padding:'14px 16px'}}>
              <div style={{fontSize:'26px',fontWeight:800,color:'#c0392b'}}>{bajasFiltradas.length}</div>
              <div style={{fontSize:'11px',fontWeight:700,color:'#c0392b',textTransform:'uppercase',letterSpacing:'.04em',marginTop:'2px'}}>Total bajas</div>
            </div>
            {!ocultarMontos && (
              <div style={{flex:'1 1 160px',background:'#fff7ed',border:'1.5px solid #fde0bb',borderRadius:'12px',padding:'14px 16px'}}>
                <div style={{fontSize:'26px',fontWeight:800,color:'#c2610f'}}>${cuotaMensualPerdida.toLocaleString('es-AR')}</div>
                <div style={{fontSize:'11px',fontWeight:700,color:'#c2610f',textTransform:'uppercase',letterSpacing:'.04em',marginTop:'2px'}}>Cuota mensual perdida</div>
              </div>
            )}
          </div>
        )}

        {/* Resumen estadístico */}
        {bajasFiltradas.length > 0 && (
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))',gap:'10px',marginBottom:'16px'}}>
            {/* Por motivo */}
            <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'12px',padding:'14px'}}>
              <div style={{fontSize:'11px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'10px'}}>Por motivo</div>
              <div style={{display:'flex',flexDirection:'column',gap:'6px'}}>
                {Object.entries(porMotivo).sort((a,b)=>b[1]-a[1]).map(([motivo, cant]) => {
                  const mc = MOTIVOS_COLORES[motivo] || MOTIVO_DEFAULT
                  const pct = Math.round((cant / bajasFiltradas.length) * 100)
                  return (
                    <div key={motivo}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'2px'}}>
                        <span style={{fontSize:'11px',color:mc.color,fontWeight:600}}>{motivo}</span>
                        <span style={{fontSize:'11px',color:'var(--text3)',fontWeight:700}}>{cant} ({pct}%)</span>
                      </div>
                      <div style={{height:'4px',borderRadius:'4px',background:'var(--border)',overflow:'hidden'}}>
                        <div style={{width:`${pct}%`,height:'100%',background:mc.color,borderRadius:'4px'}} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            {/* Por mes */}
            <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'12px',padding:'14px'}}>
              <div style={{fontSize:'11px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'10px'}}>Por mes</div>
              <div style={{display:'flex',flexDirection:'column',gap:'6px'}}>
                {Object.entries(porMes).sort((a,b)=>a[0].localeCompare(b[0])).map(([mes, cant]) => {
                  const pct = Math.round((cant / bajasFiltradas.length) * 100)
                  return (
                    <div key={mes}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'2px'}}>
                        <span style={{fontSize:'11px',color:'var(--text2)',fontWeight:600}}>{MESES_NOMBRES[parseInt(mes)-1]}</span>
                        <span style={{fontSize:'11px',color:'var(--text3)',fontWeight:700}}>{cant}</span>
                      </div>
                      <div style={{height:'4px',borderRadius:'4px',background:'var(--border)',overflow:'hidden'}}>
                        <div style={{width:`${pct}%`,height:'100%',background:'var(--v)',borderRadius:'4px',opacity:.6}} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            {/* Por rango de edad */}
            <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'12px',padding:'14px'}}>
              <div style={{fontSize:'11px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'10px'}}>Por rango de edad</div>
              <div style={{display:'flex',flexDirection:'column',gap:'6px'}}>
                {RANGOS_EDAD.filter(r => (porRangoEdad[r]||0) > 0).sort((a,b)=>(porRangoEdad[b]||0)-(porRangoEdad[a]||0)).map(rango => {
                  const cant = porRangoEdad[rango] || 0
                  const rc = RANGO_EDAD_COLORES[rango] || MOTIVO_DEFAULT
                  const pct = Math.round((cant / bajasFiltradas.length) * 100)
                  return (
                    <div key={rango}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'2px'}}>
                        <span style={{fontSize:'11px',color:rc.color,fontWeight:600}}>{rango}{promedioDeRango(rango) != null ? ` · prom. ${fmtNum(promedioDeRango(rango) as number)} años` : ''}</span>
                        <span style={{fontSize:'11px',color:'var(--text3)',fontWeight:700}}>{cant} ({pct}%)</span>
                      </div>
                      <div style={{height:'4px',borderRadius:'4px',background:'var(--border)',overflow:'hidden'}}>
                        <div style={{width:`${pct}%`,height:'100%',background:rc.color,borderRadius:'4px'}} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
            {/* Estadística de edades */}
            <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'12px',padding:'14px'}}>
              <div style={{fontSize:'11px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'10px'}}>Estadística de edades</div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px 12px',marginBottom:'12px'}}>
                <div>
                  <div style={{fontSize:'18px',fontWeight:800,color:'var(--text)'}}>{edadPromedio != null ? fmtNum(edadPromedio) : '—'}</div>
                  <div style={{fontSize:'10.5px',color:'var(--text3)',fontWeight:600}}>Promedio (años)</div>
                </div>
                <div>
                  <div style={{fontSize:'18px',fontWeight:800,color:'var(--text)'}}>{edadMediana != null ? fmtNum(edadMediana) : '—'}</div>
                  <div style={{fontSize:'10.5px',color:'var(--text3)',fontWeight:600}}>Mediana (años)</div>
                </div>
                <div>
                  <div style={{fontSize:'15px',fontWeight:700,color:'var(--text)'}}>{edadMin != null && edadMax != null ? `${edadMin} – ${edadMax}` : '—'}</div>
                  <div style={{fontSize:'10.5px',color:'var(--text3)',fontWeight:600}}>Edad mínima – máxima</div>
                </div>
                <div>
                  <div style={{fontSize:'15px',fontWeight:700,color:'var(--text)'}}>{sinEdadCount}</div>
                  <div style={{fontSize:'10.5px',color:'var(--text3)',fontWeight:600}}>Sin edad registrada</div>
                </div>
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:'6px'}}>
                {bandasConCant.map(bd => {
                  const pct = edadesFiltradas.length ? Math.round((bd.cant / edadesFiltradas.length) * 100) : 0
                  return (
                    <div key={bd.label}>
                      <div style={{display:'flex',justifyContent:'space-between',marginBottom:'2px'}}>
                        <span style={{fontSize:'11px',color:'var(--text2)',fontWeight:600}}>{bd.label} años</span>
                        <span style={{fontSize:'11px',color:'var(--text3)',fontWeight:700}}>{bd.cant} ({pct}%)</span>
                      </div>
                      <div style={{height:'4px',borderRadius:'4px',background:'var(--border)',overflow:'hidden'}}>
                        <div style={{width:`${pct}%`,height:'100%',background:'var(--v)',borderRadius:'4px',opacity:.6}} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}


        {loadingBajas && <Loader />}

        {!loadingBajas && bajasFiltradas.length === 0 && (
          <div style={{textAlign:'center',padding:'48px 24px',color:'var(--text3)',background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'16px'}}>
            <div style={{fontSize:'36px',marginBottom:'10px'}}>📋</div>
            <div style={{fontSize:'15px',fontWeight:600,color:'var(--text2)',marginBottom:'4px'}}>Sin bajas para este filtro</div>
            <div style={{fontSize:'13px'}}>Probá cambiando el período o el motivo.</div>
          </div>
        )}

        {/* Indicadores para decidir */}
        {verIndicadores && (
          <div style={{marginBottom:'16px'}}>
            <div style={{fontSize:'12px',fontWeight:700,color:'var(--text2)',marginBottom:'8px'}}>Indicadores para decidir</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))',gap:'10px'}}>

              {/* Tasa de baja mensual */}
              <div style={IND_CARD}>
                <div style={IND_TITULO}>Tasa de baja mensual · {anioRef}</div>
                <div style={IND_NOTA}>Bajas del mes ÷ alumnos activos al inicio del mes (estimado). Incluye todos los motivos.</div>
                {tasaMensual.filter(t => !t.futuro).map(t => (
                  <div key={t.nombre} style={IND_FILA}>
                    <span style={{color:'var(--text2)',fontWeight:600}}>{t.nombre}</span>
                    <span style={{color:'var(--text3)'}}>
                      {t.bajasAct} <span style={{fontSize:'10.5px'}}>({anioRef - 1}: {t.bajasAnt})</span> · <strong style={{color:'var(--text)'}}>{t.tasa != null ? `${fmtNum(t.tasa * 100)}%` : '—'}</strong>
                    </span>
                  </div>
                ))}
                {tasaPromedio != null && (
                  <div style={{fontSize:'12px',fontWeight:700,color:'var(--text)',marginTop:'8px'}}>Promedio mensual: {fmtNum(tasaPromedio * 100)}%</div>
                )}
              </div>

              {/* Bajas por curso */}
              <div style={IND_CARD}>
                <div style={IND_TITULO}>Bajas por curso</div>
                <div style={IND_NOTA}>Tasa = bajas ÷ (bajas + alumnos activos del curso). Top 8 por cantidad.</div>
                {cursosRanking.map(c => (
                  <div key={c.curso} style={IND_FILA}>
                    <span style={{minWidth:0}}>
                      <span style={{color:'var(--text)',fontWeight:600}}>{c.curso}</span>
                      <span style={{display:'block',fontSize:'10.5px',color:'var(--text3)'}}>{c.profesora}</span>
                    </span>
                    <span style={{color:'var(--text3)',whiteSpace:'nowrap'}}>
                      {c.bajas} de {c.bajas + c.activos} · <strong style={{color:'var(--text)'}}>{fmtNum(c.tasa * 100)}%</strong>
                    </span>
                  </div>
                ))}
              </div>

              {/* Bajas por profesora */}
              <div style={IND_CARD}>
                <div style={IND_TITULO}>Bajas por profesora</div>
                <div style={IND_NOTA}>Mismo cálculo que por curso, agrupado por la profesora a cargo.</div>
                {profRanking.map(p => (
                  <div key={p.nombre} style={IND_FILA}>
                    <span style={{color:'var(--text)',fontWeight:600}}>{p.nombre}</span>
                    <span style={{color:'var(--text3)',whiteSpace:'nowrap'}}>
                      {p.bajas} de {p.bajas + p.activos} · <strong style={{color:'var(--text)'}}>{fmtNum(p.tasa * 100)}%</strong>
                    </span>
                  </div>
                ))}
              </div>

              {/* Permanencia y valor de vida */}
              <div style={IND_CARD}>
                <div style={IND_TITULO}>Permanencia antes de la baja</div>
                <div style={IND_NOTA}>Meses entre la fecha de alta y la fecha de baja.</div>
                {permPromedio != null && permMediana != null ? (
                  <>
                    <div style={IND_FILA}><span style={{color:'var(--text2)'}}>Promedio</span><strong>{fmtNum(permPromedio)} meses</strong></div>
                    <div style={IND_FILA}><span style={{color:'var(--text2)'}}>Mediana</span><strong>{fmtNum(permMediana)} meses</strong></div>
                    <div style={IND_FILA}><span style={{color:'var(--text2)'}}>Bajas en los primeros 3 meses</span><strong>{bajasTempranas} ({Math.round((bajasTempranas / mesesOrd.length) * 100)}%)</strong></div>
                  </>
                ) : (
                  <div style={{fontSize:'12px',color:'var(--text3)'}}>Sin fechas de alta disponibles para este filtro.</div>
                )}
                {!ocultarMontos && valorVidaProm != null && (
                  <div style={IND_FILA}><span style={{color:'var(--text2)'}}>Valor de vida perdido por baja</span><strong>${valorVidaProm.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</strong></div>
                )}
                {!ocultarMontos && valorVidaProm != null && (
                  <div style={{...IND_NOTA, marginTop:'6px', marginBottom:0}}>Cuota mensual × meses de permanencia, promedio de las bajas con cuota cargada.</div>
                )}
              </div>

              {/* Motivos recuperables */}
              <div style={IND_CARD}>
                <div style={IND_TITULO}>Motivos potencialmente recuperables</div>
                <div style={{fontSize:'26px',fontWeight:800,color:'var(--text)'}}>{pctEvitables}%</div>
                <div style={{fontSize:'11.5px',color:'var(--text2)',marginBottom:'8px'}}>{evitables} de {bajasFiltradas.length} bajas</div>
                <div style={IND_NOTA}>Cuentan como recuperables: inasistencias, problemas de horario, razones económicas y falta de respuesta. Motivos personales, finalización del curso y mudanzas no se cuentan.</div>
              </div>

              {/* Edad × motivo */}
              <div style={IND_CARD}>
                <div style={IND_TITULO}>Motivo principal por edad</div>
                <div style={IND_NOTA}>Motivo más frecuente en cada rango de edad.</div>
                {edadMotivo.map(x => (
                  <div key={x.rango} style={IND_FILA}>
                    <span style={{color:'var(--text)', fontWeight:600}}>{x.rango} <span style={{color:'var(--text3)', fontWeight:400}}>({x.total})</span></span>
                    <span style={{color:'var(--text3)', textAlign:'right'}}>{x.topMotivo} · {x.topCant}</span>
                  </div>
                ))}
              </div>

              {/* Recuperación */}
              <div style={IND_CARD}>
                <div style={IND_TITULO}>Reactivaciones (histórico)</div>
                <div style={{fontSize:'26px',fontWeight:800,color:'var(--text)'}}>{pctReactivadas != null ? `${pctReactivadas}%` : '—'}</div>
                <div style={{fontSize:'11.5px',color:'var(--text2)'}}>{ind.reactivadas} de {ind.bajasTotales} bajas volvieron a la institución</div>
              </div>
            </div>
          </div>
        )}

        {/* Lista de bajas */}
        {!loadingBajas && bajasFiltradas.length > 0 && (
          <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'16px',overflow:'hidden'}}>
            {bajasFiltradas.map((b, i) => {
              const mc = MOTIVOS_COLORES[b.motivo] || MOTIVO_DEFAULT
              const rango = categorizarRangoEdad(b)
              const rc = RANGO_EDAD_COLORES[rango] || MOTIVO_DEFAULT
              return (
                <div key={b.id} style={{display:'flex',alignItems:'center',gap:'12px',padding:'12px 16px',
                  borderBottom:i<bajasFiltradas.length-1?'1px solid var(--border)':'none'}}>
                  <div style={{flexShrink:0,width:'38px',textAlign:'center'}}>
                    <div style={{fontSize:'11px',fontWeight:800,color:'var(--red)'}}>
                      {b.fecha_baja ? new Date(b.fecha_baja+'T12:00').toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit'}) : '—'}
                    </div>
                    <div style={{fontSize:'10px',color:'var(--text3)'}}>
                      {b.fecha_baja ? b.fecha_baja.split('-')[0] : ''}
                    </div>
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:'13px',fontWeight:700,color:'var(--text)',display:'flex',alignItems:'center',gap:'6px',flexWrap:'wrap'}}>
                      <span>{b.alumno_nombre} {b.alumno_apellido}</span>
                      <span style={{fontSize:'10.5px',fontWeight:600,color:'var(--text2)',background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'20px',padding:'1px 7px',whiteSpace:'nowrap'}}>{textoEdad(b)}</span>
                    </div>
                    <div style={{fontSize:'11px',color:'var(--text3)',marginTop:'2px'}}>
                      {b.curso_nombre||'—'} · {b.nivel||'—'}
                      {!ocultarMontos && b.cuota_mensual ? ` · $${b.cuota_mensual.toLocaleString('es-AR')}/mes` : ''}
                    </div>
                  </div>
                  <div style={{display:'flex',flexDirection:'column',gap:'4px',alignItems:'flex-end',flexShrink:0}}>
                    <div style={{padding:'3px 10px',borderRadius:'20px',fontSize:'11px',fontWeight:600,background:mc.bg,color:mc.color,maxWidth:'160px',textAlign:'center',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
                      {b.motivo||'Sin motivo'}
                    </div>
                    <div style={{padding:'2px 8px',borderRadius:'20px',fontSize:'10px',fontWeight:600,background:rc.bg,color:rc.color}}>
                      {rango}
                    </div>
                    {puedeReactivar && b.alumno_id && (
                      <button onClick={() => abrirReactivar(b)}
                        style={{marginTop:'2px',padding:'4px 10px',background:'var(--white)',color:'var(--v)',border:'1.5px solid var(--v)',borderRadius:'20px',fontSize:'10.5px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap'}}>
                        ↺ Reactivar
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {!loadingBajas && hayEdadActual && (
          <div style={{fontSize:'11px',color:'var(--text3)',marginTop:'8px'}}>
            * Edad actual del alumno: esa baja no tiene guardada la edad del momento en que se dio de baja.
          </div>
        )}

        {/* Modal: reactivar alumno */}
        {bajaAReactivar && (
          <ModalSheet title="Reactivar alumno" onClose={() => !guardandoReactivacion && setBajaAReactivar(null)}>
            <div style={{fontSize:'13px',color:'var(--text2)',marginBottom:'16px',lineHeight:1.5}}>
              <strong>{bajaAReactivar.alumno_nombre} {bajaAReactivar.alumno_apellido}</strong> vuelve a la plataforma.
              Esta baja dejará de contar en los reportes. Elegí el curso al que se reincorpora
              y, si corresponde, el monto que queda debiendo.
            </div>
            <Field2 label="Curso">
              <select value={cursoReactivar} onChange={e => setCursoReactivar(e.target.value)} style={IS} disabled={guardandoReactivacion}>
                <option value="">— Seleccioná un curso —</option>
                {[...cursosParaReactivar].sort((a: any, b: any) => (a.nombre||'').localeCompare(b.nombre||'')).map((c: any) => (
                  <option key={c.id} value={c.id}>{c.nombre}{c.nivel ? ` · ${c.nivel}` : ''}</option>
                ))}
              </select>
            </Field2>
            <Field2 label="Deuda pendiente (opcional)">
              <input type="number" min="0" step="0.01" placeholder="0"
                value={montoDeudaReactivar} onChange={e => setMontoDeudaReactivar(e.target.value)}
                style={IS} disabled={guardandoReactivacion} />
              <div style={{fontSize:'11px',color:'var(--text3)',marginTop:'4px'}}>
                Si el alumno debe algo de antes de irse, quedará registrado como deuda pendiente en Pagos.
              </div>
            </Field2>
            <div style={{display:'flex',gap:'10px',marginTop:'18px'}}>
              <BtnG onClick={() => setBajaAReactivar(null)} style={{flex:1}}>Cancelar</BtnG>
              <BtnP onClick={confirmarReactivacion} disabled={guardandoReactivacion || !cursoReactivar} style={{flex:2}}>
                {guardandoReactivacion ? 'Reactivando...' : 'Confirmar reactivación'}
              </BtnP>
            </div>
          </ModalSheet>
        )}
      </div>
    )
  }

  // ── VISTA RENOVACIÓN DE MATRÍCULA ──
  if (vista === 'renovacion_matricula') {
    const MESES_LISTA2 = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']
    const alumnosActivos = alumnos.filter((a:any) => (a as any).activo !== false)
    const todosSeleccionados = alumnosActivos.length > 0 && renovacionSeleccionados.size === alumnosActivos.length
    const toggleTodos = () => {
      if (todosSeleccionados) setRenovacionSeleccionados(new Set())
      else setRenovacionSeleccionados(new Set(alumnosActivos.map(a => a.id)))
    }

    const aplicarRenovacion = async () => {
      const monto = parseFloat(renovacionMonto)
      if (isNaN(monto) || monto <= 0) { showToast('Ingresá un monto válido', 'warning'); return }
      if (renovacionSeleccionados.size === 0) { showToast('Seleccioná al menos un alumno', 'warning'); return }
      const mesNombre = MESES_LISTA2[renovacionMes]
      window.dispatchEvent(new CustomEvent('confirm-action', { detail: {
        mensaje: `¿Registrar matrícula a ${renovacionSeleccionados.size} alumno${renovacionSeleccionados.size !== 1 ? 's' : ''}?`,
        detalle: `$${monto.toLocaleString('es-AR')} · ${mesNombre} ${renovacionAnio}`,
        labelConfirm: 'Registrar matrículas',
        onConfirm: async () => {
          setRenovacionAplicando(true)
          let ok = 0; let err = 0
          const fechaHoy = new Date().toISOString().split('T')[0]
          await Promise.all([...renovacionSeleccionados].map(async (alumno_id) => {
            try {
              const res = await fetch('/api/registrar-pago', {
                method: 'POST', headers: apiHeaders(),
                body: JSON.stringify({ alumno_id, mes: mesNombre, anio: renovacionAnio, monto, metodo: renovacionMetodo, fecha_pago: fechaHoy, tipo: 'matricula', observaciones: 'Renovación matrícula anual' })
              })
              if (res.ok) ok++; else err++
            } catch { err++ }
          }))
          setRenovacionResultado({ ok, err })
          setRenovacionAplicando(false)
          showToast(`✓ ${ok} matrículas registradas`)
          logActivity('Renovación matrícula masiva', 'Alumnos', `${ok} alumnos · $${monto.toLocaleString('es-AR')} · ${mesNombre} ${renovacionAnio}`)
        }
      }}))
    }

    return (
      <div className="fade-in">
        <BtnG sm onClick={irALista} style={{marginBottom:'20px'}}>← Volver</BtnG>
        <div style={{fontSize:'20px',fontWeight:700,marginBottom:'6px'}}>Renovación de matrícula</div>
        <div style={{fontSize:'13px',color:'var(--text2)',marginBottom:'20px'}}>Registrá la matrícula del ciclo lectivo a múltiples alumnos a la vez.</div>

        {renovacionResultado ? (
          <div style={{padding:'24px',background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'16px',textAlign:'center'}}>
            <div style={{fontSize:'40px',marginBottom:'12px'}}>✓</div>
            <div style={{fontSize:'18px',fontWeight:700,marginBottom:'4px',color:'var(--green)'}}>{renovacionResultado.ok} matrículas registradas</div>
            {renovacionResultado.err > 0 && <div style={{fontSize:'13px',color:'var(--red)',marginBottom:'8px'}}>{renovacionResultado.err} errores</div>}
            <div style={{display:'flex',gap:'10px',justifyContent:'center',marginTop:'16px'}}>
              <BtnG sm onClick={() => setRenovacionResultado(null)}>Otra renovación</BtnG>
              <BtnP sm onClick={irALista}>Volver a alumnos</BtnP>
            </div>
          </div>
        ) : (
          <>
            <Card>
              <SL style={{marginBottom:'12px'}}>Configuración del pago</SL>
              <Row2>
                <Field2 label="Mes">
                  <select style={IS} value={renovacionMes} onChange={e => setRenovacionMes(+e.target.value)}>
                    {MESES_LISTA2.map((m,i) => <option key={m} value={i}>{m}</option>)}
                  </select>
                </Field2>
                <Field2 label="Año">
                  <input type="number" style={IS} value={renovacionAnio} onChange={e => setRenovacionAnio(+e.target.value)} min={2020} max={2035} />
                </Field2>
              </Row2>
              <Row2>
                <Field2 label="Monto matrícula ($)"><Input type="number" value={renovacionMonto} onChange={(v:string)=>setRenovacionMonto(v)} placeholder="Ej: 50000" /></Field2>
                <Field2 label="Método">
                  <select style={IS} value={renovacionMetodo} onChange={e => setRenovacionMetodo(e.target.value)}>
                    {['Efectivo','Transferencia','Tarjeta','MercadoPago','Otro'].map(m=><option key={m}>{m}</option>)}
                  </select>
                </Field2>
              </Row2>
            </Card>

            <Card>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'12px'}}>
                <SL>Alumnos ({renovacionSeleccionados.size} seleccionados)</SL>
                <button onClick={toggleTodos} style={{fontSize:'12px',fontWeight:600,color:'var(--v)',background:'none',border:'none',cursor:'pointer'}}>
                  {todosSeleccionados ? 'Deseleccionar todos' : 'Seleccionar todos'}
                </button>
              </div>
              <div style={{maxHeight:'340px',overflowY:'auto',display:'flex',flexDirection:'column',gap:'6px'}}>
                {alumnosActivos.map((a:any) => {
                  const sel = renovacionSeleccionados.has(a.id)
                  return (
                    <div key={a.id} onClick={() => setRenovacionSeleccionados(prev => { const n = new Set(prev); sel ? n.delete(a.id) : n.add(a.id); return n })}
                      style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',borderRadius:'12px',border:`1.5px solid ${sel?'var(--v)':'var(--border)'}`,background:sel?'var(--vl)':'var(--white)',cursor:'pointer',transition:'all .15s'}}>
                      <div style={{width:20,height:20,borderRadius:6,border:`2px solid ${sel?'var(--v)':'var(--border)'}`,background:sel?'var(--v)':'transparent',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                        {sel && <span style={{color:'#fff',fontSize:'12px',lineHeight:1}}>✓</span>}
                      </div>
                      <Av color={a.color} size={34}>{a.nombre[0]}{a.apellido[0]}</Av>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontSize:'13.5px',fontWeight:600}}>{a.nombre} {a.apellido}</div>
                        
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>

            {renovacionSeleccionados.size > 0 && renovacionMonto && (
              <div style={{padding:'12px 16px',background:'var(--vl)',borderRadius:'12px',marginBottom:'14px',fontSize:'13px',color:'var(--v)',fontWeight:500}}>
                Total a registrar: <strong>${(parseFloat(renovacionMonto)||0 * renovacionSeleccionados.size).toLocaleString('es-AR')}</strong> · {renovacionSeleccionados.size} alumno{renovacionSeleccionados.size!==1?'s':''}
              </div>
            )}

            <BtnP onClick={aplicarRenovacion} disabled={renovacionAplicando || renovacionSeleccionados.size === 0 || !renovacionMonto} style={{width:'100%'}}>
              {renovacionAplicando ? 'Registrando...' : `Registrar ${renovacionSeleccionados.size} matrícula${renovacionSeleccionados.size!==1?'s':''}`}
            </BtnP>
          </>
        )}
      </div>
    )
  }


  return null
}

// Componente inline para editar fecha de nacimiento (disponible para profesoras)
function FechaNacimientoField({ alumnoId, fechaActual, puedeEditar, onActualizar }: {
  alumnoId: string; fechaActual: string; puedeEditar: boolean; onActualizar: (f: string) => void
}) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(fechaActual)
  const [guardando, setGuardando] = useState(false)

  const guardar = async (nuevaFecha: string) => {
    if (nuevaFecha === fechaActual) { setEditando(false); return }
    setGuardando(true)
    try {
      await fetch('/api/actualizar-alumno', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: alumnoId, datos: { fecha_nacimiento: nuevaFecha || null } })
      })
      onActualizar(nuevaFecha)
    } catch(e) { console.error(e) }
    setGuardando(false)
    setEditando(false)
  }

  const IS_DATE = { padding:'8px 11px', border:'1.5px solid var(--v)', borderRadius:'10px', fontSize:'13px', background:'var(--white)', outline:'none', fontFamily:'inherit' } as const

  return (
    <div style={{marginBottom:'11px'}}>
      <div style={{fontSize:'10.5px',fontWeight:600,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'3px'}}>
        Fecha de nacimiento
      </div>
      {!editando ? (
        <div style={{display:'flex',alignItems:'center',gap:'8px',padding:'8px 11px',border:'1.5px solid var(--border)',borderRadius:'10px',background:'var(--bg)'}}>
          <span style={{flex:1,fontSize:'13px',color:'var(--text2)'}}>
            {valor ? new Date(valor+'T12:00:00').toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'}) : '—'}
          </span>
          {puedeEditar && (
            <button onClick={() => setEditando(true)}
              style={{padding:'3px 10px',background:'var(--vl)',color:'var(--v)',border:'1px solid #d4a8e8',borderRadius:'7px',fontSize:'11px',fontWeight:600,cursor:'pointer'}}>
              {valor ? 'Editar' : '+ Cargar'}
            </button>
          )}
        </div>
      ) : (
        <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
          <input type="date" value={valor} onChange={e => setValor(e.target.value)} style={IS_DATE} autoFocus />
          <button onClick={() => guardar(valor)} disabled={guardando}
            style={{padding:'7px 12px',background:'var(--v)',color:'#fff',border:'none',borderRadius:'8px',fontSize:'12px',fontWeight:600,cursor:'pointer'}}>
            {guardando ? '...' : '✓'}
          </button>
          <button onClick={() => { setValor(fechaActual); setEditando(false) }}
            style={{padding:'7px 10px',background:'transparent',color:'var(--text3)',border:'1.5px solid var(--border)',borderRadius:'8px',fontSize:'12px',cursor:'pointer'}}>
            ✕
          </button>
        </div>
      )}
    </div>
  )
}

function AlumnoDetalle({ alumno:a, puedeVerPagos, puedeEditar, tab, setTab, onVolver, onEditar, onEliminar, confirmDelete, onCancelDelete, onConfirmDelete, modalPago, setModalPago, pago, setPago }: any) {
  const { usuario } = useAuth()
  const ocultarMontos = usuario?.rol === 'profesora' || usuario?.rol === 'coordinadora'
  const { pagos: _pagos, registrar } = usePagos(a.id)
  const [pagos, setPagosLocal] = useState<any[]>([])
  useEffect(() => { setPagosLocal(_pagos) }, [_pagos])
  useEffect(() => {
    const handler = async (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.alumno_id !== a.id) return
      const sb = createClient()
      const { data } = await sb.from('pagos_alumnos').select('*').eq('alumno_id', a.id).order('created_at', { ascending: false })
      if (data) setPagosLocal(data)
    }
    window.addEventListener('recargar-pagos', handler)
    return () => window.removeEventListener('recargar-pagos', handler)
  }, [a.id])
  const { historial } = useHistorialCursos(a.id)
  const { historial: histCuotas } = useCuotasHistorial(a.id)
  const [guardandoPago, setGuardandoPago] = useState(false)
  const [cursoActual, setCursoActual] = useState<any>(null)
  const [clasesAsistidasMes, setClasesAsistidasMes] = useState<{id:string,fecha:string,tema:string}[]>([])
  const [cargandoClasesAsist, setCargandoClasesAsist] = useState(false)
  const { cursos: todosLosCursos } = useCursos()
  const [modalAsignarCurso, setModalAsignarCurso] = useState(false)
  const [asignando, setAsignando] = useState(false)
  const [busqCurso, setBusqCurso] = useState('')
  const col = NIVEL_COL[a.nivel]

  useEffect(() => {
    const sb = createClient()
    sb.from('cursos_alumnos')
      .select('curso_id, cursos(id, nombre, nivel, dias, hora_inicio, hora_fin)')
      .eq('alumno_id', a.id)
      .then(({ data, error }) => {
        if (error) { setCursoActual(null); return }
        if (data && data.length > 0) {
          const cursoData = (data[0] as any).cursos
          if (cursoData) {
            setCursoActual(cursoData)
          } else {
            const cursoId = data[0].curso_id
            const cursoDelStore = todosLosCursos.find((c:any) => c.id === cursoId)
            setCursoActual(cursoDelStore || null)
          }
        } else {
          setCursoActual(null)
        }
      }, () => setCursoActual(null))
  }, [a.id, todosLosCursos.length])

  // ── Cursos "por clase" (particulares): traer clases del mes a las que asistió
  // Y QUE TODAVÍA NO TIENEN UN PAGO REGISTRADO, para sugerir cuáles cobrar.
  // Cada clase pendiente se cobra como un pago propio (tipo 'clase_particular',
  // ligado a esa clase por clase_id) — así el recibo de una clase ya cobrada
  // nunca se rompe ni cambia de monto cuando se cobra la clase siguiente
  // (ver src/lib/pagos.ts). Se recalcula si cambia el mes/año elegido en el modal.
  useEffect(() => {
    if (!modalPago || !a.tarifa_clase || !cursoActual?.id) { setClasesAsistidasMes([]); return }
    const mesIdx = MESES.indexOf(pago.mes)
    if (mesIdx < 0) return
    const desde = `${pago.anio}-${String(mesIdx + 1).padStart(2, '0')}-01`
    // Último día REAL del mes — ver comentario equivalente en Pagos.tsx.
    // "-31" fijo rompe silenciosamente en meses de 30 días y febrero.
    const ultimoDia = new Date(pago.anio, mesIdx + 1, 0).getDate()
    const hasta = `${pago.anio}-${String(mesIdx + 1).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`
    setCargandoClasesAsist(true)
    const sb = createClient()
    sb.from('clases').select('id, fecha, tema').eq('curso_id', cursoActual.id).gte('fecha', desde).lte('fecha', hasta)
      .then(async ({ data: clases }) => {
        const claseIds = (clases || []).map((c: any) => c.id)
        if (claseIds.length === 0) { setClasesAsistidasMes([]); setCargandoClasesAsist(false); return }
        const [{ data: asist }, { data: yaCobradas }] = await Promise.all([
          sb.from('asistencia_clases').select('clase_id, estado').eq('alumno_id', a.id).in('clase_id', claseIds),
          sb.from('pagos_alumnos').select('clase_id').eq('alumno_id', a.id).in('clase_id', claseIds),
        ])
        const asistidas = new Set((asist || []).filter((r: any) => r.estado === 'P' || r.estado === 'T').map((r: any) => r.clase_id))
        const cobradas = new Set((yaCobradas || []).map((r: any) => r.clase_id).filter(Boolean))
        const pendientes = (clases || [])
          .filter((c: any) => asistidas.has(c.id) && !cobradas.has(c.id))
          .sort((x: any, y: any) => x.fecha.localeCompare(y.fecha))
          .map((c: any) => ({ id: c.id, fecha: c.fecha, tema: c.tema || 'Sin tema cargado' }))
        setClasesAsistidasMes(pendientes)
        setCargandoClasesAsist(false)
        setPago((prev: any) => ({ ...prev, monto: pendientes.length * (a.tarifa_clase || 0) }))
      })
  }, [modalPago, cursoActual?.id, pago.mes, pago.anio, a.id, a.tarifa_clase]) // eslint-disable-line react-hooks/exhaustive-deps

  const asignarCurso = async (cursoId: string) => {
    setAsignando(true)
    const nuevo = todosLosCursos.find((c:any) => c.id === cursoId)
    // Actualizar UI inmediatamente (optimistic)
    setCursoActual(nuevo || { id: cursoId })
    setModalAsignarCurso(false)
    setAsignando(false)
    // Guardar en DB en background - primero borrar curso anterior, luego insertar nuevo
    const sb = createClient()
    ;(async () => {
      try {
        const sb2 = createClient()
        // Obtener el curso actual ANTES de borrarlo (para limpiar asistencias)
        const { data: cursoAnteriorData } = await sb2
          .from('cursos_alumnos')
          .select('curso_id')
          .eq('alumno_id', a.id)
          .limit(1)
          .single()
        const cursoAnteriorId = cursoAnteriorData?.curso_id

        const { error: delErr } = await sb2.from('cursos_alumnos').delete().eq('alumno_id', a.id)
        if (delErr) { console.error('[asignarCurso] delete:', delErr.message); return }

        // Limpiar asistencias del curso anterior para que el contador vuelva a cero
        if (cursoAnteriorId && cursoAnteriorId !== cursoId) {
          const { data: clasesAnteriores } = await sb2
            .from('clases')
            .select('id')
            .eq('curso_id', cursoAnteriorId)
          if (clasesAnteriores?.length) {
            const claseIds = clasesAnteriores.map((c: any) => c.id)
            await sb2.from('asistencia_clases')
              .delete()
              .eq('alumno_id', a.id)
              .in('clase_id', claseIds)
          }
        }

        const { error: insErr } = await sb2.from('cursos_alumnos').insert({
          curso_id: cursoId,
          alumno_id: a.id,
          fecha_ingreso: new Date().toISOString().split('T')[0]
        })
        if (insErr) {
          console.error('[asignarCurso] insert:', insErr.message)
          showToast('Error al asignar el curso. Recargá y verificá.', 'error')
          return
        }
        window.dispatchEvent(new CustomEvent('curso-alumno-updated'))
      } catch(e: any) { console.error('[asignarCurso]', e?.message) }
    })()
  }

  const [ultimoPago, setUltimoPago] = useState<any>(null)
  const [modalRecibo, setModalRecibo] = useState(false)
  const [pagoAEliminar, setPagoAEliminar] = useState<any>(null)
  const [eliminandoPago, setEliminandoPago] = useState(false)

  // Normalizar teléfono al formato wa.me (+54 9 11 XXXXXXXX)
  const normalizarTel = (tel: string) => {
    if (!tel) return ''
    let t = tel.replace(/\D/g, '')
    // Quitar 0 inicial de código de área
    if (t.startsWith('0')) t = t.slice(1)
    // Quitar 54 si ya lo tiene
    if (t.startsWith('54')) t = t.slice(2)
    // Quitar 9 de celular si ya lo tiene al inicio
    if (t.startsWith('9') && t.length > 10) t = t.slice(1)
    return '549' + t
  }

  const abrirWS = (tel: string, msg: string) => {
    const num = normalizarTel(tel)
    if (!num || num.length < 12) { showToast('No hay teléfono cargado para este contacto', 'warning'); return }
    const url = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
    window.open(url, '_blank')
  }

  // Reenvío del comprobante de inscripción para un alumno YA existente.
  // El comprobante en sí (/api/comprobante-inscripcion/[id]) ya se genera y
  // se ofrece por WhatsApp automáticamente al CREAR un alumno (ver guardar()
  // en el componente de lista). Este botón cubre el caso de reenviarlo
  // después — alumno viejo, se perdió el link, cambió de teléfono, etc.
  // Como wa.me no permite adjuntar archivos, se manda el link público del
  // comprobante (HTML con botón "Guardar / Imprimir PDF") por texto.
  const enviarComprobanteInscripcion = () => {
    const contacto = a.es_menor ? (a.padre_nombre || 'familia') : a.nombre
    const tel = a.es_menor ? a.padre_telefono : a.telefono
    if (!tel) { showToast('No hay teléfono cargado para este contacto', 'warning'); return }
    const urlComprobante = `${window.location.origin}/api/comprobante-inscripcion/${a.id}`
    const msg = renderPlantilla('comprobante', { contacto, alumno: `${a.nombre} ${a.apellido}`, link: urlComprobante })
    abrirWS(tel, msg)
  }

  const msgCuotaPendiente = () => {
    const contacto = a.es_menor ? a.padre_nombre || 'familia' : a.nombre
    const tel = a.es_menor ? a.padre_telefono : a.telefono
    const msg = renderPlantilla('cuota_recordatorio', { contacto, periodo: `${pago.mes} ${pago.anio}`, alumno: `${a.nombre} ${a.apellido}`, monto_linea: !ocultarMontos && !a.tarifa_clase ? `💰 Monto: *$${(a.cuota_mensual||0).toLocaleString('es-AR')}*\n` : '', curso: cursoActual?.nombre || '—' })
    abrirWS(tel, msg)
  }

  const eliminarPago = async () => {
    if (!pagoAEliminar) return
    setEliminandoPago(true)
    try {
      const res = await fetch('/api/registrar-pago', {
        method: 'DELETE',
        headers: apiHeaders(),
        body: JSON.stringify({ id: pagoAEliminar.id })
      })
      const json = await res.json()
      if (json.ok) {
        showToast('Pago eliminado')
        logActivity('Eliminó pago', 'Pagos', `${a.nombre} ${a.apellido} — ${pagoAEliminar.mes} ${pagoAEliminar.anio} — $${pagoAEliminar.monto}`)
        window.dispatchEvent(new CustomEvent('pago-registrado', { detail: { alumno_id: a.id } }))
      } else {
        showToast('Error al eliminar: ' + (json.error || 'Error desconocido'), 'error')
      }
    } catch (e: any) {
      showToast('Error al eliminar pago', 'error')
    }
    setEliminandoPago(false)
    setPagoAEliminar(null)
  }

  const generarRecibo = (p: any) => {
    const contacto = a.es_menor ? a.padre_nombre || a.nombre : a.nombre
    const tel = a.es_menor ? a.padre_telefono : a.telefono
    const fecha = p.fecha_pago ? new Date(p.fecha_pago+'T12:00:00').toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'}) : new Date().toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'})
    const monto = (p.monto||0).toLocaleString('es-AR')

    // Si el pago tiene id de DB → abrir URL pública y ofrecer WS
    if (p.id) {
      const urlRecibo = `${window.location.origin}/api/recibo/${p.id}`
      window.open(urlRecibo, '_blank')
      if (tel) {
        const msgWS = renderPlantilla('recibo', { contacto, periodo: `${p.mes} ${p.anio}`, alumno: `${a.nombre} ${a.apellido}`, monto, fecha, metodo: p.metodo||'Efectivo', link: urlRecibo })
        setUltimoPago({ tel, msg: msgWS, urlRecibo })
        setModalRecibo(true)
      }
      return
    }

    // Fallback: pago sin id todavía → HTML local con print automático
    const num = Math.floor(Math.random()*900000)+100000
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Recibo ${a.nombre} ${a.apellido}</title>
    <style>body{font-family:Arial,sans-serif;padding:0;margin:0;background:#f5f0fa}.wrap{max-width:400px;margin:20px auto;background:white;border-radius:20px;overflow:hidden;box-shadow:0 8px 32px rgba(101,47,141,.15)}.hdr{background:${marca().color};padding:24px;color:white}.logo{font-size:20px;font-weight:900}.logo span{opacity:.7;font-weight:400}.rec-num{font-size:12px;opacity:.7;margin-top:2px}.monto-sec{background:#f2e8f9;padding:20px;text-align:center;border-bottom:2px dashed #d4a8e8}.monto-lab{font-size:11px;color:#9b8eaa;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px}.monto{font-size:44px;font-weight:900;color:${marca().color};letter-spacing:-2px}.monto-mes{font-size:13px;color:#9b8eaa;margin-top:4px}.body{padding:20px}.fila{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0edf5}.fila:last-child{border-bottom:none}.fila-lab{font-size:11px;color:#9b8eaa;font-weight:700;text-transform:uppercase;letter-spacing:.04em}.fila-val{font-size:13px;color:#1a1020;font-weight:700;text-align:right;max-width:60%}.badge{background:#e6f4ec;color:#2d7a4f;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700}.footer{background:#faf7fd;padding:14px 20px;text-align:center;font-size:11px;color:#9b8eaa}@media print{body{background:white}.wrap{box-shadow:none;margin:0;border-radius:0}}</style></head><body>
    <div class="wrap"><div class="hdr"><div class="logo">${marca().logoHtml}</div><div class="rec-num">Comprobante #${num} · ${fecha}</div></div>
    <div class="monto-sec"><div class="monto-lab">Total abonado</div><div class="monto">$${monto}</div><div class="monto-mes">Cuota ${p.mes} ${p.anio}</div></div>
    <div class="body"><div class="fila"><div class="fila-lab">Alumno</div><div class="fila-val">${a.nombre} ${a.apellido}</div></div><div class="fila"><div class="fila-lab">Método</div><div class="fila-val">${p.metodo||'Efectivo'}</div></div><div class="fila"><div class="fila-lab">Fecha</div><div class="fila-val">${fecha}</div></div><div class="fila"><div class="fila-lab">Estado</div><div class="fila-val"><span class="badge">✓ Pagado</span></div></div></div>
    <div class="footer">${marca().nombre}</div></div>
    <script>setTimeout(function(){window.print()},400)</script></body></html>`
    const blob = new Blob([html], {type:'text/html;charset=utf-8'})
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 15000)
    if (tel) {
      const msgWS = renderPlantilla('recibo_sin_link', { contacto, alumno: `${a.nombre} ${a.apellido}`, periodo: `${p.mes} ${p.anio}`, monto, fecha, metodo: p.metodo || 'Efectivo' })
      setUltimoPago({ tel, msg: msgWS, urlRecibo: null })
      setModalRecibo(true)
    }
  }
  const guardarPago = async () => {
    setGuardandoPago(true)

    // ── Clase particular: un pago propio POR CLASE pendiente, no un total ──
    // acumulado. Cada uno queda como fila independiente e inmutable (tipo
    // 'clase_particular' + clase_id), así el recibo de una clase ya cobrada
    // nunca se rompe ni cambia de monto al cobrar la clase siguiente.
    if (a.tarifa_clase) {
      if (clasesAsistidasMes.length === 0) {
        setGuardandoPago(false)
        showToast('No hay clases pendientes de cobro este mes', 'warning')
        return
      }
      const resultados = await Promise.all(
        clasesAsistidasMes.map(c => registrar({
          alumno_id: a.id,
          mes: pago.mes,
          anio: pago.anio,
          monto: a.tarifa_clase,
          metodo: pago.metodo,
          fecha_pago: pago.fecha_pago,
          observaciones: pago.observaciones || `Clase particular — ${new Date(c.fecha + 'T12:00:00').toLocaleDateString('es-AR')}`,
          tipo: 'clase_particular',
          clase_id: c.id,
        }))
      )
      setGuardandoPago(false)
      setModalPago(false)
      const ok = resultados.filter(Boolean)
      if (ok.length === 0) { showToast('No se pudo registrar el pago', 'error'); return }
      logActivity('Registró pago', 'Pagos', `${a.nombre} ${a.apellido} — ${ok.length} clase${ok.length !== 1 ? 's' : ''} particular${ok.length !== 1 ? 'es' : ''} — $${ok.length * a.tarifa_clase}`)
      window.dispatchEvent(new CustomEvent('pago-registrado', { detail: { alumno_id: a.id, nombre: `${a.nombre} ${a.apellido}` } }))
      if (ok.length < resultados.length) showToast(`${ok.length} de ${resultados.length} clases registradas`, 'warning')
      // Abre el recibo de la última clase cobrada; el resto queda disponible
      // desde el historial de pagos (botón "Ver recibo" en cada fila).
      generarRecibo(ok[ok.length - 1])
      return
    }

    // registrar() devuelve el row de DB con el id real asignado por Supabase
    const resultado = await registrar({ ...pago, alumno_id: a.id })
    setGuardandoPago(false)
    setModalPago(false)
    if (resultado) {
      logActivity('Registró pago', 'Pagos', `${a.nombre} ${a.apellido} — ${pago.mes} ${pago.anio} — $${pago.monto}`)
      window.dispatchEvent(new CustomEvent('pago-registrado', { detail: { alumno_id: a.id, nombre: `${a.nombre} ${a.apellido}` } }))
      // Pasar resultado (con .id de DB) para que generarRecibo use la URL pública /api/recibo/[id]
      generarRecibo(resultado)
    }
  }

  const cursosFiltrados = busqCurso
    ? todosLosCursos.filter(c => c.nombre.toLowerCase().includes(busqCurso.toLowerCase()))
    : todosLosCursos

  return (
    <div className="fade-in">
      <div style={{display:'flex',gap:'8px',marginBottom:'16px',flexWrap:'wrap'}}>
        <BtnG sm onClick={onVolver}>← Volver</BtnG>
        {puedeEditar && <BtnP sm onClick={onEditar}>Editar</BtnP>}
        <BtnG sm onClick={enviarComprobanteInscripcion}>📄 Comprobante de inscripción</BtnG>
        {puedeEditar && <BtnDanger sm onClick={onEliminar}>Dar de baja</BtnDanger>}
      </div>

      <div style={{background:'var(--vl)',borderRadius:'16px',padding:'20px',marginBottom:'16px'}}>
        <div style={{display:'flex',alignItems:'flex-start',gap:'14px',marginBottom:'14px'}}>
          <Av color={a.color} size={64}>{a.nombre[0]}{a.apellido[0]}</Av>
          <div style={{flex:1}}>
            <div style={{fontSize:'20px',fontWeight:700}}>{a.nombre} {a.apellido}</div>
            <div style={{fontSize:'13px',color:'var(--text2)',marginTop:'3px'}}>{a.edad} años{a.telefono?' · '+a.telefono:''}</div>
            <div style={{display:'flex',gap:'6px',flexWrap:'wrap',marginTop:'8px'}}>
              {a.es_menor && <Badge cls="b-blue">Menor</Badge>}
              {cursoActual
                ? <span style={{padding:'4px 10px',borderRadius:'20px',fontSize:'11.5px',fontWeight:600,background:'var(--greenl)',color:'var(--green)'}}>{cursoActual.nombre}</span>
                : <button onClick={() => setModalAsignarCurso(true)} style={{padding:'4px 10px',borderRadius:'20px',fontSize:'11.5px',fontWeight:600,background:'var(--amberl)',color:'var(--amber)',border:'1px solid #e8d080',cursor:'pointer'}}>⚠ Sin curso asignado</button>
              }
            </div>
          </div>
        </div>
        {puedeVerPagos && (
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'1px',background:'var(--border)',borderRadius:'12px',overflow:'hidden'}}>
            <Kpi val={`$${Math.round(pagos.reduce((s:number,p:any)=>s+p.monto,0)/1000)}k`} label="Pagado" color="var(--v)" />
            <Kpi val={pagos.length} label="Pagos" />
            <Kpi val={a.tarifa_clase ? `$${a.tarifa_clase.toLocaleString('es-AR')}/clase` : `$${a.cuota_mensual?.toLocaleString('es-AR')}`} label={a.tarifa_clase ? 'Tarifa' : 'Cuota'} color="var(--v)" />
          </div>
        )}
      </div>

      <div style={{display:'flex',gap:'6px',marginBottom:'18px',overflowX:'auto'}}>
        <TabBtn active={tab==='datos'} onClick={() => setTab('datos')}>Datos</TabBtn>
        {puedeVerPagos && <TabBtn active={tab==='pagos'} onClick={() => setTab('pagos')}>Pagos ({pagos.length})</TabBtn>}
        <TabBtn active={tab==='progreso'} onClick={() => setTab('progreso')}>Progreso</TabBtn>
        <TabBtn active={tab==='notas'} onClick={() => setTab('notas')}>Notas internas</TabBtn>
      </div>

      {tab === 'datos' && <Card>
        <FieldRO label="Nombre" value={`${a.nombre} ${a.apellido}`} />
        {a.dni && <FieldRO label="DNI" value={a.dni} />}
        <FechaNacimientoField
          alumnoId={a.id}
          fechaActual={a.fecha_nacimiento || ''}
          puedeEditar={puedeEditar || usuario?.rol === 'profesora'}
          onActualizar={(fecha: string) => {
            // Actualizar localmente si hay función disponible
          }}
        />
        <FieldRO label="Edad" value={a.edad ? `${a.edad} años` : '—'} />
        {a.fecha_alta && <FieldRO label="Alumno activo desde" value={new Date(a.fecha_alta+'T12:00:00').toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'})} />}
        <FieldRO label="Teléfono" value={a.telefono||'—'} />
        <FieldRO label="Email" value={a.email||'—'} />
        {!ocultarMontos && (a.tarifa_clase
          ? <FieldRO label="Tarifa por clase" value={`$${a.tarifa_clase.toLocaleString('es-AR')}/clase`} />
          : <FieldRO label="Cuota mensual" value={`$${a.cuota_mensual?.toLocaleString('es-AR')}`} />)}

        {/* CURSO */}
        <div style={{marginBottom:'11px'}}>
          <div style={{fontSize:'10.5px',fontWeight:600,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.04em',marginBottom:'3px'}}>Curso asignado</div>
          {cursoActual ? (
            <div style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',border:'1.5px solid var(--border)',borderRadius:'10px',background:'var(--bg)'}}>
              <div style={{flex:1}}>
                <div style={{fontSize:'13px',fontWeight:600,color:'var(--text)'}}>{cursoActual.nombre}</div>
                <div style={{fontSize:'11.5px',color:'var(--text2)',marginTop:'1px'}}>{cursoActual.dias} · {cursoActual.hora_inicio?.slice(0,5)}–{cursoActual.hora_fin?.slice(0,5)}</div>
              </div>
              {puedeEditar && <button onClick={() => setModalAsignarCurso(true)} style={{padding:'5px 10px',background:'var(--vl)',color:'var(--v)',border:'1px solid #d4a8e8',borderRadius:'8px',fontSize:'11px',fontWeight:600,cursor:'pointer'}}>Cambiar</button>}
            </div>
          ) : (
            <div style={{display:'flex',alignItems:'center',gap:'10px',padding:'10px 12px',border:'1.5px solid #e8d080',borderRadius:'10px',background:'var(--amberl)'}}>
              <div style={{flex:1,fontSize:'13px',color:'var(--amber)',fontWeight:500}}>⚠ Sin curso asignado</div>
              {puedeEditar && <button onClick={() => setModalAsignarCurso(true)} style={{padding:'5px 12px',background:'var(--amber)',color:'#fff',border:'none',borderRadius:'8px',fontSize:'11px',fontWeight:600,cursor:'pointer'}}>Asignar</button>}
            </div>
          )}
        </div>

        {a.es_menor && a.padre_nombre && (
          <div style={{background:'var(--vl)',borderRadius:'12px',padding:'14px',marginTop:'10px'}}>
            <SL style={{marginBottom:'8px'}}>Contacto padre/madre</SL>
            <div style={{fontSize:'14px',fontWeight:600}}>{a.padre_nombre}</div>
            <div style={{fontSize:'13px',color:'var(--text2)',marginTop:'3px'}}>{a.padre_telefono} · {a.padre_email}</div>
            {a.padre_dni && <div style={{fontSize:'12px',color:'var(--text3)',marginTop:'3px'}}>DNI: {a.padre_dni}</div>}
          </div>
        )}

        {historial.length > 0 && (
          <div style={{marginTop:'14px'}}>
            <SL style={{marginBottom:'8px'}}>Historial de cursos</SL>
            {historial.map((h:any) => (
              <div key={h.id} style={{display:'flex',alignItems:'center',gap:'8px',padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:'12.5px'}}>
                <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="var(--text3)" strokeWidth="2"><path d="M5 10h10M10 5l5 5-5 5"/></svg>
                <span style={{color:'var(--text2)'}}>{h.curso_anterior_nombre}</span>
                <span style={{color:'var(--text3)'}}>→</span>
                <span style={{fontWeight:600,color:'var(--v)'}}>{h.curso_nuevo_nombre}</span>
                <span style={{marginLeft:'auto',color:'var(--text3)',fontSize:'11px'}}>{fmtFecha(h.fecha)}</span>
              </div>
            ))}
          </div>
        )}

        {!ocultarMontos && histCuotas.length > 0 && (
          <div style={{marginTop:'14px'}}>
            <SL style={{marginBottom:'8px'}}>Historial de cuotas</SL>
            {histCuotas.map((h:any) => (
              <div key={h.id} style={{display:'flex',alignItems:'center',gap:'8px',padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:'12.5px'}}>
                <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="var(--text3)" strokeWidth="2"><path d="M12 2H4a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z"/></svg>
                <span style={{color:'var(--text2)'}}>${h.cuota_anterior?.toLocaleString('es-AR')}</span>
                <span style={{color:'var(--text3)'}}>→</span>
                <span style={{fontWeight:600,color:'var(--green)'}}>${h.cuota_nueva?.toLocaleString('es-AR')}</span>
                <span style={{marginLeft:'auto',color:'var(--text3)',fontSize:'11px'}}>{fmtFecha(h.vigente_desde)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>}

      {tab === 'notas' && <NotasInternaTab alumnoId={a.id} autor={usuario?.nombre || 'Sistema'} rol={usuario?.rol || ''} />}

      {tab === 'pagos' && puedeVerPagos && <Card>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'16px'}}>
          <SL>Historial de pagos</SL>
          <BtnP sm onClick={() => setModalPago(true)}>+ Registrar pago</BtnP>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(12,1fr)',gap:'3px',marginBottom:'14px'}}>
          {MESES.map((m,i) => {
            const pagosDelMes = pagos.filter((x:any) => x.mes === m && x.anio === new Date().getFullYear())
            const futuro = i > new Date().getMonth()
            const estado = estadoPagoMes(pagosDelMes, { esClaseParticular: !!a.tarifa_clase })
            const col = futuro ? 'var(--border)' : estado === 'pagado' ? 'var(--greenl)' : estado === 'parcial' ? 'var(--amberl)' : 'var(--redl)'
            return <div key={m} style={{height:'18px',borderRadius:'3px',background:col}} title={m} />
          })}
        </div>
        {pagos.length === 0 && <div style={{textAlign:'center',padding:'20px',color:'var(--text3)'}}>Sin pagos registrados</div>}
        {[...pagos].map((p:any) => {
          const pagosDelMismoMes = pagos.filter((x:any) => x.mes === p.mes && x.anio === p.anio)
          const estadoMes = estadoPagoMes(pagosDelMismoMes, { esClaseParticular: !!a.tarifa_clase })
          const ok = estadoMes === 'pagado'
          const parc = estadoMes === 'parcial'
          return (
            <div key={p.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'11px 0',borderBottom:'1px solid var(--border)'}}>
              <div>
                <div style={{fontSize:'14px',fontWeight:600}}>{p.tipo === 'clase_particular' ? `Clase particular — ${p.mes} ${p.anio}` : `${p.mes} ${p.anio}`}</div>
                <div style={{fontSize:'12px',color:'var(--text2)',marginTop:'2px'}}>{p.metodo} · {fmtFecha(p.fecha_pago)}</div>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                <div style={{textAlign:'right'}}>
                  <div style={{fontSize:'15px',fontWeight:700}}>${p.monto?.toLocaleString('es-AR')}</div>
                  <Badge cls={ok?'b-green':parc?'b-amber':'b-red'} style={{marginTop:'3px'}}>{ok?'Completo':parc?'Parcial':'Pendiente'}</Badge>
                </div>
                <button onClick={() => generarRecibo(p)} style={{padding:'7px 10px',background:'var(--vl)',color:'var(--v)',border:'none',borderRadius:'9px',fontSize:'11px',fontWeight:700,cursor:'pointer',flexShrink:0}}>
                  Recibo
                </button>
                {puedeEditar && (
                  <button onClick={() => setPagoAEliminar(p)}
                    style={{padding:'7px 8px',background:'var(--redl)',color:'var(--red)',border:'none',borderRadius:'9px',fontSize:'11px',fontWeight:700,cursor:'pointer',flexShrink:0}}>
                    ✕
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </Card>}

      {pagoAEliminar && (
        <ModalSheet title="¿Eliminar pago?" onClose={() => setPagoAEliminar(null)}>
          <div style={{padding:'8px 0 16px'}}>
            <div style={{fontSize:'14px',color:'var(--text)',fontWeight:600,marginBottom:'6px'}}>
              {pagoAEliminar.mes} {pagoAEliminar.anio} · ${pagoAEliminar.monto?.toLocaleString('es-AR')}
            </div>
            <div style={{fontSize:'13px',color:'var(--text2)',marginBottom:'4px'}}>
              {pagoAEliminar.metodo} · {fmtFecha(pagoAEliminar.fecha_pago)}
            </div>
            {pagoAEliminar.observaciones && (
              <div style={{fontSize:'12px',color:'var(--text3)',marginTop:'4px'}}>{pagoAEliminar.observaciones}</div>
            )}
            <div style={{marginTop:'12px',padding:'10px 12px',background:'var(--redl)',borderRadius:'10px',fontSize:'12px',color:'var(--red)',fontWeight:500}}>
              Esta acción no se puede deshacer. El pago será eliminado permanentemente.
            </div>
          </div>
          <div style={{display:'flex',gap:'10px'}}>
            <BtnG style={{flex:1}} onClick={() => setPagoAEliminar(null)}>Cancelar</BtnG>
            <button onClick={eliminarPago} disabled={eliminandoPago}
              style={{flex:2,padding:'12px',background:'var(--red)',color:'#fff',border:'none',borderRadius:'10px',fontSize:'14px',fontWeight:600,cursor:eliminandoPago?'not-allowed':'pointer'}}>
              {eliminandoPago ? 'Eliminando...' : 'Sí, eliminar pago'}
            </button>
          </div>
        </ModalSheet>
      )}

      {confirmDelete && <ModalSheet title="¿Eliminar alumno?" onClose={onCancelDelete}>
        <p style={{fontSize:'14px',color:'var(--text2)',marginBottom:'20px'}}>Esta acción desactiva al alumno del sistema.</p>
        <div style={{display:'flex',gap:'10px'}}>
          <BtnG style={{flex:1}} onClick={onCancelDelete}>Cancelar</BtnG>
          <button onClick={onConfirmDelete} style={{flex:2,padding:'12px',background:'var(--red)',color:'#fff',border:'none',borderRadius:'10px',fontSize:'14px',fontWeight:600,cursor:'pointer'}}>Sí, eliminar</button>
        </div>
      </ModalSheet>}

      {modalAsignarCurso && <ModalSheet title="Asignar curso" onClose={() => setModalAsignarCurso(false)}>
        <div style={{position:'relative',marginBottom:'12px'}}>
          <input type="text" value={busqCurso} onChange={e=>setBusqCurso(e.target.value)} placeholder="Buscar curso..."
            style={{width:'100%',padding:'10px 12px 10px 38px',border:'1.5px solid var(--border)',borderRadius:'10px',fontSize:'14px',fontFamily:'Inter,sans-serif',outline:'none',background:'var(--white)',color:'var(--text)'}} autoFocus />
          <svg style={{position:'absolute',left:'12px',top:'50%',transform:'translateY(-50%)',width:'16px',height:'16px'}} viewBox="0 0 20 20" fill="none" stroke="var(--text3)" strokeWidth="2"><circle cx="9" cy="9" r="6"/><path d="M15 15l3 3"/></svg>
        </div>
        <div style={{maxHeight:'360px',overflowY:'auto'}}>
          {cursosFiltrados.map((c:any) => {
            const esCurrent = cursoActual?.id === c.id
            return (
              <div key={c.id} onClick={() => !asignando && asignarCurso(c.id)}
                style={{display:'flex',alignItems:'center',gap:'10px',padding:'11px 12px',border:'1.5px solid',borderColor:esCurrent?'var(--v)':'var(--border)',borderRadius:'12px',marginBottom:'7px',cursor:asignando?'not-allowed':'pointer',background:esCurrent?'var(--vl)':'var(--white)'}}
                onMouseEnter={e=>{if(!esCurrent)e.currentTarget.style.borderColor='var(--v)'}}
                onMouseLeave={e=>{if(!esCurrent)e.currentTarget.style.borderColor='var(--border)'}}>
                <div style={{flex:1}}>
                  <div style={{fontSize:'14px',fontWeight:600,color:esCurrent?'var(--v)':'var(--text)'}}>{c.nombre} {esCurrent&&'✓'}</div>
                  <div style={{fontSize:'12px',color:'var(--text2)',marginTop:'2px'}}>{c.nivel} · {c.dias||'—'} · {c.hora_inicio?.slice(0,5)||'—'}–{c.hora_fin?.slice(0,5)||'—'}</div>
                </div>
              </div>
            )
          })}
          {cursosFiltrados.length === 0 && <div style={{textAlign:'center',padding:'20px',color:'var(--text3)'}}>No se encontraron cursos</div>}
        </div>
        {asignando && <div style={{textAlign:'center',padding:'12px',color:'var(--v)',fontSize:'13px',fontWeight:600}}>Asignando...</div>}
      </ModalSheet>}

      {tab === 'progreso' && (
        <div>
          {/* Progreso académico del alumno */}
          <Card>
            <SL style={{marginBottom:'12px'}}>Nivel actual</SL>
            <div style={{display:'flex',alignItems:'center',gap:'12px',padding:'12px',background:'var(--vl)',borderRadius:'12px',marginBottom:'16px'}}>
              <div style={{width:44,height:44,borderRadius:13,background:NIVEL_COL[a.nivel]?.bg||'var(--vl)',display:'flex',alignItems:'center',justifyContent:'center'}}>
                <span style={{fontSize:'11px',fontWeight:700,color:NIVEL_COL[a.nivel]?.text||'var(--v)'}}>{(a.nivel||'').slice(0,3).toUpperCase()}</span>
              </div>
              <div>
                <div style={{fontSize:'15px',fontWeight:700,color:'var(--v)'}}>{a.nivel||'Sin nivel'}</div>
                <div style={{fontSize:'12px',color:'var(--text2)',marginTop:'2px'}}>
                  {a.fecha_alta ? `Desde ${new Date(a.fecha_alta+'T12:00:00').toLocaleDateString('es-AR',{month:'long',year:'numeric'})}` : '—'}
                </div>
              </div>
            </div>

            {/* Historial de cursos como timeline */}
            {historial.length > 0 && <>
              <SL style={{marginBottom:'10px'}}>Historial de cursos</SL>
              <div style={{position:'relative',paddingLeft:'20px'}}>
                <div style={{position:'absolute',left:'7px',top:0,bottom:0,width:'1px',background:'var(--border)'}} />
                {historial.map((h:any,i:number) => (
                  <div key={h.id} style={{position:'relative',marginBottom:'14px'}}>
                    <div style={{position:'absolute',left:'-17px',top:'4px',width:'10px',height:'10px',borderRadius:'50%',background:'var(--v)',border:'2px solid var(--white)'}} />
                    <div style={{fontSize:'13px',fontWeight:600,color:'var(--v)'}}>{h.curso_nuevo_nombre}</div>
                    <div style={{fontSize:'11.5px',color:'var(--text3)',marginTop:'2px'}}>{h.curso_anterior_nombre && `← ${h.curso_anterior_nombre} · `}{fmtFecha(h.fecha)}</div>
                  </div>
                ))}
              </div>
            </>}

            {/* Historial de cuotas */}
            {!ocultarMontos && histCuotas.length > 0 && <>
              <SL style={{marginBottom:'10px',marginTop:'16px'}}>Historial de cuotas</SL>
              {histCuotas.map((h:any) => (
                <div key={h.id} style={{display:'flex',alignItems:'center',gap:'8px',padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:'12.5px'}}>
                  <span style={{color:'var(--text3)'}}>$</span>
                  <span style={{textDecoration:'line-through',color:'var(--text3)'}}>${h.cuota_anterior?.toLocaleString('es-AR')}</span>
                  <span style={{color:'var(--text3)'}}>→</span>
                  <span style={{fontWeight:600,color:'var(--v)'}}>${h.cuota_nueva?.toLocaleString('es-AR')}</span>
                  <span style={{marginLeft:'auto',color:'var(--text3)',fontSize:'11px'}}>{fmtFecha(h.vigente_desde)}</span>
                </div>
              ))}
            </>}

            {historial.length === 0 && (ocultarMontos || histCuotas.length === 0) && (
              <div style={{textAlign:'center',padding:'24px',color:'var(--text3)',fontSize:'13px'}}>
                <div style={{fontSize:'32px',marginBottom:'8px'}}>📊</div>
                <div>Sin historial registrado todavía</div>
                <div style={{fontSize:'12px',marginTop:'4px'}}>Los cambios de curso y cuota aparecerán aquí</div>
              </div>
            )}

            {/* Resumen de pagos */}
            {pagos.length > 0 && <>
              <SL style={{marginBottom:'10px',marginTop:'16px'}}>Resumen de pagos</SL>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:'8px'}}>
                <div style={{background:'var(--vl)',borderRadius:'10px',padding:'10px',textAlign:'center'}}>
                  <div style={{fontSize:'18px',fontWeight:700,color:'var(--v)'}}>{pagos.length}</div>
                  <div style={{fontSize:'11px',color:'var(--text3)'}}>Pagos</div>
                </div>
                <div style={{background:'var(--greenl)',borderRadius:'10px',padding:'10px',textAlign:'center'}}>
                  <div style={{fontSize:'18px',fontWeight:700,color:'var(--green)'}}>${Math.round(pagos.reduce((s:number,p:any)=>s+(p.monto||0),0)/1000)}k</div>
                  <div style={{fontSize:'11px',color:'var(--text3)'}}>Total</div>
                </div>
                <div style={{background:'var(--amberl)',borderRadius:'10px',padding:'10px',textAlign:'center'}}>
                  <div style={{fontSize:'18px',fontWeight:700,color:'var(--amber)'}}>
                    {a.tarifa_clase ? `$${a.tarifa_clase.toLocaleString('es-AR')}/clase` : `$${a.cuota_mensual?.toLocaleString('es-AR')}`}
                  </div>
                  <div style={{fontSize:'11px',color:'var(--text3)'}}>
                    {a.tarifa_clase ? 'Tarifa por clase' : 'Cuota actual'}
                  </div>
                </div>
              </div>
            </>}
          </Card>
        </div>
      )}

      {modalPago && <ModalSheet title="Registrar pago" onClose={() => setModalPago(false)}>
        <Field2 label="Mes">
          <select style={IS} value={pago.mes} onChange={e=>setPago({...pago,mes:e.target.value})}>
            {MESES.map(m=><option key={m}>{m}</option>)}
          </select>
        </Field2>
        {a.tarifa_clase && (
          <div style={{padding:'10px 12px',background:'var(--vl)',borderRadius:'10px',marginBottom:'10px'}}>
            <div style={{fontSize:'11px',fontWeight:700,color:'var(--v)',marginBottom:'6px'}}>
              📚 Clases pendientes de cobro en {pago.mes} {pago.anio}
            </div>
            {cargandoClasesAsist ? (
              <div style={{fontSize:'12px',color:'var(--text3)'}}>Buscando clases...</div>
            ) : clasesAsistidasMes.length === 0 ? (
              <div style={{fontSize:'12px',color:'var(--text3)'}}>Sin clases pendientes — ya están todas cobradas, o no hay asistencia registrada este mes.</div>
            ) : (
              <>
                {clasesAsistidasMes.map(c => (
                  <div key={c.id} style={{display:'flex',justifyContent:'space-between',fontSize:'11px',color:'var(--text2)',padding:'2px 0'}}>
                    <span>{new Date(c.fecha+'T12:00:00').toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit'})} — {c.tema}</span>
                  </div>
                ))}
                <div style={{fontSize:'11px',color:'var(--v)',fontWeight:700,marginTop:'6px',borderTop:'1px solid var(--border)',paddingTop:'6px'}}>
                  {clasesAsistidasMes.length} clase{clasesAsistidasMes.length!==1?'s':''} × ${(a.tarifa_clase||0).toLocaleString('es-AR')} = ${(clasesAsistidasMes.length*(a.tarifa_clase||0)).toLocaleString('es-AR')} a cobrar
                </div>
                <div style={{fontSize:'10.5px',color:'var(--text3)',marginTop:'4px'}}>
                  Se registra un pago (y un recibo) por cada clase — no se pueden editar montos individuales acá.
                </div>
              </>
            )}
          </div>
        )}
        {!a.tarifa_clase && (
          <Field2 label="Monto ($)"><Input type="number" value={pago.monto||''} onChange={(v:string)=>setPago({...pago,monto:+v})} /></Field2>
        )}
        <Field2 label="Método">
          <select style={IS} value={pago.metodo} onChange={e=>setPago({...pago,metodo:e.target.value})}>
            <option>Efectivo</option><option>Transferencia</option><option>MercadoPago</option>
          </select>
        </Field2>
        <Field2 label="Fecha"><input style={IS} type="date" value={pago.fecha_pago} onChange={e=>setPago({...pago,fecha_pago:e.target.value})} /></Field2>
        <Field2 label="Observaciones"><Input value={pago.observaciones} onChange={(v:string)=>setPago({...pago,observaciones:v})} placeholder="Opcional..." /></Field2>
        <div style={{display:'flex',gap:'10px',marginTop:'8px'}}>
          <BtnG style={{flex:1}} onClick={() => setModalPago(false)}>Cancelar</BtnG>
          <BtnP style={{flex:2}} onClick={guardarPago} disabled={guardandoPago || (!!a.tarifa_clase && clasesAsistidasMes.length===0)}>{guardandoPago?'Guardando...':'Registrar pago'}</BtnP>
        </div>
      </ModalSheet>}

      {modalRecibo && ultimoPago && <ModalSheet title="Pago registrado ✓" onClose={() => setModalRecibo(false)}>
        <div style={{textAlign:'center',padding:'8px 0 16px'}}>
          <div style={{fontSize:'48px',marginBottom:'8px'}}>✅</div>
          <div style={{fontSize:'15px',fontWeight:700,color:'var(--text)',marginBottom:'4px'}}>Recibo disponible</div>
          <div style={{fontSize:'13px',color:'var(--text2)'}}>¿Querés enviarle el comprobante por WhatsApp?</div>
        </div>
        <button onClick={() => { abrirWS(ultimoPago.tel, ultimoPago.msg); setModalRecibo(false) }}
          style={{width:'100%',padding:'13px',background:'#25d366',color:'white',border:'none',borderRadius:'12px',fontSize:'14px',fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'8px',marginBottom:'8px'}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.126.553 4.122 1.523 5.857L0 24l6.338-1.503A11.962 11.962 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.891 0-3.659-.5-5.191-1.375l-.371-.219-3.865.916.977-3.77-.24-.387A9.961 9.961 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/></svg>
          Enviar por WhatsApp
        </button>
        <BtnG style={{width:'100%'}} onClick={() => setModalRecibo(false)}>Cerrar</BtnG>
      </ModalSheet>}
    </div>
  )
}

// ── NOTAS INTERNAS DEL ALUMNO ────────────────────────────────────────────────
function NotasInternaTab({ alumnoId, autor, rol }: { alumnoId: string; autor: string; rol: string }) {
  const [notas, setNotas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [texto, setTexto] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [editando, setEditando] = useState<any>(null)
  const [confirmDel, setConfirmDel] = useState<string|null>(null)

  useEffect(() => { cargar() }, [alumnoId])

  const cargar = async () => {
    setLoading(true)
    const sb = createClient()
    const { data } = await sb.from('notas_alumnos')
      .select('*').eq('alumno_id', alumnoId).order('created_at', { ascending: false })
    setNotas(data || [])
    setLoading(false)
  }

  const guardar = async () => {
    if (!texto.trim()) return
    setGuardando(true)
    const sb = createClient()
    if (editando) {
      const { error } = await sb.from('notas_alumnos').update({ texto: texto.trim() }).eq('id', editando.id)
      if (error) {
        alert('No se pudo guardar la nota: ' + error.message)
      } else {
        setNotas(prev => prev.map(n => n.id === editando.id ? { ...n, texto: texto.trim() } : n))
        setEditando(null)
        setTexto('')
      }
    } else {
      const { data, error } = await sb.from('notas_alumnos')
        .insert({ alumno_id: alumnoId, texto: texto.trim(), autor })
        .select().single()
      if (error) {
        alert('No se pudo guardar la nota: ' + error.message)
      } else if (data) {
        setNotas(prev => [data, ...prev])
        setTexto('')
      }
    }
    setGuardando(false)
  }

  const eliminar = async (id: string) => {
    const sb = createClient()
    const { error } = await sb.from('notas_alumnos').delete().eq('id', id)
    if (!error) setNotas(prev => prev.filter(n => n.id !== id))
    setConfirmDel(null)
  }

  const IS2 = { width:'100%', padding:'10px 12px', border:'1.5px solid var(--border)', borderRadius:'10px', fontSize:'14px', fontFamily:'Inter,sans-serif', outline:'none', color:'var(--text)', background:'var(--white)', resize:'vertical' as const, minHeight:'80px' }

  return (
    <div>
      {/* Input nueva nota */}
      <div style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'14px',padding:'16px',marginBottom:'14px'}}>
        <div style={{fontSize:'10.5px',fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:'.07em',marginBottom:'8px'}}>
          {editando ? 'Editar nota' : 'Nueva nota interna'}
        </div>
        <textarea
          style={IS2}
          value={texto}
          onChange={e => setTexto(e.target.value)}
          placeholder="Escribí una observación interna sobre este alumno..."
        />
        <div style={{display:'flex',gap:'8px',marginTop:'10px'}}>
          {editando && (
            <button onClick={() => { setEditando(null); setTexto('') }}
              style={{flex:1,padding:'10px',background:'transparent',color:'var(--text2)',border:'1.5px solid var(--border)',borderRadius:'10px',fontSize:'13px',fontWeight:600,cursor:'pointer'}}>
              Cancelar
            </button>
          )}
          <button onClick={guardar} disabled={guardando || !texto.trim()}
            style={{flex:2,padding:'10px',background:guardando||!texto.trim()?'#aaa':'var(--v)',color:'#fff',border:'none',borderRadius:'10px',fontSize:'13px',fontWeight:700,cursor:guardando||!texto.trim()?'not-allowed':'pointer'}}>
            {guardando ? 'Guardando...' : editando ? 'Guardar cambios' : 'Agregar nota'}
          </button>
        </div>
      </div>

      {/* Lista de notas */}
      {loading ? (
        <div style={{textAlign:'center',padding:'24px',color:'var(--text3)'}}>Cargando...</div>
      ) : notas.length === 0 ? (
        <div style={{textAlign:'center',padding:'40px 24px',background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'14px',color:'var(--text3)'}}>
          <div style={{fontSize:'28px',marginBottom:'8px'}}>📝</div>
          <div style={{fontWeight:600,marginBottom:'4px'}}>Sin notas internas</div>
          <div style={{fontSize:'13px'}}>Las notas son visibles solo para el equipo del instituto</div>
        </div>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:'10px'}}>
          {notas.map(n => (
            <div key={n.id} style={{background:'var(--white)',border:'1.5px solid var(--border)',borderRadius:'14px',padding:'14px 16px'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'8px'}}>
                <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                  <div style={{width:28,height:28,borderRadius:'8px',background:'var(--v)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:700,color:'#fff',flexShrink:0}}>
                    {n.autor?.[0] || '?'}
                  </div>
                  <div>
                    <div style={{fontSize:'12px',fontWeight:700}}>{n.autor || 'Sistema'}</div>
                    <div style={{fontSize:'10px',color:'var(--text3)'}}>
                      {new Date(n.created_at).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric'})} · {new Date(n.created_at).toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'})}
                    </div>
                  </div>
                </div>
                <div style={{display:'flex',gap:'6px'}}>
                  {(rol !== 'profesora' || n.autor === autor) && (
                    <button onClick={() => { setEditando(n); setTexto(n.texto) }}
                      style={{padding:'5px 10px',background:'var(--vl)',color:'var(--v)',border:'1px solid var(--v)',borderRadius:'7px',fontSize:'11px',fontWeight:600,cursor:'pointer'}}>
                      Editar
                    </button>
                  )}
                  {(rol !== 'profesora' || n.autor === autor) && (
                    <button onClick={() => setConfirmDel(n.id)}
                      style={{padding:'5px 10px',background:'var(--redl)',color:'var(--red)',border:'1px solid #f5c5c5',borderRadius:'7px',fontSize:'11px',fontWeight:600,cursor:'pointer'}}>
                      ✕
                    </button>
                  )}
                </div>
              </div>
              <div style={{fontSize:'13.5px',color:'var(--text)',lineHeight:1.5,whiteSpace:'pre-wrap'}}>{n.texto}</div>
            </div>
          ))}
        </div>
      )}

      {/* Confirmar eliminación */}
      {confirmDel && (
        <div style={{position:'fixed',inset:0,background:'rgba(20,0,40,.45)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:300}}>
          <div style={{background:'var(--white)',borderRadius:'16px',padding:'24px',maxWidth:'320px',width:'90%',textAlign:'center'}}>
            <div style={{fontSize:'28px',marginBottom:'8px'}}>🗑️</div>
            <div style={{fontSize:'15px',fontWeight:700,marginBottom:'8px'}}>¿Eliminar esta nota?</div>
            <div style={{fontSize:'13px',color:'var(--text3)',marginBottom:'20px'}}>Esta acción no se puede deshacer</div>
            <div style={{display:'flex',gap:'10px'}}>
              <button onClick={() => setConfirmDel(null)} style={{flex:1,padding:'11px',background:'transparent',border:'1.5px solid var(--border)',borderRadius:'10px',fontSize:'13px',fontWeight:600,cursor:'pointer'}}>Cancelar</button>
              <button onClick={() => eliminar(confirmDel)} style={{flex:1,padding:'11px',background:'var(--red)',color:'#fff',border:'none',borderRadius:'10px',fontSize:'13px',fontWeight:700,cursor:'pointer'}}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
