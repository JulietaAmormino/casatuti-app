let baseApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5005/api';
if (baseApiUrl && !baseApiUrl.endsWith('/api') && !baseApiUrl.endsWith('/api/')) {
  baseApiUrl = baseApiUrl.endsWith('/') ? `${baseApiUrl}api` : `${baseApiUrl}/api`;
}
const API_URL = baseApiUrl;

const handleResponse = async (response) => {
  if (!response.ok) {
    let errMsg = `Error del servidor (${response.status})`;
    try {
      const data = await response.json();
      errMsg = data.error || errMsg;
    } catch (e) {
      try {
        const text = await response.text();
        if (text && text.length < 150) {
          errMsg = text;
        }
      } catch (inner) {}
    }
    throw new Error(errMsg);
  }

  try {
    return await response.json();
  } catch (e) {
    throw new Error('La respuesta del servidor no es un JSON válido o está vacía.');
  }
};

export const apiService = {
  // Inicialización (No-op en el backend real, pero probamos conexión)
  initializeDB: async (force = false) => {
    try {
      const res = await fetch(`${API_URL}/classes`);
      return res.ok;
    } catch (e) {
      console.warn('⚠️ No se pudo conectar al backend real. Asegúrate de que el servidor esté corriendo.', e);
      return false;
    }
  },

  getUsers: async () => {
    const res = await fetch(`${API_URL}/users?t=${Date.now()}`, { cache: 'no-store' });
    return handleResponse(res);
  },

  getUserById: async (userId) => {
    const res = await fetch(`${API_URL}/users/${userId}`);
    return handleResponse(res);
  },

  createUser: async (user) => {
    const res = await fetch(`${API_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    return handleResponse(res);
  },

  resendWelcomeEmails: async (studentIds) => {
    const res = await fetch(`${API_URL}/users/resend-welcome-bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentIds })
    });
    return handleResponse(res);
  },

  recordStudentPayment: async (studentIds, amount, creditsToAdd, date) => {
    const res = await fetch(`${API_URL}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentIds, amount, creditsToAdd, date })
    });
    return handleResponse(res);
  },

  grantBulkFreeCredits: async (studentIds, creditsToAdd) => {
    const res = await fetch(`${API_URL}/students/bulk-free-credits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentIds, creditsToAdd })
    });
    return handleResponse(res);
  },

  login: async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  switchProfile: async (id) => {
    const res = await fetch(`${API_URL}/auth/switch-profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    return handleResponse(res);
  },

  forgotPassword: async (email) => {
    const res = await fetch(`${API_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return handleResponse(res);
  },

  updateUserRole: async (userId, newRole) => {
    const res = await fetch(`${API_URL}/users/${userId}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole })
    });
    return handleResponse(res);
  },

  updateUserSecondaryRole: async (userId, secondaryRole) => {
    const res = await fetch(`${API_URL}/users/${userId}/secondary-role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secondaryRole })
    });
    return handleResponse(res);
  },

  updateUser: async (userId, userData) => {
    const res = await fetch(`${API_URL}/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },

  updateUserPassword: async (userId, currentPassword, newPassword) => {
    const res = await fetch(`${API_URL}/users/${userId}/password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    });
    return handleResponse(res);
  },

  deleteUser: async (userId) => {
    const res = await fetch(`${API_URL}/users/${userId}`, {
      method: 'DELETE'
    });
    return handleResponse(res);
  },

  toggleStudentBlock: async (studentId, isBlocked) => {
    const res = await fetch(`${API_URL}/students/profiles/${studentId}/block`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isBlocked })
    });
    return handleResponse(res);
  },

  // --- PERFILES DE ESTUDIANTES ---
  getStudentProfiles: async () => {
    const res = await fetch(`${API_URL}/students/profiles`);
    return handleResponse(res);
  },

  updateStudentProfile: async (studentId, updates) => {
    const res = await fetch(`${API_URL}/students/profiles/${studentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        classCredits: updates.classCredits,
        monthlyClayKg: updates.monthlyClayKg,
        lastClayDeliveryDate: updates.lastClayDeliveryDate
      })
    });
    return handleResponse(res);
  },

  // --- CLASES (TURNOS) ---
  getClasses: async () => {
    const res = await fetch(`${API_URL}/classes`);
    return handleResponse(res);
  },

  createClass: async (classData) => {
    const res = await fetch(`${API_URL}/classes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(classData)
    });
    const classes = await handleResponse(res);
    // Para conservar compatibilidad con el front que espera un objeto individual
    return Array.isArray(classes) ? classes[0] : classes;
  },

  updateClassTeacher: async (classId, teacherId) => {
    const res = await fetch(`${API_URL}/classes/${classId}/teacher`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teacherId })
    });
    return handleResponse(res);
  },

  updateClass: async (classId, classData) => {
    const res = await fetch(`${API_URL}/classes/${classId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(classData)
    });
    return handleResponse(res);
  },

  deleteClass: async (classId) => {
    const res = await fetch(`${API_URL}/classes/${classId}`, {
      method: 'DELETE'
    });
    return handleResponse(res);
  },

  bulkAssignClassesToTeacher: async (teacherId, classIds) => {
    const res = await fetch(`${API_URL}/teachers/${teacherId}/classes`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ classIds })
    });
    return handleResponse(res);
  },

  toggleClassPause: async (classId, date, isPaused) => {
    const res = await fetch(`${API_URL}/classes/${classId}/pause`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, isPaused })
    });
    return handleResponse(res);
  },

  // --- RESERVAS ---
  getBookings: async () => {
    const res = await fetch(`${API_URL}/bookings`);
    return handleResponse(res);
  },

  createBooking: async (bookingData) => {
    const res = await fetch(`${API_URL}/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: bookingData.studentId,
        studentName: bookingData.studentName,
        classId: bookingData.classId,
        date: bookingData.date,
        isTeacher: !!bookingData.isTeacher,
        teacherId: bookingData.teacherId || null
      })
    });
    return handleResponse(res);
  },

  updateBooking: async (bookingId, updates) => {
    // Si la actualización es para cancelar la clase
    if (updates.status === 'CANCELLED' || updates.status === 'CANCELLED_LATE' || updates.status === 'CANCELLED_REFUND') {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          forceLate: updates.status === 'CANCELLED_LATE',
          forceRefund: updates.status === 'CANCELLED_REFUND'
        })
      });
      return handleResponse(res);
    }

    // Si la actualización es de asistencia (Profesor)
    if (updates.status === 'ATTENDED' || updates.status === 'ABSENT') {
      const res = await fetch(`${API_URL}/bookings/${bookingId}/attendance`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: updates.status })
      });
      return handleResponse(res);
    }

    throw new Error('Operación de actualización de reserva no soportada en el servidor real.');
  },

  rescheduleBooking: async (bookingId, newClassId, newDate) => {
    const res = await fetch(`${API_URL}/bookings/${bookingId}/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newClassId, newDate })
    });
    return handleResponse(res);
  },

  // --- ENTREGAS DE ARCILLA ---
  getClayDeliveries: async () => {
    const res = await fetch(`${API_URL}/clay-deliveries`);
    return handleResponse(res);
  },

  createClayDelivery: async (deliveryData) => {
    const res = await fetch(`${API_URL}/clay-deliveries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: deliveryData.studentId,
        studentName: deliveryData.studentName,
        teacherId: deliveryData.teacherId,
        teacherName: deliveryData.teacherName
      })
    });
    return handleResponse(res);
  },

  // --- HORNEADOS (BAKES) ---
  getBakes: async () => {
    const res = await fetch(`${API_URL}/bakes`);
    return handleResponse(res);
  },

  createBake: async (bakeData) => {
    const res = await fetch(`${API_URL}/bakes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: bakeData.studentId,
        price: bakeData.price,
        description: bakeData.description,
        paymentMethod: bakeData.paymentMethod
      })
    });
    return handleResponse(res);
  },

  createExtraClay: async (clayData) => {
    const res = await fetch(`${API_URL}/extra-clay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: clayData.studentId,
        quantity: clayData.quantity,
        paymentMethod: clayData.paymentMethod
      })
    });
    return handleResponse(res);
  },

  // --- PAGOS ---
  getPayments: async () => {
    const res = await fetch(`${API_URL}/payments`);
    return handleResponse(res);
  },

  createPayment: async (paymentData) => {
    const res = await fetch(`${API_URL}/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: paymentData.studentId,
        amount: paymentData.amount,
        creditsToAdd: paymentData.classCreditsAdded
      })
    });
    return handleResponse(res);
  },

  requestPayment: async (paymentData) => {
    const res = await fetch(`${API_URL}/payments/request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: paymentData.studentId,
        amount: paymentData.amount,
        creditsToAdd: paymentData.classCreditsAdded
      })
    });
    return handleResponse(res);
  },

  confirmPayment: async (paymentId, confirmationDate) => {
    const res = await fetch(`${API_URL}/payments/${paymentId}/confirm`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmationDate })
    });
    return handleResponse(res);
  },

  cancelPayment: async (paymentId) => {
    const res = await fetch(`${API_URL}/payments/${paymentId}/cancel`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(res);
  },

  getRevokePaymentPreview: async (paymentId) => {
    const res = await fetch(`${API_URL}/payments/${paymentId}/revoke-preview?t=${Date.now()}`, {
      cache: 'no-store'
    });
    return handleResponse(res);
  },

  revokeConfirmedPayment: async (paymentId, { confirmed = true, forceWithUsedCredits = false } = {}) => {
    const res = await fetch(`${API_URL}/payments/${paymentId}/revoke`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmed, forceWithUsedCredits })
    });
    return handleResponse(res);
  },

  confirmInsumoPayment: async (insumoId) => {
    const res = await fetch(`${API_URL}/insumos/${insumoId}/confirm`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(res);
  },

  cancelInsumoPayment: async (insumoId) => {
    const res = await fetch(`${API_URL}/insumos/${insumoId}/cancel`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(res);
  },

  revertInsumoPayment: async (insumoId) => {
    const res = await fetch(`${API_URL}/insumos/${insumoId}/revert`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' }
    });
    return handleResponse(res);
  },

  notifyPaymentReminder: async (paymentId, isInsumo = false) => {
    const res = await fetch(`${API_URL}/payments/${paymentId}/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isInsumo })
    });
    return handleResponse(res);
  },

  // --- ALERTAS ---
  getAlerts: async () => {
    const res = await fetch(`${API_URL}/alerts`);
    return handleResponse(res);
  },

  createAlert: async (alertData) => {
    const res = await fetch(`${API_URL}/alerts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(alertData)
    });
    return handleResponse(res);
  },

  resolveAlert: async (alertId) => {
    const res = await fetch(`${API_URL}/alerts/${alertId}/resolve`, {
      method: 'PUT'
    });
    return handleResponse(res);
  },

  // --- LISTA DE ESPERA ---
  getWaitlist: async () => {
    const res = await fetch(`${API_URL}/waitlist`);
    return handleResponse(res);
  },

  joinWaitlist: async (waitlistData) => {
    const res = await fetch(`${API_URL}/waitlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(waitlistData)
    });
    return handleResponse(res);
  },

  // --- DÍAS NO LABORALES (CALENDARIO) ---
  getNonWorkingDays: async () => {
    const res = await fetch(`${API_URL}/non-working-days`);
    return handleResponse(res);
  },

  addNonWorkingDay: async (fecha, motivo) => {
    const res = await fetch(`${API_URL}/non-working-days`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fecha, motivo })
    });
    return handleResponse(res);
  },

  deleteNonWorkingDay: async (fecha) => {
    const res = await fetch(`${API_URL}/non-working-days/${fecha}`, {
      method: 'DELETE'
    });
    return handleResponse(res);
  },

  // --- PAQUETES DE CREDITOS (PACKS) ---
  getPacks: async () => {
    const res = await fetch(`${API_URL}/packs`);
    return handleResponse(res);
  },

  createPack: async (packData) => {
    const res = await fetch(`${API_URL}/packs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(packData)
    });
    return handleResponse(res);
  },

  updatePack: async (packId, packData) => {
    const res = await fetch(`${API_URL}/packs/${packId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(packData)
    });
    return handleResponse(res);
  },

  deletePack: async (packId) => {
    const res = await fetch(`${API_URL}/packs/${packId}`, {
      method: 'DELETE'
    });
    return handleResponse(res);
  },

  // --- EXTRAS (ARCILLA, HORNEADO) ---
  getExtras: async () => {
    const res = await fetch(`${API_URL}/extras`);
    return handleResponse(res);
  },

  createExtra: async (extraData) => {
    const res = await fetch(`${API_URL}/extras`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(extraData)
    });
    return handleResponse(res);
  },

  updateExtra: async (extraId, extraData) => {
    const res = await fetch(`${API_URL}/extras/${extraId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(extraData)
    });
    return handleResponse(res);
  },

  deleteExtra: async (extraId) => {
    const res = await fetch(`${API_URL}/extras/${extraId}`, {
      method: 'DELETE'
    });
    return handleResponse(res);
  },

  // --- SUCURSALES (BRANCHES) ---
  getBranches: async () => {
    const res = await fetch(`${API_URL}/branches`);
    return handleResponse(res);
  },

  createBranch: async (branch) => {
    const res = await fetch(`${API_URL}/branches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(branch)
    });
    return handleResponse(res);
  },

  updateBranch: async (id, data) => {
    const res = await fetch(`${API_URL}/branches/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  deleteBranch: async (id) => {
    const res = await fetch(`${API_URL}/branches/${id}`, {
      method: 'DELETE'
    });
    return handleResponse(res);
  },

  // --- NORMAS (FAQS) ---
  getFaqs: async () => {
    const res = await fetch(`${API_URL}/faqs`);
    return handleResponse(res);
  },

  createFaq: async (faq) => {
    const res = await fetch(`${API_URL}/faqs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(faq)
    });
    return handleResponse(res);
  },

  updateFaq: async (id, data) => {
    const res = await fetch(`${API_URL}/faqs/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  deleteFaq: async (id) => {
    const res = await fetch(`${API_URL}/faqs/${id}`, {
      method: 'DELETE'
    });
    return handleResponse(res);
  }
};
