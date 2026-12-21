import { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import InicioTab from './InicioTab';
import TurnosTab from './TurnosTab';
import CreditosTab from './CreditosTab';
import PerfilTab from './PerfilTab';

const DAYS_OF_WEEK = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DAY_NUM = { Domingo: 0, Lunes: 1, Martes: 2, 'Miércoles': 3, Jueves: 4, Viernes: 5, Sábado: 6 };

function getWeekDate(dayName) {
  const targetNum = DAY_NUM[dayName];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayNum = today.getDay();
  const offset = targetNum - todayNum;
  if (offset >= 0 && targetNum >= 1 && targetNum <= 6) {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    return d.toISOString().split('T')[0];
  }
  return null;
}

export default function AlumnoView({ activeTab = 'inicio', setActiveTab }) {
  const {
    currentUser,
    studentProfiles,
    classes,
    bookings,
    bookClass,
    cancelBooking,
    rescheduleBooking,
    requestStudentPayment,
    alerts,
    waitlist,
    joinWaitlistAction,
    packs,
    branches,
    resolveAlertAction,
    payments,
    bakes,
  } = useApp();

  // --- Estado de Turnos ---
  const todayNum = new Date().getDay();
  const defaultDay = DAYS_OF_WEEK.find(d => DAY_NUM[d] >= (todayNum === 0 ? 1 : todayNum)) || 'Lunes';
  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [bookingError, setBookingError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [initialRescheduleBookingId, setInitialRescheduleBookingId] = useState(null);

  // --- Estado de Créditos / Compra ---
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [buyStep, setBuyStep] = useState(1);
  const [selectedPackId, setSelectedPackId] = useState(null);
  const [buyLoading, setBuyLoading] = useState(false);
  const activePacks = packs;
  const selectedPack = activePacks.find(p => p.id === selectedPackId) || activePacks[0] || null;

  // --- Datos derivados ---
  const profile = studentProfiles.find(p => p.studentId === currentUser.id) || {
    classCredits: 0, monthlyClayKg: 0
  };

  const myBookings = bookings.filter(
    b => b.studentId === currentUser.id && b.status === 'CONFIRMED' && new Date(b.date + 'T23:59:59') >= new Date()
  ).sort((a, b) => {
    const dateDiff = new Date(a.date) - new Date(b.date);
    if (dateDiff !== 0) return dateDiff;
    const classA = classes.find(c => c.id === a.classId);
    const classB = classes.find(c => c.id === b.classId);
    return (classA?.time || '').localeCompare(classB?.time || '');
  });

  const myAlerts = alerts.filter(
    a => a.studentId === currentUser.id && !a.resolved
  );

  const studentBranch = currentUser.sucursal ? currentUser.sucursal.toUpperCase() : null;

  const weekDays = useMemo(() => {
    return DAYS_OF_WEEK.map(day => {
      const date = getWeekDate(day);
      let hasTurns = false;
      
      if (date) {
        hasTurns = classes.some(c => {
          if (c.day !== day) return false;
          if (studentBranch && (c.sucursal || '').toUpperCase() !== studentBranch) return false;

          const startTimeStr = (c.time || '00:00').split(' - ')[0];
          const [hours, minutes] = startTimeStr.split(':').map(Number);
          
          const classStartTime = new Date(`${date}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00-03:00`);

          const now = new Date();
          const diffMs = classStartTime.getTime() - now.getTime();
          return diffMs >= 300000;
        });
      }

      return { day, date, available: !!date, hasTurns };
    }).filter(d => d.hasTurns);
  }, [classes, studentBranch]);

  useEffect(() => {
    if (weekDays.length > 0 && !weekDays.find(w => w.day === selectedDay)) {
      setSelectedDay(weekDays[0].day);
    }
  }, [weekDays, selectedDay]);

  const selectedDate = getWeekDate(selectedDay);

  const classesForDay = classes.filter(c => {
    if (c.day !== selectedDay) return false;
    if (!selectedDate) return false;
    if (studentBranch && (c.sucursal || '').toUpperCase() !== studentBranch) return false;

    const startTimeStr = (c.time || '00:00').split(' - ')[0];
    const [hours, minutes] = startTimeStr.split(':').map(Number);
    
    const classStartTime = new Date(`${selectedDate}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00-03:00`);

    const now = new Date();
    const diffMs = classStartTime.getTime() - now.getTime();
    
    // Solo mostrar si faltan 5 minutos o más (300000 ms = 5 min)
    return diffMs >= 300000;
  });
  const byBranch = branches
    .filter(branch => !studentBranch || branch.name.toUpperCase() === studentBranch)
    .map(branch => ({
      branch: branch.name,
      items: classesForDay.filter(c => (c.sucursal || '').toUpperCase() === branch.name.toUpperCase())
    }))
    .filter(g => g.items.length > 0);

  const weekLabel = useMemo(() => {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const dn = hoy.getDay();
    const lun = new Date(hoy); lun.setDate(hoy.getDate() - (dn === 0 ? 6 : dn - 1));
    const sab = new Date(lun); sab.setDate(lun.getDate() + 5);
    return `${lun.getDate()}/${lun.getMonth() + 1} – ${sab.getDate()}/${sab.getMonth() + 1}`;
  }, []);

  // --- Handlers ---
  const handleBook = async (classId) => {
    setBookingError('');
    setSuccessMessage('');
    if (!selectedDate) {
      setBookingError('Este día ya pasó esta semana.');
      return;
    }
    const targetClass = classes.find(c => c.id === classId);
    if (targetClass) {
      if (studentBranch && (targetClass.sucursal || '').toUpperCase() !== studentBranch) {
        setBookingError(`Solo puedes anotarte en clases de tu sucursal (${currentUser.sucursal}).`);
        return;
      }
      const startTimeStr = (targetClass.time || '00:00').split(' - ')[0];
      const [h, m] = startTimeStr.split(':').map(Number);
      const classStart = new Date(`${selectedDate}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00-03:00`);
      if (classStart.getTime() - Date.now() < 300000) {
        setBookingError('Solo puedes inscribirte hasta 5 minutos antes del inicio de la clase.');
        return;
      }
    }

    // Validación período del 1 al 10 para clase a cuenta
    const currentDay = parseInt(new Intl.DateTimeFormat('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: 'numeric'
    }).format(new Date()), 10);
    const isGracePeriod = currentDay >= 1 && currentDay <= 10;
    const currentCredits = profile?.classCredits ?? 0;

    if (currentCredits <= 0) {
      if (isGracePeriod && currentCredits === 0) {
        const confirmOverdraft = window.confirm(
          'No tienes créditos disponibles, pero del 1 al 10 de cada mes puedes reservar 1 clase a cuenta.\n\n' +
          'Tu saldo quedará en -1 y esta clase se descontará automáticamente del total cuando compres tu pack mensual.\n\n' +
          '¿Deseas confirmar la reserva?'
        );
        if (!confirmOverdraft) return;
      } else if (isGracePeriod && currentCredits < 0) {
        setBookingError('Ya utilizaste tu clase a cuenta del período del 1 al 10. Para continuar reservando debes adquirir tu pack mensual.');
        return;
      } else {
        setBookingError('No tienes créditos disponibles. Adquiere tu pack mensual para reservar.');
        return;
      }
    }

    try {
      await bookClass(classId, selectedDate);
      setSuccessMessage('¡Reserva confirmada con éxito!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setBookingError(err.message);
      setTimeout(() => setBookingError(''), 5000);
    }
  };

  const handleCancel = async (bookingId) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;
    const classData = classes.find(c => c.id === booking.classId);
    const startTimeStr = (classData?.time || '00:00').split(' - ')[0];
    const [h, m] = startTimeStr.split(':').map(Number);
    const dateStr = String(booking.date).split('T')[0];
    const classStart = new Date(`${dateStr}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00-03:00`);
    const diffHours = (classStart.getTime() - new Date().getTime()) / 3600000;
    const isLate = diffHours < 2;
    const msg = isLate
      ? '⚠️ Faltan menos de 2 horas. Perderás el crédito. ¿Continuar?'
      : '¿Cancelar esta reserva? Se reintegrará tu crédito.';
    if (!window.confirm(msg)) return;
    try {
      const res = await cancelBooking(bookingId, isLate);
      alert(res.isLateCancellation ? 'Cancelación tardía. Crédito debitado.' : '¡Reserva cancelada con éxito! Se reintegró 1 crédito.');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleBuy = async () => {
    if (!selectedPack) return;
    setBuyLoading(true);
    try {
      await requestStudentPayment(currentUser.id, selectedPack.price, selectedPack.credits);
      setBuyStep(2);
    } catch (err) {
      alert(err.message);
    } finally {
      setBuyLoading(false);
    }
  };

  const handleReschedule = async (bookingId, newClassId, newDateStr) => {
    try {
      await rescheduleBooking(bookingId, newClassId, newDateStr);
      setSuccessMessage('¡Reserva reprogramada con éxito!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setBookingError(err.message);
      setTimeout(() => setBookingError(''), 5000);
    }
  };

  return (
    <>
      <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Cabecera */}
        {activeTab === 'inicio' ? (
          <div style={{
            backgroundColor: '#FDFCF6',
            border: '1px solid #EFEAE0',
            borderRadius: '28px',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '4px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)'
          }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, backgroundColor: '#E3EFDE', color: 'var(--verde-oliva)', padding: '6px 12px', borderRadius: '16px', display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--verde-oliva)' }}></div>
                {currentUser?.genero === 'X' ? 'Alumn@ Activ@' : (currentUser?.genero === 'F' ? 'Alumna Activa' : 'Alumno Activo')} • {(currentUser?.sucursal || 'Centro').toUpperCase()}
              </span>
              <h2 style={{ fontSize: '24px', fontWeight: 900, color: 'var(--gris-oscuro)', margin: 0 }}>
                ¡Hola, {currentUser.name}! ✨
              </h2>
            </div>
            
            <button
              onClick={() => { setBuyStep(1); setShowBuyModal(true); }}
              style={{
                backgroundColor: '#E0BA72',
                border: 'none',
                borderRadius: '20px',
                padding: '10px 18px',
                color: 'var(--gris-oscuro)',
                fontSize: '14px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 4px 12px rgba(224, 186, 114, 0.4)'
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"></path></svg>
              Comprar
            </button>
          </div>
        ) : (
          activeTab !== 'creditos' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span className="badge badge-clay" style={{ marginBottom: '6px' }}>
                  {currentUser?.genero === 'X' ? 'Alumn@ activ@' : (currentUser?.genero === 'F' ? 'Alumna activa' : 'Alumno activo')}
                </span>
                <h2 style={{ fontSize: '26px' }}>
                  {activeTab === 'turnos' ? 'Turnos' : 'Mi perfil'}
                </h2>
              </div>
            </div>
          )
        )}

        {activeTab === 'inicio' && (
          <InicioTab
            currentUser={currentUser}
            profile={profile}
            bookings={bookings}
            myBookings={myBookings}
            myAlerts={myAlerts}
            bookingError={bookingError}
            successMessage={successMessage}
            onClearBookingError={() => setBookingError('')}
            onClearSuccessMessage={() => setSuccessMessage('')}
            classes={classes}
            payments={payments}
            bakes={bakes}
            resolveAlertAction={resolveAlertAction}
            onCancel={handleCancel}
            onReprogramar={(bId) => {
              setInitialRescheduleBookingId(bId);
              if (setActiveTab) setActiveTab('turnos');
            }}
            onOpenBuyModal={() => { setBuyStep(1); setShowBuyModal(true); }}
            onGoToTurnos={() => { if (setActiveTab) setActiveTab('turnos'); }}
            onGoToCreditos={() => { if (setActiveTab) setActiveTab('creditos'); }}
          />
        )}

        {activeTab === 'turnos' && (
          <TurnosTab
            selectedDay={selectedDay}
            setSelectedDay={setSelectedDay}
            weekDays={weekDays}
            weekLabel={weekLabel}
            selectedDate={selectedDate}
            byBranch={byBranch}
            bookings={bookings}
            myBookings={myBookings}
            classes={classes}
            onBook={handleBook}
            onCancel={handleCancel}
            onReschedule={handleReschedule}
            initialRescheduleBookingId={initialRescheduleBookingId}
            clearInitialReschedule={() => setInitialRescheduleBookingId(null)}
            bookingError={bookingError}
            successMessage={successMessage}
            onClearBookingError={() => setBookingError('')}
            onClearSuccessMessage={() => setSuccessMessage('')}
            waitlist={waitlist}
            onJoinWaitlist={joinWaitlistAction}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'creditos' && (
          <CreditosTab
            currentUser={currentUser}
            profile={profile}
            activePacks={activePacks}
            selectedPackId={selectedPackId}
            setSelectedPackId={setSelectedPackId}
            selectedPack={selectedPack}
            buyStep={buyStep}
            setBuyStep={setBuyStep}
            buyLoading={buyLoading}
            onBuy={handleBuy}
            payments={payments}
            bakes={bakes}
          />
        )}

        {activeTab === 'perfil' && (
          <PerfilTab />
        )}

      </div>

      {/* Modal de Compra de Créditos (desde Inicio) */}
      {showBuyModal && (
        <div className="modal-overlay" onClick={() => !buyLoading && setShowBuyModal(false)}>
          <div className="modal-content animate-scale-up" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '20px', color: 'var(--gris-oscuro)' }}>
                {buyStep === 1 ? 'Comprar créditos' : (buyStep === 'confirm' ? 'Confirmar compra' : 'Realizar transferencia')}
              </h2>
              <button onClick={() => !buyLoading && setShowBuyModal(false)} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--gris-medio)' }}>×</button>
            </div>
            <CreditosTab
              currentUser={currentUser}
              profile={profile}
              activePacks={activePacks}
              selectedPackId={selectedPackId}
              setSelectedPackId={setSelectedPackId}
              selectedPack={selectedPack}
              buyStep={buyStep}
              setBuyStep={setBuyStep}
              onCloseModal={() => setShowBuyModal(false)}
              buyLoading={buyLoading}
              onBuy={handleBuy}
              payments={payments}
              isModal={true}
            />
          </div>
        </div>
      )}
    </>
  );
}
