const snapSections = [...document.querySelectorAll('.horizontal main > section')];
let lenis;
let wheelGestureActive = false;
let wheelGestureDirection = 0;
let wheelGestureTimer;
let snapInProgress = false;
let snapTargetIndex = 0;
let snapRequestId = 0;
const reducedMotionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const duracionTransicionSeccion = 1.6;

function easeOutSine(progress) {
  return Math.sin(progress * Math.PI / 2);
}

function nearestSnapSectionIndex() {
  const viewportCenter = lenis.scroll + window.innerWidth / 2;
  return snapSections.reduce((nearestIndex, section, index) => {
    const sectionCenter = section.offsetLeft + section.offsetWidth / 2;
    const nearestCenter = snapSections[nearestIndex].offsetLeft
      + snapSections[nearestIndex].offsetWidth / 2;
    return Math.abs(sectionCenter - viewportCenter) < Math.abs(nearestCenter - viewportCenter)
      ? index
      : nearestIndex;
  }, 0);
}

function avanzarASeccion(direction) {
  const currentIndex = snapInProgress ? snapTargetIndex : nearestSnapSectionIndex();
  const nextIndex = Math.max(0, Math.min(snapSections.length - 1, currentIndex + direction));
  snapTargetIndex = nextIndex;
  if (nextIndex === currentIndex) return;

  const requestId = ++snapRequestId;
  const reducedMotion = reducedMotionPreference.matches;
  snapInProgress = true;
  lenis.scrollTo(snapSections[nextIndex].offsetLeft, {
    duration: reducedMotion ? 0 : duracionTransicionSeccion,
    easing: easeOutSine,
    immediate: reducedMotion,
    lock: true,
    force: true,
    onComplete: () => {
      if (requestId === snapRequestId) snapInProgress = false;
    },
  });
}

function manejarScrollDeRueda(event) {
  if (event.ctrlKey ||
      (event.target instanceof Element &&
        event.target.closest('[data-lenis-prevent], [data-lenis-prevent-wheel]'))) {
    return;
  }

  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
    ? event.deltaX
    : event.deltaY;
  if (delta === 0) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  window.clearTimeout(wheelGestureTimer);
  const direction = Math.sign(delta);
  if (!wheelGestureActive || direction !== wheelGestureDirection) {
    wheelGestureActive = true;
    wheelGestureDirection = direction;
    avanzarASeccion(direction);
  }
  wheelGestureTimer = window.setTimeout(() => {
    wheelGestureActive = false;
    wheelGestureDirection = 0;
  }, 260);
}

window.addEventListener('wheel', manejarScrollDeRueda, { capture: true, passive: false });

function manejarNavegacionConFlechas(event) {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
  if (!direction) return;

  const target = event.target;
  if (target instanceof Element && target.closest(
    'input, textarea, select, button, [contenteditable="true"], [role="textbox"], '
      + '[role="combobox"], [data-lenis-prevent], [data-lenis-prevent-wheel], '
      + '[data-lenis-prevent-touch]',
  )) {
    return;
  }

  event.preventDefault();
  avanzarASeccion(direction);
}

document.addEventListener('keydown', manejarNavegacionConFlechas);

lenis = new Lenis({
  anchors: {
    duration: reducedMotionPreference.matches ? 0 : duracionTransicionSeccion,
    easing: easeOutSine,
    immediate: reducedMotionPreference.matches,
  },
  orientation: 'horizontal',
  gestureOrientation: 'both', // la rueda vertical mueve el scroll horizontal
});

const backgroundTrack = document.querySelector('.scroll-background');
const backgroundSources = [
  'recursos/jpgs/back-2.jpg',
  'recursos/jpgs/back-3.jpg',
];
let backgroundImages = [];

function actualizarFondo(scrollActual = lenis.scroll) {
  if (!backgroundTrack) return;

  backgroundTrack.style.transform = `translate3d(${-scrollActual}px, 0, 0)`;
}

