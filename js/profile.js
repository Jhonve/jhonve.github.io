const root = document.documentElement;
const theme = document.querySelector('.theme');
theme.hidden = false;
theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
theme.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed', dark);
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

function initComparison() {
    const showcase = document.querySelector('.showcase');
    const works = Array.from(showcase.querySelectorAll('.work'));
    const controls = showcase.querySelector('.samples');

    works.forEach(work => {
        const compare = work.querySelector('.compare');
        const slider = compare.querySelector('input');
        const left = compare.querySelector('.before-label').textContent;
        const right = compare.querySelector('.after-label').textContent;
        function setSplit() {
            compare.style.setProperty('--split', slider.value + '%');
            slider.setAttribute('aria-valuetext', slider.value + '% ' + left + ', ' + (100 - slider.value) + '% ' + right);
        }

        slider.hidden = false;
        compare.querySelector('.handle').hidden = false;
        slider.addEventListener('input', setSplit);
        setSplit();
    });

    if (works.length < 2) return;
    controls.hidden = false;
    const counter = controls.querySelector('span');
    const rotation = controls.querySelector('.rotation');
    // Clipping can keep a lazy image offscreen until the slider is dragged.
    const ready = works.map(work => Promise.all(
        Array.from(work.querySelectorAll('img'), img => img.decode())
    ).then(() => true, () => false));
    let index = 0;
    let timer;
    let visible = false;
    let dragging = false;
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function restartTimer() {
        clearTimeout(timer);
        if (!paused && !dragging && visible && !document.hidden) {
            timer = setTimeout(() => move(1), 6000);
        }
    }

    async function move(step) {
        clearTimeout(timer);
        index = (index + step + works.length) % works.length;
        const next = index;
        const loaded = await ready[next];
        if (index !== next) return;
        if (loaded) {
            works.forEach((work, i) => { work.hidden = i !== next; });
            counter.textContent = (next + 1) + ' / ' + works.length;
        }
        restartTimer();
    }

    function setPaused(value) {
        paused = value;
        rotation.dataset.paused = paused;
        rotation.title = paused ? 'Play slideshow' : 'Pause slideshow';
        rotation.setAttribute('aria-label', rotation.title);
        counter.setAttribute('aria-live', paused ? 'polite' : 'off');
        restartTimer();
    }

    controls.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => move(Number(button.dataset.step)));
    });
    rotation.addEventListener('click', () => setPaused(!paused));
    setPaused(paused);

    showcase.addEventListener('pointerdown', () => {
        dragging = true;
        clearTimeout(timer);
    });
    function release() {
        if (!dragging) return;
        dragging = false;
        restartTimer();
    }
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    for (const event of ['pointermove', 'input', 'keydown', 'focusin']) {
        showcase.addEventListener(event, restartTimer);
    }
    document.addEventListener('visibilitychange', restartTimer);
    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        restartTimer();
    });
    observer.observe(showcase);
}

function initPublications() {
    const papers = document.querySelector('.papers');
    const articles = papers.querySelectorAll('.paper');
    const filters = document.querySelectorAll('.filters button');
    const layouts = document.querySelectorAll('.view button');
    const count = document.querySelector('#result-count');
    const note = document.querySelector('#publications .note');
    const animations = papers.querySelectorAll('button.play');

    function setAnimation(button, playing) {
        const preview = button.closest('.preview');
        const video = preview.querySelector('video');
        if (!video) {
            preview.querySelector('img').src = playing ? button.dataset.src : button.dataset.poster;
        } else if (playing) {
            if (!video.src) video.src = button.dataset.src;
            // Keep the poster visible until the video can actually play.
            video.play().then(() => { video.hidden = video.paused; }).catch(error => {
                if (error.name !== 'AbortError') setAnimation(button, false);
            });
        } else {
            video.hidden = true;
            video.pause();
            video.currentTime = 0;
        }
        button.setAttribute('aria-pressed', playing);
        button.title = playing ? 'Stop preview' : 'Play preview';
    }

    animations.forEach(button => {
        button.hidden = false;
        button.dataset.poster = button.closest('.preview').querySelector('img').getAttribute('src');
        button.addEventListener('click', () => {
            setAnimation(button, button.getAttribute('aria-pressed') !== 'true');
        });
    });

    document.querySelector('.controls').hidden = false;
    function filterBy(button) {
        filters.forEach(other => other.setAttribute('aria-pressed', other === button));
        const topic = button.dataset.topic;
        let visible = 0;
        let hasEqualContribution = false;
        articles.forEach(article => {
            const matches = topic === 'Selected'
                ? article.dataset.selected === 'true'
                : topic === 'All' || article.dataset.topics.split(' ').includes(topic);
            article.hidden = !matches;
            if (matches) {
                visible++;
                if (article.querySelector('.authors').textContent.includes('*')) hasEqualContribution = true;
            }
            const preview = article.querySelector('.play[aria-pressed="true"]');
            if (article.hidden && preview) setAnimation(preview, false);
        });
        note.hidden = !hasEqualContribution;
        count.textContent = visible + (visible === 1 ? ' publication' : ' publications');
    }
    filters.forEach(button => button.addEventListener('click', () => filterBy(button)));
    filterBy(filters[0]);

    layouts.forEach(button => button.addEventListener('click', () => {
        layouts.forEach(other => other.setAttribute('aria-pressed', other === button));
        papers.dataset.view = button.dataset.view;
    }));

    const about = document.querySelector('nav a[href="#top"]');
    const publications = document.querySelector('nav a[href="#publications"]');
    const observer = new IntersectionObserver(([intro]) => {
        const active = intro.isIntersecting ? about : publications;
        const inactive = intro.isIntersecting ? publications : about;
        active.setAttribute('aria-current', 'location');
        inactive.removeAttribute('aria-current');
    }, { rootMargin: '-80px 0px 0px' });
    observer.observe(document.querySelector('.intro'));
}

if (document.querySelector('.intro')) {
    initComparison();
    initPublications();
}
