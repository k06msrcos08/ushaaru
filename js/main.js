// USHAARU — script común de todas las páginas
document.documentElement.classList.add('js');

const TELEFONO = '529516564352';
const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* =========================================================
   MENÚ HAMBURGUESA
   ========================================================= */
const menuBtn = document.getElementById('menu-btn');
const nav = document.getElementById('nav');

if (menuBtn && nav) {
  const cerrarMenu = () => {
    nav.classList.remove('open');
    menuBtn.classList.remove('active');
    menuBtn.setAttribute('aria-expanded', 'false');
  };

  menuBtn.addEventListener('click', () => {
    const abierto = nav.classList.toggle('open');
    menuBtn.classList.toggle('active', abierto);
    menuBtn.setAttribute('aria-expanded', abierto);
  });

  nav.querySelectorAll('a').forEach((enlace) => enlace.addEventListener('click', cerrarMenu));
}

/* =========================================================
   CARRUSEL DE TOURS (con avance automático)
   ========================================================= */
const slider = document.querySelector('.slider');
const prev = document.querySelector('.prev');
const next = document.querySelector('.next');

if (slider) {
  const paso = () => {
    const tarjeta = slider.querySelector('.card');
    return tarjeta ? tarjeta.offsetWidth + 20 : 300;
  };

  const avanzar = () => {
    const alFinal = slider.scrollLeft + slider.clientWidth >= slider.scrollWidth - 5;
    if (alFinal) {
      slider.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      slider.scrollBy({ left: paso(), behavior: 'smooth' });
    }
  };

  if (prev) prev.addEventListener('click', () => slider.scrollBy({ left: -paso(), behavior: 'smooth' }));

  // Puntos indicadores (muy útiles en celular)
  const tarjetas = [...slider.querySelectorAll('.card')];
  const puntos = document.createElement('div');
  puntos.className = 'slider-puntos';
  tarjetas.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Ir al tour ${i + 1}`);
    b.addEventListener('click', () => slider.scrollTo({ left: t.offsetLeft - slider.offsetLeft - 4, behavior: 'smooth' }));
    puntos.appendChild(b);
  });
  slider.parentElement.after(puntos);
  const marcarPunto = () => {
    const centro = slider.scrollLeft + slider.clientWidth / 2;
    let cercano = 0;
    tarjetas.forEach((t, i) => {
      const c = t.offsetLeft - slider.offsetLeft + t.offsetWidth / 2;
      const cc = tarjetas[cercano].offsetLeft - slider.offsetLeft + tarjetas[cercano].offsetWidth / 2;
      if (Math.abs(c - centro) < Math.abs(cc - centro)) cercano = i;
    });
    [...puntos.children].forEach((b, i) => b.classList.toggle('activo', i === cercano));
  };
  slider.addEventListener('scroll', () => requestAnimationFrame(marcarPunto), { passive: true });
  marcarPunto();
  if (next) next.addEventListener('click', avanzar);

  // Avanza solo cada 4.5 s; se pausa cuando el usuario lo toca o pasa el mouse
  if (!reducirMovimiento) {
    let pausado = false;
    const contenedor = slider.closest('.slider-container') || slider;
    contenedor.addEventListener('mouseenter', () => { pausado = true; });
    contenedor.addEventListener('mouseleave', () => { pausado = false; });
    contenedor.addEventListener('touchstart', () => { pausado = true; }, { passive: true });
    contenedor.addEventListener('focusin', () => { pausado = true; });
    contenedor.addEventListener('focusout', () => { pausado = false; });

    setInterval(() => {
      if (!pausado && !document.hidden) avanzar();
    }, 4500);
  }
}

/* =========================================================
   ANIMACIONES AL HACER SCROLL
   ========================================================= */
const animables = document.querySelectorAll(
  '.titulo-seccion, .card, .traslados, .eventos-contenido, .cotizar-form, .cotizar-info, ' +
  '.card-servicio, .bloque, .tour-info > img, .tour-columnas > div, .footer-container > div'
);

if ('IntersectionObserver' in window && animables.length) {
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (entrada.isIntersecting) {
        entrada.target.classList.add('visible');
        observador.unobserve(entrada.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  animables.forEach((el) => {
    el.classList.add('animar');
    // Efecto escalonado para elementos hermanos (tarjetas, columnas…)
    const hermanos = [...el.parentElement.children].filter((h) => h.matches(el.tagName));
    const indice = hermanos.indexOf(el);
    if (indice > 0 && hermanos.length > 1) {
      el.style.animationDelay = `${Math.min(indice, 5) * 0.1}s`;
    }
    observador.observe(el);
  });
}

/* =========================================================
   GALERÍA: abrir fotos en grande
   ========================================================= */
const fotos = [...document.querySelectorAll('.card-servicio .foto img, .tour-info > img')];

if (fotos.length) {
  const galeria = document.createElement('div');
  galeria.className = 'galeria';
  galeria.setAttribute('role', 'dialog');
  galeria.setAttribute('aria-modal', 'true');
  galeria.setAttribute('aria-label', 'Foto ampliada');
  galeria.innerHTML = `
    <button class="cerrar" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>
    <button class="anterior" aria-label="Foto anterior"><i class="fa-solid fa-chevron-left"></i></button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="siguiente" aria-label="Foto siguiente"><i class="fa-solid fa-chevron-right"></i></button>`;
  document.body.appendChild(galeria);

  const imgGrande = galeria.querySelector('img');
  const pie = galeria.querySelector('figcaption');
  const btnAnt = galeria.querySelector('.anterior');
  const btnSig = galeria.querySelector('.siguiente');
  let actual = 0;
  let ultimoFoco = null;

  if (fotos.length < 2) {
    btnAnt.hidden = true;
    btnSig.hidden = true;
  }

  const mostrar = (i) => {
    actual = (i + fotos.length) % fotos.length;
    imgGrande.src = fotos[actual].currentSrc || fotos[actual].src;
    imgGrande.alt = fotos[actual].alt;
    pie.textContent = fotos[actual].alt;
  };

  const abrir = (i) => {
    ultimoFoco = document.activeElement;
    mostrar(i);
    galeria.classList.add('abierta');
    document.body.style.overflow = 'hidden';
    galeria.querySelector('.cerrar').focus();
  };

  const cerrar = () => {
    galeria.classList.remove('abierta');
    document.body.style.overflow = '';
    if (ultimoFoco) ultimoFoco.focus();
  };

  fotos.forEach((foto, i) => {
    foto.classList.add('zoomable');
    foto.tabIndex = 0;
    foto.setAttribute('role', 'button');
    foto.setAttribute('aria-label', `Ver foto en grande: ${foto.alt}`);
    foto.addEventListener('click', () => abrir(i));
    foto.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrir(i);
      }
    });
  });

  galeria.querySelector('.cerrar').addEventListener('click', cerrar);
  btnAnt.addEventListener('click', () => mostrar(actual - 1));
  btnSig.addEventListener('click', () => mostrar(actual + 1));
  galeria.addEventListener('click', (e) => {
    if (e.target === galeria) cerrar();
  });

  document.addEventListener('keydown', (e) => {
    if (!galeria.classList.contains('abierta')) return;
    if (e.key === 'Escape') cerrar();
    if (e.key === 'ArrowLeft') mostrar(actual - 1);
    if (e.key === 'ArrowRight') mostrar(actual + 1);
  });

  // Deslizar con el dedo en celular
  let inicioX = null;
  galeria.addEventListener('touchstart', (e) => { inicioX = e.touches[0].clientX; }, { passive: true });
  galeria.addEventListener('touchend', (e) => {
    if (inicioX === null) return;
    const dx = e.changedTouches[0].clientX - inicioX;
    if (Math.abs(dx) > 50) mostrar(actual + (dx < 0 ? 1 : -1));
    inicioX = null;
  });
}

/* =========================================================
   COTIZADOR POR WHATSAPP
   ========================================================= */
const form = document.getElementById('form-cotizar');

if (form) {
  const selServicio = document.getElementById('c-servicio');
  const inFecha = document.getElementById('c-fecha');
  const inHora = document.getElementById('c-hora');
  const inPersonas = document.getElementById('c-personas');
  const chkGuia = document.getElementById('c-guia');
  const campoGuia = document.getElementById('campo-guia');
  const inLugar = document.getElementById('c-lugar');
  const inNombre = document.getElementById('c-nombre');
  const inComentarios = document.getElementById('c-comentarios');
  const estimado = document.getElementById('estimado');
  const estimadoTexto = document.getElementById('estimado-texto');
  const error = document.getElementById('form-error');

  const CAPACIDAD = 14;
  const pesos = (n) => '$' + Number(n).toLocaleString('es-MX') + ' MXN';

  // Reservaciones con al menos 2 días de anticipación (hoy 11 → primera fecha 13)
  const DIAS_ANTICIPACION = 2;
  const minima = new Date();
  minima.setDate(minima.getDate() + DIAS_ANTICIPACION);
  const minISO = new Date(minima.getTime() - minima.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  inFecha.min = minISO;
  const ayudaFecha = document.getElementById('ayuda-fecha');

  const opcionActual = () => selServicio.options[selServicio.selectedIndex];

  const actualizar = () => {
    const op = opcionActual();
    const personas = parseInt(inPersonas.value, 10) || 0;

    if (!op || !op.value) {
      campoGuia.hidden = true;
      estimadoTexto.innerHTML = 'Elige un servicio para ver el precio estimado.';
      return;
    }

    const precio = op.dataset.precio;
    const precioGuia = op.dataset.guia;
    campoGuia.hidden = !precioGuia;
    if (!precioGuia) chkGuia.checked = false;

    let texto;
    if (precio) {
      const monto = chkGuia.checked && precioGuia ? precioGuia : precio;
      texto = `Precio estimado: <strong>${pesos(monto)}</strong> por vehículo` +
        (chkGuia.checked ? ' (con guía)' : '') +
        '<small>No incluye entradas ni alimentos.</small>';
    } else {
      texto = 'Este servicio se cotiza según tu itinerario. <small>Te respondemos con el precio por WhatsApp.</small>';
    }

    if (personas > CAPACIDAD) {
      texto += `<small><i class="fa-solid fa-circle-info"></i> Para ${personas} personas se necesita más de una unidad (${Math.ceil(personas / CAPACIDAD)} Urban). Te confirmamos el precio total.</small>`;
    }

    estimadoTexto.innerHTML = texto;
    estimado.classList.remove('cambio');
    void estimado.offsetWidth; // reinicia la animación
    estimado.classList.add('cambio');
  };

  // Botones + / −
  form.querySelector('.mas').addEventListener('click', () => {
    inPersonas.value = Math.min((parseInt(inPersonas.value, 10) || 0) + 1, 60);
    actualizar();
  });
  form.querySelector('.menos').addEventListener('click', () => {
    inPersonas.value = Math.max((parseInt(inPersonas.value, 10) || 2) - 1, 1);
    actualizar();
  });

  [selServicio, inPersonas, chkGuia].forEach((el) => el.addEventListener('input', actualizar));
  inFecha.addEventListener('change', () => {
    if (inFecha.value && inFecha.value < minISO) {
      inFecha.classList.add('invalido');
      error.textContent = `Elige una fecha a partir del ${formatoFecha(minISO)} (2 días de anticipación).`;
    }
  });
  [selServicio, inFecha, inPersonas].forEach((el) =>
    el.addEventListener('input', () => {
      el.classList.remove('invalido');
      if (!form.querySelector('.invalido')) error.textContent = '';
    }));

  // Preseleccionar servicio si viene en la URL (ej. index.html?servicio=tour-hierve#cotizar)
  const servicioURL = new URLSearchParams(location.search).get('servicio');
  if (servicioURL && selServicio.querySelector(`option[value="${CSS.escape(servicioURL)}"]`)) {
    selServicio.value = servicioURL;
  }
  actualizar();

  const formatoFecha = (iso) => {
    const [a, m, d] = iso.split('-');
    return `${d}/${m}/${a}`;
  };
  if (ayudaFecha) ayudaFecha.textContent = `Reserva con 2 días de anticipación. Primera fecha disponible: ${formatoFecha(minISO)}.`;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    error.textContent = '';
    const faltan = [];

    if (!selServicio.value) { faltan.push('el servicio'); selServicio.classList.add('invalido'); }
    if (!inFecha.value) { faltan.push('la fecha'); inFecha.classList.add('invalido'); }
    else if (inFecha.value < minISO) {
      error.textContent = `Las reservaciones se hacen con al menos 2 días de anticipación. La primera fecha disponible es el ${formatoFecha(minISO)}.`;
      inFecha.classList.add('invalido');
      inFecha.focus();
      return;
    }
    const personas = parseInt(inPersonas.value, 10);
    if (!personas || personas < 1) { faltan.push('el número de personas'); inPersonas.classList.add('invalido'); }

    if (faltan.length) {
      error.textContent = 'Por favor indica ' + faltan.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.';
      return;
    }

    const op = opcionActual();
    const lineas = [
      'Hola Ushaaru, quiero cotizar un servicio:',
      '',
      `• Servicio: ${op.textContent.trim()}`,
      `• Fecha: ${formatoFecha(inFecha.value)}${inHora.value ? ' a las ' + inHora.value : ''}`,
      `• Personas: ${personas}`,
    ];
    if (op.dataset.guia) lineas.push(`• Guía: ${chkGuia.checked ? 'Sí, con guía' : 'Sin guía'}`);
    if (inLugar.value.trim()) lineas.push(`• Recoger en: ${inLugar.value.trim()}`);
    const lat = document.getElementById('c-lat');
    const lng = document.getElementById('c-lng');
    if (lat && lat.value) lineas.push(`• Ubicación en el mapa: https://www.google.com/maps?q=${lat.value},${lng.value}`);
    if (inNombre.value.trim()) lineas.push(`• Nombre: ${inNombre.value.trim()}`);
    if (inComentarios.value.trim()) lineas.push(`• Comentarios: ${inComentarios.value.trim()}`);
    if (op.dataset.precio) {
      const monto = chkGuia.checked && op.dataset.guia ? op.dataset.guia : op.dataset.precio;
      lineas.push('', `(Precio estimado en la página: ${pesos(monto)} por vehículo)`);
    }

    const url = `https://wa.me/${TELEFONO}?text=${encodeURIComponent(lineas.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
  });
}

/* =========================================================
   AÑO AUTOMÁTICO EN EL FOOTER
   ========================================================= */
const anio = document.getElementById('anio');
if (anio) anio.textContent = new Date().getFullYear();

/* =========================================================
   HEADER TRANSPARENTE: cambia al bajar por la página
   ========================================================= */
(function () {
  const header = document.querySelector('.header');
  if (!header) return;
  const conFoto = document.querySelector('.inicio'); // solo la portada tiene foto grande arriba
  const actualizar = () => {
    const abajo = window.scrollY > 40;
    header.classList.toggle('solido', abajo);
    header.classList.toggle('sobre-foto', !!conFoto && !abajo);
  };
  window.addEventListener('scroll', actualizar, { passive: true });
  actualizar();
  const btn = document.getElementById('menu-btn');
  if (btn) btn.addEventListener('click', () => header.classList.toggle('menu-abierto', btn.classList.contains('active')));
})();

/* =========================================================
   BOTÓN VOLVER ARRIBA
   ========================================================= */
(function () {
  const btn = document.getElementById('arriba');
  if (!btn) return;
  const revisar = () => btn.classList.toggle('visible', window.scrollY > 600);
  window.addEventListener('scroll', revisar, { passive: true });
  revisar();
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();