function prepararFondo(scrollActual = lenis.scroll) {
  if (!backgroundTrack || backgroundImages.length === 0) return;

  backgroundTrack.replaceChildren();
  const anchoNecesario = document.documentElement.scrollWidth + window.innerWidth;
  let anchoCubierto = 0;
  let indice = 0;

  while (anchoCubierto < anchoNecesario) {
    const fondo = backgroundImages[indice % backgroundImages.length];
    const imagen = document.createElement('img');
    const ancho = (fondo.naturalWidth / fondo.naturalHeight) * window.innerHeight;

    imagen.src = fondo.src;
    imagen.alt = '';
    imagen.draggable = false;
    imagen.style.width = `${ancho}px`;
    backgroundTrack.append(imagen);

    anchoCubierto += ancho;
    indice += 1;
  }

  actualizarFondo(scrollActual);
}

if (backgroundTrack) {
  Promise.all(backgroundSources.map((src) => {
    const imagen = new Image();
    imagen.src = src;
    return imagen.decode().then(() => imagen);
  }))
    .then((imagenes) => {
      backgroundImages = imagenes;
      prepararFondo();
    })
    .catch((error) => {
      console.error('No se pudieron cargar las imágenes del fondo horizontal.', error);
    });
}

function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// --- ANIMACIÓN DEL LOGO CON SCROLL ---
const heroLogo = document.querySelector('.hero__logo');
const headerLogoAncla = document.querySelector('.site-header .logo');
const scrollHint = document.querySelector('.scroll-hint');
const heroCtaPlaceholder = document.querySelector('.hero__cta-placeholder');
const sectionProgress = document.querySelector('.section-progress');
const logoLight = 'recursos/svg/idd-logo-n.svg';
const logoDark = 'recursos/svg/idd-logo-b.svg';
const rootStyles = getComputedStyle(document.documentElement);
const heroInitialY = Number.parseFloat(
  rootStyles.getPropertyValue('--hero-initial-y'),
) / 100;
const heroYOffset = Number.parseFloat(
  rootStyles.getPropertyValue('--hero-y-offset'),
) * Number.parseFloat(rootStyles.fontSize);
let sectionElements = [];
let sectionCenters = [];
let sectionTextElements = [];
let sectionDots = [];
let sectionWalker;
let darkThemeStartIndex = -1;
let photoSectionIndex = -1;
let walkerStartPosition = 0;
let walkerTravelDistance = 0;
let walkerStopTimer;
let lastScrollPosition = lenis.scroll;
let scrollDirection = 1;
let isResizingViewport = false;
let ctaStartX = 0;
let ctaStartY = 0;
let ctaStartWidth = 0;
let ctaStartFontSize = 0;

function ajustarGaleriaZonaSegura(section) {
  const gallery = section.querySelector('.soil-design__gallery');
  const grid = gallery?.querySelector('.soil-design__gallery-grid');
  const viewer = gallery?.querySelector('.soil-design__gallery-viewer');
  const esMovil = window.matchMedia('(max-width: 40rem)').matches;

  if (!gallery?.open || !esMovil) {
    grid?.style.removeProperty('max-height');
    viewer?.style.removeProperty('height');
    return;
  }

  const espacioSeguro = window.innerHeight
    - Number.parseFloat(getComputedStyle(section).paddingBottom)
    - Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

  function limitarAltura(panel, propiedad) {
    if (!panel || panel.hidden) {
      panel?.style.removeProperty(propiedad);
      return;
    }

    panel.style.removeProperty(propiedad);
    const alturaDisponible = Math.max(0, espacioSeguro - panel.getBoundingClientRect().top);
    panel.style.setProperty(propiedad, `${alturaDisponible}px`);

    for (let ajuste = 0; ajuste < 8; ajuste += 1) {
      const desborde = panel.getBoundingClientRect().bottom - espacioSeguro;
      if (desborde <= 0) break;

      const alturaActual = Number.parseFloat(panel.style.getPropertyValue(propiedad));
      panel.style.setProperty(propiedad, `${Math.max(0, alturaActual - desborde)}px`);
    }
  }

  limitarAltura(grid, 'max-height');
  limitarAltura(viewer, 'height');
}

