// CATALOGO DE PRODUCTOS (se carga desde data/products.json)
let products = [];

function normalize(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

function cardTemplate(product) {
  let badge = '';
  if (product.isNew) {
    badge = '<span class="badge badge-new">Nuevo</span>';
  }

  const image = product.img || 'imgcat/placeholder.jpg';

  return `
    <article class="product-card">
      <div class="product-media">
        ${badge}
        <img class="product-img" src="${escapeHtml(image)}" alt="${escapeHtml(product.name)}" loading="lazy">
      </div>
      <div class="product-body">
        <span class="product-category">${escapeHtml(product.category)}</span>
        <h3 class="product-name">${escapeHtml(product.name)}</h3>
        <p class="product-note">${escapeHtml(product.note)}</p>
      </div>
    </article>
  `;
}

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

function switchTab(name) {
  tabs.forEach((tab) => {
    const selected = tab.dataset.tab === name;
    tab.classList.toggle('active', selected);
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });

  panels.forEach((panel) => {
    const selected = panel.id === `panel-${name}`;
    panel.hidden = !selected;
    panel.classList.toggle('active', selected);
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => switchTab(tab.dataset.tab));

  tab.addEventListener('keydown', (event) => {
    const moves = { ArrowRight: 1, ArrowLeft: -1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const nextIndex = (index + moves[event.key] + tabs.length) % tabs.length;
    tabs[nextIndex].focus();
    switchTab(tabs[nextIndex].dataset.tab);
  });
});

const catalogGrid = document.getElementById('catalogGrid');
const searchInput = document.getElementById('searchInput');
const categorySelect = document.getElementById('categorySelect');
const sortSelect = document.getElementById('sortSelect');
const resultsInfo = document.getElementById('resultsInfo');
const emptyState = document.getElementById('emptyState');
const catalogCount = document.getElementById('catalogCount');

function setupCatalogControls() {
  const categories = [...new Set(products.map((product) => product.category))].sort((a, b) =>
    a.localeCompare(b, 'es')
  );

  categorySelect.innerHTML = [
    '<option value="all">Todas las categorías</option>',
    ...categories.map((category) => `<option value="${category}">${category}</option>`),
  ].join('');

  catalogCount.textContent = `${products.length} productos`;
}

function renderCatalog() {
  const term = normalize(searchInput.value);
  const category = categorySelect.value;
  const sort = sortSelect.value;

  let visible = products.filter((product) => {
    const matchesCategory = category === 'all' || product.category === category;
    const haystack = normalize(`${product.name} ${product.category} ${product.note ?? ''}`);
    return matchesCategory && (!term || haystack.includes(term));
  });

  if (sort === 'price-asc') {
    visible = visible.slice().sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  } else if (sort === 'price-desc') {
    visible = visible.slice().sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
  } else if (sort === 'name') {
    visible = visible.slice().sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  catalogGrid.innerHTML = visible.map(cardTemplate).join('');
  emptyState.hidden = visible.length > 0;
  resultsInfo.textContent = `Mostrando ${visible.length} de ${products.length} productos`;
}

searchInput.addEventListener('input', renderCatalog);
categorySelect.addEventListener('change', renderCatalog);
sortSelect.addEventListener('change', renderCatalog);

document.getElementById('clearFilters').addEventListener('click', () => {
  searchInput.value = '';
  categorySelect.value = 'all';
  sortSelect.value = 'relevance';
  renderCatalog();
});

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function createCarousel({ root, track, dots, prev, next, items, label, slide, interval }) {
  let index = 0;
  let timer = null;
  let touchStartX = null;

  if (items.length === 0) {
    dots.innerHTML = '';
    track.innerHTML = '';
    return {
      items,
      get index() {
        return 0;
      },
    };
  }

  dots.innerHTML = items
    .map((item, position) => `<button class="carousel-dot" type="button" data-index="${position}" aria-label="Mostrar ${escapeHtml(label(item))}"></button>`)
    .join('');

  function render() {
    track.innerHTML = slide(items[index], index, items.length);
    dots.querySelectorAll('.carousel-dot').forEach((dot, position) => {
      if (position === index) {
        dot.setAttribute('aria-current', 'true');
      } else {
        dot.removeAttribute('aria-current');
      }
    });
  }

  function show(position) {
    index = (position + items.length) % items.length;
    render();
  }

  function stop() {
    if (timer === null) return;
    clearInterval(timer);
    timer = null;
  }

  function start() {
    if (timer !== null || reduceMotion.matches || document.hidden) return;
    timer = setInterval(() => show(index + 1), interval);
  }

  function restart() {
    stop();
    resume();
  }

  function resume() {
    if (!root.matches(':hover') && !root.contains(document.activeElement)) start();
  }

  prev.addEventListener('click', () => {
    show(index - 1);
    restart();
  });

  next.addEventListener('click', () => {
    show(index + 1);
    restart();
  });

  dots.addEventListener('click', (event) => {
    const dot = event.target.closest('.carousel-dot');
    if (!dot) return;
    show(Number(dot.dataset.index));
    restart();
  });

  root.addEventListener('keydown', (event) => {
    const moves = { ArrowRight: 1, ArrowLeft: -1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    show(index + moves[event.key]);
    restart();
  });

  root.addEventListener('mouseenter', stop);
  root.addEventListener('mouseleave', resume);
  root.addEventListener('focusin', stop);
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget)) setTimeout(resume, 0);
  });

  root.addEventListener('touchstart', (event) => {
    touchStartX = event.changedTouches[0].screenX;
  }, { passive: true });

  root.addEventListener('touchend', (event) => {
    if (touchStartX === null) return;
    const delta = event.changedTouches[0].screenX - touchStartX;
    if (Math.abs(delta) > 40) {
      show(index + (delta < 0 ? 1 : -1));
      restart();
    }
    touchStartX = null;
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else resume();
  });

  render();
  start();

  return {
    items,
    get index() {
      return index;
    },
  };
}

