/**
 * Pupathee M - Portfolio Interactive JavaScript
 * Includes Antigravity WebGL Background, Typing Animation, Scroll Reveal, Project Filtering, and Toast Alerts
 */

document.addEventListener('DOMContentLoaded', () => {
  // 0. Antigravity WebGL Background Animation & Theme Toggle
  const antigravityBg = id('antigravity-bg');
  let antigravityController = null;
  const savedTheme = localStorage.getItem('portfolio-theme');
  const initialTheme = savedTheme === 'light' ? 'light' : 'dark';
  if (initialTheme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  }

  if (antigravityBg && typeof window.createAntigravity === 'function') {
    antigravityController = window.createAntigravity(antigravityBg, {
      colors: ['#3b2c7a', '#346d7b', '#448265'],
      count: 500,
      magnetRadius: 9,
      ringRadius: 2,
      particleSize: 0.55,
      autoAnimate: true,
      colorSpeed: 0.06,
      particleShape: 'sphere',
      lightMode: true
    });
  }

  const themeToggleBtn = id('theme-toggle');
  if (themeToggleBtn) {
    const syncThemeButton = isLight => {
      themeToggleBtn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
      themeToggleBtn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
    };
    syncThemeButton(initialTheme === 'light');

    themeToggleBtn.addEventListener('click', () => {
      const nextLight = document.documentElement.getAttribute('data-theme') !== 'light';
      if (nextLight) {
        document.documentElement.setAttribute('data-theme', 'light');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      localStorage.setItem('portfolio-theme', nextLight ? 'light' : 'dark');
      syncThemeButton(nextLight);
      antigravityController?.update({ lightMode: true });
    });
  }

  // 0b. Electric Border (Profile Image) & Star Borders (CTAs & Key Cards)
  const heroElectric = id('hero-electric-border');
  if (heroElectric && typeof window.createElectricBorder === 'function') {
    window.createElectricBorder(heroElectric, {
      colors: ['#06b6d4', '#8b5cf6', '#c4b5fd'],
      speed: 1.15,
      strands: 3,
      chaos: 0.9,
      glow: 14,
      padding: 28,
      borderRadius: 36,
      interactive: true
    });
  }

  if (typeof window.createStarBorder === 'function') {
    document.querySelectorAll('.btn').forEach(btn => {
      window.createStarBorder(btn, {
        color: '#38bdf8',
        secondaryColor: '#a855f7',
        stars: 2,
        speed: 0.24,
        trailLength: 0.2,
        hover: 'lap',
        clickPulse: true,
        thickness: 2
      });
    });

    document
      .querySelectorAll(
        '.about-card-widget, .experience-card, .tree-leaf, .detail-card, .skill-card, .project-card, .cert-card, .resume-banner, .contact-wrapper'
      )
      .forEach((card, index) => {
        window.createStarBorder(card, {
          color: index % 2 === 0 ? '#8b5cf6' : '#06b6d4',
          secondaryColor: index % 2 === 0 ? '#06b6d4' : '#6366f1',
          stars: 2,
          speed: 0.085,
          trailLength: 0.14,
          direction: index % 2 === 0 ? 'clockwise' : 'counterclockwise',
          hover: 'brighten',
          clickPulse: true,
          thickness: 1.6
        });
      });
  }

  // 1. Dynamic Typing Effect for Hero Subtitle
  const roles = [
    'Full-Stack Developer',
    'AI Enthusiast',
    'IT Scholar',
    'Problem Solver'
  ];
  const dynamicRoleElement = document.getElementById('dynamic-role');
  let roleIndex = 0;
  let charIndex = 0;
  let isDeleting = false;
  let typingSpeed = 100;

  function typeEffect() {
    if (!dynamicRoleElement) return;

    const currentRole = roles[roleIndex];
    if (isDeleting) {
      dynamicRoleElement.textContent = currentRole.substring(0, charIndex - 1);
      charIndex--;
      typingSpeed = 50;
    } else {
      dynamicRoleElement.textContent = currentRole.substring(0, charIndex + 1);
      charIndex++;
      typingSpeed = 100;
    }

    if (!isDeleting && charIndex === currentRole.length) {
      isDeleting = true;
      typingSpeed = 2000; // Pause at full text
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      roleIndex = (roleIndex + 1) % roles.length;
      typingSpeed = 400; // Pause before typing next word
    }

    setTimeout(typeEffect, typingSpeed);
  }

  typeEffect();

  // 3. Scroll Reveal Observer
  const revealElements = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
        }
      });
    },
    { threshold: 0.15 }
  );

  revealElements.forEach((el) => revealObserver.observe(el));

  // 4. Header Styling & Active Navigation Link Scrollspy
  const topbar = id('main-header');
  const navLinks = document.querySelectorAll('.nav-links a');
  const sections = document.querySelectorAll('section');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      topbar?.classList.add('scrolled');
    } else {
      topbar?.classList.remove('scrolled');
    }

    // Scrollspy
    let currentSectionId = '';
    sections.forEach((section) => {
      const sectionTop = section.offsetTop - 120;
      const sectionHeight = section.offsetHeight;
      if (window.scrollY >= sectionTop && window.scrollY < sectionTop + sectionHeight) {
        currentSectionId = section.getAttribute('id');
      }
    });

    if (currentSectionId) {
      navLinks.forEach((link) => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${currentSectionId}`) {
          link.classList.add('active');
        }
      });
    }
  });

  // 5. Mobile Navigation Toggle
  const menuToggle = id('menu-toggle');
  const navLinksContainer = id('nav-links');

  if (menuToggle && navLinksContainer) {
    menuToggle.addEventListener('click', () => {
      menuToggle.classList.toggle('active');
      navLinksContainer.classList.toggle('show');
    });

    // Close menu when clicking link
    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('active');
        navLinksContainer.classList.remove('show');
      });
    });
  }

  // 6. Project Category Filter Tabs
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      projectCards.forEach((card) => {
        const cardCategory = card.getAttribute('data-category');
        if (filterValue === 'all' || filterValue === cardCategory) {
          card.style.display = 'flex';
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, 50);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(20px)';
          setTimeout(() => {
            card.style.display = 'none';
          }, 300);
        }
      });
    });
  });

  // 7. Copy Email Toast Alert
  const copyEmailBtn = id('copy-email-btn');
  const toast = id('toast');
  const toastMessage = id('toast-message');

  function showToast(msg) {
    if (!toast || !toastMessage) return;
    toastMessage.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3500);
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      const email = copyEmailBtn.getAttribute('data-email');
      if (navigator.clipboard) {
        navigator.clipboard.writeText(email).then(() => {
          showToast('Email pupatheemythili@gmail.com copied!');
        });
      } else {
        showToast('Email: pupatheemythili@gmail.com');
      }
    });
  }

  // 8. Back to Top Button
  const backToTopBtn = id('back-to-top');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      backToTopBtn?.classList.add('visible');
    } else {
      backToTopBtn?.classList.remove('visible');
    }
  });

  backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 9. Auto-update Year in Footer
  const yearSpan = id('year-span');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }

  function id(elementId) {
    return document.getElementById(elementId);
  }
});
