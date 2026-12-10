'use strict';
(() => {
  const data = window.WEDDING_DATA || {};
  const $ = id => document.getElementById(id);
  const groom = String(data.groomName || 'Chú rể');
  const bride = String(data.brideName || 'Cô dâu');
  const invitationDate = data.receptionDate || data.weddingDate || '2027-03-18';
  const groomShort = String(data.groomShortName || groom);
  const brideShort = String(data.brideShortName || bride);
  document.querySelectorAll('[data-groom-short]').forEach(el => { el.textContent = groomShort; });
  document.querySelectorAll('[data-bride-short]').forEach(el => { el.textContent = brideShort; });
  document.querySelectorAll('[data-groom]').forEach(el => { el.textContent = groom; });
  document.querySelectorAll('[data-bride]').forEach(el => { el.textContent = bride; });
  const named = groom !== 'Chú rể' && bride !== 'Cô dâu';
  if (named) {
    document.title = `${groomShort} và ${brideShort} | Thiệp mời cưới`;
    document.querySelector('meta[property="og:title"]').content = document.title;
  }
  const guest = new URLSearchParams(location.search).get('to');
  if (guest && guest.trim()) $('guest-name').textContent = guest.trim().slice(0, 90);
  if (data.address) $('venue-address').textContent = data.address;
  if (data.receptionTime) {
    $('venue-time').textContent = `Đón khách: ${data.receptionTime}`;
    $('venue-time').hidden = false;
    $('venue-time-note').hidden = true;
  }
  for (const side of ['groom', 'bride']) {
    const place = data.locations && data.locations[side];
    if (!place) continue;
    if (typeof place.mapUrl === 'string' && /^https:\/\//.test(place.mapUrl)) $('map-' + side).href = place.mapUrl;
  }
  if (data.rsvpUrl) $('rsvp-external').href = data.rsvpUrl;
  if ($('rsvp-frame')) {
    if (data.rsvpEmbedUrl) $('rsvp-frame').src = data.rsvpEmbedUrl;
    $('rsvp-frame').addEventListener('load', () => { $('form-loading').hidden = true; });
  }

  const motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ready');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: .08 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  } else document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));

  let opened = false;
  const cover = $('opening');
  const content = $('page-content');
  function openInvitation() {
    if (opened) return;
    opened = true;
    // Start inside the guest's click/key gesture, before the envelope animation.
    if (window.WeddingMusic) window.WeddingMusic.start();
    cover.classList.add('is-opening');
    window.setTimeout(() => {
      cover.classList.add('is-open');
      cover.setAttribute('aria-hidden', 'true');
      content.inert = false;
      document.body.classList.remove('cover-open');
      window.scrollTo({ top: 0, behavior: 'auto' });
      $('hero-title').setAttribute('tabindex', '-1');
      $('hero-title').focus({ preventScroll: true });
      window.setTimeout(() => { cover.hidden = true; }, motionReduced ? 0 : 650);
    }, motionReduced ? 0 : 650);
  }
  if (location.hash) {
    opened = true; cover.hidden = true; cover.setAttribute('aria-hidden', 'true');
    if (window.WeddingMusic) window.WeddingMusic.showControl();
  } else {
    content.inert = true;
    document.body.classList.add('cover-open');
    $('open-invitation').focus({ preventScroll: true });
  }
  $('open-invitation').addEventListener('click', openInvitation);
  $('open-invitation-text').addEventListener('click', openInvitation);
  cover.addEventListener('keydown', event => {
    if (event.key === 'Escape') openInvitation();
    if (event.key === 'Tab') {
      const first = $('open-invitation'); const last = $('open-invitation-text');
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  function daysUntil(dateText, now = new Date()) {
    const date = new Date(`${dateText}T00:00:00+07:00`);
    if (Number.isNaN(date.getTime())) return null;
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: data.timeZone || 'Asia/Ho_Chi_Minh', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(now);
    const p = Object.fromEntries(parts.map(v => [v.type, v.value]));
    const [y,m,d] = dateText.split('-').map(Number);
    return Math.round((Date.UTC(y,m-1,d) - Date.UTC(+p.year,+p.month-1,+p.day)) / 86400000);
  }
  const remaining = daysUntil(invitationDate);
  if (remaining > 0) {
    $('countdown').replaceChildren(document.createTextNode('Chỉ còn '));
    const strong = document.createElement('strong'); strong.textContent = `${remaining} ngày`;
    $('countdown').append(strong, document.createTextNode(' đến ngày mời tiệc.'));
  } else if (remaining === 0) $('countdown').textContent = 'Hôm nay là ngày mời tiệc. Hẹn gặp bạn!';
  else if (remaining !== null) $('countdown').textContent = 'Cảm ơn bạn đã là một phần của ngày hạnh phúc.';

  function escapeCalendar(value) { return String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }
  function calendarText() {
    const [y,m,d] = invitationDate.split('-').map(Number);
    const next = new Date(Date.UTC(y,m-1,d+1)).toISOString().slice(0,10).replace(/-/g,'');
    const date = invitationDate.replace(/-/g,'');
    const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ngay Chung Doi//Wedding Invitation//VI','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:reception-${date}@invitation.local`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${date}`,`DTEND;VALUE=DATE:${next}`,`SUMMARY:${escapeCalendar(`Tiệc cưới ${groom} và ${bride}`)}`,`LOCATION:${escapeCalendar(data.address || data.province || 'Thanh Hóa')}`,`DESCRIPTION:${escapeCalendar('Mời tiệc 18/03/2027 (11/02 năm Đinh Mùi âm lịch). Lễ thành hôn 19/03/2027 (12/02 năm Đinh Mùi âm lịch). Giờ đón khách theo thiệp. Xác nhận tham dự: ' + (data.rsvpUrl || ''))}`,'END:VEVENT','END:VCALENDAR',''].join('\r\n');
  }
  $('calendar-link').addEventListener('click', event => {
    event.preventDefault();
    const file = new Blob(['\uFEFF', calendarText()], {type:'text/calendar;charset=utf-8'});
    const url = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = url; a.download = 'tiec-cuoi-tung-trang-18-03-2027.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const galleryGrid = $('gallery-grid');
  const galleryPrev = $('gallery-prev');
  const galleryNext = $('gallery-next');
  const galleryViewer = $('gallery-viewer');
  const galleryFullImage = $('gallery-full-image');

  function openGalleryImage(image) {
    galleryFullImage.src = image.currentSrc || image.src;
    galleryFullImage.alt = image.alt;
    galleryViewer.showModal();
  }

  const galleryItems = Array.isArray(data.gallery) ? data.gallery.slice(0, 20) : [];
  for (const [index, item] of galleryItems.entries()) {
    const src = typeof item?.src === 'string' ? item.src.trim() : '';
    if (src) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gallery-frame gallery-photo';
      const image = document.createElement('img');
      image.src = src;
      image.alt = item.alt || `Ảnh cưới số ${index + 1}`;
      image.style.objectPosition = item.position || '50% 50%';
      image.loading = 'lazy';
      image.decoding = 'async';
      button.setAttribute('aria-label', `Mở ảnh lớn: ${image.alt}`);
      button.addEventListener('click', () => openGalleryImage(image));
      button.append(image);
      galleryGrid.append(button);
      continue;
    }

    const frame = document.createElement('div');
    frame.className = 'gallery-frame gallery-placeholder';
    const ornament = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ornament.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#rings');
    ornament.append(use);
    const title = document.createElement('span');
    title.className = 'gallery-slot-title';
    title.textContent = item?.label || `Ảnh ${index + 1}`;
    frame.append(ornament, title);
    galleryGrid.append(frame);
  }

  function updateGalleryButtons() {
    const end = galleryGrid.scrollWidth - galleryGrid.clientWidth;
    galleryPrev.disabled = galleryGrid.scrollLeft <= 1;
    galleryNext.disabled = galleryGrid.scrollLeft >= end - 1;
  }

  function scrollGallery(direction) {
    const first = galleryGrid.firstElementChild;
    if (!first) return;
    const gap = parseFloat(window.getComputedStyle(galleryGrid).columnGap) || 0;
    const distance = first.getBoundingClientRect().width + gap;
    galleryGrid.scrollBy({left: direction * distance, behavior: motionReduced ? 'auto' : 'smooth'});
  }

  galleryPrev.addEventListener('click', () => scrollGallery(-1));
  galleryNext.addEventListener('click', () => scrollGallery(1));
  galleryGrid.addEventListener('scroll', updateGalleryButtons, {passive: true});
  galleryGrid.addEventListener('pointerdown', () => galleryGrid.setAttribute('data-pointer-focus', ''));
  document.addEventListener('keydown', () => {
    galleryGrid.removeAttribute('data-pointer-focus');
  });
  window.addEventListener('resize', updateGalleryButtons);
  $('gallery-close').addEventListener('click', () => galleryViewer.close());
  galleryViewer.addEventListener('click', event => {
    if (event.target === galleryViewer) galleryViewer.close();
  });
  galleryViewer.addEventListener('close', () => galleryFullImage.removeAttribute('src'));

  $('gallery-section').hidden = galleryItems.length === 0;
  $('mobile-gallery-link').hidden = $('gallery-section').hidden;
  updateGalleryButtons();
  const sectionNav = $('mobile-section-nav');
  const mobileLayout = window.matchMedia('(max-width: 800px)');
  const sectionLinks = Array.from(sectionNav.querySelectorAll('a'), link => ({
    link,
    section: $(link.hash.slice(1))
  })).filter(({section}) => section && !section.hidden);
  let currentSectionLink = sectionLinks[0].link;
  let sectionFrame = 0;

  function updateSectionNav() {
    sectionFrame = 0;
    if (!mobileLayout.matches) return;
    const readingLine = 32;
    let next = sectionLinks[0].link;
    for (const {link, section} of sectionLinks) {
      if (section.getBoundingClientRect().top > readingLine) break;
      next = link;
    }
    if (currentSectionLink === next) return;
    currentSectionLink.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'location');
    currentSectionLink = next;
  }
  function scheduleSectionNav() {
    if (mobileLayout.matches && !sectionFrame) {
      sectionFrame = window.requestAnimationFrame(updateSectionNav);
    }
  }
  window.addEventListener('scroll', scheduleSectionNav, {passive: true});
  window.addEventListener('resize', scheduleSectionNav);
  scheduleSectionNav();

  document.querySelectorAll('[data-copy-account]').forEach(button => {
    const originalLabel = button.textContent;
    button.addEventListener('click', async () => {
      const number = button.dataset.copyAccount;
      try {
        await navigator.clipboard.writeText(number);
        button.textContent = 'Đã sao chép';
        document.getElementById('gift-copy-status').textContent = 'Đã sao chép số tài khoản.';
        window.setTimeout(() => { button.textContent = originalLabel; }, 2200);
      } catch (_) {
        document.getElementById('gift-copy-status').textContent = 'Bạn có thể chạm giữ số tài khoản để sao chép.';
      }
    });
  });
  window.WeddingUtils = Object.freeze({ daysUntil, calendarText });
})();
