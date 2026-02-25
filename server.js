// ==========================================
// SERVIDOR EXPRESS CON API REST
// server.js
// ==========================================

const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const PORT = 8100;
const app = express();
const user = {
    name: "Administrador",
    apellido: 'Sistema',
    srolNombre: 's-Admin'
}
// ============================================
// MOTOR DE VISTAS EJS
// ============================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '/views'));
// 2. MIDDLEWARE DE LAYOUTS
// Esto es lo que permite que todas las vistas usen 'views/layout.ejs' por defecto
app.use(expressLayouts);
app.set('layout', 'layout');


// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Servir archivos estáticos HTML
// ============================================
// PARSERS
// ============================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Rutas de archivos JSON
const DATA_DIR = path.join(__dirname, 'data');
const FILES = {
    equipos: path.join(DATA_DIR, 'equipos.json'),
    tecnicos: path.join(DATA_DIR, 'tecnicos.json'),
    usuarios: path.join(DATA_DIR, 'usuarios.json'),
    solicitudes: path.join(DATA_DIR, 'solicitudes.json'),
    notificaciones: path.join(DATA_DIR, 'notificaciones.json'),
    ordenes: path.join(DATA_DIR, 'ordenes.json')
};

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

async function readJSON(file) {
    try {
        const data = await fs.readFile(file, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error leyendo ${file}:`, error);
        return null;
    }
}

async function writeJSON(file, data) {
    try {
        await fs.writeFile(file, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (error) {
        console.error(`Error escribiendo ${file}:`, error);
        return false;
    }
}
const panel = "Panel de control "
const navData = {
    titulo: panel,
    icono: 'home',
    class: ''
};
//html
app.get('/dashboard', (req, res) => {
    navData.titulo = panel;
    navData.icono = 'home'
    res.render('dashboard', { navData: navData });
});
app.get('/', (req, res) => {
    navData.titulo = panel;
    navData.icono = 'home'
    res.render('dashboard', { navData: navData });
});


app.get('/solicitudes', (req, res) => {
    navData.titulo = `${panel} Solicitante`;
    navData.icono = 'engineering';
    res.render('solicitudes', { navData: navData });
});
app.get('/mapa', (req, res) => {
    navData.titulo = `${panel} Mapa`;
    navData.icono = 'map';
    res.render('mapa', { navData: navData });
});
app.get('/dependencias', (req, res) => {
    navData.titulo = `${panel} Dependencias`;
    navData.icono = 'apartment';
    res.render('dependencias', { navData: navData });
});
app.get('/inventory_manager', (req, res) => {
    navData.titulo = `${panel} Inventario`;
    navData.icono = 'inventory';
    res.render('inventory_manager', { navData: navData });
});

app.get('/report', (req, res) => {
    navData.titulo = `${panel} Reportes`;
    navData.icono = 'analytics';
    res.render('report', { navData: navData });
});
app.get('/organigrama', (req, res) => {
    navData.titulo = `${panel} Organigrama`;
    navData.icono = 'account_tree';
    res.render('organigrama', { navData: navData });
});
app.get('/tecnico', (req, res) => {
    navData.titulo = `${panel} Técnico`;
    navData.icono = 'engineering';

    res.render('tecnico', { navData: navData });
});
app.get('/cordinador', (req, res) => {
    navData.titulo = `${panel} Cordinador`;
    navData.icono = 'account_tree';

    res.render('cordinador', { navData: navData });
});



// ==========================================
// API ENDPOINTS - EQUIPOS
// ==========================================

// Obtener todos los equipos
app.get('/api/equipos', async (req, res) => {
    const data = await readJSON(FILES.equipos);
    res.json(data || { equipos: [] });
});

// Obtener equipo por código (para QR)
app.get('/api/equipos/codigo/:codigo', async (req, res) => {
    const data = await readJSON(FILES.equipos);
    const equipo = data.equipos.find(e => e.codigo === req.params.codigo);

    if (equipo) {
        res.json(equipo);
    } else {
        res.status(404).json({ error: 'Equipo no encontrado' });
    }
});

// ==========================================
// API ENDPOINTS - TÉCNICOS
// ==========================================

app.get('/api/tecnicos', async (req, res) => {
    const data = await readJSON(FILES.tecnicos);
    res.json(data || { tecnicos: [] });
});

// ==========================================
// API ENDPOINTS - USUARIOS
// ==========================================

app.get('/api/usuarios', async (req, res) => {
    const data = await readJSON(FILES.usuarios);
    res.json(data || { usuarios: [] });
});

app.get('/api/usuarios/:id', async (req, res) => {
    const data = await readJSON(FILES.usuarios);
    const usuario = data.usuarios.find(u => u.id === parseInt(req.params.id));

    if (usuario) {
        res.json(usuario);
    } else {
        res.status(404).json({ error: 'Usuario no encontrado' });
    }
});

// ==========================================
// API ENDPOINTS - SOLICITUDES
// ==========================================

// Obtener todas las solicitudes
app.get('/api/solicitudes', async (req, res) => {
    const data = await readJSON(FILES.solicitudes);
    res.json(data || { solicitudes: [], next_id: 1 });
});

// Obtener solicitudes por usuario (solicitante)
app.get('/api/solicitudes/solicitante/:id', async (req, res) => {
    const data = await readJSON(FILES.solicitudes);
    const solicitudes = data.solicitudes.filter(s => s.solicitante_id === parseInt(req.params.id));
    res.json({ solicitudes });
});

// Obtener solicitudes por coordinador
app.get('/api/solicitudes/coordinador/:id', async (req, res) => {
    const data = await readJSON(FILES.solicitudes);
    const solicitudes = data.solicitudes.filter(s => s.coordinador_id === parseInt(req.params.id));
    res.json({ solicitudes });
});

// Crear nueva solicitud
app.post('/api/solicitudes', async (req, res) => {
    const data = await readJSON(FILES.solicitudes);

    const nuevaSolicitud = {
        id: data.next_id,
        ...req.body,
        fecha_creacion: new Date().toISOString(),
        estado: 'pendiente',
        historial: [
            {
                fecha: new Date().toISOString(),
                usuario_id: req.body.solicitante_id,
                accion: 'Solicitud creada'
            }
        ]
    };

    data.solicitudes.push(nuevaSolicitud);
    data.next_id++;

    await writeJSON(FILES.solicitudes, data);

    // Crear notificación para el coordinador
    await crearNotificacion({
        usuario_id: req.body.coordinador_id,
        tipo: 'solicitud_nueva',
        titulo: 'Nueva Solicitud de Reparación',
        mensaje: `Nueva solicitud: "${req.body.titulo}"`,
        icono: 'rate_review',
        color: 'warning',
        referencia_tipo: 'solicitud',
        referencia_id: nuevaSolicitud.id,
        metadata: {
            prioridad: req.body.prioridad
        }
    });

    res.status(201).json(nuevaSolicitud);
});

// Actualizar solicitud
app.put('/api/solicitudes/:id', async (req, res) => {
    const data = await readJSON(FILES.solicitudes);
    const index = data.solicitudes.findIndex(s => s.id === parseInt(req.params.id));

    if (index === -1) {
        return res.status(404).json({ error: 'Solicitud no encontrada' });
    }

    const solicitudAnterior = { ...data.solicitudes[index] };
    data.solicitudes[index] = {
        ...data.solicitudes[index],
        ...req.body,
        fecha_modificacion: new Date().toISOString()
    };

    // Agregar al historial
    if (req.body.accion_historial) {
        data.solicitudes[index].historial.push({
            fecha: new Date().toISOString(),
            usuario_id: req.body.usuario_modificador || null,
            accion: req.body.accion_historial
        });
    }

    await writeJSON(FILES.solicitudes, data);

    // Gestionar notificaciones según el cambio de estado
    const solicitud = data.solicitudes[index];

    // Aprobación
    if (solicitud.estado === 'aprobada' && solicitudAnterior.estado === 'pendiente' && solicitud.tecnico_id) {
        await crearNotificacion({
            usuario_id: solicitud.tecnico_id,
            tipo: 'solicitud_aprobada',
            titulo: 'Nueva Orden de Trabajo Asignada',
            mensaje: `Orden asignada: "${solicitud.titulo}" para el ${solicitud.fecha_visita}`,
            icono: 'assignment',
            color: 'info',
            referencia_tipo: 'solicitud',
            referencia_id: solicitud.id,
            metadata: {
                fecha_visita: solicitud.fecha_visita
            }
        });
    }

    // Rechazo
    if (solicitud.estado === 'rechazada' && solicitudAnterior.estado === 'pendiente') {
        await crearNotificacion({
            usuario_id: solicitud.solicitante_id,
            tipo: 'solicitud_rechazada',
            titulo: 'Solicitud Rechazada',
            mensaje: `Tu solicitud "${solicitud.titulo}" ha sido rechazada`,
            icono: 'cancel',
            color: 'danger',
            referencia_tipo: 'solicitud',
            referencia_id: solicitud.id,
            metadata: {
                motivo: solicitud.motivo_rechazo
            }
        });
    }

    // Inicio de trabajo
    if (solicitud.estado === 'en-proceso' && solicitudAnterior.estado === 'aprobada') {
        await crearNotificacion({
            usuario_id: solicitud.coordinador_id,
            tipo: 'trabajo_iniciado',
            titulo: 'Trabajo Iniciado',
            mensaje: `Trabajo iniciado en "${solicitud.titulo}"`,
            icono: 'play_arrow',
            color: 'info',
            referencia_tipo: 'solicitud',
            referencia_id: solicitud.id
        });
    }

    // Completado
    if (solicitud.estado === 'completada' && solicitudAnterior.estado === 'en-proceso') {
        // Notificar al solicitante
        await crearNotificacion({
            usuario_id: solicitud.solicitante_id,
            tipo: 'trabajo_completado',
            titulo: 'Trabajo Completado',
            mensaje: `El trabajo "${solicitud.titulo}" ha sido completado`,
            icono: 'check_circle',
            color: 'success',
            referencia_tipo: 'solicitud',
            referencia_id: solicitud.id
        });

        // Notificar al coordinador
        await crearNotificacion({
            usuario_id: solicitud.coordinador_id,
            tipo: 'trabajo_completado',
            titulo: 'Trabajo Completado',
            mensaje: `Trabajo completado: "${solicitud.titulo}"`,
            icono: 'task_alt',
            color: 'success',
            referencia_tipo: 'solicitud',
            referencia_id: solicitud.id
        });
    }

    res.json(data.solicitudes[index]);
});

// ==========================================
// API ENDPOINTS - NOTIFICACIONES
// ==========================================

// Obtener notificaciones de un usuario
app.get('/api/notificaciones/usuario/:id', async (req, res) => {
    const data = await readJSON(FILES.notificaciones);
    const soloNoLeidas = req.query.solo_no_leidas === 'true';

    let notificaciones = data.notificaciones.filter(n => n.usuario_id === parseInt(req.params.id));

    if (soloNoLeidas) {
        notificaciones = notificaciones.filter(n => !n.leida);
    }

    // Ordenar por fecha más reciente
    notificaciones.sort((a, b) => new Date(b.fecha_creacion) - new Date(a.fecha_creacion));

    res.json({ notificaciones });
});

// Contar notificaciones no leídas
app.get('/api/notificaciones/usuario/:id/count', async (req, res) => {
    const data = await readJSON(FILES.notificaciones);
    const count = data.notificaciones.filter(n =>
        n.usuario_id === parseInt(req.params.id) && !n.leida
    ).length;

    res.json({ count });
});

// Marcar notificación como leída
app.put('/api/notificaciones/:id/leer', async (req, res) => {
    const data = await readJSON(FILES.notificaciones);
    const notif = data.notificaciones.find(n => n.id === parseInt(req.params.id));

    if (notif) {
        notif.leida = true;
        await writeJSON(FILES.notificaciones, data);
        res.json(notif);
    } else {
        res.status(404).json({ error: 'Notificación no encontrada' });
    }
});

// Marcar todas como leídas para un usuario
app.put('/api/notificaciones/usuario/:id/leer-todas', async (req, res) => {
    const data = await readJSON(FILES.notificaciones);

    data.notificaciones
        .filter(n => n.usuario_id === parseInt(req.params.id))
        .forEach(n => n.leida = true);

    await writeJSON(FILES.notificaciones, data);
    res.json({ success: true });
});

// Crear notificación (función auxiliar)
async function crearNotificacion(datos) {
    const data = await readJSON(FILES.notificaciones);

    const nuevaNotificacion = {
        id: data.next_id,
        usuario_id: datos.usuario_id,
        tipo: datos.tipo,
        titulo: datos.titulo,
        mensaje: datos.mensaje,
        icono: datos.icono || 'notifications',
        color: datos.color || 'info',
        leida: false,
        referencia_tipo: datos.referencia_tipo || null,
        referencia_id: datos.referencia_id || null,
        fecha_creacion: new Date().toISOString(),
        metadata: datos.metadata || {}
    };

    data.notificaciones.push(nuevaNotificacion);
    data.next_id++;

    await writeJSON(FILES.notificaciones, data);
    return nuevaNotificacion;
}

// ==========================================
// INICIALIZACIÓN
// ==========================================

async function inicializarArchivosJSON() {
    try {
        // Crear directorio data si no existe
        await fs.mkdir(DATA_DIR, { recursive: true });

        // Inicializar archivos si no existen
        const archivosIniciales = {
            equipos: {
                equipos: [
                    {
                        id: 1,
                        nombre: "Tomógrafo Computarizado",
                        codigo: "TOM-2024-001",
                        hospital_id: 1,
                        hospital: "Hospital San Luis",
                        area: "Radiología",
                        estado: "operativo"
                    },
                    {
                        id: 2,
                        nombre: "Resonador Magnético",
                        codigo: "RES-2023-005",
                        hospital_id: 1,
                        hospital: "Hospital San Luis",
                        area: "Radiología",
                        estado: "operativo"
                    },
                    {
                        id: 3,
                        nombre: "Electrocardiografo",
                        codigo: "ECG-2019-012",
                        hospital_id: 1,
                        hospital: "Hospital San Luis",
                        area: "Cardiología",
                        estado: "mantenimiento"
                    }
                ]
            },
            tecnicos: {
                tecnicos: [
                    {
                        id: 1,
                        nombre: "Juan Díaz",
                        email: "juan.diaz@hospital.com",
                        especialidad: "Equipos de Diagnóstico por Imágenes",
                        zona: "Zona 1",
                        activo: true
                    },
                    {
                        id: 2,
                        nombre: "María González",
                        email: "maria.gonzalez@hospital.com",
                        especialidad: "Equipos de Laboratorio",
                        zona: "Zona 2",
                        activo: true
                    },
                    {
                        id: 3,
                        nombre: "Pedro Ramírez",
                        email: "pedro.ramirez@hospital.com",
                        especialidad: "Equipos Médicos Generales",
                        zona: "Zona 1",
                        activo: true
                    }
                ]
            },
            usuarios: {
                usuarios: [
                    {
                        id: 1,
                        nombre: "Dr. María Pérez",
                        email: "maria.perez@hospital.com",
                        rol: "solicitante",
                        hospital: "Hospital San Luis",
                        area: "Radiología"
                    },
                    {
                        id: 2,
                        nombre: "Carlos Rodríguez",
                        email: "carlos.rodriguez@hospital.com",
                        rol: "coordinador",
                        zona: "Zona 1"
                    },
                    {
                        id: 3,
                        nombre: "Juan Díaz",
                        email: "juan.diaz@hospital.com",
                        rol: "tecnico",
                        tecnico_id: 1
                    }
                ]
            },
            solicitudes: {
                solicitudes: [],
                next_id: 1
            },
            notificaciones: {
                notificaciones: [],
                next_id: 1
            },
            ordenes: {
                ordenes: [],
                next_id: 1
            }
        };

        for (const [nombre, contenido] of Object.entries(archivosIniciales)) {
            const archivo = FILES[nombre];
            try {
                await fs.access(archivo);
            } catch {
                await writeJSON(archivo, contenido);
                console.log(`✅ Archivo creado: ${nombre}.json`);
            }
        }

        console.log('✅ Archivos JSON inicializados correctamente');
    } catch (error) {
        console.error('Error inicializando archivos:', error);
    }
}

// ==========================================
// INICIAR SERVIDOR
// ==========================================

inicializarArchivosJSON().then(() => {
    app.listen(PORT, () => {
        console.log(`
╔═══════════════════════════════════════════╗
║   🏥 SERVIDOR DE MANTENIMIENTO ACTIVO    ║
╠═══════════════════════════════════════════╣
║  Puerto: ${PORT}                            ║
║  API: http://localhost:${PORT}/api         ║
║  Archivos JSON en: ./data/               ║
╚═══════════════════════════════════════════╝
    `);
        console.log('📁 Archivos disponibles:');
        console.log('   - equipos.json');
        console.log('   - tecnicos.json');
        console.log('   - usuarios.json');
        console.log('   - solicitudes.json');
        console.log('   - notificaciones.json');
        console.log('   - ordenes.json');
        console.log('\n🔗 Endpoints disponibles:');
        console.log('   GET  /api/equipos');
        console.log('   GET  /api/equipos/codigo/:codigo');
        console.log('   GET  /api/tecnicos');
        console.log('   GET  /api/usuarios');
        console.log('   GET  /api/solicitudes');
        console.log('   POST /api/solicitudes');
        console.log('   PUT  /api/solicitudes/:id');
        console.log('   GET  /api/notificaciones/usuario/:id');
        console.log('   GET  /api/notificaciones/usuario/:id/count');
        console.log('   PUT  /api/notificaciones/:id/leer');
        console.log('   PUT  /api/notificaciones/usuario/:id/leer-todas');
        console.log('\n🚀 Servidor listo!');
    });
});

// Manejo de errores
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Error interno del servidor' });
});

module.exports = app;
