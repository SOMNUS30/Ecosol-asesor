import { 
  X, 
  MessageCircle, 
  Phone, 
  User, 
  Calendar, 
  Clock, 
  DollarSign, 
  FileText, 
  Award, 
  Bookmark, 
  Video, 
  PlusCircle, 
  ArrowRightCircle,
  Tag,
  MapPin,
  Trash2
} from 'lucide-react';

export default function LeadDetailsDrawer({ 
  lead, 
  onClose, 
  onOpenActivityModal, 
  advisors, 
  onReassign, 
  onRequestDelete,
  currentUser 
}) {
  if (!lead) return null;

  const isAdmin = currentUser?.role === 'admin';
  const cleanPhone = lead.phone ? lead.phone.replace(/[^0-9]/g, '') : '';
  const wspUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hola ${lead.clientName}, te saluda ${currentUser.name} de Ecosol Inmobiliaria. Te escribo con respecto a tu consulta sobre los lotes en venta.`)}`;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'nuevo':
        return <span className="badge badge-nuevo">🟡 Nuevo / Por Contactar</span>;
      case 'en_gestion':
        return <span className="badge badge-en-gestion">🔵 En Seguimiento</span>;
      case 'separado':
        return <span className="badge badge-separado">🟣 Lote Separado</span>;
      case 'cerrado':
        return <span className="badge badge-cerrado">🟢 Lote Vendido</span>;
      case 'descartado':
        return <span className="badge badge-descartado">⚪ Descartado</span>;
      default:
        return <span className="badge badge-nuevo">{status}</span>;
    }
  };

  const getActivityIcon = (type) => {
    switch (type) {
      case 'visita':
        return <MapPin size={14} color="#0f766e" />;
      case 'llamada':
        return <Phone size={14} color="#0284c7" />;
      case 'whatsapp':
        return <MessageCircle size={14} color="#16a34a" />;
      case 'reunion':
        return <Video size={14} color="#7c3aed" />;
      case 'separacion':
        return <Bookmark size={14} color="#c026d3" />;
      case 'cierre':
        return <Award size={14} color="#059669" />;
      default:
        return <FileText size={14} color="#64748b" />;
    }
  };

  return (
    <div className="modal-overlay" style={{ justifyContent: 'flex-end', padding: 0 }}>
      <div style={{
        background: '#ffffff',
        width: '100%',
        maxWidth: '560px',
        height: '100vh',
        boxShadow: 'var(--shadow-xl)',
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideInRight 0.25s ease-out'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'var(--bg-subtle)'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              {getStatusBadge(lead.status)}
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                ID: {lead.id}
              </span>
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: 0 }}>
              {lead.clientName}
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => onRequestDelete(lead)}
              title="Eliminar este prospecto"
              className="btn btn-secondary btn-sm"
              style={{
                borderRadius: '8px',
                color: '#dc2626',
                borderColor: '#fecaca',
                padding: '6px 10px',
                fontSize: '0.78rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <Trash2 size={14} />
              <span>Eliminar</span>
            </button>
            <button
              onClick={onClose}
              className="btn btn-secondary btn-sm"
              style={{ borderRadius: '50%', width: '34px', height: '34px', padding: 0 }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          {/* Action buttons (WhatsApp & Add Activity) */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '24px' }}>
            <a
              href={wspUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-wsp"
              style={{ flex: 1, textDecoration: 'none', padding: '12px' }}
            >
              <MessageCircle size={18} />
              Abrir WhatsApp
            </a>

            <button
              onClick={() => onOpenActivityModal(lead)}
              className="btn btn-primary"
              style={{ flex: 1, padding: '12px' }}
            >
              <PlusCircle size={18} />
              Registrar Gestión
            </button>
          </div>

          {/* Quick info cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            background: 'var(--bg-subtle)',
            padding: '16px',
            borderRadius: '14px',
            marginBottom: '24px',
            border: '1px solid var(--border-light)'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Teléfono WhatsApp</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
                +{cleanPhone}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Origen</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
                {lead.origin}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Precio del Lote / Terreno</div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--primary)', marginTop: '2px' }}>
                S/ {(lead.estimatedAmount || 0).toLocaleString('es-PE')}
              </div>
            </div>

            {lead.depositAmount > 0 && (
              <div>
                <div style={{ fontSize: '0.75rem', color: '#c026d3', fontWeight: 600 }}>Seña de Reserva del Lote</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#c026d3', marginTop: '2px' }}>
                  S/ {(lead.depositAmount || 0).toLocaleString('es-PE')}
                </div>
              </div>
            )}
          </div>

          {/* Asesor Asignado (Admin can change it here) */}
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            border: '1px solid var(--border-light)',
            padding: '16px',
            marginBottom: '24px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Asesor Responsable
              </span>
              {isAdmin && (
                <span style={{ fontSize: '0.72rem', color: 'var(--primary)', fontWeight: 600 }}>
                  Reasignar Asesor
                </span>
              )}
            </div>

            {isAdmin ? (
              <select
                value={lead.advisorId}
                onChange={(e) => onReassign(lead.id, e.target.value)}
                className="form-select"
                style={{ fontWeight: 600 }}
              >
                {advisors.map(adv => (
                  <option key={adv.id} value={adv.id}>
                    {adv.name}
                  </option>
                ))}
              </select>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.85rem'
                }}>
                  {lead.advisorName?.charAt(0) || 'A'}
                </div>
                <span style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.95rem' }}>
                  {lead.advisorName}
                </span>
              </div>
            )}
          </div>

          {/* Interest / Lote */}
          <div style={{ marginBottom: '24px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
              Lote / Proyecto Inmobiliario
            </span>
            <div style={{
              background: '#f8fafc',
              padding: '12px 16px',
              borderRadius: '10px',
              border: '1px solid var(--border-light)',
              fontSize: '0.9rem',
              color: 'var(--text-main)',
              lineHeight: 1.5
            }}>
              {lead.interest}
            </div>
          </div>

          {/* Timeline of activities */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)', textTransform: 'uppercase' }}>
                Bitácora de Gestiones ({lead.activities?.length || 0})
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {lead.activities?.map((act, index) => (
                <div
                  key={act.id || index}
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--border-light)',
                    borderRadius: '12px',
                    padding: '14px',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        background: 'var(--bg-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {getActivityIcon(act.type)}
                      </span>
                      <strong style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>
                        {act.author}
                      </strong>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <Clock size={11} />
                      {new Date(act.date).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                    {act.text}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Danger Zone: Eliminar Lead */}
          <div style={{
            marginTop: '28px',
            paddingTop: '18px',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#dc2626' }}>
                Zona de Peligro
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Elimina permanentemente a este cliente del sistema
              </div>
            </div>
            <button
              onClick={() => onRequestDelete(lead)}
              className="btn btn-secondary btn-sm"
              style={{
                color: '#dc2626',
                borderColor: '#fca5a5',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.78rem'
              }}
            >
              <Trash2 size={13} />
              <span>Eliminar Lead</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
