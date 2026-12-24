/**
 * AviShai Dayanim — Cinematic Website JavaScript
 * Handles: nav scroll, scroll-reveal, marquees, WaveSurfer audio, credit press-and-hold audio
 */

/* True on phones and tablets (finger is the main pointer), never on computers. */
const isTouchFirst = () => window.matchMedia('(pointer: coarse)').matches;

document.addEventListener('DOMContentLoaded', () => {
    initNavScroll();
    initNavActiveSection();
    initMobileNav();
    initScrollReveal();
    initScrollProgress();
    initHeroParallax();
    initCreditsMarquee();
    initArticlesMarquee();
    initWaveSurferPlayer();
});

/* ============================================
   Navigation — transparent → glass on scroll
   ============================================ */
function initNavScroll() {
    const nav = document.getElementById('site-nav');
    if (!nav) return;

    const heroEl = document.querySelector('.hero');
    const threshold = heroEl ? 60 : 20;

    const update = () => {
        if (window.scrollY > threshold) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
    };

    window.addEventListener('scroll', update, { passive: true });
    update();
}

/* ============================================
   Mobile Nav — Hamburger Toggle
   ============================================ */
function initMobileNav() {
    const hamburger = document.getElementById('nav-hamburger');
    const navLinks  = document.querySelector('.nav-links');
    if (!hamburger || !navLinks) return;

    const open  = () => {
        navLinks.classList.add('nav-open');
        hamburger.classList.add('is-open');
        hamburger.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
    };
    const close = () => {
        navLinks.classList.remove('nav-open');
        hamburger.classList.remove('is-open');
        hamburger.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
    };

    hamburger.addEventListener('click', () => {
        navLinks.classList.contains('nav-open') ? close() : open();
    });

    // Close on any link click
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', close));

    // Close on Escape
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* ============================================
   Nav — Active Section Tracking
   Highlights the correct nav link as you scroll
   ============================================ */
function initNavActiveSection() {
    const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    if (!navLinks.length) return;

    const sections = [];
    navLinks.forEach(link => {
        const id = link.getAttribute('href').slice(1);
        const el = document.getElementById(id);
        if (el) sections.push({ el, link });
    });
    if (!sections.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                navLinks.forEach(l => l.classList.remove('active'));
                const match = sections.find(s => s.el === entry.target);
                if (match) match.link.classList.add('active');
            }
        });
    }, { threshold: 0.25, rootMargin: '-8% 0px -60% 0px' });

    sections.forEach(s => observer.observe(s.el));
}

/* ============================================
   Hero Parallax — content drifts on scroll
   ============================================ */
function initHeroParallax() {
    const content   = document.querySelector('.hero-content');
    const indicator = document.querySelector('.hero-scroll-indicator');
    if (!content) return;

    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        content.style.transform = `translateY(${y * 0.28}px)`;
        if (indicator) indicator.style.opacity = Math.max(0, 1 - y / 180);
    }, { passive: true });
}

/* ============================================
   Scroll Reveal — IntersectionObserver
   ============================================ */
function initScrollReveal() {
    const targets = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
    if (!targets.length) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach(el => observer.observe(el));
}

/* ============================================
   Infinite Marquee — shared engine
   Clones the set until there is always a full screen of
   cards beyond it, then wraps by exactly one set.
   Returns controls so a strip can also be dragged.
   ============================================ */
