import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import '../../styles/admin-sidebar.css';

export default function AdminSidebar() {
  const { logout, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  // Ruta fija proporcionada: public/logo-umit.png
  // eliminado array duplicado de logos

  const linkClass = ({ isActive }) => `admin-sidebar__link${isActive ? ' is-active' : ''}`;

  async function onLogout() {
    try { await logout(); } finally { navigate('/login'); }
  }


  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__header">
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', minHeight: 64, flexDirection: 'column', gap: 4 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, background: '#ffffff', padding: 4, borderRadius: 6, boxShadow: '0 1px 2px rgba(0,0,0,0.08)' }}>
            <img src={process.env.PUBLIC_URL + '/logo-umit.png'} alt="UMIT" style={{ height: 44, width: 'auto', display: 'block' }} />
          </div>
          <h3 className="admin-sidebar__title" style={{ margin: 0, width: '100%', textAlign: 'center', fontSize: 22 }}>Admin</h3>
          {isAuthenticated && (
            <div style={{ width: '100%', textAlign: 'center', fontWeight: 700, fontSize: 18, color: '#ffffff', marginTop: 20 }}>
              {user?.nombre || user?.correo_electronico}
            </div>
          )}
        </div>
      </div>
      <nav className="admin-sidebar__nav">
        <NavLink to="/admin/inicio" className={linkClass}>Inicio</NavLink>
        <NavLink to="/admin" className={linkClass} end>Perfil</NavLink>
        <NavLink to="/admin/parametros" className={linkClass}>Parámetros</NavLink>
        <NavLink to="/admin/tipos-incapacidad" className={linkClass}>Tipos de incapacidad</NavLink>
        <NavLink to="/admin/archivos" className={linkClass}>Archivos</NavLink>
        <NavLink to="/admin/relacion" className={linkClass}>Relación</NavLink>
        <NavLink to="/admin/incapacidades-realizadas" className={linkClass}>Incapacidades realizadas</NavLink>
        <NavLink to="/admin/incapacidades-pendientes" className={linkClass}>Incapacidades nuevas</NavLink>
        <NavLink to="/admin/incapacidades-no-pagas" className={linkClass}>Incapacidades no pagas</NavLink>
        <NavLink to="/admin/incapacidades-pagas" className={linkClass}>Incapacidades pagas</NavLink>
        <NavLink to="/admin/incapacidades-rechazadas" className={linkClass}>Incapacidades rechazadas</NavLink>
        <NavLink to="/admin/incapacidades-historial" className={linkClass}>Historial de incapacidades</NavLink>
        <NavLink to="/admin/estadisticas-incapacidades" className={linkClass}>📊 Estadísticas</NavLink>
        <NavLink to="/admin/usuarios" className={linkClass}>Usuarios</NavLink>
        <NavLink to="/admin/crear-usuarios" className={linkClass}>Crear usuarios</NavLink>
      </nav>
      {isAuthenticated && (
        <div className="admin-sidebar__logout">
          <button onClick={onLogout} className="admin-sidebar__logoutBtn">Cerrar sesión</button>
        </div>
      )}
    </aside>
  );
}


