// ==========================================
// CLIENTE API JAVASCRIPT
// public/js/api-client.js
// ==========================================

const API_BASE_URL = 'http://localhost:3000/api';

// ==========================================
// API CLIENT CLASS
// ==========================================

class APIClient {
    constructor(baseURL = API_BASE_URL) {
        this.baseURL = baseURL;
    }

    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        try {
            const response = await fetch(url, config);

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Error en la petición');
            }

            return await response.json();
        } catch (error) {
            console.error('Error en petición API:', error);
            throw error;
        }
    }

    // EQUIPOS
    async getEquipos() {
        return this.request('/equipos');
    }

    async getEquipoPorCodigo(codigo) {
        return this.request(`/equipos/codigo/${codigo}`);
    }

    // TÉCNICOS
    async getTecnicos() {
        return this.request('/tecnicos');
    }

    // USUARIOS
    async getUsuarios() {
        return this.request('/usuarios');
    }

    async getUsuario(id) {
        return this.request(`/usuarios/${id}`);
    }

    // SOLICITUDES
    async getSolicitudes() {
        return this.request('/solicitudes');
    }

    async getSolicitudesPorSolicitante(id) {
        return this.request(`/solicitudes/solicitante/${id}`);
    }

    async getSolicitudesPorCoordinador(id) {
        return this.request(`/solicitudes/coordinador/${id}`);
    }

    async crearSolicitud(solicitud) {
        return this.request('/solicitudes', {
            method: 'POST',
            body: JSON.stringify(solicitud)
        });
    }

    async actualizarSolicitud(id, datos) {
        return this.request(`/solicitudes/${id}`, {
            method: 'PUT',
            body: JSON.stringify(datos)
        });
    }

    // NOTIFICACIONES
    async getNotificaciones(usuarioId, soloNoLeidas = false) {
        const query = soloNoLeidas ? '?solo_no_leidas=true' : '';
        return this.request(`/notificaciones/usuario/${usuarioId}${query}`);
    }

    async getNotificacionesCount(usuarioId) {
        return this.request(`/notificaciones/usuario/${usuarioId}/count`);
    }

    async marcarNotificacionLeida(notifId) {
        return this.request(`/notificaciones/${notifId}/leer`, {
            method: 'PUT'
        });
    }

    async marcarTodasLeidas(usuarioId) {
        return this.request(`/notificaciones/usuario/${usuarioId}/leer-todas`, {
            method: 'PUT'
        });
    }
}

// Instancia global
const apiClient = new APIClient();

// ==========================================
// SISTEMA DE NOTIFICACIONES UI
// ==========================================

class NotificationUI {
    constructor(usuarioId) {
        this.usuarioId = usuarioId;
        this.polling = null;
        this.pollInterval = 5000; // 5 segundos
    }

    async init() {
        await this.render();
        this.startPolling();
        this.setupEventListeners();
    }

    async render() {
        try {
            const { notificaciones } = await apiClient.getNotificaciones(this.usuarioId);
            const { count } = await apiClient.getNotificacionesCount(this.usuarioId);

            this.updateBadge(count);
            this.renderList(notificaciones);
        } catch (error) {
            console.error('Error renderizando notificaciones:', error);
        }
    }

    updateBadge(count) {
        const badge = document.getElementById('notificationBadge');
        if (badge) {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'flex' : 'none';
        }
    }

    renderList(notificaciones) {
        const list = document.getElementById('notificationList');
        if (!list) return;

        if (notificaciones.length === 0) {
            list.innerHTML = `
        <div class="notification-empty">
          <span class="material-symbols-outlined">notifications_off</span>
          <p>No tienes notificaciones</p>
        </div>
      `;
            return;
        }

        list.innerHTML = notificaciones.map(notif => `
      <div class="notification-item ${!notif.leida ? 'unread' : ''}" 
           data-notif-id="${notif.id}"
           data-ref-type="${notif.referencia_tipo}"
           data-ref-id="${notif.referencia_id}">
        <div class="notification-icon ${notif.color}">
          <span class="material-symbols-outlined">${notif.icono}</span>
        </div>
        <div class="notification-content">
          <div class="notification-text">${notif.titulo}</div>
          <div class="notification-message">${notif.mensaje}</div>
          <div class="notification-time">${this.formatTimeAgo(notif.fecha_creacion)}</div>
        </div>
      </div>
    `).join('');

        // Agregar event listeners a los items
        document.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', () => this.handleNotificationClick(item));
        });
    }

    async handleNotificationClick(item) {
        const notifId = parseInt(item.dataset.notifId);
        const refType = item.dataset.refType;
        const refId = parseInt(item.dataset.refId);

        try {
            await apiClient.marcarNotificacionLeida(notifId);
            await this.render();

            // Navegar a la referencia
            if (refType === 'solicitud' && refId && typeof openDetalleModal === 'function') {
                closeNotificationDropdown();
                openDetalleModal(refId);
            }
        } catch (error) {
            console.error('Error al manejar click de notificación:', error);
        }
    }

    setupEventListeners() {
        // Toggle dropdown
        const btn = document.querySelector('.notification-btn');
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleNotificationDropdown();
            });
        }

        // Marcar todas como leídas
        const clearBtn = document.querySelector('.notification-clear');
        if (clearBtn) {
            clearBtn.addEventListener('click', async () => {
                try {
                    await apiClient.marcarTodasLeidas(this.usuarioId);
                    await this.render();
                } catch (error) {
                    console.error('Error marcando todas como leídas:', error);
                }
            });
        }

        // Cerrar al hacer clic fuera
        document.addEventListener('click', (e) => {
            const container = document.querySelector('.notification-container');
            if (container && !container.contains(e.target)) {
                closeNotificationDropdown();
            }
        });
    }

    startPolling() {
        // Actualizar notificaciones cada 5 segundos
        this.polling = setInterval(() => {
            this.render();
        }, this.pollInterval);
    }

    stopPolling() {
        if (this.polling) {
            clearInterval(this.polling);
            this.polling = null;
        }
    }

    formatTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        if (seconds < 60) return 'Justo ahora';
        if (seconds < 3600) return `Hace ${Math.floor(seconds / 60)} minutos`;
        if (seconds < 86400) return `Hace ${Math.floor(seconds / 3600)} horas`;
        if (seconds < 604800) return `Hace ${Math.floor(seconds / 86400)} días`;

        return date.toLocaleDateString('es-AR');
    }
}