function actualizarZonasSegurasCaminante() {
  const ventanaBaja = window.matchMedia('(max-height: 45rem)').matches;
  document.querySelectorAll('.soil-design__layout').forEach((layout) => {
    const necesitaDesplazamiento = ventanaBaja && layout.scrollHeight > layout.clientHeight;
    layout.toggleAttribute('data-lenis-prevent-wheel', necesitaDesplazamiento);
    layout.toggleAttribute('data-lenis-prevent-touch', necesitaDesplazamiento);
  });
  document.querySelectorAll('.soil-design--gallery').forEach(ajustarGaleriaZonaSegura);
}

function alinearTitulosGaleriasMovil() {
  const root = document.documentElement;
  const soilTitle = document.querySelector('#el-suelo .soil-design__title');
  if (!soilTitle) return;

  root.classList.remove('mobile-soil-title-aligned');
  root.style.removeProperty('--mobile-soil-title-y');
  if (!window.matchMedia('(max-width: 40rem)').matches) return;

  root.style.setProperty('--mobile-soil-title-y', `${soilTitle.getBoundingClientRect().top}px`);
  root.classList.add('mobile-soil-title-aligned');
}

function actualizarCTADeDesplazamiento(scrollActual = lenis.scroll) {
  if (!scrollHint) return;

  const progreso = Math.min(Math.max(scrollActual / window.innerWidth, 0), 1);
  const rectHeader = document.querySelector('.site-header').getBoundingClientRect();
  const destinoX = window.innerWidth * (window.matchMedia('(max-width: 40rem)').matches ? .45 : .5);
  const destinoY = rectHeader.top + rectHeader.height / 2;
  const estabaCondensado = scrollHint.classList.contains('is-condensed');
  const estaCondensado = progreso >= .5;
  const opacidadHome = .4 * (1 - Math.min(progreso / .4, 1));
  const opacidadCompacta = .4 * Math.min(Math.max((progreso - .5) / .4, 0), 1);

  if (estaCondensado !== estabaCondensado) {
    scrollHint.style.left = `${estaCondensado ? destinoX : ctaStartX}px`;
    scrollHint.style.top = `${estaCondensado ? destinoY : ctaStartY}px`;
    if (estaCondensado) {
      scrollHint.style.removeProperty('width');
      scrollHint.style.removeProperty('font-size');
    } else {
      scrollHint.style.width = `${ctaStartWidth}px`;
      scrollHint.style.fontSize = `${ctaStartFontSize}px`;
    }
  }

  scrollHint.classList.toggle('is-hero', !estaCondensado);
  scrollHint.classList.toggle('is-condensed', estaCondensado);
  scrollHint.style.opacity = `${estaCondensado ? opacidadCompacta : opacidadHome}`;
}

function prepararCTADeDesplazamiento() {
  if (!scrollHint || !heroCtaPlaceholder) return;

  scrollHint.classList.remove('is-hero', 'is-condensed');
  const rectPlaceholder = heroCtaPlaceholder.getBoundingClientRect();
  ctaStartX = rectPlaceholder.left + rectPlaceholder.width / 2 + lenis.scroll;
  ctaStartY = rectPlaceholder.top + rectPlaceholder.height / 2;
  scrollHint.style.left = `${ctaStartX}px`;
  scrollHint.style.top = `${ctaStartY}px`;
  ctaStartWidth = rectPlaceholder.width;
  ctaStartFontSize = Number.parseFloat(getComputedStyle(heroCtaPlaceholder).fontSize);
  scrollHint.style.width = `${ctaStartWidth}px`;
  scrollHint.style.fontSize = `${ctaStartFontSize}px`;
  scrollHint.style.removeProperty('opacity');
  scrollHint.classList.add('is-hero', 'is-ready');
  actualizarCTADeDesplazamiento();
}

