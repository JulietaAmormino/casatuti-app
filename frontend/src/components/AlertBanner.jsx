import React from 'react';

export default function AlertBanner({
  type = 'info',
  onClose,
  children,
  className = '',
  style = {},
  inline = false
}) {
  const inlineStyles = inline
    ? {
        position: 'relative',
        top: 'auto',
        left: 'auto',
        transform: 'none',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        animation: 'none',
        zIndex: 1
      }
    : {};

  return (
    <div
      role="alert"
      className={`alert-banner ${type} ${className}`.trim()}
      style={{ ...inlineStyles, ...style }}
    >
      <div className="alert-banner-content">{children}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="alert-banner-close"
          aria-label="Cerrar mensaje"
          title="Cerrar"
        >
          ✕
        </button>
      )}
    </div>
  );
}
