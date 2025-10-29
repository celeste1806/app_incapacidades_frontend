import React, { useState, useEffect, useRef, useMemo } from 'react';
import '../styles/autocomplete.css';

const DiagnosticoAutocomplete = ({ 
  value, 
  onChange, 
  diagnosticos = [], 
  placeholder = "Buscar diagnóstico...",
  required = false,
  showCodeFirst = true,
  maxResults = 10
}) => {
  const [inputValue, setInputValue] = useState('');
  const [filteredDiagnosticos, setFilteredDiagnosticos] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Normalización y deduplicación de diagnósticos (evitar repetidos)
  const uniqueDiagnosticos = useMemo(() => {
    const seen = new Set();
    const result = [];
    for (const d of diagnosticos || []) {
      const code = String(d?.nombre || '').trim().toLowerCase();
      const desc = String(d?.descripcion || '').trim().toLowerCase();
      const key = `${code}|${desc}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(d);
      }
    }
    return result;
  }, [diagnosticos]);

  // Inicializar el valor del input cuando cambia el value prop
  useEffect(() => {
    if (value) {
      const diagnosticoSeleccionado = uniqueDiagnosticos.find(d => 
        d.id_parametrohijo === value || d.id === value
      );
      if (diagnosticoSeleccionado) {
        const displayText = showCodeFirst 
          ? diagnosticoSeleccionado.nombre || diagnosticoSeleccionado.descripcion || ''
          : diagnosticoSeleccionado.descripcion || diagnosticoSeleccionado.nombre || '';
        setInputValue(displayText);
      }
    } else {
      setInputValue('');
    }
  }, [value, uniqueDiagnosticos, showCodeFirst]);

  // Filtrar diagnósticos basado en el input
  useEffect(() => {
    if (inputValue.trim().length >= 1) {
      setIsLoading(true);
      
      // Simular delay para mejor UX
      const timeoutId = setTimeout(() => {
        const filtrados = uniqueDiagnosticos.filter(diagnostico => {
          const nombre = (diagnostico.nombre || '').toLowerCase();
          const descripcion = (diagnostico.descripcion || '').toLowerCase();
          const busqueda = inputValue.toLowerCase();
          
          return nombre.includes(busqueda) || descripcion.includes(busqueda);
        }).slice(0, maxResults);
        
        setFilteredDiagnosticos(filtrados);
        setShowSuggestions(filtrados.length > 0);
        setIsOpen(filtrados.length > 0);
        setIsLoading(false);
      }, 150);

      return () => clearTimeout(timeoutId);
    } else {
      setFilteredDiagnosticos([]);
      setShowSuggestions(false);
      setIsOpen(false);
      setIsLoading(false);
    }
    setSelectedIndex(-1);
  }, [inputValue, uniqueDiagnosticos, maxResults]);

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    
    // Si el usuario borra todo, limpiar la selección
    if (newValue === '') {
      onChange('');
    }
  };

  const handleDiagnosticoSelect = (diagnostico) => {
    const displayText = showCodeFirst 
      ? diagnostico.nombre || diagnostico.descripcion || ''
      : diagnostico.descripcion || diagnostico.nombre || '';
    
    setInputValue(displayText);
    onChange(diagnostico.id_parametrohijo || diagnostico.id);
    setIsOpen(false);
    setShowSuggestions(false);
    inputRef.current?.blur();
  };

  const handleKeyDown = (e) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < filteredDiagnosticos.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && filteredDiagnosticos[selectedIndex]) {
          handleDiagnosticoSelect(filteredDiagnosticos[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setShowSuggestions(false);
        inputRef.current?.blur();
        break;
    }
  };

  const handleInputFocus = () => {
    if (inputValue.trim().length >= 1 && filteredDiagnosticos.length > 0) {
      setIsOpen(true);
      setShowSuggestions(true);
    }
  };

  const handleInputBlur = (e) => {
    // Delay para permitir que el click en las opciones funcione
    setTimeout(() => {
      setIsOpen(false);
      setShowSuggestions(false);
    }, 150);
  };

  const clearSelection = () => {
    setInputValue('');
    onChange('');
    inputRef.current?.focus();
  };

  const highlightMatch = (text, searchTerm) => {
    if (!searchTerm) return text;
    
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <mark key={index} className="highlight">{part}</mark>
      ) : (
        part
      )
    );
  };

  const getDiagnosticoDisplay = (diagnostico) => {
    const nombre = diagnostico.nombre || '';
    const descripcion = diagnostico.descripcion || '';
    
    if (showCodeFirst) {
      return {
        primary: nombre,
        secondary: descripcion
      };
    } else {
      return {
        primary: descripcion,
        secondary: nombre
      };
    }
  };

  return (
    <div className="diagnostico-autocomplete">
      <div className="autocomplete-input-container">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          placeholder={placeholder}
          className={`autocomplete-input ${required && !value ? 'required' : ''}`}
          autoComplete="off"
        />
        
        {inputValue && (
          <button
            type="button"
            onClick={clearSelection}
            className="clear-button"
            title="Limpiar selección"
          >
            ✕
          </button>
        )}
        
        <div className="search-icon">
          {isLoading ? '⏳' : '🔍'}
        </div>
      </div>

      {showSuggestions && isOpen && (
        <div ref={dropdownRef} className="autocomplete-dropdown">
          {filteredDiagnosticos.length > 0 ? (
            <>
              <div className="results-header">
                <span className="results-count">
                  {filteredDiagnosticos.length} resultado{filteredDiagnosticos.length !== 1 ? 's' : ''}
                </span>
                <span className="total-count">
                  de {diagnosticos.length} diagnósticos
                </span>
              </div>
              <ul className="suggestions-list">
                {filteredDiagnosticos.map((diagnostico, index) => {
                  const display = getDiagnosticoDisplay(diagnostico);
                  return (
                    <li
                      key={diagnostico.id_parametrohijo || diagnostico.id}
                      className={`suggestion-item ${index === selectedIndex ? 'selected' : ''}`}
                      onClick={() => handleDiagnosticoSelect(diagnostico)}
                    >
                      <div className="suggestion-content">
                        <div className="diagnostico-codigo code-badge">
                          <span className="code-chip">{(diagnostico.nombre || '').trim()}</span>
                          <span className="code-text">
                            {highlightMatch(display.secondary || '', inputValue)}
                          </span>
                        </div>
                      </div>
                      <div className="item-arrow">↵</div>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <div className="no-results">
              <div className="no-results-icon">🔍</div>
              <div className="no-results-text">
                No se encontraron diagnósticos
                <br />
                <small>Intenta con otro término de búsqueda</small>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Instrucciones de uso */}
      {inputValue && !isOpen && (
        <div className="usage-hints">
          <small>
            💡 Escribe al menos 1 carácter para buscar diagnósticos
            <br />
            Usa ↑↓ para navegar, Enter para seleccionar, Esc para cerrar
          </small>
        </div>
      )}
    </div>
  );
};

export default DiagnosticoAutocomplete;