// ==========================================
// FUNCIONES GLOBALES
// ==========================================

let notificationUI = null;

function initNotifications(usuarioId) {
    notificationUI = new NotificationUI(usuarioId);
    notificationUI.init();
}

function toggleNotificationDropdown() {
    const dropdown = document.getElementById('notificationDropdown');
    if (dropdown) {
        dropdown.classList.toggle('active');
    }
}

function closeNotificationDropdown() {
    const dropdown = document.getElementById('notificationDropdown');
    if (dropdown) {
        dropdown.classList.remove('active');
    }
}

// ==========================================
// HELPERS PARA SOLICITUDES
// ==========================================

// Crear solicitud desde el panel del solicitante
async function crearSolicitudCompleta(datos) {
    try {
        const solicitud = await apiClient.crearSolicitud(datos);
        console.log('✅ Solicitud creada:', solicitud);
        return solicitud;
    } catch (error) {
        console.error('❌ Error creando solicitud:', error);
        throw error;
    }
}

// Aprobar solicitud desde el panel del coordinador
async function aprobarSolicitud(solicitudId, tecnicoId, fechaVisita, horaVisita, observaciones, coordinadorId) {
    try {
        const datos = {
            estado: 'aprobada',
            tecnico_id: tecnicoId,
            fecha_visita: fechaVisita,
            hora_visita: horaVisita,
            observaciones_tecnico: observaciones,
            fecha_aprobacion: new Date().toISOString().split('T')[0],
            usuario_modificador: coordinadorId,
            accion_historial: `Solicitud aprobada y asignada a técnico para el ${fechaVisita}`
        };

        const solicitud = await apiClient.actualizarSolicitud(solicitudId, datos);
        console.log('✅ Solicitud aprobada:', solicitud);
        return solicitud;
    } catch (error) {
        console.error('❌ Error aprobando solicitud:', error);
        throw error;
    }
}

// Rechazar solicitud desde el panel del coordinador
async function rechazarSolicitud(solicitudId, motivo, coordinadorId) {
    try {
        const datos = {
            estado: 'rechazada',
            motivo_rechazo: motivo,
            fecha_rechazo: new Date().toISOString().split('T')[0],
            usuario_modificador: coordinadorId,
            accion_historial: `Solicitud rechazada. Motivo: ${motivo}`
        };

        const solicitud = await apiClient.actualizarSolicitud(solicitudId, datos);
        console.log('✅ Solicitud rechazada:', solicitud);
        return solicitud;
    } catch (error) {
        console.error('❌ Error rechazando solicitud:', error);
        throw error;
    }
}

// Iniciar trabajo desde el panel del técnico
async function iniciarTrabajo(solicitudId, fechaInicio, observaciones, tecnicoId) {
    try {
        const datos = {
            estado: 'en-proceso',
            fecha_inicio_real: fechaInicio,
            observaciones_inicio: observaciones,
            usuario_modificador: tecnicoId,
            accion_historial: 'Trabajo iniciado'
        };

        const solicitud = await apiClient.actualizarSolicitud(solicitudId, datos);
        console.log('✅ Trabajo iniciado:', solicitud);
        return solicitud;
    } catch (error) {
        console.error('❌ Error iniciando trabajo:', error);
        throw error;
    }
}

// Completar trabajo desde el panel del técnico
async function completarTrabajo(solicitudId, datosCompletado, tecnicoId) {
    try {
        const datos = {
            estado: 'completada',
            ...datosCompletado,
            fecha_completada: new Date().toISOString(),
            usuario_modificador: tecnicoId,
            accion_historial: 'Trabajo completado'
        };

        const solicitud = await apiClient.actualizarSolicitud(solicitudId, datos);
        console.log('✅ Trabajo completado:', solicitud);
        return solicitud;
    } catch (error) {
        console.error('❌ Error completando trabajo:', error);
        throw error;
    }
}

// ==========================================
// EXPORTAR
// ==========================================

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        apiClient,
        NotificationUI,
        initNotifications,
        crearSolicitudCompleta,
        aprobarSolicitud,
        rechazarSolicitud,
        iniciarTrabajo,
        completarTrabajo
    };
}