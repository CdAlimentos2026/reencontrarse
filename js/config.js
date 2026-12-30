/* =====================================================================
   CONFIGURACIÓN: todo lo que falta completar está acá.
   Lo que quede vacío se ve en la página como un marcador [ASÍ].
   ===================================================================== */
const ENDPOINT_PARTNERS   = "";   // URL del Apps Script (termina en /exec)
const ENDPOINT_PARTICIPAR = "";   // puede ser la misma URL
const GA4_ID        = "";         // ej. G-XXXXXXXXXX
const META_PIXEL_ID = "";         // ej. 1234567890
const DOMINIO       = "https://reencontrarsepodcast.com.ar";         // ej. https://reencontrarse.com
const LINKS = {
  youtube:     "https://www.youtube.com/@PabloMartinChef",                                          // canal o playlist del podcast
  spotify:     "https://open.spotify.com/show/5IHUWadyj2WEvNmuFeKRlf",                                          // show en Spotify
  igPodcast:   "https://www.instagram.com/reencontrarsepodcast/",
  comunidad:   "https://whatsapp.com/channel/0029Vb6taNj7tkj2rBu7kK1s",   // canal de WhatsApp de Pablo
  igPablo:     "https://www.instagram.com/pablomartinchef/",
  tienda:      "https://tiendapablomartin.com",
  webPablo:    "https://pablomartinchef.com.ar",
  tiktokPablo:   "https://www.tiktok.com/@pablomartinchef",
  linkedinPablo: "https://www.linkedin.com/in/pablomartinchef",
  facebookPablo: "https://www.facebook.com/pablomartinchef",
  xPablo:        "https://x.com/Pablomartinchef",
  whatsappPablo: "https://whatsapp.com/channel/0029Vb6taNj7tkj2rBu7kK1s",
  lawen:       "https://www.lawenlabs.com.ar",
  igCreadores: "https://www.instagram.com/creadoresdealimentos/",
  contacto:    "mailto:reencontrarsepodcast@gmail.com"                                           // mailto:... o link de WhatsApp
};
/* Pestañas ocultas: solo se abren con tudominio.com/clave (o tudominio.com/#clave).
   Si cambiás una clave, renombrá también la carpeta que lleva ese nombre.
   Para cortar un link ya compartido, cambiá la clave. Para que la pestaña sea pública, dejala vacía "".
   Ojo: oculta, no protegida. El contenido igual está en el código de la página. */
const CLAVES = {
  partners:   "auspicios",
  participar: "invitados-r4w5pyn4"   // incluye Episodios e Invitados
};
const QR_COMUNIDAD = "";          // imagen del QR, ej. assets/qr-comunidad.webp
