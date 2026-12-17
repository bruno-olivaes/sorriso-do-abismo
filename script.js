// Animações ao rolar + Rastreamento Meta Pixel + Propagação de UTMs para Kiwify
document.addEventListener('DOMContentLoaded', () => {
    const fadeElements = document.querySelectorAll('.fade-in-up');

    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.15
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);

    fadeElements.forEach(el => {
        observer.observe(el);
    });

    // Propagação automática de parâmetros UTM / fbclid / src para o checkout Kiwify
    const kiwifyLinks = document.querySelectorAll('a[href*="pay.kiwify.com.br"]');
    try {
        const incomingParams = new URLSearchParams(window.location.search);
        if ([...incomingParams.keys()].length > 0) {
            kiwifyLinks.forEach(link => {
                const targetUrl = new URL(link.href);
                incomingParams.forEach((value, key) => {
                    if (value && !targetUrl.searchParams.has(key)) {
                        targetUrl.searchParams.set(key, value);
                    }
                });
                if (!targetUrl.searchParams.has('src')) {
                    const srcFallback = incomingParams.get('utm_content') || incomingParams.get('utm_campaign');
                    if (srcFallback) {
                        targetUrl.searchParams.set('src', srcFallback);
                    }
                }
                link.href = targetUrl.toString();
            });
        }
    } catch (_) {
        // Mantém o href original caso o navegador restrinja URLSearchParams
    }

    // Dispara ViewContent ao chegar na seção da oferta (#checkout)
    const checkoutSection = document.getElementById('checkout');
    if (checkoutSection) {
        let viewContentSent = false;
        const checkoutObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting && !viewContentSent) {
                    viewContentSent = true;
                    if (typeof window.fbq === 'function') {
                        window.fbq('track', 'ViewContent', {
                            content_name: 'O Sorriso do Abismo',
                            content_type: 'product',
                            value: 37.0,
                            currency: 'BRL'
                        });
                    }
                    obs.disconnect();
                }
            });
        }, { threshold: 0.25 });
        checkoutObserver.observe(checkoutSection);
    }

    // Dispara InitiateCheckout ao clicar no botão de compra Kiwify
    kiwifyLinks.forEach(link => {
        link.addEventListener('click', () => {
            if (typeof window.fbq === 'function') {
                window.fbq('track', 'InitiateCheckout', {
                    content_name: 'O Sorriso do Abismo',
                    content_type: 'product',
                    num_items: 1,
                    value: 37.0,
                    currency: 'BRL'
                });
            }
        });
    });

    // Lightbox interativo para ampliar páginas reais do livro
    const lightbox = document.getElementById('page-lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    const lbClose = document.getElementById('lightbox-close');
    const lbBackdrop = document.getElementById('lightbox-backdrop');

    const closeLightbox = () => {
        if (!lightbox) return;
        lightbox.classList.remove('open');
        lightbox.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
    };

    document.querySelectorAll('.page-thumb').forEach(card => {
        card.addEventListener('click', () => {
            if (!lightbox || !lbImg || !lbCap) return;
            const fullSrc = card.getAttribute('data-full') || '';
            const caption = card.getAttribute('data-caption') || '';
            if (!fullSrc) return;
            lbImg.src = fullSrc;
            lbCap.textContent = caption;
            lightbox.classList.add('open');
            lightbox.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        });
    });

    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbBackdrop) lbBackdrop.addEventListener('click', closeLightbox);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeLightbox();
    });

    // Barra fixa discreta de conversão (aparece após o Hero e some quando #checkout está visível)
    const stickyBar = document.getElementById('sticky-cta-bar');
    const heroEl = document.getElementById('home');
    if (stickyBar && heroEl) {
        let pastHero = false;
        let inCheckout = false;
        const syncSticky = () => {
            const show = pastHero && !inCheckout;
            stickyBar.classList.toggle('visible', show);
            stickyBar.setAttribute('aria-hidden', show ? 'false' : 'true');
        };
        const heroObs = new IntersectionObserver((entries) => {
            pastHero = !entries[0].isIntersecting;
            syncSticky();
        }, { threshold: 0.1 });
        heroObs.observe(heroEl);

        if (checkoutSection) {
            const chkObs = new IntersectionObserver((entries) => {
                inCheckout = entries[0].isIntersecting;
                syncSticky();
            }, { threshold: 0.15 });
            chkObs.observe(checkoutSection);
        }
    }
});
