// GreenWear UI kit — demo data. Precios en Soles (S/).
// Product images are royalty-free placeholders (Unsplash) — swap for real photos.
window.GW_DATA = {
  // --- Acceso / roles ---
  adminEmails: ['greenwear111@gmail.com', 'greenwear222@gmail.com', 'greenwear333@gmail.com'],
  adminPassword: 'aDmin123',
  instagram: 'https://www.instagram.com/greenwear0?igsh=Yng5cjA2YnN4dW9i',
  // Tipo de cambio USD -> PEN (planes en USD, cobro en Soles vía Yape)
  exchangeRate: 3.75,

  products: [
    { id: 'p1', name: 'Blusa Crop Top', price: 30, condition: 'Nueva con etiqueta',
      size: 'L', color: 'Mostaza', material: 'Tejido acanalado', category: 'Tops', seller: 'GreenWear Oficial',
      image: 'assets/prod-crop-top.jpg',
      desc: 'Estilo crop top con hombros descubiertos y fruncido ajustable en el centro. De horma pequeña, ideal para quienes usan talla S o M. Completamente nueva con etiqueta.' },
    { id: 'p2', name: 'Conjunto Negro (Top + Falda)', price: 20, condition: 'como nuevo',
      size: 'Estándar', color: 'Negro', material: 'Tela texturizada', category: 'Conjuntos', seller: 'GreenWear Oficial',
      image: 'assets/prod-conjunto-negro.png',
      desc: 'Incluye un top asimétrico de un solo hombro y una falda larga con fruncido central y abertura frontal. Tela texturizada color negro. Ideal para salidas nocturnas o eventos especiales. Diseño moderno, cómodo y elegante. Estado 10/10.' },
    { id: 'p3', name: 'Vestido Satinado Fucsia Tipo Corset', price: 29, condition: 'como nuevo',
      size: 'Estándar', color: 'Fucsia', material: 'Satén', category: 'Vestidos', seller: 'GreenWear Oficial',
      image: 'assets/prod-vestido-fucsia.png',
      desc: 'Vestido satinado brillante con amarre tipo corset en la espalda. Diseño ajustado con fruncidos que realzan la figura. Ideal para fiestas, cenas y eventos especiales. Elegante y glamuroso. Estado 10/10.' },
    { id: 'p4', name: 'Jean Clásico Azul', price: 20, condition: 'como nuevo',
      size: '28', color: 'Azul', material: 'Denim', category: 'Pantalones', seller: 'GreenWear Oficial',
      image: 'assets/prod-jean-azul.png',
      desc: 'Jean clásico de corte recto en tela denim resistente. Con bolsillos delanteros y traseros. Perfecto para combinar con cualquier outfit. Cómodo y versátil. Como nuevo, estado 10/10.' },
    { id: 'p5', name: 'Blusa Tipo Corset Roja con Mangas', price: 30, condition: 'Nueva con etiqueta',
      size: 'Estándar', color: 'Rojo', material: 'Cuero sintético y gasa', category: 'Tops', seller: 'GreenWear Oficial',
      image: 'assets/prod-corset-rojo.png',
      desc: 'Corset completamente ajustable por la espalda para adaptarse al cuerpo, con costuras visibles tipo boning y mangas largas de gasa transparente. Materiales: cuero sintético y gasa. Talla estándar (S o M). Ideal para fiestas, eventos, sesiones de fotos o salidas nocturnas. Completamente nueva.' },
  ],
  sizes: ['XS', 'S', 'M', 'L', 'XL', 'Estándar', '28', 'One size'],
  categories: ['Tops', 'Abrigos', 'Vestidos', 'Conjuntos', 'Accesorios', 'Pantalones', 'Calzado'],
  conditions: ['Nueva con etiqueta', 'Como nuevo', 'Buen estado', 'Usado'],

  // --- Planes Premium (precios en USD; se cobran en Soles vía Yape) ---
  premiumPlans: [
    { id: 'starter', tier: 'starter', name: 'GreenWear Starter', price: 2, icon: 'leaf', accent: 'green',
      tagline: 'Lo esencial para empezar a vender.',
      perks: ['Publica productos ilimitados', 'Acceso al formulario para vender'] },
    { id: 'plus', tier: 'plus', name: 'GreenWear Plus', price: 5, icon: 'spark', accent: 'gold', featured: true,
      tagline: 'Vende y disfruta todos los beneficios.',
      perks: ['Publica productos para vender', 'Envíos gratis con GreenRider', 'Eventos y sorteos exclusivos',
              'Descuentos en toda la plataforma', 'Insignia de miembro Plus y prioridad'] },
  ],

  // --- Impulsar productos (precios en USD; se cobran en Soles vía Yape) ---
  boostPlans: [
    { id: 'visibility', name: 'Visibility Boost', icon: 'rocket', accent: 'green', price: 1.00, duration: '7 días',
      tagline: 'Destaca tu prenda en los primeros resultados.',
      perks: ['Aparece primero en el catálogo', 'Mayor visibilidad para tu prenda', 'Más clics y más ventas', 'Duración: 7 días'] },
    { id: 'time', name: 'Time Boost', icon: 'clock', accent: 'gold', price: 0.50, duration: '30 días',
      tagline: 'Extiende la vigencia de tu publicación.',
      perks: ['Publicación activa por 30 días', 'Mantiene tu producto visible', 'Más tiempo para vender', 'Renovación automática opcional'] },
  ],

  // --- GreenRider (entregas ecológicas) — distritos de Lima con coordenadas ---
  riderLocations: [
    { name: 'Miraflores', lat: -12.121, lng: -77.030 },
    { name: 'San Isidro', lat: -12.097, lng: -77.036 },
    { name: 'Barranco', lat: -12.149, lng: -77.022 },
    { name: 'Santiago de Surco', lat: -12.135, lng: -76.992 },
    { name: 'San Borja', lat: -12.108, lng: -76.999 },
    { name: 'La Molina', lat: -12.079, lng: -76.944 },
    { name: 'Jesús María', lat: -12.073, lng: -77.049 },
    { name: 'Lince', lat: -12.087, lng: -77.036 },
    { name: 'Magdalena del Mar', lat: -12.092, lng: -77.072 },
    { name: 'Pueblo Libre', lat: -12.074, lng: -77.063 },
    { name: 'San Miguel', lat: -12.077, lng: -77.090 },
    { name: 'Cercado de Lima', lat: -12.046, lng: -77.043 },
    { name: 'Chorrillos', lat: -12.176, lng: -77.018 },
    { name: 'Callao', lat: -12.056, lng: -77.118 },
  ],
  riderPricing: { base: 4, perKm: 1.4, min: 4 },

  // --- Pago Yape (QR único para productos oficiales; QR aparte para planes) ---
  yape: { holder: 'GreenWear Moda Sostenible', phone: '987 654 321', alias: 'GreenWear',
    qrProductos: 'assets/yape-qr-productos.png', qrPlanes: 'assets/yape-qr-planes.png' },

  // Mensaje base WhatsApp comprador -> vendedor
  whatsappTpl: 'Hola, estoy interesado(a) en {items} que publicaste en GreenWear. ¿Sigue disponible?',

  testimonials: [
    { name: 'Sofía Mendoza', city: 'Miraflores', text: 'Increíble plataforma. Encontré prendas únicas y de calidad a precios justos. ¡Volveré a comprar!' },
    { name: 'Carlos Ruiz', city: 'San Borja', text: 'Me encanta poder vender mi ropa y darle una segunda vida. Muy fácil de usar y todo súper rápido.' },
    { name: 'Ana Torres', city: 'Barranco', text: 'La comunidad es genial y el servicio de entrega GreenRider llegó al día siguiente. Recomendadísimo.' },
    { name: 'Diego Ramírez', city: 'La Molina', text: 'Impulsé mi publicación con Visibility Boost y vendí mi casaca en menos de un día. Funciona de verdad.' },
    { name: 'Lucía Ramírez', city: 'San Isidro', text: 'Pagar con Yape fue instantáneo y el empaque llegó en una caja reciclada preciosa. Moda con propósito.' },
  ],

  // --- Panel de Ventas: solo datos reales generados por la plataforma (sin demo) ---
  salesSeed: [],
};