function setupProductCarousel() {
  const carouselProducts = [...new Map(products.map((product) => [product.category, product])).values()];
  const productCarousel = createCarousel({
    root: document.getElementById('carousel'),
    track: document.getElementById('carouselTrack'),
    dots: document.getElementById('carouselDots'),
    prev: document.getElementById('carouselPrev'),
    next: document.getElementById('carouselNext'),
    items: carouselProducts,
    label: (product) => product.name,
    interval: 5000,
    slide: (product, index, total) => `
      <article class="carousel-slide">
        <div class="carousel-media">
          <img src="${escapeHtml(product.img)}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async">
          <span class="carousel-counter">${index + 1} / ${total}</span>
        </div>
        <div class="carousel-info">
          <span class="product-category">${escapeHtml(product.category)}</span>
          <h3>${escapeHtml(product.name)}</h3>
          <p>${escapeHtml(product.note)}</p>
          <div class="carousel-foot">
            
            <button class="btn btn-primary" type="button" data-tab-go="catalogo">Ver en el catálogo</button>
          </div>
        </div>
      </article>
    `,
  });

  document.getElementById('carouselTrack').addEventListener('click', (event) => {
    const button = event.target.closest('[data-tab-go]');
    if (!button) return;
    const product = productCarousel.items[productCarousel.index];
    searchInput.value = product.name;
    categorySelect.value = 'all';
    sortSelect.value = 'relevance';
    renderCatalog();
    switchTab(button.dataset.tabGo);
  });
}

const branches = [
  {
    name: 'Matriz',
    address: 'Av. Mariscal Sucre y Carancqui, Local 1',
    address2: '0982441399',
    image: 'ImgSucursales/Magdalena.jpg',
    map: 'https://maps.app.goo.gl/hhgFxztEF9j22GHK7',
  },
  {
    name: 'La Bretaña',
    address: 'Av. Pedro Vicente y La Cocha',
    address2: '0960758920',
    image: 'ImgSucursales/Bretana.jpg',
    map: 'https://maps.app.goo.gl/L6wbarswuFd9Bnmw6',
  },
  {
    name: 'Guamani',
    address: 'Av. Pedro Vicente M. y S64 Patricio Romero',
    address2: '0960758964',
    image: 'ImgSucursales/Guamani.jpg',
    map: 'https://maps.app.goo.gl/sokw4p3P1anDVnAH8',
  },
  {
    name: 'La Floresta',
    address: 'N24b, Madrid E14-21 y Lugo',
    address2: '0959445170',
    image: 'ImgSucursales/Floresta.jpg',
    map: 'https://maps.app.goo.gl/BuFEehruW4F3MazTA',
  },
].map((branch) => ({
  image: 'imgcat/placeholder.jpg',
  phoneHref: `tel:+593${branch.address2.slice(1)}`,
  ...branch,
}));

