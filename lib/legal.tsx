import type { ReactNode } from "react";

/**
 * Textos legales aprobados. Se conservan palabra por palabra: cualquier cambio
 * necesita la aprobación de BryanF Design.
 */
export interface LegalDoc {
  path: string;
  title: string;
  metaTitle: string;
  description: string;
  lead: ReactNode;
  sections: { title: string; body: ReactNode }[];
}

export const PRIVACIDAD: LegalDoc = {
  path: "/privacidad",
  title: "Aviso de Privacidad",
  metaTitle: "Aviso de Privacidad – BryanF Design",
  description: "Aviso de privacidad y protección de datos de BryanF Design.",
  lead: (
    <>
      En <strong>BryanF Design</strong> nos tomamos muy en serio la seguridad y privacidad de tus datos. Este Aviso de Privacidad explica cómo recopilamos, utilizamos y protegemos la información personal de nuestros clientes y usuarios que interactúan con nuestros servicios de <strong>desarrollo web, creación de plataformas digitales y sistemas online</strong>.
    </>
  ),
  sections: [
    {
      title: "1. Información que Recolectamos",
      body: (
        <>
          <p>Para brindarte el mejor servicio en el diseño y desarrollo de tu proyecto digital, recolectamos los siguientes datos personales y de negocio:</p>
          <ul>
          <li>Nombre completo o razón social.</li>
          <li>Correo electrónico y número de teléfono (WhatsApp).</li>
          <li>Información general de tu empresa o proyecto.</li>
          <li>Datos de facturación, procesados indirectamente a través de pasarelas seguras (Stripe, Mercado Pago).</li>
          </ul>
        </>
      ),
    },
    {
      title: "2. Uso de la Información",
      body: (
        <>
          <p>Tus datos son utilizados exclusivamente para: proporcionarte cotizaciones personalizadas de software a medida, mantener comunicación sobre los avances de tu página web, automatización de procesos digitales, notificaciones sobre servicios SaaS y soporte técnico.</p>
        </>
      ),
    },
    {
      title: "3. Protección de Datos y Terceros",
      body: (
        <>
          <p>No vendemos, alquilamos ni compartimos tus datos con terceros no autorizados. Sin embargo, utilizamos proveedores externos certificados y seguros como <strong>Stripe</strong> y <strong>Mercado Pago</strong> estrictamente para el procesamiento de transacciones financieras.</p>
        </>
      ),
    },
    {
      title: "4. Uso de Cookies",
      body: (
        <>
          <p>Nuestra plataforma digital utiliza cookies esenciales para analizar el tráfico del sitio, recordar las preferencias de los usuarios (como el idioma o cotizaciones en curso) y ofrecer una experiencia de usuario (UX) impecable.</p>
        </>
      ),
    },
    {
      title: "5. Contacto sobre Privacidad",
      body: (
        <>
          <p>Si deseas rectificar, cancelar u oponerte al uso de tus datos (Derechos ARCO), por favor escríbenos directamente a: <a href="mailto:bryanf@bryanfdesign.com">bryanf@bryanfdesign.com</a>.</p>
        </>
      ),
    },
  ],
};

export const TERMINOS: LegalDoc = {
  path: "/terminos",
  title: "Términos y Condiciones",
  metaTitle: "Términos y Condiciones – BryanF Design",
  description: "Términos y condiciones de uso y contrataciones de BryanF Design.",
  lead: (
    <>
      Bienvenido a <strong>BryanF Design</strong>. Al contratar nuestros servicios, soluciones SaaS o cualquier proyecto de desarrollo de software, aceptas los siguientes términos de servicio.
    </>
  ),
  sections: [
    {
      title: "1. Descripción de Servicios",
      body: (
        <>
          <p>Ofrecemos soluciones tecnológicas premium que abarcan el <strong>desarrollo de páginas web, diseño UX/UI, programación de plataformas digitales, sistemas online, software a medida y automatizaciones</strong> para empresas.</p>
        </>
      ),
    },
    {
      title: "2. Pagos y Transacciones Securizadas",
      body: (
        <>
          <p>Todos los pagos se procesan de forma cifrada mediante pasarelas internacionales de alta seguridad, específicamente <strong>Stripe</strong> y <strong>Mercado Pago</strong>. Nosotros no almacenamos información directa de tarjetas bancarias. Al adquirir nuestros servicios, estás sujeto adicionalmente a los términos de uso de dichas plataformas financieras.</p>
        </>
      ),
    },
    {
      title: "3. Política de Reembolsos y Devoluciones",
      body: (
        <>
          <p>Debido a la naturaleza de los bienes digitales y del trabajo manual involucrado en el diseño y desarrollo de software, <strong>no existen reembolsos una vez iniciado el proyecto</strong> o una vez entregada formalmente la infraestructura digital (hospedaje, dominios o código fuente).</p>
        </>
      ),
    },
    {
      title: "4. Responsabilidades del Cliente",
      body: (
        <>
          <p>Para asegurar tiempos óptimos de desarrollo y automatización de procesos, el cliente se compromete a entregar los materiales informativos (logotipos, copys, inventario) en el tiempo estipulado. Los retrasos imputables al cliente extenderán las fechas de entrega final del sistema web.</p>
        </>
      ),
    },
    {
      title: "5. Limitación de Responsabilidad",
      body: (
        <>
          <p>BryanF Design garantiza la optimización estructural y entrega del ecosistema digital, pero no nos hacemos responsables por fallas críticas provocadas por modificaciones de terceros al código fuente, caídas de servidores ajenos o mal manejo del panel de administración por parte del cliente una vez capacitado.</p>
        </>
      ),
    },
  ],
};