function createInfiniteMarquee(wrapEl, trackEl, speed) {
    if (!wrapEl || !trackEl) return null;

    let period   = 0;       // distance from one copy of the set to the next
    let position = 0;
    let velocity = 0;       // px/ms, left over from a swipe
    let paused   = false;
    let dragging = false;
    let last     = 0;
    let raf      = null;

    const fill = () => {
        const origItems = Array.from(trackEl.children);
        const setWidth  = trackEl.scrollWidth;
        if (!origItems.length || setWidth === 0) return;

        // At least one spare set plus a screenful, so there is never a blank
        // stretch, whichever way the strip is moving
        const view   = Math.max(window.innerWidth, window.screen.width);
        const needed = Math.max(window.innerWidth * 4, setWidth + view * 2);
        do {
            origItems.forEach(item => trackEl.appendChild(item.cloneNode(true)));
        } while (trackEl.scrollWidth < needed);

        // First card to its first copy: includes the gap between sets
        period = trackEl.children[origItems.length].offsetLeft - origItems[0].offsetLeft;
    };

    const moveBy = (dx) => {
        if (!period) return;
        position = (position + dx) % period;
        if (position > 0) position -= period;
        trackEl.style.transform = `translateX(${position}px)`;
    };

    const tick = (now) => {
        const dt = Math.min(now - last, 50);
        last = now;
        if (!dragging) {
            if (Math.abs(velocity) > 0.02) {
                moveBy(velocity * dt);
                velocity *= Math.exp(-dt / 325);   // glide to a stop
            } else if (!paused) {
                velocity = 0;
                moveBy(-speed);
            }
        }
        raf = requestAnimationFrame(tick);
    };

    // Pause on hover / touch
    // (phones fake a mouseenter after a tap with no mouseleave to follow, which
    // would freeze the strip, so touch-first devices only use the touch events)
    wrapEl.addEventListener('mouseenter', () => { if (!isTouchFirst()) paused = true; });
    wrapEl.addEventListener('mouseleave', () => { paused = false; });
    wrapEl.addEventListener('touchstart', () => { paused = true; },  { passive: true });
    wrapEl.addEventListener('touchend',   () => { paused = false; }, { passive: true });
    wrapEl.addEventListener('touchcancel', () => { paused = false; }, { passive: true });

    window.addEventListener('beforeunload', () => cancelAnimationFrame(raf));

    // Init after first paint so offsetWidths are available
    requestAnimationFrame(() => {
        fill();
        last = performance.now();
        raf  = requestAnimationFrame(tick);
    });

    return {
        moveBy,
        stop:      ()  => { velocity = 0; },
        dragStart: ()  => { dragging = true; velocity = 0; },
        dragEnd:   (v) => { dragging = false; velocity = v; },
    };
}

function initCreditsMarquee() {
    const strip   = document.querySelector('.credits-strip');
    const marquee = createInfiniteMarquee(strip, document.querySelector('.credits-track'), 0.55);
    if (marquee) initCreditGestures(strip, marquee, createCreditPlayer(strip));
}

function initArticlesMarquee() {
    createInfiniteMarquee(
        document.querySelector('.articles-marquee-wrap'),
        document.querySelector('.articles-marquee'),
        0.4
    );
}

/* ============================================
   WaveSurfer Audio Player
   ============================================ */
function initWaveSurferPlayer() {
    const section = document.getElementById('reel-section');
    if (!section) return;
    if (typeof WaveSurfer === 'undefined') {
        console.warn('WaveSurfer not loaded');
        return;
    }

    const waveformEl  = section.querySelector('#waveform-hybrid');
    const playBtn     = section.querySelector('#play-pause-btn');
    const titleEl     = section.querySelector('.now-playing-title');
    const trackItems  = section.querySelectorAll('.track-item');
    const equalizerEl = section.querySelector('#equalizer');
    const waveWrap    = section.querySelector('.waveform-wrap');

    if (!waveformEl) return;

    const ws = WaveSurfer.create({
        container:     waveformEl,
        waveColor:     'rgba(200, 169, 110, 0.45)',
        progressColor: '#c8a96e',
        cursorColor:   'rgba(240, 218, 150, 0.7)',
        cursorWidth:   1,
        barWidth:      2,
        barGap:        2,
        barRadius:     3,
        height:        96,
        normalize:     true,
        responsive:    true,
    });

    // --- Playing state helpers ---
    const setPlaying = (playing) => {
        if (playBtn) {
            playBtn.innerHTML = playing
                ? '<i class="fas fa-pause"></i>'
                : '<i class="fas fa-play"></i>';
            playBtn.classList.toggle('is-playing', playing);
        }
        if (equalizerEl) equalizerEl.classList.toggle('active', playing);
        if (waveWrap)    waveWrap.classList.toggle('is-playing', playing);
    };

    const loadTrack = (item, autoPlay = false) => {
        const src   = item.getAttribute('data-src');
        const title = item.getAttribute('data-title');
        if (!src) return;

        // Crossfade the title
        if (titleEl) {
            titleEl.style.opacity = '0';
            setTimeout(() => {
                titleEl.textContent = title;
                titleEl.style.opacity = '1';
            }, 200);
        }

        trackItems.forEach(t => t.classList.remove('active'));
        item.classList.add('active');

        ws.load(src);

        if (autoPlay) {
            ws.once('ready', () => ws.play());
        }
    };

    // Load first track
    const first = section.querySelector('.track-item');
    if (first) loadTrack(first, false);

    // Track click
    trackItems.forEach(item => {
        item.addEventListener('click', () => {
            if (item.classList.contains('active')) {
                ws.isPlaying() ? ws.pause() : ws.play();
            } else {
                loadTrack(item, true);
            }
        });
        item.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
        });
    });

    // Play/pause button
    if (playBtn) {
        playBtn.addEventListener('click', () => {
            ws.isPlaying() ? ws.pause() : ws.play();
        });
    }

    // WaveSurfer events → drive visual state
    ws.on('play',   () => setPlaying(true));
    ws.on('pause',  () => setPlaying(false));
    ws.on('finish', () => setPlaying(false));

    // Seek starts playback
    ws.on('seek', () => { if (!ws.isPlaying()) ws.play(); });

    // Prevent waveform click propagation
    waveformEl.addEventListener('click', e => e.stopPropagation());

    // Spacebar control
    document.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.code === 'Space') {
            e.preventDefault();
            ws.isPlaying() ? ws.pause() : ws.play();
        }
    });

    // Fade out and pause when section leaves viewport
    let fadeInterval = null;

    const fadeOutAndPause = () => {
        if (!ws.isPlaying()) return;
        clearInterval(fadeInterval);
        fadeInterval = setInterval(() => {
            const vol = ws.getVolume();
            if (vol > 0.06) {
                ws.setVolume(Math.max(0, vol - 0.06));
            } else {
                clearInterval(fadeInterval);
                ws.pause();
                ws.setVolume(1);
            }
        }, 50);
    };

    const cancelFade = () => {
        clearInterval(fadeInterval);
        ws.setVolume(1);
    };

    new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                cancelFade();
            } else {
                fadeOutAndPause();
            }
        });
    }, { threshold: 0.05 }).observe(section);
}

