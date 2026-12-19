(() => {
    const album = document.querySelector('.album');
    const map = album.querySelector('.basemap');
    const photos = [...album.querySelectorAll('.photograph')];
    const mapPhotos = [...photos].sort((a, b) => a.dataset.mapOrder - b.dataset.mapOrder);
    const switcher = document.querySelector('.photo-switch');
    const tools = album.querySelector('.map-tools');
    const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
    let scale = 1;
    const center = { x: 500, y: 260 };
    const focus = { ...center };
    let zoomTarget = mapPhotos[0];
    let unit;
    let drag;

    // Try alternate directions when neighboring cities share a small area.
    function placePrint(point, size, bounds, occupied) {
        const { w, h } = size;
        const narrow = bounds.w <= 650;
        const options = narrow
            ? [[-.5, -1.38], [.72, 1.42], [.55, 1.42], [1, -.8], [-1, .8]]
            : [[-.74, -.8], [-.16, 1], [.9, -.74], [.85, .84], [1.1, 0], [-1.1, 0]];
        let best;
        let leastOverlap = Infinity;
        for (const [dx, dy] of options) {
            const x = clamp(point.x + (dx - .5) * w, 14, bounds.w - w - 14);
            const y = clamp(point.y + (dy - .5) * h, 14, bounds.h - h - 14);
            const overlap = occupied.reduce((area, box) => {
                const width = Math.min(x + w, box.x + box.w + 10) - Math.max(x, box.x - 10);
                const height = Math.min(y + h, box.y + box.h + 10) - Math.max(y, box.y - 10);
                return area + Math.max(0, width) * Math.max(0, height);
            }, 0);
            if (overlap < leastOverlap) {
                leastOverlap = overlap;
                best = { x, y, w, h };
            }
            if (overlap === 0) break;
        }
        return best;
    }

    function overlaps(occupied, x, y, w, h) {
        return occupied.some(box =>
            Math.abs(x - box.x - box.w / 2) < (w + box.w) / 2 + 2 &&
            Math.abs(y - box.y - box.h / 2) < (h + box.h) / 2 + 2);
    }

    function gridCells(bounds, occupied, w, h, gap) {
        const columns = Math.floor((bounds.w - gap) / (w + gap));
        const rows = Math.floor((bounds.h - gap) / (h + gap));
        const cells = [];
        for (let i = 0; i < columns; i++) {
            for (let j = 0; j < rows; j++) {
                const x = (i + .5) * bounds.w / columns;
                const y = (j + .5) * bounds.h / rows;
                if (!overlaps(occupied, x, y, w, h)) cells.push({ x, y });
            }
        }
        return cells;
    }

    // Keep the largest spacing that fits all the prints around the pins.
    function compactLayout(points, sizes, bounds, occupied) {
        const w = Math.max(...sizes.map(size => size.w));
        const h = Math.max(...sizes.map(size => size.h));
        let cells;
        for (const gap of bounds.w > 650 ? [14, 10, 6, 4] : [9, 6, 4]) {
            cells = gridCells(bounds, occupied, w, h, gap);
            if (cells.length >= points.length) break;
        }
        if (cells.length < points.length) return null;
        const distance = (i, cell) => Math.hypot(points[i].x - cell.x, points[i].y - cell.y);
        const chosen = points.map((point, i) => {
            const closest = cells.reduce((a, b) => distance(i, a) <= distance(i, b) ? a : b);
            return cells.splice(cells.indexOf(closest), 1)[0];
        });
        // Swapping crossed connections shortens their total length.
        for (let pass = 0; pass < chosen.length; pass++) {
            let changed = false;
            for (let i = 0; i < chosen.length; i++) {
                for (let j = i + 1; j < chosen.length; j++) {
                    const a = chosen[i], b = chosen[j];
                    if (distance(i, b) + distance(j, a) < distance(i, a) + distance(j, b)) {
                        [chosen[i], chosen[j]] = [b, a];
                        changed = true;
                    }
                }
            }
            if (!changed) break;
        }
        return chosen.map(({ x, y }, i) => ({
            x: x - sizes[i].w / 2, y: y - sizes[i].h / 2, ...sizes[i]
        }));
    }

    function draw() {
        if (album.dataset.mode !== 'map') return;
        const w = album.clientWidth;
        const h = album.clientHeight;
        unit = Math.min(w / 1000, h / 520) * scale;
        const halfX = Math.min(500, w / (2 * unit));
        const halfY = Math.min(260, h / (2 * unit));
        center.x = clamp(focus.x, halfX, 1000 - halfX);
        center.y = clamp(focus.y, halfY, 520 - halfY);
        const left = w / 2 - center.x * unit;
        const top = h / 2 - center.y * unit;
        Object.assign(map.style, {
            left: left + 'px', top: top + 'px', width: 1000 * unit + 'px', height: 520 * unit + 'px'
        });
        const occupied = [tools, album.querySelector('.map-source')].map(node => ({
            x: node.offsetLeft, y: node.offsetTop, w: node.offsetWidth, h: node.offsetHeight
        }));
        const visible = [];
        for (const link of mapPhotos) {
            const x = left + link.dataset.x * unit;
            const y = top + link.dataset.y * unit;
            const outside = x < 0 || y < 0 || x > w || y > h;
            link.style.visibility = outside ? 'hidden' : '';
            if (outside) continue;
            visible.push({ link, x, y });
            occupied.push({ x: x - 10, y: y - 10, w: 20, h: 20 });
        }
        const compact = visible.length > 2;
        album.classList.toggle('compact', compact);
        const sizes = visible.map(({ link }) => ({ w: link.offsetWidth, h: link.offsetHeight }));
        const positions = compact ? compactLayout(visible, sizes, { w, h }, occupied) : null;
        visible.forEach(({ link, x, y }, i) => {
            const box = positions?.[i] ?? placePrint({ x, y }, sizes[i], { w, h }, occupied);
            occupied.push(box);
            link.style.left = box.x + 'px';
            link.style.top = box.y + 'px';
            const dx = box.x + box.w / 2 - x;
            const dy = box.y + box.h / 2 - y;
            Object.assign(link.querySelector('.leader').style, {
                left: x - box.x + 'px', top: y - box.y + 'px',
                width: Math.hypot(dx, dy) + 'px',
                transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)'
            });
        });
        if (scale === 1) {
            for (const label of map.querySelectorAll('span')) {
                const covered = overlaps(occupied, left + label.offsetLeft, top + label.offsetTop,
                    label.offsetWidth, label.offsetHeight);
                label.style.visibility = covered ? 'hidden' : '';
            }
        }
    }

    function zoom(next, centerOnPhotos = true) {
        // The midpoint of distant cities can be in the ocean. Start at the last
        // viewed city (initially the first photograph), then respect manual pans.
        if (centerOnPhotos && scale === 1 && next > 1 && zoomTarget) {
            focus.x = Number(zoomTarget.dataset.x);
            focus.y = Number(zoomTarget.dataset.y);
        }
        scale = clamp(next, 1, 16);
        album.classList.toggle('zoomed', scale > 1);
        tools.querySelector('[data-action="in"]').disabled = scale === 16;
        tools.querySelector('[data-action="out"]').disabled = scale === 1;
        draw();
    }

    function mode(name) {
        album.dataset.mode = name;
        album.classList.remove('compact');
        for (const button of switcher.children) button.setAttribute('aria-pressed', button.dataset.mode === name);
        photos.forEach(photo => { photo.style.visibility = ''; });
        zoom(1);
    }

    switcher.hidden = false;
    for (const button of switcher.children) button.onclick = () => mode(button.dataset.mode);
    tools.querySelector('[data-action="in"]').onclick = () => zoom(scale * 2);
    tools.querySelector('[data-action="out"]').onclick = () => zoom(scale / 2);
    tools.querySelector('[data-action="reset"]').onclick = () => zoom(1);
    album.addEventListener('dblclick', e => {
        if (album.dataset.mode !== 'map' || e.target !== album) return;
        focus.x = center.x + (e.offsetX - album.clientWidth / 2) / unit;
        focus.y = center.y + (e.offsetY - album.clientHeight / 2) / unit;
        zoom(scale * 2, false);
    });
    album.addEventListener('pointerdown', e => {
        if (scale === 1 || e.target !== album || e.button !== 0 || !e.isPrimary) return;
        drag = { x: e.clientX, y: e.clientY, origin: { ...center } };
        album.setPointerCapture(e.pointerId);
    });
    album.addEventListener('pointermove', e => {
        if (!drag || !album.hasPointerCapture(e.pointerId)) return;
        focus.x = drag.origin.x - (e.clientX - drag.x) / unit;
        focus.y = drag.origin.y - (e.clientY - drag.y) / unit;
        draw();
    });
    album.addEventListener('lostpointercapture', () => { drag = null; });
    new ResizeObserver(draw).observe(album);
    mode('map');

    // A city URL opens its original image. Without dialog support, links still work.
    const viewer = document.querySelector('.lightbox');
    if (!viewer.showModal) return;
    const full = viewer.querySelector('img');
    const label = document.querySelector('#photo-label');
    const [previous, next] = viewer.querySelectorAll('.photo-nav button');
    let current = -1;

    function syncPhoto() {
        current = photos.findIndex(link => '#' + link.dataset.city === location.hash);
        if (current === -1) {
            viewer.close();
            return;
        }
        const link = photos[current];
        zoomTarget = link;
        full.alt = link.querySelector('img').alt;
        full.src = link.href;
        label.replaceChildren(link.querySelector('strong').textContent, link.querySelector('.caption span').cloneNode(true));
        if (!viewer.open) viewer.showModal();
    }

    function step(delta) {
        const photo = photos[(current + delta + photos.length) % photos.length];
        history.replaceState(history.state, '', '#' + photo.dataset.city);
        syncPhoto();
    }

    function close() {
        if (history.state?.fromAlbum) {
            history.back();
        } else {
            history.replaceState(null, '', location.href.split('#')[0]);
            viewer.close();
        }
    }

    for (const link of photos) {
        link.addEventListener('click', e => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
            e.preventDefault();
            history.pushState({ fromAlbum: true }, '', '#' + link.dataset.city);
            syncPhoto();
        });
    }
    previous.onclick = () => step(-1);
    next.onclick = () => step(1);
    viewer.querySelector('.close').onclick = close;
    viewer.addEventListener('click', e => {
        if (e.target === viewer || e.target === full) close();
    });
    viewer.addEventListener('cancel', e => { e.preventDefault(); close(); });
    viewer.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    });
    window.addEventListener('popstate', syncPhoto);
    syncPhoto();
})();