function actualizarLogo(scrollActual) {
  if (!heroLogo || !headerLogoAncla) return;

  const progreso = Math.min(Math.max(scrollActual / window.innerWidth, 0), 1);

  // Coordenadas iniciales según --hero-initial-y
  const inicioX = window.innerWidth * 0.5;
  const inicioY = window.innerHeight * heroInitialY - heroYOffset;

  // Coordenadas finales (centro del espacio .logo en el header)
  const rectDestino = headerLogoAncla.getBoundingClientRect();
  const finX = rectDestino.left + rectDestino.width / 2;
  const finY = rectDestino.top + rectDestino.height / 2;

  // Escala final calculada según el ancho del ancla en el header
  const escalaFinal = rectDestino.width / heroLogo.offsetWidth;
  const escalaActual = 1 - (1 - escalaFinal) * progreso;

  const posX = inicioX + (finX - inicioX) * progreso;
  const posY = inicioY + (finY - inicioY) * progreso;

  heroLogo.style.left = `${posX}px`;
  heroLogo.style.top = `${posY}px`;
  heroLogo.style.transform = `translate(-50%, -50%) scale(${escalaActual})`;
}

function prepararIndicadorSecciones() {
  if (!sectionProgress) return;

  sectionElements = [...document.querySelectorAll('.horizontal main > section')];
  sectionCenters = sectionElements.map((seccion) => (
    seccion.offsetLeft + seccion.offsetWidth / 2
  ));
  sectionTextElements = sectionElements.map((seccion) => [
    ...seccion.querySelectorAll(
      '.hero__copy, .texto-cuerpo > p, .section-heading, .section-intro-layout, .soil-design__layout',
    ),
  ]);
  darkThemeStartIndex = sectionElements.findIndex((seccion) => seccion.id === 'el-suelo');
  photoSectionIndex = sectionElements.findIndex((seccion) => seccion.id === 'participacion');
  sectionProgress.replaceChildren();
  const anchoPista = sectionProgress.clientWidth;
  const margenPunto = 8;
  walkerStartPosition = margenPunto;
  walkerTravelDistance = Math.max(anchoPista - margenPunto * 2, 0);

  if (sectionCenters.length > 1) {
    const linea = document.createElement('span');
    linea.className = 'section-progress__line';
    linea.style.left = `${walkerStartPosition}px`;
    linea.style.width = `${walkerTravelDistance}px`;
    sectionProgress.append(linea);
  }

  sectionDots = sectionCenters.map((_, indice) => {
    const seccion = sectionElements[indice];
    const etiqueta = seccion.dataset.progressLabel
      || seccion.getAttribute('aria-label')
      || seccion.querySelector('h1, h2')?.textContent.trim()
      || `Sección ${indice + 1}`;
    const punto = document.createElement('a');
    punto.className = 'section-progress__dot';
    punto.href = `#${seccion.id}`;
    punto.dataset.progressLabel = etiqueta;
    punto.setAttribute('aria-label', `Ir a ${etiqueta}`);
    const posicion = sectionCenters.length > 1
      ? walkerStartPosition + walkerTravelDistance * indice / (sectionCenters.length - 1)
      : anchoPista / 2;
    punto.style.left = `${posicion}px`;
    sectionProgress.append(punto);
    return punto;
  });

  sectionWalker = document.createElement('span');
  sectionWalker.className = 'section-progress__walker';
  sectionProgress.append(sectionWalker);
}

