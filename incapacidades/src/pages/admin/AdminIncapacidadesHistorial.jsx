import React, { useEffect, useState, useMemo } from 'react';
import { getIncapacidadesPendientes, getIncapacidadesRealizadas, getIncapacidadesPagas, getIncapacidadesNoPagas, getIncapacidadesRechazadas } from '../../services/incapacidades';
import { getCausasIncapacidad } from '../../services/parametrosHijos';
import '../../styles/admin-parametros.css';
import '../../styles/historial.css';
import '../../styles/admin-pages-blue.css';

const formatDate = (s) => (s ? new Date(s).toLocaleDateString('es-ES') : '');
const formatDateTime = (s) => {
  if (!s) return '';
  const date = new Date(s);
  return date.toLocaleString('es-ES', { 
    year: 'numeric', 
    month: '2-digit', 
    day: '2-digit', 
    hour: '2-digit', 
    minute: '2-digit' 
  });
};
const estadoText = (estado) => ({11:'Pendiente',12:'Realizada',40:'Pagas',44:'No pagas',50:'Rechazada'})[Number(estado)] || `Estado ${estado}`;

// Función helper para obtener el nombre del tipo de incapacidad
const getTipoIncapacidadNombre = (incapacidad) => {
  // El backend ya envía los nombres resueltos, usar directamente
  if (incapacidad.tipo_incapacidad_nombre) {
    return incapacidad.tipo_incapacidad_nombre;
  }
  if (incapacidad.tipo_nombre) {
    return incapacidad.tipo_nombre;
  }
  if (incapacidad.tipo_incapacidad && incapacidad.tipo_incapacidad.nombre) {
    return incapacidad.tipo_incapacidad.nombre;
  }
  // Fallback: mostrar el ID si no hay nombre
  return `Tipo ${incapacidad.tipo_incapacidad_id || 'N/A'}`;
};

export default function AdminIncapacidadesHistorial() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [causasMap, setCausasMap] = useState({});

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setError('');
        
        const [pend, real, pagas, nopagas, rech, causas] = await Promise.all([
          getIncapacidadesPendientes(),
          getIncapacidadesRealizadas(),
          getIncapacidadesPagas(),
          getIncapacidadesNoPagas(),
          getIncapacidadesRechazadas(),
          getCausasIncapacidad(),
        ]);
        
        // Manejar nueva estructura de respuesta del backend
        const pendData = Array.isArray(pend) ? pend : (pend?.incapacidades || []);
        const realData = Array.isArray(real) ? real : (real?.incapacidades || []);
        const pagasData = Array.isArray(pagas) ? pagas : (pagas?.incapacidades || []);
        const nopagasData = Array.isArray(nopagas) ? nopagas : (nopagas?.incapacidades || []);
        const rechData = Array.isArray(rech) ? rech : (rech?.incapacidades || []);
        
        const all = [...(pendData||[]), ...(realData||[]), ...(pagasData||[]), ...(nopagasData||[]), ...(rechData||[])];
        setRows(all);

        // Construir mapa de causas: id -> nombre/descripcion
        const map = {};
        (Array.isArray(causas) ? causas : []).forEach((c) => {
          const id = c?.id_parametrohijo || c?.id;
          const nombre = c?.nombre || c?.descripcion || c?.valor || c?.texto || '';
          if (id != null && String(id) !== '' && nombre) {
            map[String(id)] = String(nombre);
          }
        });
        setCausasMap(map);
      } catch (e) {
        setError(e.message || 'Error cargando historial');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="admin-container"><div className="admin-header"><h1>📚 Historial de Incapacidades</h1></div><p style={{padding:16}}>Cargando...</p></div>;
  if (error) return <div className="admin-container"><div className="admin-header"><h1>📚 Historial de Incapacidades</h1></div><p style={{padding:16,color:'red'}}>{error}</p></div>;

  // Filtrar incapacidades por nombre
  const filteredRows = rows.filter(row => {
    const nombre = (row.usuario_nombre || row.usuario || '').toLowerCase();
    const query = searchQuery.toLowerCase();
    return nombre.includes(query);
  });

  return (
    <div className="admin-pages-container">
      <h1 className="admin-pages-title">HISTORIAL DE INCAPACIDADES</h1>
      <div className="admin-pages-content">
        {error && <div className="admin-error"><h1>HISTORIAL DE INCAPACIDADES</h1><p>{error}</p></div>}
        
        <div className="admin-filter-container" style={{ marginBottom: '20px', display: 'flex', gap: '12px', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="🔍 Buscar por nombre de usuario..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              flex: 1,
              maxWidth: '400px',
              padding: '12px 16px',
              fontSize: '14px',
              border: '2px solid #e2e8f0',
              borderRadius: '8px',
              outline: 'none',
              transition: 'all 0.2s ease'
            }}
            onFocus={(e) => e.target.style.borderColor = '#2563eb'}
            onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                padding: '8px 16px',
                background: '#ef4444',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              Limpiar
            </button>
          )}
        </div>
        
        {loading ? (
          <div className="admin-loading">
            <h1>HISTORIAL DE INCAPACIDADES</h1>
            <p>Cargando...</p>
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Tipo</th>
                <th>Causa de incapacidad</th>
                <th>Fecha Inicio</th>
                <th>Fecha Final</th>
                <th>Días</th>
                <th>Fecha de Registro</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 && searchQuery && (
                <tr>
                  <td colSpan={7} className="muted" style={{ padding: 16, textAlign: 'center' }}>
                    No se encontraron incapacidades con el nombre "{searchQuery}"
                  </td>
                </tr>
              )}
              {filteredRows.length === 0 && !searchQuery && (
                <tr>
                  <td colSpan={7} className="muted" style={{ padding: 16, textAlign: 'center' }}>
                    No hay incapacidades registradas
                  </td>
                </tr>
              )}
              {filteredRows.map(row => (
                <tr key={row.id_incapacidad}>
                  <td>{row.usuario_nombre || row.usuario || 'N/A'}</td>
                  <td>{getTipoIncapacidadNombre(row)}</td>
                  <td>{(() => {
                    const candidateId =
                      row.causa_id || row.causa_incapacidad_id || row.clase_id || row.clase_incapcidad_id || row.causa_incapacidad;
                    const idStr = candidateId != null ? String(candidateId) : '';
                    const nombre = (idStr && causasMap[idStr]) || row.causa_incapacidad || row.causa_nombre || '';
                    return nombre || '';
                  })()}</td>
                  <td>{formatDate(row.fecha_inicio)}</td>
                  <td>{formatDate(row.fecha_final)}</td>
                  <td>{row.dias || 'N/A'}</td>
                  <td>{formatDateTime(row.fecha_registro)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}