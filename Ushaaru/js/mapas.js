// USHAARU — Mapas: rutas de tours y selector del punto de recogida
// Usa Leaflet + mapa base de Esri (sin clave).

(function () {
  if (typeof L === 'undefined') return;

  // Mapa base de Esri: funciona igual abriendo la página desde la computadora o ya publicada.
  const TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
  const ATRIBUCION = '&copy; <a href="https://www.esri.com/">Esri</a> · OpenStreetMap';
  const esTactil = window.matchMedia('(pointer: coarse)').matches;
  const sinAnimacion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (esTactil) document.documentElement.classList.add('tactil');

  const capaBase = () => L.tileLayer(TILES, { attribution: ATRIBUCION, maxZoom: 19 });

  /* =========================================================
     MAPAS DE RUTA
     ========================================================= */
  const pin = (texto, clase) => L.divIcon({
    className: 'pin-ruta ' + (clase || ''),
    html: `<span><b>${texto}</b></span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });

  function crearMapaRuta(bloque) {
    const datos = window.RUTAS && window.RUTAS[bloque.dataset.ruta];
    const contenedor = bloque.querySelector('.ruta-mapa');
    if (!datos || !contenedor || contenedor._mapa) return;

    const mapa = L.map(contenedor, {
      scrollWheelZoom: false,
      dragging: !esTactil,
      tap: false,
      zoomSnap: 0.25,
    });
    contenedor._mapa = mapa;
    capaBase().addTo(mapa);

    // Trazo: sombra completa + línea que se "dibuja"
    const sombra = L.polyline(datos.linea, { color: '#0d3b66', weight: 9, opacity: 0.12 }).addTo(mapa);
    const linea = L.polyline(sinAnimacion ? datos.linea : [], {
      color: '#1e6091', weight: 5, opacity: 0.95, lineJoin: 'round', dashArray: null,
    }).addTo(mapa);

    const marcadores = datos.paradas.map((p, i) => {
      const m = L.marker([p.lat, p.lng], {
        icon: pin(i === 0 ? '<i class="fa-solid fa-house"></i>' : i, i === 0 ? 'salida' : ''),
        title: p.n,
        zIndexOffset: i === 0 ? 0 : 100 + i,
      }).addTo(mapa).bindPopup(`<strong>${i === 0 ? 'Salida' : 'Parada ' + i}</strong><br>${p.n}`);
      return m;
    });

    mapa.fitBounds(sombra.getBounds(), { padding: [34, 34] });

    // Lista de paradas sincronizada con el mapa
    const items = bloque.querySelectorAll('.ruta-paradas li');
    const enfocar = (i) => {
      items.forEach((li, j) => li.classList.toggle('activa', j === i));
      mapa.flyTo(marcadores[i].getLatLng(), Math.max(mapa.getZoom(), 13), { duration: 0.8 });
      marcadores[i].openPopup();
    };
    items.forEach((li, i) => {
      li.tabIndex = 0;
      li.addEventListener('click', () => enfocar(i));
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enfocar(i); }
      });
    });
    marcadores.forEach((m, i) => m.on('click', () => items.forEach((li, j) => li.classList.toggle('activa', j === i))));

    // Botón "Ver ruta completa"
    const control = L.control({ position: 'topright' });
    control.onAdd = () => {
      const b = L.DomUtil.create('button', 'leaflet-bar');
      b.type = 'button';
      b.title = 'Ver ruta completa';
      b.setAttribute('aria-label', 'Ver ruta completa');
      b.innerHTML = '<i class="fa-solid fa-expand"></i>';
      b.style.cssText = 'width:34px;height:34px;background:#fff;cursor:pointer;color:#0d3b66;font-size:15px;';
      L.DomEvent.on(b, 'click', (e) => {
        L.DomEvent.stop(e);
        items.forEach((li) => li.classList.remove('activa'));
        mapa.closePopup();
        mapa.flyToBounds(sombra.getBounds(), { padding: [34, 34], duration: 0.8 });
      });
      return b;
    };
    control.addTo(mapa);

    // En celular: el mapa no "atrapa" el scroll; se activa con un botón
    const btnMover = bloque.querySelector('.btn-mover-mapa');
    if (btnMover && esTactil) {
      btnMover.addEventListener('click', () => {
        const activo = !mapa.dragging.enabled();
        activo ? mapa.dragging.enable() : mapa.dragging.disable();
        btnMover.classList.toggle('activo', activo);
        btnMover.innerHTML = activo
          ? '<i class="fa-solid fa-check"></i> Listo'
          : '<i class="fa-solid fa-hand"></i> Mover mapa';
      });
    }

    // Animación: la línea se dibuja cuando el mapa entra en pantalla
    if (!sinAnimacion) {
      const dibujar = () => {
        const total = datos.linea.length;
        const duracion = 2200;
        let inicio = null;
        const paso = (t) => {
          if (!inicio) inicio = t;
          const avance = Math.min((t - inicio) / duracion, 1);
          const facil = 1 - Math.pow(1 - avance, 2);
          linea.setLatLngs(datos.linea.slice(0, Math.max(2, Math.round(total * facil))));
          if (avance < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      };
      const obs = new IntersectionObserver((ents) => {
        if (ents.some((e) => e.isIntersecting)) { obs.disconnect(); dibujar(); }
      }, { threshold: 0.35 });
      obs.observe(contenedor);
    }

    return mapa;
  }

  // Mapas visibles desde el inicio (páginas de tour)
  document.querySelectorAll('.ruta[data-ruta]').forEach((bloque) => {
    if (!bloque.closest('.ruta-panel')) crearMapaRuta(bloque);
  });

  // Paneles desplegables "Ver ruta" (página de servicios)
  document.querySelectorAll('.btn-ruta').forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    btn.addEventListener('click', () => {
      const abrir = panel.hidden;
      panel.hidden = !abrir;
      btn.setAttribute('aria-expanded', abrir);
      btn.querySelector('.txt').textContent = abrir ? 'Ocultar ruta' : 'Ver ruta en el mapa';
      if (abrir) {
        const bloque = panel.querySelector('.ruta');
        const mapa = crearMapaRuta(bloque) || bloque.querySelector('.ruta-mapa')._mapa;
        setTimeout(() => {
          mapa.invalidateSize();
          panel.scrollIntoView({ behavior: sinAnimacion ? 'auto' : 'smooth', block: 'nearest' });
        }, 60);
      }
    });
  });

  /* =========================================================
     SELECTOR DEL PUNTO DE RECOGIDA (cotizador)
     ========================================================= */
  const modal = document.getElementById('mapa-modal');
  const btnAbrir = document.getElementById('btn-elegir-mapa');
  if (!modal || !btnAbrir) return;

  const inLugar = document.getElementById('c-lugar');
  const inLat = document.getElementById('c-lat');
  const inLng = document.getElementById('c-lng');
  const chip = document.getElementById('chip-ubicacion');
  const chipLink = chip.querySelector('a');
  const pinCentro = modal.querySelector('.pin-centro');
  const textoDir = modal.querySelector('.direccion-elegida');
  const btnConfirmar = modal.querySelector('.btn-confirmar');
  const formBuscar = modal.querySelector('.buscador');
  const inBuscar = formBuscar.querySelector('input');
  const listaRes = modal.querySelector('.resultados');
  const CENTRO = [17.0606, -96.72534]; // Zócalo de Oaxaca

  let picker = null;
  let direccionActual = '';
  let temporizador = null;
  let peticion = 0;

  const formatearDireccion = (d) => {
    const a = d.address || {};
    const lugar = a.tourism || a.amenity || a.hotel || a.shop || a.building || a.aeroway || '';
    const calle = a.road ? a.road + (a.house_number ? ' ' + a.house_number : '') : '';
    const colonia = a.neighbourhood || a.suburb || a.quarter || '';
    const ciudad = a.city || a.town || a.village || a.municipality || '';
    const partes = [lugar, calle, colonia, ciudad].filter((x, i, arr) => x && arr.indexOf(x) === i);
    return partes.length ? partes.join(', ') : (d.display_name || '').split(',').slice(0, 3).join(',');
  };

  const buscarDireccion = () => {
    const c = picker.getCenter();
    const id = ++peticion;
    textoDir.innerHTML = '<small>Buscando dirección…</small>';
    btnConfirmar.disabled = true;
    fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=es&lat=${c.lat.toFixed(6)}&lon=${c.lng.toFixed(6)}`)
      .then((r) => r.json())
      .then((d) => {
        if (id !== peticion) return;
        direccionActual = formatearDireccion(d) || 'Punto marcado en el mapa';
        textoDir.innerHTML = `<small>Punto de recogida:</small>${direccionActual}`;
      })
      .catch(() => {
        if (id !== peticion) return;
        direccionActual = 'Punto marcado en el mapa';
        textoDir.innerHTML = '<small>Punto de recogida:</small>Ubicación marcada (sin dirección exacta)';
      })
      .finally(() => { if (id === peticion) btnConfirmar.disabled = false; });
  };

  const crearPicker = () => {
    const inicio = inLat.value ? [parseFloat(inLat.value), parseFloat(inLng.value)] : CENTRO;
    picker = L.map('picker', { zoomControl: true, tap: false }).setView(inicio, inLat.value ? 17 : 14);
    capaBase().addTo(picker);
    picker.on('movestart', () => pinCentro.classList.add('moviendo'));
    picker.on('moveend', () => {
      pinCentro.classList.remove('moviendo');
      clearTimeout(temporizador);
      temporizador = setTimeout(buscarDireccion, 450);
    });
    buscarDireccion();
  };

  let ultimoFoco = null;
  const abrirModal = () => {
    ultimoFoco = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (!picker) crearPicker();
    setTimeout(() => picker.invalidateSize(), 50);
    modal.querySelector('.mapa-modal-cabecera button').focus();
  };

  const cerrarModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
    listaRes.hidden = true;
    if (ultimoFoco) ultimoFoco.focus();
  };

  btnAbrir.addEventListener('click', abrirModal);
  modal.querySelector('.mapa-modal-cabecera button').addEventListener('click', cerrarModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrarModal(); });

  btnConfirmar.addEventListener('click', () => {
    const c = picker.getCenter();
    inLat.value = c.lat.toFixed(6);
    inLng.value = c.lng.toFixed(6);
    inLugar.value = direccionActual;
    chipLink.href = `https://www.google.com/maps?q=${inLat.value},${inLng.value}`;
    chip.hidden = false;
    cerrarModal();
  });

  // Si escriben la dirección a mano, se quita la ubicación del mapa
  inLugar.addEventListener('input', () => {
    inLat.value = '';
    inLng.value = '';
    chip.hidden = true;
  });

  chip.querySelector('.quitar').addEventListener('click', () => {
    inLat.value = '';
    inLng.value = '';
    chip.hidden = true;
  });

  // Usar mi ubicación
  modal.querySelector('.btn-mi-ubicacion').addEventListener('click', () => {
    if (!navigator.geolocation) {
      textoDir.innerHTML = '<small>Tu navegador no permite obtener la ubicación.</small>';
      return;
    }
    textoDir.innerHTML = '<small>Obteniendo tu ubicación…</small>';
    navigator.geolocation.getCurrentPosition(
      (pos) => picker.setView([pos.coords.latitude, pos.coords.longitude], 17),
      () => { textoDir.innerHTML = '<small>No pudimos obtener tu ubicación. Mueve el mapa o busca tu hotel.</small>'; },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // Buscador de hoteles / direcciones
  formBuscar.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = inBuscar.value.trim();
    if (q.length < 3) return;
    listaRes.hidden = false;
    listaRes.innerHTML = '<li><small>Buscando…</small></li>';
    const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=es&countrycodes=mx' +
      '&viewbox=-97.6,17.9,-95.7,15.6&bounded=0&q=' + encodeURIComponent(q + ', Oaxaca');
    fetch(url)
      .then((r) => r.json())
      .then((res) => {
        if (!res.length) {
          listaRes.innerHTML = '<li><small>Sin resultados. Prueba con otro nombre o mueve el mapa.</small></li>';
          return;
        }
        listaRes.innerHTML = '';
        res.forEach((r) => {
          const li = document.createElement('li');
          li.tabIndex = 0;
          const nombre = r.name || r.display_name.split(',')[0];
          const resto = r.display_name.split(',').slice(1, 4).join(',');
          li.innerHTML = `${nombre}<small>${resto}</small>`;
          const elegir = () => {
            listaRes.hidden = true;
            picker.setView([parseFloat(r.lat), parseFloat(r.lon)], 17);
          };
          li.addEventListener('click', elegir);
          li.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') elegir(); });
          listaRes.appendChild(li);
        });
      })
      .catch(() => { listaRes.innerHTML = '<li><small>No se pudo buscar. Revisa tu conexión.</small></li>'; });
  });
  inBuscar.addEventListener('input', () => { if (!inBuscar.value) listaRes.hidden = true; });
})();