function actualizarIndicadorSecciones(scrollActual = lenis.scroll) {
  if (!sectionProgress || sectionCenters.length === 0) return;

  if (!isResizingViewport && scrollActual !== lastScrollPosition) {
    scrollDirection = scrollActual > lastScrollPosition ? 1 : -1;
  }
  lastScrollPosition = scrollActual;

  const centroViewport = scrollActual + window.innerWidth / 2;
  sectionTextElements.forEach((elementos, indice) => {
    const posicionRelativa = (centroViewport - sectionCenters[indice]) / window.innerWidth;
    const progreso = Math.max(0, Math.min(1, 1 - Math.abs(posicionRelativa)));
    const esTextoEntrante = posicionRelativa * scrollDirection < 0;
    const opacidad = esTextoEntrante
      ? 1 - Math.pow(1 - progreso, 3)
      : Math.pow(progreso, 4);
    elementos.forEach((elemento) => {
      elemento.style.opacity = opacidad;
    });
  });
  const distanciaTotal = sectionCenters[sectionCenters.length - 1] - sectionCenters[0];
  const progreso = distanciaTotal > 0
    ? Math.min(Math.max(scrollActual / distanciaTotal, 0), 1)
    : 0;
  sectionWalker.style.left = `${walkerStartPosition + walkerTravelDistance * progreso}px`;
  sectionWalker.classList.toggle('is-reversed', scrollDirection < 0);
  let indiceActual = 0;

  for (let indice = 1; indice < sectionCenters.length; indice += 1) {
    if (Math.abs(sectionCenters[indice] - centroViewport) <
        Math.abs(sectionCenters[indiceActual] - centroViewport)) {
      indiceActual = indice;
    }
  }

  const isDarkSection = darkThemeStartIndex >= 0
    && indiceActual >= darkThemeStartIndex
    && indiceActual !== photoSectionIndex;
  document.body.classList.toggle('is-dark-section', isDarkSection);
  const logoSrc = isDarkSection ? logoDark : logoLight;
  if (heroLogo && heroLogo.getAttribute('src') !== logoSrc) {
    heroLogo.setAttribute('src', logoSrc);
  }

  sectionDots.forEach((punto, indice) => {
    const esActual = indice === indiceActual;
    punto.classList.toggle('is-current', esActual);
    if (esActual) {
      punto.setAttribute('aria-current', 'location');
    } else {
      punto.removeAttribute('aria-current');
    }
  });
}

function animarCaminanteDuranteScroll() {
  if (!sectionProgress) return;

  sectionProgress.classList.add('is-scrolling');
  window.clearTimeout(walkerStopTimer);
  walkerStopTimer = window.setTimeout(() => {
    sectionProgress.classList.remove('is-scrolling');
  }, 180);
}