createCarousel({
  root: document.getElementById('branchCarousel'),
  track: document.getElementById('branchTrack'),
  dots: document.getElementById('branchDots'),
  prev: document.getElementById('branchPrev'),
  next: document.getElementById('branchNext'),
  items: branches,
  label: (branch) => branch.name,
  interval: 6000,
  slide: (branch, index, total) => `
    <article class="carousel-slide branch-slide">
      <div class="branch-photo">
              <img src="${escapeHtml(branch.image)}" alt="Foto del establecimiento: ${escapeHtml(branch.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='imgcat/placeholder.jpg'">
        <span class="branch-photo-hint">Foto del establecimiento</span>
        <span class="carousel-counter">${index + 1} / ${total}</span>
      </div>
      <div class="carousel-info">
        <span class="product-category">Dirección</span>
        <h3>${escapeHtml(branch.name)}</h3>
        <p>${escapeHtml(branch.address)}</p>
        <p class="branch-phone"><a href="${escapeHtml(branch.phoneHref)}">${escapeHtml(branch.address2)}</a></p>
        <div class="carousel-foot">
          <a class="btn btn-primary" href="${escapeHtml(branch.map)}" target="_blank" rel="noopener noreferrer">Cómo llegar</a>
        </div>
      </div>
    </article>
  `,
});

const chatLauncher = document.getElementById('chatLauncher');
const chatPanel = document.getElementById('chatPanel');
const closeChatBtn = document.getElementById('closeChat');
const chatMessages = document.getElementById('chatMessages');
const chatQuick = document.getElementById('chatQuick');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');

const defaultSuggestions = ['Ver catálogo', 'Horario', 'Precios'];
let chatStarted = false;

//CHATBOT RULES

