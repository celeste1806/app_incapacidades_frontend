import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const ADMIN_EMAILS = ['talentohumano@umit.com.co', 'saludlaboral@umit.com.co'];

// Es 
// Solo permite el acceso a los administradores
// Los administradores son los que tienen el rol de admin o los que tienen el correo en el array ADMIN_EMAILS
// Los administradores son los que tienen el rol de admin o los que tienen el correo en el array ADMIN_EMAILS
export default function AdminGuard() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  const correo = String(user?.correo_electronico || '').toLowerCase();
  const rol = user?.rol;
  const isAdmin = isAuthenticated && (ADMIN_EMAILS.includes(correo) || String(rol || '').toLowerCase() === 'admin' || Number(rol) === 10);

  if (!isAdmin) {
    return <Navigate to="/inicio" state={{ from: location }} replace />;
  }

  return <Outlet />;
}