function configurarGaleriaSeccion(section) {
  const gallery = section.querySelector('.soil-design__gallery');
  const summary = gallery?.querySelector('summary');
  const grid = gallery?.querySelector('.soil-design__gallery-grid');
  const viewer = gallery?.querySelector('.soil-design__gallery-viewer');
  const viewerImage = viewer?.querySelector('.soil-design__gallery-viewer-image');
  const viewerCaption = viewer?.querySelector('.soil-design__gallery-viewer-caption');
  const backButton = viewer?.querySelector('.soil-design__gallery-back');
  if (!gallery || !summary || !grid || !viewer || !viewerImage || !viewerCaption || !backButton) return;

  let selectedGalleryButton = null;
  let closeTimer;
  let openFrame;

  function resetTransition() {
    grid.classList.remove('is-fading');
    grid.querySelector('.is-selected')?.classList.remove('is-selected');
    grid.inert = false;
    viewer.classList.remove('is-expanding');
    viewerImage.style.removeProperty('--gallery-image-start-transform');
  }

  function finishClose() {
    window.clearTimeout(closeTimer);
    if (!gallery.classList.contains('is-closing')) return;

    gallery.open = false;
    gallery.classList.remove('is-closing');
    grid.hidden = false;
    viewer.hidden = true;
    viewer.classList.remove('is-gallery-closing');
    viewer.style.removeProperty('opacity');
    resetTransition();
    selectedGalleryButton = null;
    actualizarZonasSegurasCaminante();
  }

  function openGallery() {
    if (gallery.open) return;

    window.clearTimeout(closeTimer);
    gallery.classList.remove('is-closing');
    gallery.open = true;
    grid.hidden = false;
    viewer.hidden = true;
    viewer.classList.remove('is-gallery-closing');
    viewer.style.removeProperty('opacity');
    resetTransition();
    window.cancelAnimationFrame(openFrame);
    openFrame = window.requestAnimationFrame(() => {
      if (gallery.open) {
        section.classList.add('is-gallery-open');
        actualizarZonasSegurasCaminante();
      }
    });
  }

  function closeGallery() {
    if (!gallery.open || gallery.classList.contains('is-closing')) return;

    window.cancelAnimationFrame(openFrame);
    const isViewerVisible = !viewer.hidden;
    grid.hidden = isViewerVisible;
    if (isViewerVisible) {
      viewer.classList.add('is-gallery-closing');
      viewer.style.opacity = '1';
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (gallery.classList.contains('is-closing')) viewer.style.opacity = '0';
        });
      });
    } else {
      viewer.hidden = true;
    }
    if (!isViewerVisible) grid.hidden = false;
    resetTransition();
    gallery.classList.add('is-closing');
    section.classList.remove('is-gallery-open');

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishClose();
      return;
    }

    closeTimer = window.setTimeout(finishClose, 700);
  }

  summary.addEventListener('click', (event) => {
    event.preventDefault();
    if (gallery.classList.contains('is-closing')) return;
    if (gallery.open) {
      closeGallery();
    } else {
      openGallery();
    }
  });

  grid.addEventListener('transitionend', (event) => {
    if (event.target === grid &&
        event.propertyName === 'opacity' &&
        gallery.classList.contains('is-closing')) {
      finishClose();
    }
  });

  viewer.addEventListener('transitionend', (event) => {
    if (event.target === viewer &&
        event.propertyName === 'opacity' &&
        gallery.classList.contains('is-closing')) {
      finishClose();
    }
  });

  viewerImage.addEventListener('animationend', (event) => {
    if (event.animationName !== 'fungal-gallery-image-grow' || viewer.hidden) return;

    grid.hidden = true;
    resetTransition();
  });

  grid.addEventListener('click', (event) => {
    if (!(event.target instanceof Element) || grid.classList.contains('is-fading')) return;

    const clickedControl = event.target.closest(
      'button.soil-design__gallery-item, button.soil-design__gallery-caption',
    );
    if (!(clickedControl instanceof HTMLButtonElement)) return;

    const figure = clickedControl.closest('figure');
    const button = figure?.querySelector('button.soil-design__gallery-item');
    const image = button?.querySelector('img');
    const caption = figure?.querySelector('.soil-design__gallery-caption');
    if (!image || !figure || !caption) {
      throw new Error('No se encontró la imagen o descripción de la foto seleccionada.');
    }

    const sourceRect = image.getBoundingClientRect();
    selectedGalleryButton = button;
    viewerImage.src = image.currentSrc || image.src;
    viewerImage.alt = image.alt;
    viewerCaption.textContent = [
      caption.textContent.trim(),
      caption.dataset.info?.trim(),
    ].filter(Boolean).join(' · ');
    const shouldAnimate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    grid.inert = true;
    viewer.hidden = false;
    ajustarGaleriaZonaSegura(section);
    if (shouldAnimate) {
      const targetRect = viewerImage.getBoundingClientRect();
      const startTransform = `translate(${sourceRect.left - targetRect.left}px, ${sourceRect.top - targetRect.top}px) scale(${sourceRect.width / targetRect.width}, ${sourceRect.height / targetRect.height})`;
      viewerImage.style.setProperty('--gallery-image-start-transform', startTransform);
      figure.classList.add('is-selected');
      grid.classList.add('is-fading');
      viewer.classList.add('is-expanding');
    } else {
      grid.hidden = true;
    }
    backButton.focus({ preventScroll: true });
  });

  backButton.addEventListener('click', () => {
    viewer.hidden = true;
    resetTransition();
    grid.hidden = false;
    ajustarGaleriaZonaSegura(section);
    selectedGalleryButton?.focus({ preventScroll: true });
  });
}