const chatRules = [
  {
    keywords: ['despensa', 'despensas'],
    reply:
      'Tenemos despensas de cierre lento, despensas abatibles y modelos de la Línea Premium en aluminio y vidrio. ¿Te interesa alguna en particular?',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['cesta', 'cestas', 'cesto', 'cestos'],
    reply:
      'Manejamos cestas extraíbles, giratorias, multiusos, portabotellas y cestas para clóset. Puedes verlas todas en la pestaña Catálogo.',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['basurero', 'basureros', 'basuero', 'basueros'],
    reply:
      'Tenemos basureros simples y dobles, incluyendo modelos premium y con tapa. Todos pensados para cocina.',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['esquinero', 'esquineros', 'magic', 'corner'],
    reply:
      'Contamos con esquineros Magic, Magic Corner y Super Magic Corner para aprovechar mejor el espacio de tu cocina.',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['riel', 'rieles', 'cajon', 'cajones', 'dream box', 'dreambox'],
    reply:
      'Tenemos rieles para cajón, riel sincronizada y el sistema Dream Box en versión S y L. Ideales para closets y muebles.',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['tiradera', 'tiraderas', 'manija', 'manijas', 'tirador', 'tiradores'],
    reply:
      'En tiraderas y manijas tienes modelos rectos, curvos, tipo concha, en aluminio y con diseño. También manijas para clóset.',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['colgador', 'colgadores', 'pantalon', 'pantalones', 'closet', 'closets', 'dormitorio'],
    reply:
      'Para dormitorio y clóset tenemos colgadores de pantalones, porta pantalones extraíble, cestas para clóset y joyero.',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['cocina', 'cocinas'],
    reply:
      'En accesorios de cocina encontrarás cestas, despensas, esquinero Magic, basureros, portaplatos, escurridores y más.',
    suggestions: ['Ver catálogo', 'Garantía', 'Sucursales'],
  },
  {
    keywords: ['bisagra', 'bisagras', 'cerradura', 'cerraduras', 'candado', 'candados', 'tornillo', 'tornillos', 'tornilleria', 'herradura', 'herraduras'],
    reply:
      'Nuestro catálogo está enfocado en accesorios para cocina, clósets, tiraderas y herrajes para muebles. Si buscas bisagras, cerraduras o tornillería, escríbenos y te confirmamos disponibilidad.',
    suggestions: ['Ver catálogo', 'Contacto', 'Sucursales'],
  },
  {
    keywords: ['precio', 'precios', 'cuanto cuesta', 'cuanto vale', 'costo', 'costos', 'valor'],
    reply:
      'Los precios los manejamos directamente en cada sucursal. Escríbenos o visítanos y con gusto te cotizamos el producto que necesites.',
    suggestions: ['Ver catálogo', 'Sucursales', 'Contacto'],
  },
  {
    keywords: ['horario', 'horarios', 'abierto', 'abren', 'cierran', 'atienden', 'atencion'],
    reply:
      'Atendemos de lunes a viernes de 8:00 a 17:30 y los sábados de 8:00 a 13:00. Los domingos permanecemos cerrados.',
    suggestions: ['Sucursales', 'Contacto', 'Ver catálogo'],
  },
  {
    keywords: ['ubicacion', 'direccion', 'donde estan', 'donde queda', 'local', 'sucursal', 'sucursales', 'como llego'],
    reply:
      'Tenemos 4 sucursales: Matriz (Av. Mariscal Sucre y Carancqui), La Bretaña, Guamani y La Floresta. En la sección Nosotros puedes ver la dirección y el mapa de cada una.',
    suggestions: ['Horario', 'Contacto', 'Ver catálogo'],
  },
  {
    keywords: ['pago', 'pagos', 'tarjeta', 'tarjetas', 'efectivo', 'transferencia', 'transferencias', 'paypal'],
    reply:
      'Aceptamos efectivo, tarjetas de débito y crédito, y transferencias bancarias. Para compras coordinamos el pago en la sucursal.',
    suggestions: ['Horario', 'Contacto', 'Ver catálogo'],
  },
  {
    keywords: ['garantia', 'garantias', 'devolucion', 'devoluciones', 'cambio', 'cambios'],
    reply:
      'Todos nuestros herrajes tienen 3 meses de garantía por defectos de fabricación. Si algo no funciona, acércate a la sucursal con tu comprobante y lo revisamos sin costo.',
    suggestions: ['Contacto', 'Horario', 'Ver catálogo'],
  },
  {
    keywords: ['catalogo', 'productos', 'que venden', 'que tienen', 'inventario', 'modelos'],
    reply:
      'En el catálogo encontrarás accesorios de cocina, basureros, accesorios de mueble alto, línea Premium, accesorios de dormitorio y tiraderas y manijas. Puedes filtrar por categoría y buscar por nombre.',
    suggestions: ['Precios', 'Horario', 'Garantía'],
    action: 'catalogo',
  },
  {
    keywords: ['asesor', 'asesora', 'humano', 'persona', 'whatsapp', 'telefono', 'contacto', 'llamar', 'correo'],
    reply:
      'Puedes llamarnos al +593 98 244 1399 o escribir a herrajes_rosita@hotmail.com. También puedes acercarte a cualquiera de nuestras 4 sucursales en horario de atención.',
    suggestions: ['Horario', 'Sucursales', 'Ver catálogo'],
  },
  {
    keywords: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'que tal', 'saludos', 'hey'],
    reply:
      '¡Hola! Soy Herra, tu asistente virtual de Herrajes Rosita. Puedo ayudarte con productos, horarios, sucursales y garantías. ¿Qué deseas saber?',
    suggestions: defaultSuggestions,
  },
  {
    keywords: ['gracias', 'muchas gracias', 'perfecto', 'excelente'],
    reply: '¡Con gusto! Si necesitas algo más, aquí estoy para ayudarte.',
    suggestions: defaultSuggestions,
  },
  {
    keywords: ['adios', 'chao', 'hasta luego', 'nos vemos', 'bye'],
    reply: '¡Hasta pronto! Gracias por visitar Herrajes Rosita. Que tengas un buen día.',
    suggestions: ['Ver catálogo', 'Horario'],
  },
];

function findReply(text) {
  const normalized = normalize(text);
  return chatRules.find((rule) => rule.keywords.some((keyword) => normalized.includes(keyword)));
}