/* ============================================
   Credit Card Audio
   ONE shared player for every credit cue. Swapping its src means two
   previews can never sound at once, and phones only need this single
   element unlocked.
   ============================================ */
function createCreditPlayer(strip) {
    const player   = new Audio();
    player.preload = 'none';
    let fadeTimer  = null;
    let playing    = false;
    let gen        = 0;      // bumps on every real play, so a late unlock can't pause it

    const srcOf     = (card) => new URL(card.getAttribute('data-audio'), document.baseURI).href;
    const clearFade = () => { clearInterval(fadeTimer); fadeTimer = null; };

    const play = (card, onBlocked) => {
        clearFade();
        gen++;
        playing = true;
        const src = srcOf(card);
        if (player.src !== src) player.src = src;
        player.muted       = false;
        player.volume      = 1;
        player.currentTime = 0;
        player.play().catch((err) => {
            if (err.name !== 'NotAllowedError') return;
            playing = false;
            onBlocked();
        });
    };

    const stop = () => {
        if (!playing) return;
        playing = false;
        clearFade();
        // iOS ignores .volume, so a fade there would never reach zero and the
        // cue would play on forever. If the volume won't budge, just stop.
        player.volume = 0.92;
        if (player.volume === 1) { player.pause(); return; }
        fadeTimer = setInterval(() => {
            if (player.volume > 0.08) {
                player.volume = Math.max(0, player.volume - 0.08);
            } else {
                clearFade();
                player.pause();
                player.volume = 1;
            }
        }, 50);
    };

    /* Browsers only allow sound that starts from a click or a finished tap.
       Playing the shared element MUTED inside one unlocks it for good. */
    const unlock = () => {
        const first = strip.querySelector('.credit-card[data-audio]');
        if (!first || playing || fadeTimer) return;
        const myGen = gen;
        if (!player.src) player.src = srcOf(first);
        player.muted = true;
        const restore = () => {
            if (gen !== myGen) return;   // a real preview started meanwhile
            player.pause();
            player.muted = false;
        };
        player.play().then(restore, restore);
    };

    return { play, stop, unlock };
}

/* ============================================
   Credit Card Gestures — same for finger and mouse
   Press and hold a card: hear its cue, see its title.
   Swipe or drag sideways: move the strip.
   ============================================ */
