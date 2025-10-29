import React, { useState, useEffect } from 'react';
import { getAllIncapacidades } from '../../services/incapacidades';
import '../../styles/admin-parametros.css';
import '../../styles/admin-estadisticas.css';
import '../../styles/admin-pages-blue.css';

export default function AdminEstadisticasIncapacidades() {
  const [incapacidades, setIncapacidades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mesSeleccionado, setMesSeleccionado] = useState(new Date().getMonth() + 1);
  const [añoSeleccionado, setAñoSeleccionado] = useState(new Date().getFullYear());

  // Función para obtener headers de autenticación
  const getAuthHeaders = () => {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) {
      return {};
    }
    return {
      'Authorization': `Bearer ${token}`
    };
  };

  useEffect(() => {
    loadIncapacidades();
  }, []);

  const loadIncapacidades = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getAllIncapacidades();
      setIncapacidades(data);
    } catch (e) {
      setError(e.message || 'Error cargando incapacidades');
    } finally {
      setLoading(false);
    }
  };

  const getEstadisticasMensuales = () => {
    const incapacidadesDelMes = incapacidades.filter(inc => {
      const fechaInicio = new Date(inc.fecha_inicio);
      return fechaInicio.getMonth() + 1 === mesSeleccionado && 
             fechaInicio.getFullYear() === añoSeleccionado;
    });

    const estadisticas = {
      total: incapacidadesDelMes.length,
      accidenteTransito: 0,
      enfermedadLaboral: 0,
      enfermedadGeneral: 0,
      accidenteLaboral: 0,
      licenciaPaternidad: 0,
      licenciaMaternidad: 0,
      otros: 0
    };

    incapacidadesDelMes.forEach(inc => {
      const tipoNombre = inc.tipo_incapacidad?.nombre?.toLowerCase() || '';
      
      if (tipoNombre.includes('accidente') && tipoNombre.includes('transito')) {
        estadisticas.accidenteTransito++;
      } else if (tipoNombre.includes('enfermedad') && tipoNombre.includes('laboral')) {
        estadisticas.enfermedadLaboral++;
      } else if (tipoNombre.includes('enfermedad') && tipoNombre.includes('general')) {
        estadisticas.enfermedadGeneral++;
      } else if (tipoNombre.includes('accidente') && tipoNombre.includes('laboral')) {
        estadisticas.accidenteLaboral++;
      } else if (tipoNombre.includes('paternidad')) {
        estadisticas.licenciaPaternidad++;
      } else if (tipoNombre.includes('maternidad')) {
        estadisticas.licenciaMaternidad++;
      } else {
        estadisticas.otros++;
      }
    });

    return estadisticas;
  };

  const getNombreMes = (mes) => {
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return meses[mes - 1];
  };

  const generarAños = () => {
    const años = [];
    const añoActual = new Date().getFullYear();
    for (let i = añoActual; i >= añoActual - 5; i--) {
      años.push(i);
    }
    return años;
  };

  const estadisticas = getEstadisticasMensuales();

  const descargarEstadisticasExcel = async () => {
    const incapacidadesDelMes = incapacidades.filter(inc => {
      const fechaInicio = new Date(inc.fecha_inicio);
      return fechaInicio.getMonth() + 1 === mesSeleccionado && 
             fechaInicio.getFullYear() === añoSeleccionado;
    });

    // Obtener información completa de usuarios únicos
    const usuariosUnicos = [...new Set(incapacidadesDelMes.map(inc => inc.usuario_id))];
    const usuariosCompletos = {};
    
    try {
      // Obtener información de usuarios desde el endpoint de usuarios
      const response = await fetch('/api/auth/usuarios/human?limit=1000', {
        headers: { 'Accept': 'application/json', ...getAuthHeaders() }
      });
      if (response.ok) {
        const usuarios = await response.json();
        usuarios.forEach(user => {
          usuariosCompletos[user.id_usuario] = user;
        });
      }
    } catch (error) {
      console.warn('No se pudieron obtener datos completos de usuarios:', error);
    }

    // Crear datos para Excel con formato mejorado
    const datosExcel = [
      ['ESTADÍSTICAS DE INCAPACIDADES'],
      [`Período: ${getNombreMes(mesSeleccionado)} ${añoSeleccionado}`],
      [''],
      ['TIPO DE INCAPACIDAD', 'CANTIDAD', 'PORCENTAJE'],
      ['Accidente de Tránsito', estadisticas.accidenteTransito, `${estadisticas.total > 0 ? ((estadisticas.accidenteTransito / estadisticas.total) * 100).toFixed(1) : 0}%`],
      ['Enfermedad Laboral', estadisticas.enfermedadLaboral, `${estadisticas.total > 0 ? ((estadisticas.enfermedadLaboral / estadisticas.total) * 100).toFixed(1) : 0}%`],
      ['Enfermedad General', estadisticas.enfermedadGeneral, `${estadisticas.total > 0 ? ((estadisticas.enfermedadGeneral / estadisticas.total) * 100).toFixed(1) : 0}%`],
      ['Accidente Laboral', estadisticas.accidenteLaboral, `${estadisticas.total > 0 ? ((estadisticas.accidenteLaboral / estadisticas.total) * 100).toFixed(1) : 0}%`],
      ['Licencia de Paternidad', estadisticas.licenciaPaternidad, `${estadisticas.total > 0 ? ((estadisticas.licenciaPaternidad / estadisticas.total) * 100).toFixed(1) : 0}%`],
      ['Licencia de Maternidad', estadisticas.licenciaMaternidad, `${estadisticas.total > 0 ? ((estadisticas.licenciaMaternidad / estadisticas.total) * 100).toFixed(1) : 0}%`],
      ['Otros', estadisticas.otros, `${estadisticas.total > 0 ? ((estadisticas.otros / estadisticas.total) * 100).toFixed(1) : 0}%`],
      [''],
      ['TOTAL', estadisticas.total, '100%'],
      [''],
      ['DETALLE DE INCAPACIDADES'],
      ['ID Incapacidad', 'Usuario', 'Tipo ID', 'Número ID', 'Cargo', 'Email', 'Teléfono', 'Tipo Incapacidad', 'Fecha Inicio', 'Fecha Fin', 'Días', 'Estado'],
      ...incapacidadesDelMes.map(inc => {
        const usuarioCompleto = usuariosCompletos[inc.usuario_id] || {};
        return [
          inc.id_incapacidad || '',
          inc.usuario_nombre || usuarioCompleto.nombre || 'N/A',
          usuarioCompleto.tipo_identificacion || 'N/A',
          usuarioCompleto.numero_identificacion || 'N/A',
          usuarioCompleto.cargo_interno || 'N/A',
          usuarioCompleto.correo_electronico || 'N/A',
          usuarioCompleto.telefono || 'N/A',
          inc.tipo_nombre || inc.tipo_incapacidad?.nombre || 'N/A',
          inc.fecha_inicio ? new Date(inc.fecha_inicio).toLocaleDateString() : 'N/A',
          inc.fecha_final ? new Date(inc.fecha_final).toLocaleDateString() : 'N/A',
          inc.dias || 0,
          inc.estado || 'N/A'
        ];
      }),
      [''],
      ['RESUMEN DE USUARIOS CON INCAPACIDADES'],
      ['Usuario', 'Tipo ID', 'Número ID', 'Cargo', 'Email', 'Teléfono', 'Total Incapacidades', 'Días Totales'],
      ...Array.from(new Set(incapacidadesDelMes.map(inc => inc.usuario_id))).map(userId => {
        const userIncapacidades = incapacidadesDelMes.filter(inc => inc.usuario_id === userId);
        const usuarioCompleto = usuariosCompletos[userId] || {};
        const totalDias = userIncapacidades.reduce((sum, inc) => sum + (inc.dias || 0), 0);
        
        return [
          usuarioCompleto.nombre || userIncapacidades[0]?.usuario_nombre || 'N/A',
          usuarioCompleto.tipo_identificacion || 'N/A',
          usuarioCompleto.numero_identificacion || 'N/A',
          usuarioCompleto.cargo_interno || 'N/A',
          usuarioCompleto.correo_electronico || 'N/A',
          usuarioCompleto.telefono || 'N/A',
          userIncapacidades.length,
          totalDias
        ];
      })
    ];

    // Crear contenido HTML para Excel
    let htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <meta name="ExcelCreated" content="true">
        <style>
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .title { font-size: 18px; font-weight: bold; margin-bottom: 10px; }
          .section { margin-top: 20px; }
        </style>
      </head>
      <body>
        <table>
    `;

    datosExcel.forEach((row, index) => {
      const firstCell = String(row[0] || '');
      
      if (row.length === 1 && (firstCell.includes('ESTADÍSTICAS') || firstCell.includes('DETALLE') || firstCell.includes('RESUMEN'))) {
        htmlContent += `<tr><td colspan="12" class="title">${firstCell}</td></tr>`;
      } else if (row.length === 1 && firstCell.includes('Período:')) {
        htmlContent += `<tr><td colspan="12">${firstCell}</td></tr>`;
      } else if (row.length === 1) {
        htmlContent += `<tr><td colspan="12"></td></tr>`;
      } else {
        htmlContent += '<tr>';
        row.forEach(cell => {
          htmlContent += `<td>${String(cell || '')}</td>`;
        });
        htmlContent += '</tr>';
      }
    });

    htmlContent += `
        </table>
      </body>
      </html>
    `;

    // Crear y descargar archivo Excel
    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `estadisticas_incapacidades_${getNombreMes(mesSeleccionado)}_${añoSeleccionado}.xls`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const descargarEstadisticas = () => {
    const incapacidadesDelMes = incapacidades.filter(inc => {
      const fechaInicio = new Date(inc.fecha_inicio);
      return fechaInicio.getMonth() + 1 === mesSeleccionado && 
             fechaInicio.getFullYear() === añoSeleccionado;
    });

    // Crear datos para Excel
    const datosExcel = [
      ['ESTADÍSTICAS DE INCAPACIDADES', '', '', ''],
      [`Período: ${getNombreMes(mesSeleccionado)} ${añoSeleccionado}`, '', '', ''],
      ['', '', '', ''],
      ['TIPO DE INCAPACIDAD', 'CANTIDAD', 'PORCENTAJE', ''],
      ['Accidente de Tránsito', estadisticas.accidenteTransito, `${estadisticas.total > 0 ? ((estadisticas.accidenteTransito / estadisticas.total) * 100).toFixed(1) : 0}%`, ''],
      ['Enfermedad Laboral', estadisticas.enfermedadLaboral, `${estadisticas.total > 0 ? ((estadisticas.enfermedadLaboral / estadisticas.total) * 100).toFixed(1) : 0}%`, ''],
      ['Enfermedad General', estadisticas.enfermedadGeneral, `${estadisticas.total > 0 ? ((estadisticas.enfermedadGeneral / estadisticas.total) * 100).toFixed(1) : 0}%`, ''],
      ['Accidente Laboral', estadisticas.accidenteLaboral, `${estadisticas.total > 0 ? ((estadisticas.accidenteLaboral / estadisticas.total) * 100).toFixed(1) : 0}%`, ''],
      ['Licencia de Paternidad', estadisticas.licenciaPaternidad, `${estadisticas.total > 0 ? ((estadisticas.licenciaPaternidad / estadisticas.total) * 100).toFixed(1) : 0}%`, ''],
      ['Licencia de Maternidad', estadisticas.licenciaMaternidad, `${estadisticas.total > 0 ? ((estadisticas.licenciaMaternidad / estadisticas.total) * 100).toFixed(1) : 0}%`, ''],
      ['Otros', estadisticas.otros, `${estadisticas.total > 0 ? ((estadisticas.otros / estadisticas.total) * 100).toFixed(1) : 0}%`, ''],
      ['', '', '', ''],
      ['TOTAL', estadisticas.total, '100%', ''],
      ['', '', '', ''],
      ['DETALLE DE INCAPACIDADES', '', '', '', '', '', '', '', '', '', '', ''],
      ['ID Incapacidad', 'Usuario', 'Tipo ID', 'Número ID', 'Cargo', 'Email', 'Teléfono', 'Tipo Incapacidad', 'Fecha Inicio', 'Fecha Fin', 'Días', 'Estado'],
      ...incapacidadesDelMes.map(inc => [
        inc.id_incapacidad || '',
        inc.usuario?.nombre_completo || inc.usuario?.nombre || 'N/A',
        inc.usuario?.tipo_identificacion || 'N/A',
        inc.usuario?.numero_identificacion || 'N/A',
        inc.usuario?.cargo_interno || 'N/A',
        inc.usuario?.correo_electronico || 'N/A',
        inc.usuario?.telefono || 'N/A',
        inc.tipo_incapacidad?.nombre || 'N/A',
        inc.fecha_inicio ? new Date(inc.fecha_inicio).toLocaleDateString() : 'N/A',
        inc.fecha_final ? new Date(inc.fecha_final).toLocaleDateString() : 'N/A',
        inc.dias || 0,
        inc.estado || 'N/A'
      ]),
      ['', '', '', '', '', '', '', '', '', '', '', ''],
      ['RESUMEN DE USUARIOS CON INCAPACIDADES', '', '', '', '', '', '', '', '', '', '', ''],
      ['Usuario', 'Tipo ID', 'Número ID', 'Cargo', 'Email', 'Teléfono', 'Total Incapacidades', 'Días Totales', '', '', '', ''],
      ...Array.from(new Set(incapacidadesDelMes.map(inc => inc.usuario?.id_usuario))).map(userId => {
        const userIncapacidades = incapacidadesDelMes.filter(inc => inc.usuario?.id_usuario === userId);
        const user = userIncapacidades[0]?.usuario;
        const totalDias = userIncapacidades.reduce((sum, inc) => sum + (inc.dias || 0), 0);
        
        return [
          user?.nombre_completo || user?.nombre || 'N/A',
          user?.tipo_identificacion || 'N/A',
          user?.numero_identificacion || 'N/A',
          user?.cargo_interno || 'N/A',
          user?.correo_electronico || 'N/A',
          user?.telefono || 'N/A',
          userIncapacidades.length,
          totalDias,
          '', '', '', ''
        ];
      })
    ];

    // Convertir a CSV con mejor formato
    const csvContent = datosExcel.map(row => 
      row.map(cell => {
        // Escapar comillas dobles y envolver en comillas si contiene comas, saltos de línea o comillas
        const cellStr = String(cell || '');
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
      }).join(',')
    ).join('\n');

    // Agregar BOM para UTF-8 para mejor compatibilidad con Excel
    const BOM = '\uFEFF';
    const csvWithBOM = BOM + csvContent;

    // Crear y descargar archivo
    const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `estadisticas_incapacidades_${getNombreMes(mesSeleccionado)}_${añoSeleccionado}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="admin-container">
        <div className="admin-header">
          <h1>📊 Estadísticas de Incapacidades</h1>
        </div>
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-container">
        <div className="admin-header">
          <h1>📊 Estadísticas de Incapacidades</h1>
        </div>
        <div className="error-container">
          <div className="error-icon">❌</div>
          <h3>Error</h3>
          <p>{error}</p>
          <button onClick={loadIncapacidades} className="btn btn-primary">
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-pages-container">
      <h1 className="admin-pages-title">ESTADÍSTICAS DE INCAPACIDADES</h1>
      <div className="admin-pages-content">
        {error && <div className="admin-error"><h1>ESTADÍSTICAS DE INCAPACIDADES</h1><p>{error}</p></div>}
        
        <div className="admin-filter-container">
          <div className="filter-group">
            <label htmlFor="mes">Mes:</label>
            <select 
              id="mes" 
              value={mesSeleccionado} 
              onChange={(e) => setMesSeleccionado(parseInt(e.target.value))}
              className="admin-filter-select"
            >
              {[1,2,3,4,5,6,7,8,9,10,11,12].map(mes => (
                <option key={mes} value={mes}>{getNombreMes(mes)}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="año">Año:</label>
            <select 
              id="año" 
              value={añoSeleccionado} 
              onChange={(e) => setAñoSeleccionado(parseInt(e.target.value))}
              className="admin-filter-select"
            >
              {[2023, 2024, 2025].map(año => (
                <option key={año} value={año}>{año}</option>
              ))}
            </select>
          </div>
        </div>
        
        {loading ? (
          <div className="admin-loading">
            <h1>ESTADÍSTICAS DE INCAPACIDADES</h1>
            <p>Cargando estadísticas...</p>
          </div>
        ) : (
          <div className="estadisticas-content">
            {/* Resumen general */}
            <div className="stats-summary">
              <div className="summary-card">
                <div className="summary-icon">📈</div>
                <div className="summary-content">
                  <h3>Resumen del Mes</h3>
                  <p className="summary-period">{getNombreMes(mesSeleccionado)} {añoSeleccionado}</p>
                  <div className="summary-number">{estadisticas.total}</div>
                  <div className="summary-label">Total de Incapacidades</div>
                </div>
              </div>
            </div>

            {/* Gráfico de barras */}
            <div className="chart-container">
              <div className="chart-header">
                <h3>📊 Distribución por Tipo de Incapacidad</h3>
              </div>
              <div className="bar-chart">
                <div className="chart-item">
                  <div className="chart-label">Accidente de Tránsito</div>
                  <div className="chart-bar-container">
                    <div 
                      className="chart-bar" 
                      style={{ 
                        width: `${estadisticas.total > 0 ? (estadisticas.accidenteTransito / estadisticas.total) * 100 : 0}%`,
                        backgroundColor: '#e74c3c'
                      }}
                    ></div>
                    <span className="chart-value">{estadisticas.accidenteTransito}</span>
                  </div>
                </div>

                <div className="chart-item">
                  <div className="chart-label">Enfermedad Laboral</div>
                  <div className="chart-bar-container">
                    <div 
                      className="chart-bar" 
                      style={{ 
                        width: `${estadisticas.total > 0 ? (estadisticas.enfermedadLaboral / estadisticas.total) * 100 : 0}%`,
                        backgroundColor: '#f39c12'
                      }}
                    ></div>
                    <span className="chart-value">{estadisticas.enfermedadLaboral}</span>
                  </div>
                </div>

                <div className="chart-item">
                  <div className="chart-label">Enfermedad General</div>
                  <div className="chart-bar-container">
                    <div 
                      className="chart-bar" 
                      style={{ 
                        width: `${estadisticas.total > 0 ? (estadisticas.enfermedadGeneral / estadisticas.total) * 100 : 0}%`,
                        backgroundColor: '#3498db'
                      }}
                    ></div>
                    <span className="chart-value">{estadisticas.enfermedadGeneral}</span>
                  </div>
                </div>

                <div className="chart-item">
                  <div className="chart-label">Accidente Laboral</div>
                  <div className="chart-bar-container">
                    <div 
                      className="chart-bar" 
                      style={{ 
                        width: `${estadisticas.total > 0 ? (estadisticas.accidenteLaboral / estadisticas.total) * 100 : 0}%`,
                        backgroundColor: '#9b59b6'
                      }}
                    ></div>
                    <span className="chart-value">{estadisticas.accidenteLaboral}</span>
                  </div>
                </div>

                <div className="chart-item">
                  <div className="chart-label">Licencia de Paternidad</div>
                  <div className="chart-bar-container">
                    <div 
                      className="chart-bar" 
                      style={{ 
                        width: `${estadisticas.total > 0 ? (estadisticas.licenciaPaternidad / estadisticas.total) * 100 : 0}%`,
                        backgroundColor: '#2ecc71'
                      }}
                    ></div>
                    <span className="chart-value">{estadisticas.licenciaPaternidad}</span>
                  </div>
                </div>

                <div className="chart-item">
                  <div className="chart-label">Licencia de Maternidad</div>
                  <div className="chart-bar-container">
                    <div 
                      className="chart-bar" 
                      style={{ 
                        width: `${estadisticas.total > 0 ? (estadisticas.licenciaMaternidad / estadisticas.total) * 100 : 0}%`,
                        backgroundColor: '#1abc9c'
                      }}
                    ></div>
                    <span className="chart-value">{estadisticas.licenciaMaternidad}</span>
                  </div>
                </div>

                {estadisticas.otros > 0 && (
                  <div className="chart-item">
                    <div className="chart-label">Otros</div>
                    <div className="chart-bar-container">
                      <div 
                        className="chart-bar" 
                        style={{ 
                          width: `${estadisticas.total > 0 ? (estadisticas.otros / estadisticas.total) * 100 : 0}%`,
                          backgroundColor: '#95a5a6'
                        }}
                      ></div>
                      <span className="chart-value">{estadisticas.otros}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Botones de descarga */}
            <div className="admin-filter-container">
              <button onClick={loadIncapacidades} className="admin-btn admin-btn-secondary">
                🔄 Actualizar
              </button>
              <button onClick={descargarEstadisticasExcel} className="admin-btn admin-btn-success">
                📊 Descargar Excel
              </button>
              <button onClick={descargarEstadisticas} className="admin-btn admin-btn-info">
                📄 Descargar CSV
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