function addMessage(text, sender) {
  const wrapper = document.createElement('div');
  wrapper.className = `msg msg-${sender}`;

  if (sender === 'bot') {
    const avatar = document.createElement('span');
    avatar.className = 'msg-avatar';
    avatar.textContent = 'H';
    avatar.setAttribute('aria-hidden', 'true');
    wrapper.appendChild(avatar);
  }

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.textContent = text;
  wrapper.appendChild(bubble);
  chatMessages.appendChild(wrapper);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTyping() {
  const typing = document.createElement('div');
  typing.className = 'msg msg-bot typing';
  typing.innerHTML =
    '<span class="msg-avatar" aria-hidden="true">H</span><div class="msg-bubble" aria-label="Herra está escribiendo"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>';
  chatMessages.appendChild(typing);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return typing;
}

function hideTyping(typing) {
  if (typing) typing.remove();
}

function setQuickReplies(suggestions) {
  chatQuick.innerHTML = '';
  suggestions.forEach((suggestion) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quick-btn';
    button.textContent = suggestion;
    button.addEventListener('click', () => sendChatMessage(suggestion));
    chatQuick.appendChild(button);
  });
}

let replyQueue = Promise.resolve();

function sendChatMessage(rawText) {
  const text = rawText.trim();
  if (!text) return;

  addMessage(text, 'user');
  chatInput.value = '';
  setQuickReplies([]);

  const typing = showTyping();
  const rule = findReply(text);

  replyQueue = replyQueue.then(
    () =>
      new Promise((resolve) => {
        setTimeout(() => {
          hideTyping(typing);
          const reply = rule
            ? rule.reply
            : 'No estoy seguro de haber entendido. Puedo ayudarte con horarios, productos, sucursales y garantías. También puedes pedir hablar con un asesor.';
          addMessage(reply, 'bot');
          setQuickReplies(rule && rule.suggestions ? rule.suggestions : defaultSuggestions);

          if (rule && rule.action === 'catalogo') {
            switchTab('catalogo');
          }
          resolve();
        }, 700);
      })
  );
}

function openChat() {
  chatPanel.classList.add('open');
  chatPanel.setAttribute('aria-hidden', 'false');
  chatLauncher.setAttribute('aria-expanded', 'true');

  if (!chatStarted) {
    chatStarted = true;
    addMessage(
      '¡Hola! Soy Herra, tu asistente virtual de Herrajes Rosita. Puedo ayudarte con productos, horarios, sucursales y garantías. ¿Qué necesitas?',
      'bot'
    );
    setQuickReplies(defaultSuggestions);
  }

  setTimeout(() => chatInput.focus(), 180);
}

function closeChat() {
  chatPanel.classList.remove('open');
  chatPanel.setAttribute('aria-hidden', 'true');
  chatLauncher.setAttribute('aria-expanded', 'false');
  chatLauncher.focus();
}

chatLauncher.addEventListener('click', () => {
  if (chatPanel.classList.contains('open')) {
    closeChat();
  } else {
    openChat();
  }
});

closeChatBtn.addEventListener('click', closeChat);

chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  sendChatMessage(chatInput.value);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && chatPanel.classList.contains('open')) {
    closeChat();
  }
});

document.getElementById('year').textContent = String(new Date().getFullYear());

const openBadge = document.getElementById('openBadge');
const openStatus = document.getElementById('openStatus');

function updateOpenBadge() {
  if (!openBadge || !openStatus) return;

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Guayaquil',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());

  const get = (type) => parts.find((part) => part.type === type)?.value;
  const day = get('weekday');
  const minutes = (Number(get('hour')) % 24) * 60 + Number(get('minute'));
  const isWeekday = !['Sat', 'Sun'].includes(day);
  const isSaturday = day === 'Sat';

  const open =
    (isWeekday && minutes >= 8 * 60 && minutes < 17 * 60 + 30) ||
    (isSaturday && minutes >= 8 * 60 && minutes < 13 * 60);

  openBadge.classList.toggle('closed', !open);

  if (open) {
    openStatus.textContent = `Abierto ahora · cierra ${isSaturday ? '13:00' : '17:30'}`;
  } else {
    openStatus.textContent = 'Cerrado ahora · consulta horarios';
  }
}

updateOpenBadge();
setInterval(updateOpenBadge, 60 * 1000);

async function loadProducts() {
  try {
    const response = await fetch('data/products.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error('Catálogo vacío');
    products = data;
  } catch (error) {
    console.error('No se pudo cargar data/products.json:', error);
    catalogCount.textContent = 'Catálogo no disponible';
    resultsInfo.textContent =
      'No se pudo cargar el catálogo. Abre el sitio desde un servidor web (por ejemplo el mismo del panel) e inténtalo de nuevo.';
    return;
  }

  setupCatalogControls();
  renderCatalog();
  setupProductCarousel();
}

loadProducts();