function initCreditGestures(strip, marquee, player) {
    const HOLD_MS   = 180;   // long enough to tell a hold from a swipe
    const SLOP_PX   = 6;     // travel before a press becomes a swipe or a scroll
    const WOBBLE_PX = 24;    // travel allowed once a card is already playing

    const hint     = document.querySelector('.credits-hold-hint');
    const hintText = hint ? hint.textContent : '';
    const setHint  = (text) => { if (hint && hint.textContent !== text) hint.textContent = text; };

    let pressed   = false;   // a finger or the mouse button is down on the strip
    let holdTimer = null;
    let held      = null;    // card being held
    let dragging  = false;
    let blocked   = false;   // the browser refused the last preview
    let startX = 0, startY = 0, lastX = 0;
    let trail  = [];         // recent moves, for swipe speed

    const letGo = () => {
        clearTimeout(holdTimer);
        if (!held) return;
        held.classList.remove('is-playing');
        held = null;
        player.stop();
    };

    const hold = (card) => {
        held = card;
        card.classList.add('is-playing');
        if (!card.getAttribute('data-audio')) return;   // no cue: title only
        blocked = false;
        setHint(hintText);
        player.play(card, () => {
            blocked = true;
            setHint('Tap once for sound, then hold');
        });
    };

    const press = (x, y, target) => {
        release();               // clear anything a lost "end" event left behind
        pressed = true;
        startX  = lastX = x;
        startY  = y;
        trail   = [];
        marquee.stop();
        const card = target.closest('.credit-card');
        if (card) holdTimer = setTimeout(() => hold(card), HOLD_MS);
    };

    /* Returns true while the gesture is ours, false if the page may scroll. */
    const move = (x, y) => {
        if (!pressed) return false;
        if (!dragging) {
            const dx = Math.abs(x - startX);
            const dy = Math.abs(y - startY);
            if (Math.max(dx, dy) <= (held ? WOBBLE_PX : SLOP_PX)) return !!held || dx > dy;
            if (!held && dy > dx) {          // scrolling the page
                clearTimeout(holdTimer);
                pressed = false;
                return false;
            }
            letGo();
            dragging = true;
            strip.classList.add('is-dragging');
            marquee.dragStart();
        }
        marquee.moveBy(x - lastX);
        lastX = x;
        trail.push({ x, t: performance.now() });
        if (trail.length > 20) trail.shift();
        return true;
    };

    const release = () => {
        pressed = false;
        letGo();
        if (!dragging) return;
        dragging = false;
        strip.classList.remove('is-dragging');
        const now   = performance.now();
        const moves = trail.filter(m => now - m.t < 100);
        const speed = moves.length > 1
            ? (lastX - moves[0].x) / Math.max(now - moves[0].t, 1)
            : 0;
        marquee.dragEnd(Math.max(-3, Math.min(3, speed)));
    };

    /* Fingers use touch events, not pointer events: iOS Safari cancels the
       pointer as soon as a sideways swipe drifts, and sometimes never reports
       that it ended. preventDefault() on touchmove claims the swipe reliably. */
    strip.addEventListener('touchstart', (e) => {
        if (e.touches.length > 1) { release(); return; }
        press(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }, { passive: true });
    strip.addEventListener('touchmove', (e) => {
        const t = e.touches[0];
        if (move(t.clientX, t.clientY) && e.cancelable) e.preventDefault();
    }, { passive: false });
    strip.addEventListener('touchend', () => {
        release();
        if (blocked) player.unlock();
    });
    strip.addEventListener('touchcancel', release);

    // Mouse
    strip.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        press(e.clientX, e.clientY, e.target);
    });
    window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); });
    window.addEventListener('pointerup',     (e) => { if (e.pointerType !== 'touch') release(); });
    window.addEventListener('pointercancel', (e) => { if (e.pointerType !== 'touch') release(); });

    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });

    // Two-finger sideways swipe on a trackpad
    strip.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        marquee.stop();
        marquee.moveBy(-e.deltaX);
    }, { passive: false });

    strip.addEventListener('dragstart',   (e) => e.preventDefault());
    strip.addEventListener('contextmenu', (e) => { if (isTouchFirst()) e.preventDefault(); });

    /* Unlock sound as early as the browser allows: on the first mouse press or
       finished tap anywhere on the page. A phone visitor whose very first touch
       is a hold gets the hint instead. */
    const unlockOnce = (e) => {
        if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
        document.removeEventListener('pointerdown', unlockOnce, true);
        document.removeEventListener('click',       unlockOnce, true);
        player.unlock();
        setHint(blocked ? 'Sound is on. Hold again' : hintText);
    };
    document.addEventListener('pointerdown', unlockOnce, true);
    document.addEventListener('click',       unlockOnce, true);
}

/* ============================================
   Scroll Progress Bar
   ============================================ */
function initScrollProgress() {
    const bar = document.getElementById('scroll-progress');
    if (!bar) return;

    window.addEventListener('scroll', () => {
        const scrollTop  = window.scrollY;
        const docHeight  = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width  = (docHeight > 0 ? (scrollTop / docHeight) * 100 : 0) + '%';
    }, { passive: true });
}