function configurarDirectorioColectivos() {
  const filtro = document.querySelector('#directory-state-filter');
  const tbody = document.querySelector('#collective-directory tbody');
  const mensajeVacio = document.querySelector('#directory-empty');
  if (!filtro || !tbody || !mensajeVacio) {
    throw new Error('No se pudo inicializar el directorio de colectivos.');
  }

  const filas = [...tbody.querySelectorAll('tr[data-state]')];
  filas.sort((filaA, filaB) => {
    const comparacionEstado = filaA.dataset.state.localeCompare(
      filaB.dataset.state,
      'es-MX',
      { sensitivity: 'base' },
    );
    if (comparacionEstado !== 0) return comparacionEstado;

    return filaA.cells[1].textContent.trim().localeCompare(
      filaB.cells[1].textContent.trim(),
      'es-MX',
      { sensitivity: 'base' },
    );
  });
  filas.forEach((fila) => tbody.append(fila));
  filas.forEach((fila) => {
    [...fila.cells[2].childNodes].forEach((nodo) => {
      if (nodo.nodeType !== Node.TEXT_NODE) return;

      const texto = nodo.textContent.trim();
      if (!texto) return;

      const correo = texto.includes('@')
        ? texto.replace(/\s+/g, '').replace(/[.,;:!?]+$/, '')
        : '';
      const digitos = texto.replace(/\D/g, '');
      const esCorreo = /^[^\s@]+@[^\s@]+$/.test(correo);
      const esTelefono = digitos.length >= 7 && /^[\d\s()+.-]+$/.test(texto);
      if (!esCorreo && !esTelefono) return;

      const enlace = document.createElement('a');
      enlace.textContent = texto;
      enlace.href = esCorreo ? `mailto:${correo}` : `tel:${texto.replace(/[^\d+]/g, '')}`;
      nodo.replaceWith(enlace);
    });
  });

  function filtrarFilas() {
    const estadoSeleccionado = filtro.value;
    let filasVisibles = 0;
    filas.forEach((fila) => {
      const esVisible = !estadoSeleccionado || fila.dataset.state === estadoSeleccionado;
      fila.hidden = !esVisible;
      if (esVisible) filasVisibles += 1;
    });

    const directorioVacio = filas.length === 0;
    mensajeVacio.hidden = !directorioVacio && filasVisibles > 0;
    mensajeVacio.textContent = directorioVacio
      ? 'Los\u00a0registros se\u00a0agregarán cuando compartas la\u00a0hoja de\u00a0cálculo.'
      : `No\u00a0hay colectivos registrados para\u00a0${estadoSeleccionado}.`;
  }

  filtro.addEventListener('change', filtrarFilas);
  filtrarFilas();
}

configurarDirectorioColectivos();
document.querySelectorAll('.soil-design--gallery').forEach(configurarGaleriaSeccion);

prepararIndicadorSecciones();
actualizarIndicadorSecciones(0);

lenis.on('scroll', ({ scroll }) => {
  actualizarLogo(scroll);
  actualizarCTADeDesplazamiento(scroll);
  actualizarFondo(scroll);
  actualizarIndicadorSecciones(scroll);
  if (!isResizingViewport) animarCaminanteDuranteScroll();
});

window.addEventListener('resize', () => {
  const directionBeforeResize = scrollDirection;
  isResizingViewport = true;
  window.clearTimeout(walkerStopTimer);
  sectionProgress?.classList.remove('is-scrolling');

  const distanciaAnterior = sectionCenters.length > 1
    ? sectionCenters[sectionCenters.length - 1] - sectionCenters[0]
    : 0;
  const progresoAnterior = distanciaAnterior > 0
    ? Math.min(Math.max(lenis.scroll / distanciaAnterior, 0), 1)
    : 0;

  lenis.resize();
  prepararCTADeDesplazamiento();
  alinearTitulosGaleriasMovil();
  prepararIndicadorSecciones();
  const distanciaNueva = sectionCenters.length > 1
    ? sectionCenters[sectionCenters.length - 1] - sectionCenters[0]
    : 0;
  const scrollNuevo = distanciaNueva * progresoAnterior;

  lenis.scrollTo(scrollNuevo, { immediate: true, force: true });
  scrollDirection = directionBeforeResize;
  lastScrollPosition = scrollNuevo;
  actualizarLogo(scrollNuevo);
  actualizarCTADeDesplazamiento(scrollNuevo);
  prepararFondo(scrollNuevo);
  actualizarIndicadorSecciones(scrollNuevo);
  actualizarZonasSegurasCaminante();
  isResizingViewport = false;
});
window.addEventListener('load', () => {
  actualizarLogo(lenis.scroll);
  prepararCTADeDesplazamiento();
  actualizarZonasSegurasCaminante();
  alinearTitulosGaleriasMovil();
});
actualizarZonasSegurasCaminante();
actualizarLogo(0);
alinearTitulosGaleriasMovil();
prepararCTADeDesplazamiento();
