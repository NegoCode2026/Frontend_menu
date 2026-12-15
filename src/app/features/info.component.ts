import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SubscriptionService } from '../core/services/subscription.service';
import { Plan } from '../core/models/models';

@Component({
  standalone: true,
  templateUrl: './info.component.html',
  styles: [`
    main { max-width:1180px; margin:auto; padding:2rem 1rem 4rem; color:#292524 }
    header,section,footer { display:flex; justify-content:space-between; gap:1rem; flex-wrap:wrap }
    h1 { font: 500 clamp(1.7rem,4vw,3rem)/1.15 Georgia; margin:2rem 0 1rem }
    article { max-width:740px; margin:auto; line-height:1.75; white-space:pre-line }
    p,section,footer { margin:1rem 0 }
    h2,strong { font-size:1.2rem; font-weight:700 }
    section>div { flex:1 1 230px; border:1px solid #ded6ce; border-radius:18px; padding:1.2rem; background:white }
    section>div.star { border:2px solid #a53f17; background:#fff7ed }
    a { color:#973819; font-weight:600 }
    .cta { display:block; background:#9b3918; color:white; padding:.8rem; text-align:center; border-radius:10px; margin-top:1.5rem }
    th,td { padding:.75rem; text-align:left; border-bottom:1px solid #ded6ce }
    table { width:100%; min-width:690px; font-size:.9rem }
  `]
})
export class InfoComponent {
  readonly path = inject(ActivatedRoute).snapshot.routeConfig?.path ?? '';
  readonly docs: Record<string,string[]> = {
  "privacidad": [
    "1. POLÍTICA DE PRIVACIDAD Y TRATAMIENTO DE DATOS PERSONALES",
    "[RAZÓN SOCIAL DE TAVITA] S.A.S. (en adelante, “TAVITA”), identificada con NIT [NIT], con domicilio en [CIUDAD, COLOMBIA], correo [CORREO DE PRIVACIDAD] y demás datos de contacto publicados en el sitio web, adopta la presente Política de Privacidad y Tratamiento de Datos Personales conforme a la Constitución Política de Colombia, Ley 1581 de 2012, Decreto 1074 de 2015 y demás normas que las modifiquen, adicionen o sustituyan.",
    "1.1 Responsable del tratamiento",
    "Responsable: [RAZÓN SOCIAL DE TAVITA] S.A.S.\nNIT: [NIT]\nDomicilio: [DIRECCIÓN / CIUDAD]\nCorreo de privacidad: [CORREO]\nCanal para solicitudes de titulares: [CORREO O FORMULARIO]\nTeléfono: [TELÉFONO]",
    "1.2 Datos que podemos tratar",
    "Datos de identificación y contacto: nombre, documento cuando sea estrictamente necesario, teléfono y correo electrónico.",
    "Datos de cuenta: usuario, credenciales y datos necesarios para autenticación. Las contraseñas deben almacenarse mediante mecanismos criptográficos y no en texto plano.",
    "Datos de restaurantes y administradores: razón social, NIT, información comercial, datos de contacto y configuración del establecimiento.",
    "Datos de operación: productos, precios, pedidos, mesas, información de entrega y registros necesarios para prestar el servicio.",
    "Datos técnicos: dirección IP, registros de acceso, navegador, dispositivo, eventos de seguridad y datos necesarios para operación y diagnóstico.",
    "Datos de facturación y pagos: información necesaria para gestionar la suscripción y verificar transacciones. Cuando intervengan proveedores de pago, TAVITA podrá recibir identificadores o estados de transacción sin almacenar datos completos de tarjetas cuando no sea necesario.",
    "1.3 Finalidades",
    "Crear y administrar cuentas y prestar las funcionalidades de Tavita.",
    "Gestionar menús digitales, productos, precios, pedidos y demás operaciones solicitadas por el restaurante.",
    "Procesar suscripciones, facturación y pagos.",
    "Atender solicitudes, soporte, reclamos y comunicaciones relacionadas con el servicio.",
    "Prevenir fraude, accesos no autorizados, abuso y amenazas de seguridad.",
    "Generar estadísticas y mejorar el funcionamiento del servicio, procurando utilizar información agregada o anonimizada cuando sea posible.",
    "Cumplir obligaciones legales, contractuales y requerimientos de autoridades competentes.",
    "Enviar comunicaciones comerciales únicamente cuando exista una base legal o autorización aplicable; el titular podrá solicitar el cese de comunicaciones comerciales.",
    "1.4 Principios",
    "TAVITA aplicará los principios de legalidad, finalidad, libertad, veracidad o calidad, transparencia, acceso y circulación restringida, seguridad y confidencialidad previstos por la normativa colombiana.",
    "1.5 Autorización",
    "Cuando sea exigible, TAVITA solicitará autorización previa, expresa e informada del titular. Las casillas de autorización deberán estar separadas de la aceptación de términos contractuales cuando jurídicamente corresponda.",
    "1.6 Derechos del titular",
    "Conocer, actualizar y rectificar sus datos personales.",
    "Solicitar prueba de la autorización cuando sea aplicable.",
    "Ser informado sobre el uso dado a sus datos.",
    "Presentar consultas y reclamos.",
    "Solicitar la supresión de datos o revocar la autorización cuando proceda, sin perjuicio de excepciones legales o contractuales.",
    "Presentar quejas ante la Superintendencia de Industria y Comercio una vez agotado el trámite interno correspondiente.",
    "1.7 Consultas y reclamos",
    "El titular podrá presentar consultas o reclamos mediante [CORREO/CANAL]. TAVITA tramitará las solicitudes conforme a los términos y procedimientos establecidos por la normativa colombiana aplicable.",
    "1.8 Seguridad",
    "TAVITA implementará medidas técnicas, humanas y administrativas razonables para proteger los datos contra pérdida, adulteración, acceso, uso o divulgación no autorizados. Entre otras medidas, podrá utilizar cifrado en tránsito, control de acceso, gestión de secretos, registros de auditoría, copias de seguridad y separación de ambientes.",
    "1.9 Encargados y proveedores",
    "TAVITA podrá utilizar proveedores tecnológicos para alojamiento, bases de datos, correo, almacenamiento, analítica, pagos, seguridad y otros servicios necesarios. Dichos proveedores podrán actuar como encargados o subencargados según el caso y estarán sujetos a obligaciones contractuales y legales aplicables.",
    "1.10 Transferencias o transmisiones internacionales",
    "Cuando la operación implique tratamiento de datos fuera de Colombia, TAVITA gestionará las transferencias o transmisiones internacionales conforme a la normativa colombiana aplicable, incluyendo las reglas que correspondan según la calidad de responsable o encargado.",
    "1.11 Conservación",
    "Los datos se conservarán durante el tiempo necesario para cumplir las finalidades informadas, obligaciones legales, contractuales, contables, de seguridad y defensa de derechos. Cumplido el período aplicable, se procederá a su eliminación, anonimización o conservación cuando exista fundamento legal para ello.",
    "1.12 Vigencia",
    "La presente política rige desde [FECHA DE PUBLICACIÓN] y podrá ser actualizada. Los cambios relevantes serán comunicados por los medios disponibles."
  ],
  "aviso": [
    "2. AVISO DE PRIVACIDAD",
    "TAVITA informa que es responsable del tratamiento de los datos personales recolectados a través de su sitio web, aplicación y servicios. Los datos podrán ser tratados para crear y administrar cuentas, prestar el servicio, gestionar pedidos y menús, procesar pagos y suscripciones, brindar soporte, mejorar la plataforma, prevenir fraude y cumplir obligaciones legales.",
    "El titular podrá conocer la Política de Privacidad y Tratamiento de Datos en /privacidad y ejercer sus derechos mediante [CORREO/CANAL].",
    "La entrega de datos que no sean obligatorios para una finalidad determinada podrá ser facultativa. Cuando se soliciten datos sensibles, se informará su carácter sensible y el tratamiento se realizará únicamente cuando exista una base jurídica válida y las garantías correspondientes."
  ],
  "terminos": [
    "3. TÉRMINOS Y CONDICIONES DE USO DE TAVITA",
    "3.1 Identificación",
    "[RAZÓN SOCIAL DE TAVITA] S.A.S., NIT [NIT], con domicilio en [CIUDAD], opera la plataforma Tavita, destinada a facilitar la digitalización de menús, gestión de productos, pedidos y funcionalidades relacionadas para establecimientos comerciales.",
    "3.2 Aceptación",
    "El acceso, registro o contratación de servicios implica la aceptación de estos términos cuando el usuario haya tenido acceso a ellos y los haya aceptado mediante los mecanismos habilitados. Si el usuario no está de acuerdo, deberá abstenerse de utilizar los servicios.",
    "3.3 Cuenta",
    "El usuario debe suministrar información exacta, mantener sus credenciales bajo reserva y notificar cualquier uso no autorizado. El titular de una cuenta empresarial es responsable de las acciones realizadas por los usuarios que autorice dentro de su organización, sin perjuicio de las responsabilidades legales que correspondan a TAVITA.",
    "3.4 Servicio",
    "TAVITA proporciona herramientas tecnológicas. Las funcionalidades pueden variar según el plan contratado. TAVITA podrá realizar actualizaciones, mantenimientos y mejoras, procurando afectar lo menos posible la disponibilidad del servicio.",
    "3.5 Contenido del restaurante",
    "El restaurante conserva la responsabilidad sobre la legalidad, exactitud y actualización de los contenidos que publique, incluyendo nombres de productos, precios, fotografías, promociones, información nutricional cuando corresponda y condiciones de venta.",
    "3.6 Pedidos",
    "TAVITA actúa como plataforma tecnológica salvo que un contrato específico indique otra cosa. El restaurante es responsable de la preparación, disponibilidad, precio, calidad, entrega y cumplimiento de los productos y servicios que ofrezca a sus clientes.",
    "3.7 Precios y suscripciones",
    "Los precios, periodicidad, impuestos aplicables y condiciones de cada plan serán informados antes de la contratación. Las renovaciones, cambios, cancelaciones, reembolsos y demás condiciones deberán mostrarse claramente al usuario y ajustarse a la legislación aplicable.",
    "3.8 Pagos",
    "Los pagos podrán procesarse mediante proveedores externos. TAVITA podrá utilizar los datos o estados de transacción proporcionados por dichos proveedores para activar, renovar, suspender o verificar una suscripción.",
    "3.9 Propiedad intelectual",
    "TAVITA y sus licenciantes conservan los derechos sobre software, marcas, interfaces, diseños, código, documentación y demás elementos propios. El usuario conserva los derechos que legalmente le correspondan sobre sus contenidos y concede a TAVITA las autorizaciones necesarias para alojarlos y procesarlos con el fin de prestar el servicio.",
    "3.10 Usos prohibidos",
    "Intentar acceder sin autorización a cuentas, sistemas o información de terceros.",
    "Introducir malware, código malicioso o mecanismos destinados a afectar la plataforma.",
    "Usar Tavita para actividades ilícitas o para vulnerar derechos de terceros.",
    "Manipular deliberadamente precios, pedidos o información de otros establecimientos sin autorización.",
    "Realizar ingeniería inversa, explotación abusiva de la infraestructura o extracción masiva no autorizada de datos, salvo cuando la ley permita expresamente dicha actividad.",
    "3.11 Disponibilidad y responsabilidad",
    "TAVITA adoptará medidas razonables para mantener la disponibilidad y seguridad del servicio. No obstante, pueden ocurrir interrupciones por mantenimiento, fallos de terceros, eventos de fuerza mayor o circunstancias fuera de control razonable. Las limitaciones de responsabilidad deberán interpretarse siempre dentro de los límites permitidos por la legislación colombiana y no excluirán responsabilidades que legalmente no puedan excluirse.",
    "3.12 Suspensión o terminación",
    "TAVITA podrá suspender o terminar una cuenta por incumplimiento grave de estos términos, fraude, riesgos de seguridad, falta de pago cuando corresponda o requerimiento legal, procurando informar al usuario cuando sea jurídicamente y técnicamente posible.",
    "3.13 Protección de datos",
    "El tratamiento de datos personales se regirá por la Política de Privacidad y Tratamiento de Datos Personales de Tavita, disponible en [URL].",
    "3.14 Ley aplicable",
    "Estos términos se regirán por las leyes de la República de Colombia. Cualquier controversia será gestionada por los mecanismos de solución de controversias que correspondan y, cuando no exista acuerdo, por las autoridades competentes según la legislación aplicable.",
    "3.15 Modificaciones",
    "TAVITA podrá modificar estos términos para reflejar cambios legales, técnicos o comerciales. Las modificaciones relevantes serán comunicadas por medios razonables y, cuando corresponda, requerirán una nueva aceptación."
  ]
};
  readonly features = [["Menú digital", "✓", "✓", "✓", "✓"], ["QR por mesa", "✓", "✓", "✓", "✓"], ["Gestión de pedidos", "✓", "✓", "✓", "✓"], ["Gestión de mesas", "✓", "✓", "✓", "✓"], ["Productos y categorías", "✓", "✓", "✓", "✓"], ["Clientes", "✓", "✓", "✓", "✓"], ["Cocina", "Básica", "✓", "Avanzada", "Avanzada"], ["Reportes", "Básicos", "Avanzados", "Premium", "Personalizados"], ["Roles y permisos", "Básicos", "✓", "Avanzados", "Avanzados"], ["Inventario", "—", "Básico", "Completo", "Completo"], ["Promociones", "—", "✓", "✓", "✓"], ["Galería de imágenes", "✓", "✓", "✓", "✓"], ["Auditoría", "—", "—", "✓", "✓"], ["API / integraciones", "—", "—", "—", "✓"], ["Soporte", "Estándar", "Prioritario", "Prioritario", "Premium"], ["Onboarding", "Autogestionado", "Asistido", "Asistido", "Personalizado"]];
  readonly plans = signal<Plan[] | null>(null);
  readonly failed = signal(false);
  readonly money = new Intl.NumberFormat('es-CO', { style:'currency', currency:'COP', maximumFractionDigits:0 });
  constructor() {
    const service = inject(SubscriptionService);
    if (this.path === 'planes') service.listPlans().subscribe({
      next: plans => this.plans.set(plans), error: () => this.failed.set(true)
    });
  }
}
