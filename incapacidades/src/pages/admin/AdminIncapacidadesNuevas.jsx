import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getIncapacidadesPendientes, getIncapacidadDetalle, actualizarIncapacidadAdministrativa, cambiarEstadoIncapacidad, actualizarIncapacidadFormulario } from '../../services/incapacidades';
import { getEstadosIncapacidad } from '../../services/parametros';
import ScrollableModal from '../../shared/components/ScrollableModal';
import '../../styles/admin-parametros.css';
import '../../styles/admin-pages-blue.css';

export default function AdminIncapacidadesPendientes() {
  const [incapacidades, setIncapacidades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [selectedIncapacidad, setSelectedIncapacidad] = useState(null);
  const [loadingForm, setLoadingForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);
  const [isEditingForm, setIsEditingForm] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [savingForm, setSavingForm] = useState(false);
  const [cambiandoEstado, setCambiandoEstado] = useState({});
  const [dropdownAbierto, setDropdownAbierto] = useState({});
  const [estadosIncapacidad, setEstadosIncapacidad] = useState([]);
  const [showChangeStateModal, setShowChangeStateModal] = useState(false);
  const [selectedIncapacidadForState, setSelectedIncapacidadForState] = useState(null);
  const [selectedNewState, setSelectedNewState] = useState(null);
  const [mensajeRechazo, setMensajeRechazo] = useState('');
  const [loadingEstados, setLoadingEstados] = useState(false);
  const location = useLocation();

  useEffect(() => {
    loadIncapacidadesPendientes();
  }, []);

  // Cerrar dropdowns al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Si hay un modal abierto, ignorar clics dentro del modal
      const modalEl = document.querySelector('.scrollable-modal');
      if (modalEl && event.target && event.target.closest && event.target.closest('.scrollable-modal')) {
        return;
      }
      if (!event.target.closest('.dropdown')) {
        setDropdownAbierto({});
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Cerrar dropdowns al cambiar de ruta
  useEffect(() => {
    setDropdownAbierto({});
  }, [location.pathname]);

  // Cerrar dropdowns al hacer scroll
  useEffect(() => {
    const onScroll = (e) => {
      // Si el modal de formulario está abierto, ignorar scroll para no interferir
      if (document.querySelector('.scrollable-modal')) return;
      setDropdownAbierto({});
    };
    window.addEventListener('scroll', onScroll, true);
    return () => window.removeEventListener('scroll', onScroll, true);
  }, []);

  // Debug: Verificar datos de selectedIncapacidad cuando cambie
  useEffect(() => {
    if (selectedIncapacidad) {
      console.log('selectedIncapacidad actualizado:', selectedIncapacidad);
      console.log('EPS en selectedIncapacidad:', {
        Eps_id: selectedIncapacidad.Eps_id,
        eps_afiliado_nombre: selectedIncapacidad.eps_afiliado_nombre,
        valor_final: selectedIncapacidad.eps_afiliado_nombre || 'No especificado'
      });
      console.log('Servicio en selectedIncapacidad:', {
        servicio_id: selectedIncapacidad.servicio_id,
        servicio_nombre: selectedIncapacidad.servicio_nombre,
        valor_final: selectedIncapacidad.servicio_nombre || 'No especificado'
      });
      console.log('Diagnóstico en selectedIncapacidad:', {
        diagnostico_id: selectedIncapacidad.diagnostico_id,
        diagnostico_nombre: selectedIncapacidad.diagnostico_nombre,
        valor_final: selectedIncapacidad.diagnostico_nombre || 'No especificado'
      });
    }
  }, [selectedIncapacidad]);

  const loadIncapacidadesPendientes = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔍 Iniciando carga de incapacidades nuevas...');
      const response = await getIncapacidadesPendientes();
      console.log('📡 Respuesta completa del servicio:', response);
      console.log('📡 Tipo de respuesta:', typeof response);
      console.log('📡 Es array?', Array.isArray(response));
      console.log('📡 Tiene incapacidades?', 'incapacidades' in response);
      console.log('📡 Tiene estados_disponibles?', 'estados_disponibles' in response);
      
      // Manejar nueva estructura de respuesta
      if (response && typeof response === 'object' && 'incapacidades' in response) {
        const incapacidades = response.incapacidades || [];
        const estadosDisponibles = response.estados_disponibles || [];
        
        console.log('📊 Total de incapacidades Nuevas:', incapacidades.length);
        console.log('📋 Estados disponibles:', estadosDisponibles.length);
        console.log('📋 Estados cargados:', estadosDisponibles);
        
        setIncapacidades(incapacidades);
        setEstadosIncapacidad(estadosDisponibles);
        
        if (incapacidades.length > 0) {
          console.log('Primera incapacidad:', incapacidades[0]);
          console.log('Campos disponibles:', Object.keys(incapacidades[0]));
        }
      } else {
        // Fallback para estructura antigua
        console.log('📊 Total de incapacidades Nuevas:', response.length);
        setIncapacidades(response);
      }
    } catch (e) {
      console.error('Error al cargar incapacidades Nuevas:', e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('es-ES');
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('es-ES', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit', 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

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

  const getEstadoText = (estado) => {
    // Buscar el estado en la lista cargada del backend
    const estadoEncontrado = estadosIncapacidad.find(e => e.id_parametrohijo === estado);
    if (estadoEncontrado) {
      return estadoEncontrado.nombre;
    }
    
    // Fallback a valores hardcodeados si no se han cargado los estados
    switch (estado) {
      case 11: return 'Pendiente';
      case 12: return 'Realizada';
      case 40: return 'Pagas';
      case 44: return 'No Pagas';
      case 50: return 'Rechazada';
      default: return `Estado ${estado}`;
    }
  };


  const handleVerFormulario = async (incapacidad) => {
    try {
      setLoadingForm(true);
      // Cerrar dropdowns para evitar interferencia de eventos mientras el modal está abierto
      setDropdownAbierto({});
      // Obtener detalles completos incluyendo documentos
      const detalles = await getIncapacidadDetalle(incapacidad.id_incapacidad);
      console.log('📥 Datos recibidos del backend:', detalles);
      console.log('📄 Documentos recibidos:', detalles.documentos);
      console.log('🔢 Cantidad de documentos:', detalles.documentos?.length || 0);
      if (detalles.documentos && detalles.documentos.length > 0) {
        console.log('📝 URLs de documentos:', detalles.documentos.map(d => d.url_documento));
      }
      console.log('EPS fields:', {
        Eps_id: detalles.Eps_id,
        eps_afiliado_nombre: detalles.eps_afiliado_nombre
      });
      console.log('Servicio fields:', {
        servicio_id: detalles.servicio_id,
        servicio_nombre: detalles.servicio_nombre
      });
      console.log('Diagnóstico fields:', {
        diagnostico_id: detalles.diagnostico_id,
        diagnostico_nombre: detalles.diagnostico_nombre
      });
      console.log('Valor final EPS:', detalles.eps_afiliado_nombre || 'No especificado');
      console.log('selectedIncapacidad después de setSelectedIncapacidad:', selectedIncapacidad);
      setSelectedIncapacidad(detalles);
      setEditData({
        clase_administrativa: detalles.clase_administrativa || '',
        numero_radicado: detalles.numero_radicado || '',
        fecha_radicado: detalles.fecha_radicado ? detalles.fecha_radicado.split('T')[0] : '',
        paga: detalles.paga || false,
        estado_administrativo: detalles.estado_administrativo || ''
      });
      setEditFormData({
        fecha_inicio: detalles.fecha_inicio ? detalles.fecha_inicio.split('T')[0] : '',
        fecha_final: detalles.fecha_final ? detalles.fecha_final.split('T')[0] : '',
        dias: detalles.dias || 0,
        salario: detalles.salario || 0,
        eps_afiliado: detalles.eps_afiliado_nombre || '',
        servicio: detalles.servicio_nombre || '',
        diagnostico: detalles.diagnostico_nombre || ''
      });
      setIsEditing(false);
      setIsEditingForm(false);
      setShowFormModal(true);
    } catch (e) {
      alert('Error al cargar el formulario: ' + e.message);
    } finally {
      setLoadingForm(false);
    }
  };

  const handleEditChange = (field, value) => {
    setEditData(prev => ({ ...prev, [field]: value }));
  };

  const handleFormEditChange = (field, value) => {
    setEditFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      const payload = {
        ...editData,
        fecha_radicado: editData.fecha_radicado ? new Date(editData.fecha_radicado).toISOString() : null
      };
      
      await actualizarIncapacidadAdministrativa(selectedIncapacidad.id_incapacidad, payload);
      alert('Incapacidad actualizada correctamente');
      
      // Recargar la lista
      await loadIncapacidadesPendientes();
      setShowFormModal(false);
    } catch (e) {
      alert('Error al guardar cambios: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFormChanges = async () => {
    try {
      setSavingForm(true);
      
      const payload = {
        fecha_inicio: editFormData.fecha_inicio ? new Date(editFormData.fecha_inicio).toISOString() : null,
        fecha_final: editFormData.fecha_final ? new Date(editFormData.fecha_final).toISOString() : null,
        dias: parseInt(editFormData.dias) || null,
        salario: parseFloat(editFormData.salario) || null,
        eps_afiliado_id: null, // TODO: Implementar búsqueda por nombre si es necesario
        servicio_id: null, // TODO: Implementar búsqueda por nombre si es necesario
        diagnostico_id: null // TODO: Implementar búsqueda por nombre si es necesario
      };
      
      // Filtrar valores nulos
      const filteredPayload = Object.fromEntries(
        Object.entries(payload).filter(([_, value]) => value !== null)
      );
      
      await actualizarIncapacidadFormulario(selectedIncapacidad.id_incapacidad, filteredPayload);
      alert('Datos del formulario actualizados correctamente');
      
      // Recargar la lista
      await loadIncapacidadesPendientes();
      setShowFormModal(false);
    } catch (e) {
      alert('Error al guardar cambios del formulario: ' + e.message);
    } finally {
      setSavingForm(false);
    }
  };

  const handleOpenChangeStateModal = async (incapacidad) => {
    setSelectedIncapacidadForState(incapacidad);
    setSelectedNewState(null);
    setMensajeRechazo('');
    
    // Cargar estados disponibles
    try {
      setLoadingEstados(true);
      const estados = await getEstadosIncapacidad();
      setEstadosIncapacidad(estados);
      console.log('Estados cargados:', estados);
    } catch (e) {
      console.error('Error al cargar estados:', e);
      alert('Error al cargar estados: ' + e.message);
    } finally {
      setLoadingEstados(false);
    }
    
    setShowChangeStateModal(true);
  };

  const handleConfirmStateChange = async () => {
    if (!selectedNewState) {
      alert('Por favor seleccione un estado');
      return;
    }
    
    const incapacidadId = selectedIncapacidadForState.id_incapacidad;
    
    try {
      setCambiandoEstado(prev => ({ ...prev, [incapacidadId]: true }));
      
      let mensajeRechazoValue = null;
      if (selectedNewState === 50) {
        if (!mensajeRechazo || mensajeRechazo.trim() === '') {
          alert('Debe ingresar un motivo para rechazar la incapacidad');
          setCambiandoEstado(prev => ({ ...prev, [incapacidadId]: false }));
          return;
        }
        mensajeRechazoValue = mensajeRechazo;
      }
      
      console.log('📡 Llamando a cambiarEstadoIncapacidad...');
      const resp = await cambiarEstadoIncapacidad(incapacidadId, selectedNewState, mensajeRechazoValue);
      console.log('✅ Respuesta recibida:', resp);
      
      // Construir mensaje desde backend (message + warning opcional)
      const baseMsg = resp && resp.message ? resp.message : `Estado cambiado exitosamente`;
      const warning = resp && resp.warning ? `\n\n⚠️ ${resp.warning}` : '';
      
      // Mensaje específico según el estado
      if (selectedNewState === 50) {
        alert(`✅ ${baseMsg}\n📧 Se intentó enviar notificación por correo al empleado.${warning}`);
      } else {
        alert(`✅ ${baseMsg}`);
      }
      
      // Cerrar modal y recargar lista
      setShowChangeStateModal(false);
      setSelectedIncapacidadForState(null);
      setSelectedNewState(null);
      setMensajeRechazo('');
      
      // Recargar la lista
      console.log('🔄 Recargando incapacidades...');
      await loadIncapacidadesPendientes();
    } catch (e) {
      console.error('❌ Error en handleConfirmStateChange:', e);
      alert('Error al cambiar estado: ' + e.message);
    } finally {
      setCambiandoEstado(prev => ({ ...prev, [incapacidadId]: false }));
    }
  };

  const handleCambiarEstado = async (incapacidadId, nuevoEstado) => {
    console.log('🔄 handleCambiarEstado llamado:', { incapacidadId, nuevoEstado });
    try {
      setCambiandoEstado(prev => ({ ...prev, [incapacidadId]: true }));
      setDropdownAbierto(prev => ({ ...prev, [incapacidadId]: false }));

      let mensajeRechazo = null;
      
      // Si es rechazo, pedir mensaje
      if (nuevoEstado === 50) {
        mensajeRechazo = prompt('❌ RECHAZAR INCAPACIDAD\n\nIngrese el motivo del rechazo:\n(Este mensaje se enviará por correo al empleado)');
        if (!mensajeRechazo || mensajeRechazo.trim() === '') {
          alert('❌ Debe ingresar un motivo para rechazar la incapacidad.\nEl empleado necesita saber por qué fue rechazada.');
          setCambiandoEstado(prev => ({ ...prev, [incapacidadId]: false }));
          return;
        }
      }

      console.log('📡 Llamando a cambiarEstadoIncapacidad...');
      const resp = await cambiarEstadoIncapacidad(incapacidadId, nuevoEstado, mensajeRechazo);
      console.log('✅ Respuesta recibida:', resp);
      
      // Construir mensaje desde backend (message + warning opcional)
      const baseMsg = resp && resp.message ? resp.message : `Estado cambiado a ${getEstadoText(nuevoEstado)}`;
      const warning = resp && resp.warning ? `\n\n⚠️ ${resp.warning}` : '';
      
      // Mensaje específico según el estado
      if (nuevoEstado === 50) {
        alert(`✅ ${baseMsg}\n📧 Se intentó enviar notificación por correo al empleado.${warning}`);
      } else {
        alert(`✅ ${baseMsg}`);
      }
      
      // Recargar la lista
      console.log('🔄 Recargando incapacidades...');
      await loadIncapacidadesPendientes();
    } catch (e) {
      console.error('❌ Error en handleCambiarEstado:', e);
      alert('Error al cambiar estado: ' + e.message);
    } finally {
      setCambiandoEstado(prev => ({ ...prev, [incapacidadId]: false }));
    }
  };

  const toggleDropdown = (incapacidadId, event) => {
    // Si el modal del formulario está abierto, no permitir abrir/cerrar dropdowns
    if (showFormModal) {
      return;
    }
    if (event) {
      // Evitar que eventos de teclado/click dentro de inputs re-propague y afecte el dropdown
      event.preventDefault();
      event.stopPropagation();
    }
    console.log('Toggle dropdown para incapacidad:', incapacidadId);
    
    // Cerrar otros dropdowns primero
    setDropdownAbierto(prev => {
      const nuevoEstado = {
        ...prev,
        [incapacidadId]: !prev[incapacidadId]
      };
      console.log('Nuevo estado del dropdown:', nuevoEstado);
      return nuevoEstado;
    });

    // Posicionar el dropdown si se está abriendo
    if (!dropdownAbierto[incapacidadId]) {
      setTimeout(() => {
        const button = event && event.currentTarget ? event.currentTarget : (event && event.target);
        const dropdown = button && button.nextElementSibling;
        if (dropdown) {
          const rect = button.getBoundingClientRect();
          const viewportWidth = window.innerWidth;
          const viewportHeight = window.innerHeight;
          
          // Calcular posición horizontal
          let left = rect.left;
          if (left + 300 > viewportWidth) {
            left = viewportWidth - 320; // Ajustar para que no se salga por la derecha
          }
          if (left < 10) {
            left = 10; // Margen mínimo del borde izquierdo
          }
          
          // Calcular posición vertical
          let top = rect.bottom + 8;
          if (top + 200 > viewportHeight) {
            top = rect.top - 200 - 8; // Mostrar arriba si no cabe abajo
          }
          
          dropdown.style.position = 'fixed';
          dropdown.style.top = `${top}px`;
          dropdown.style.left = `${left}px`;
          dropdown.style.zIndex = '9999';
        }
      }, 0);
    }
  };

  // Nota: manejamos cierre de dropdowns con los listeners globales y setDropdownAbierto({})

  const FormularioModal = () => {
    if (!selectedIncapacidad) return null;

    const documentos = selectedIncapacidad.documentos || [];

    return (
      <ScrollableModal 
        open={showFormModal} 
        title={`📋 Formulario de Incapacidad - ID: ${selectedIncapacidad.id_incapacidad}`}
        onClose={() => setShowFormModal(false)}
        maxWidth="95vw"
        maxHeight="90vh"
      >
        <div className="modal-content-wrapper">
          {/* Datos del Formulario Original */}
          <div className="card elegant-card">
            <div className="card-header elegant-header">
              <div className="header-content">
                <h3 className="card-title">📋 Datos del Formulario Original</h3>
                <button 
                  className="btn btn-sm btn-outline"
                  onClick={() => setIsEditingForm(!isEditingForm)}
                >
                  {isEditingForm ? '❌ Cancelar' : '✏️ Editar'}
                </button>
              </div>
            </div>
            <div className="card-body">
              <div className="form-grid">
                <div className="form-field">
                  <label className="field-label">👤 Empleado</label>
                  <div className="field-value">{selectedIncapacidad.usuario_nombre || selectedIncapacidad.usuario?.nombre_completo || selectedIncapacidad.usuario?.nombre || `Usuario ${selectedIncapacidad.usuario_id}`}</div>
                </div>
                <div className="form-field">
                  <label className="field-label">🏥 Tipo de Incapacidad</label>
                  <div className="field-value">{selectedIncapacidad.tipo_incapacidad_nombre || selectedIncapacidad.tipo_incapacidad?.nombre || `Tipo ${selectedIncapacidad.tipo_incapacidad_id}`}</div>
                </div>
                <div className="form-field">
                  <label className="field-label">📅 Fecha de Inicio</label>
                  {isEditingForm ? (
                    <input
                      type="date"
                      value={editFormData.fecha_inicio}
                      onChange={(e) => handleFormEditChange('fecha_inicio', e.target.value)}
                      className="input elegant-input"
                    />
                  ) : (
                    <div className="field-value">{formatDate(selectedIncapacidad.fecha_inicio)}</div>
                  )}
                </div>
                <div className="form-field">
                  <label className="field-label">📅 Fecha de Fin</label>
                  {isEditingForm ? (
                    <input
                      type="date"
                      value={editFormData.fecha_final}
                      onChange={(e) => handleFormEditChange('fecha_final', e.target.value)}
                      className="input elegant-input"
                    />
                  ) : (
                    <div className="field-value">{formatDate(selectedIncapacidad.fecha_final)}</div>
                  )}
                </div>
                <div className="form-field">
                  <label className="field-label">📊 Días</label>
                  {isEditingForm ? (
                    <input
                      type="number"
                      value={editFormData.dias}
                      onChange={(e) => handleFormEditChange('dias', e.target.value)}
                      className="input elegant-input"
                      min="1"
                    />
                  ) : (
                    <div className="field-value">{selectedIncapacidad.dias}</div>
                  )}
                </div>
                <div className="form-field">
                  <label className="field-label">💰 Salario</label>
                  {isEditingForm ? (
                    <input
                      type="number"
                      value={editFormData.salario}
                      onChange={(e) => handleFormEditChange('salario', e.target.value)}
                      className="input elegant-input"
                      min="0"
                      step="0.01"
                    />
                  ) : (
                    <div className="field-value">${selectedIncapacidad.salario ? Number(selectedIncapacidad.salario).toLocaleString() : '0'}</div>
                  )}
                </div>
                <div className="form-field">
                  <label className="field-label">🏥 EPS</label>
                  {isEditingForm ? (
                    <input
                      type="text"
                      value={editFormData.eps_afiliado}
                      onChange={(e) => handleFormEditChange('eps_afiliado', e.target.value)}
                      className="input elegant-input"
                      placeholder="EPS del empleado"
                    />
                  ) : (
                    <div className="field-value">
                      {selectedIncapacidad.eps_afiliado_nombre || 'No especificado'}
                    </div>
                  )}
                </div>
                <div className="form-field">
                  <label className="field-label">🔬 Servicio</label>
                  {isEditingForm ? (
                    <input
                      type="text"
                      value={editFormData.servicio}
                      onChange={(e) => handleFormEditChange('servicio', e.target.value)}
                      className="input elegant-input"
                      placeholder="Servicio médico"
                    />
                  ) : (
                    <div className="field-value">
                      {selectedIncapacidad.servicio_nombre || 'No especificado'}
                    </div>
                  )}
                </div>
                <div className="form-field full-width">
                  <label className="field-label">🩺 Diagnóstico</label>
                  {isEditingForm ? (
                    <textarea
                      value={editFormData.diagnostico}
                      onChange={(e) => handleFormEditChange('diagnostico', e.target.value)}
                      className="input elegant-input"
                      placeholder="Diagnóstico médico"
                      rows="3"
                    />
                  ) : (
                    <div className="field-value">
                      {selectedIncapacidad.diagnostico_nombre || 'No especificado'}
                    </div>
                  )}
                </div>
                <div className="form-field">
                  <label className="field-label">📊 Estado</label>
                  <div className="field-value">
                    <span className={`status-${selectedIncapacidad.estado}`}>{getEstadoText(selectedIncapacidad.estado)}</span>
                  </div>
                </div>
                <div className="form-field">
                  <label className="field-label">📅 Fecha de Registro</label>
                  <div className="field-value">{formatDate(selectedIncapacidad.fecha_registro)}</div>
                </div>
                {selectedIncapacidad.causa_incapacidad && (
                  <div className="form-field">
                    <label className="field-label">🔍 Causa de Incapacidad</label>
                    <div className="field-value">{selectedIncapacidad.causa_incapacidad}</div>
                  </div>
                )}
                {selectedIncapacidad.clase && (
                  <div className="form-field">
                    <label className="field-label">📋 Clase</label>
                    <div className="field-value">{selectedIncapacidad.clase}</div>
                  </div>
                )}
                {selectedIncapacidad.numero_radicado && (
                  <div className="form-field">
                    <label className="field-label">🔢 Número Radicado</label>
                    <div className="field-value">{selectedIncapacidad.numero_radicado}</div>
                  </div>
                )}
                {selectedIncapacidad.fecha_radicado && (
                  <div className="form-field">
                    <label className="field-label">📅 Fecha Radicado</label>
                    <div className="field-value">{formatDate(selectedIncapacidad.fecha_radicado)}</div>
                  </div>
                )}
                <div className="form-field">
                  <label className="field-label">💰 ¿Paga?</label>
                  <div className="field-value">{selectedIncapacidad.paga ? '✅ Sí' : '❌ No'}</div>
                </div>
              </div>

              {isEditingForm && (
                <div className="form-actions">
                  <button 
                    className="btn btn-primary btn-save"
                    onClick={handleSaveFormChanges}
                    disabled={savingForm}
                  >
                    {savingForm ? '⏳ Guardando...' : '💾 Guardar Cambios del Formulario'}
                  </button>
                  <button 
                    className="btn btn-secondary"
                    onClick={() => setIsEditingForm(false)}
                  >
                    ❌ Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Documentos Subidos */}
          <div className="card elegant-card">
            <div className="card-header elegant-header">
              <div className="header-content">
                <h3 className="card-title">📄 Documentos Subidos por el Empleado</h3>
                <span className="document-count">{documentos.length} documento{documentos.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
            <div className="card-body">
              {documentos.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📁</div>
                  <p className="empty-text">No hay documentos subidos</p>
                </div>
              ) : (
                <div className="documents-grid">
                  {documentos.map((doc, index) => {
                    // Si url_documento empieza con http/https, es una URL completa (Google Drive), usarla directamente
                    // Si no, asumir que es un path local y construir la URL completa
                    let href = '#';
                    if (doc.url_documento) {
                      if (doc.url_documento.startsWith('http://') || doc.url_documento.startsWith('https://')) {
                        href = doc.url_documento; // URL completa de Google Drive
                      } else {
                    const backendBase = window.location.origin.replace(':3000', ':8000');
                        href = `${backendBase}/uploads/${doc.url_documento}`;
                      }
                    }
                    
                    // Extraer solo el nombre del archivo sin la ruta
                    const nombreArchivo = doc.url_documento 
                      ? doc.url_documento.split('/').pop() || doc.url_documento.split('\\').pop() || doc.url_documento
                      : `documento_${index + 1}`;
                    
                    return (
                      <div key={index} className="document-card">
                        <div className="document-icon">📄</div>
                        <div className="document-info">
                          <h4 className="document-name">{nombreArchivo}</h4>
                          <p className="document-date">📅 Subido: {formatDate(doc.fecha_subida)}</p>
                        </div>
                        <div className="document-actions">
                          <a 
                            href={href} 
                            target="_blank" 
                            rel="noreferrer"
                            className="btn btn-sm btn-primary"
                          >
                            👁️ Ver
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Campos Administrativos Editables */}
          <div className="card elegant-card">
            <div className="card-header elegant-header">
              <div className="header-content">
                <h3 className="card-title">⚙️ Campos Administrativos</h3>
                <button 
                  className="btn btn-sm btn-outline"
                  onClick={() => setIsEditing(!isEditing)}
                >
                  {isEditing ? '❌ Cancelar' : '✏️ Editar'}
                </button>
              </div>
            </div>
            <div className="card-body">
              <div className="admin-grid">
                <div className="admin-field">
                  <label className="field-label">🔢 Número Radicado</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editData.numero_radicado}
                      onChange={(e) => handleEditChange('numero_radicado', e.target.value)}
                      className="input elegant-input"
                      placeholder="Ej: RAD-2024-001"
                    />
                  ) : (
                    <div className="field-value">{selectedIncapacidad.numero_radicado || 'No definido'}</div>
                  )}
                </div>
                <div className="admin-field">
                  <label className="field-label">📅 Fecha Radicado</label>
                  {isEditing ? (
                    <input
                      type="date"
                      value={editData.fecha_radicado}
                      onChange={(e) => handleEditChange('fecha_radicado', e.target.value)}
                      className="input elegant-input"
                    />
                  ) : (
                    <div className="field-value">{selectedIncapacidad.fecha_radicado ? formatDate(selectedIncapacidad.fecha_radicado) : 'No definido'}</div>
                  )}
                </div>
                <div className="admin-field">
                  <label className="field-label">💳 Fecha de Pago</label>
                  {isEditing ? (
                    <input
                      type="date"
                      value={editData.fecha_pago}
                      onChange={(e) => handleEditChange('fecha_pago', e.target.value)}
                      className="input elegant-input"
                    />
                  ) : (
                    <div className="field-value">{selectedIncapacidad.fecha_pago ? formatDate(selectedIncapacidad.fecha_pago) : 'No definido'}</div>
                  )}
                </div>
                <div className="admin-field">
                  <label className="field-label">💰 ¿Paga?</label>
                  {isEditing ? (
                    <select
                      value={editData.paga ? 'true' : 'false'}
                      onChange={(e) => handleEditChange('paga', e.target.value === 'true')}
                      className="input elegant-input"
                    >
                      <option value="false">❌ No</option>
                      <option value="true">✅ Sí</option>
                    </select>
                  ) : (
                    <div className="field-value">{selectedIncapacidad.paga ? '✅ Sí' : '❌ No'}</div>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="form-actions">
                  <button 
                    className="btn btn-primary btn-save"
                    onClick={handleSaveChanges}
                    disabled={saving}
                  >
                    {saving ? '⏳ Guardando...' : '💾 Guardar Cambios Administrativos'}
                  </button>
                  <button 
                    className="btn btn-secondary"
                    onClick={() => setIsEditing(false)}
                  >
                    ❌ Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="modal-actions">
            <button 
              className="btn btn-primary btn-large"
              onClick={() => {
                // TODO: Implementar revisión de incapacidad
                alert('Función de revisión pendiente de implementar');
              }}
            >
              🔍 Revisar Incapacidad
            </button>
            <button 
              className="btn btn-secondary btn-large"
              onClick={() => setShowFormModal(false)}
            >
              ❌ Cerrar
            </button>
          </div>
        </div>
      </ScrollableModal>
    );
  };

  if (loading) {
    return (
      <div style={{ padding: 20 }}>
        <h1>Incapacidades Nuevas</h1>
        <p>Cargando...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 20 }}>
        <h1>Incapacidades Nuevas</h1>
        <p style={{ color: 'red' }}>Error: {error}</p>
        <button onClick={loadIncapacidadesPendientes} className="btn btn-primary">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="admin-pages-container">
      <h1 className="admin-pages-title">INCAPACIDADES NUEVAS</h1>
      <div className="admin-pages-content">
        {error && <div className="admin-error"><h1>INCAPACIDADES NUEVAS</h1><p>{error}</p></div>}
        
        <div className="admin-filter-container">
      </div>

        {loading ? (
          <div className="admin-loading">
            <h1>INCAPACIDADES NUEVAS</h1>
            <p>Cargando...</p>
        </div>
      ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Tipo</th>
                <th>Fecha Inicio</th>
                <th>Fecha Final</th>
                <th>Días</th>
                <th>Fecha de Registro</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {incapacidades.length === 0 && (
                <tr>
                  <td colSpan={7} className="muted" style={{ padding: 16, textAlign: 'center' }}>
                    No hay incapacidades nuevas
                  </td>
                </tr>
              )}
              {incapacidades.map(incapacidad => (
                <tr key={incapacidad.id_incapacidad}>
                  <td>{incapacidad.usuario_nombre || incapacidad.usuario || 'N/A'}</td>
                  <td>{getTipoIncapacidadNombre(incapacidad)}</td>
                  <td>{formatDate(incapacidad.fecha_inicio)}</td>
                  <td>{formatDate(incapacidad.fecha_final)}</td>
                  <td>{incapacidad.dias || 'N/A'}</td>
                  <td>{formatDateTime(incapacidad.fecha_registro)}</td>
                  <td>
                    <div className="admin-actions">
                    <button 
                        className="admin-btn admin-btn-primary admin-btn-sm"
                        onClick={() => handleVerFormulario(incapacidad)}
                      >
                        Ver Detalle
                    </button>
                      
                      {/* Dropdown de cambio de estado */}
                      <div className="admin-dropdown-container">
                      <button 
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          onClick={() => handleOpenChangeStateModal(incapacidad)}
                          disabled={cambiandoEstado[incapacidad.id_incapacidad]}
                        >
                          {cambiandoEstado[incapacidad.id_incapacidad] ? 'Cambiando...' : 'Cambiar Estado'}
                      </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <FormularioModal />
      
      {/* Modal de Cambio de Estado */}
      {showChangeStateModal && selectedIncapacidadForState && (
        <ScrollableModal
          open={showChangeStateModal}
          title="🔄 Cambiar Estado de Incapacidad"
          onClose={() => {
            setShowChangeStateModal(false);
            setSelectedIncapacidadForState(null);
            setSelectedNewState(null);
            setMensajeRechazo('');
          }}
          maxWidth="500px"
        >
          <div className="modal-content-wrapper">
            <div className="card elegant-card">
              <div className="card-body">
                <div className="form-grid">
                  <div className="form-field full-width">
                    <label className="field-label">🔄 Nuevo Estado *</label>
                    {loadingEstados ? (
                      <div className="field-value">Cargando estados...</div>
                    ) : (
                      <select
                        value={selectedNewState || ''}
                        onChange={(e) => setSelectedNewState(Number(e.target.value))}
                        className="input elegant-input"
                        required
                      >
                        <option value="">Seleccione un estado</option>
                        {estadosIncapacidad
                          .filter(estado => estado.id_parametrohijo !== selectedIncapacidadForState.estado)
                          .sort((a, b) => a.nombre.localeCompare(b.nombre))
                          .map(estado => (
                            <option key={estado.id_parametrohijo} value={estado.id_parametrohijo}>
                              {estado.nombre}
                            </option>
                          ))}
                      </select>
                    )}
                  </div>
                  {selectedNewState === 50 && (
                    <div className="form-field full-width">
                      <label className="field-label">📝 Motivo de Rechazo *</label>
                      <textarea
                        value={mensajeRechazo}
                        onChange={(e) => setMensajeRechazo(e.target.value)}
                        className="input elegant-input"
                        placeholder="Ingrese el motivo por el cual rechaza esta incapacidad"
                        rows="4"
                        required
                      />
                    </div>
                  )}
                </div>
                
                <div className="state-modal-actions">
                  <button 
                    className="btn-cancel-state"
                    onClick={() => {
                      setShowChangeStateModal(false);
                      setSelectedIncapacidadForState(null);
                      setSelectedNewState(null);
                      setMensajeRechazo('');
                    }}
                  >
                    Cancelar
                  </button>
                  <button 
                    className="btn-confirm-state"
                    onClick={handleConfirmStateChange}
                    disabled={!selectedNewState || (selectedNewState === 50 && !mensajeRechazo.trim())}
                  >
                    Confirmar Cambio
                  </button>
                </div>
        </div>
            </div>
          </div>
        </ScrollableModal>
      )}
    </div>
  );
}


