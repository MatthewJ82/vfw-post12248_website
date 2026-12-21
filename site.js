/* VFW Post 12248 – shared site script */
(function () {
  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.querySelector('nav.main');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Mark current page in the nav
  var here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('nav.main a').forEach(function (a) {
    if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
  });

  // Contact form: send in the background, then show our own thank-you page
  var form = document.getElementById('contact-form');

  // Pre-fill the form when arriving from a topic link, e.g. contact.html?topic=auxiliary
  var topics = {
    auxiliary: {
      subject: 'VFW Auxiliary inquiry from vfwpost12248.org',
      message: "I'm interested in joining the VFW Auxiliary at Post 12248. Please contact me with more information.\n\n"
    }
  };
  var topic = topics[new URLSearchParams(location.search).get('topic')];
  if (form && topic) {
    var subj = document.getElementById('subject');
    var msg = document.getElementById('message');
    if (subj) subj.value = topic.subject;
    if (msg && !msg.value) msg.value = topic.message;
  }
  if (form && window.fetch && window.FormData) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var status = document.getElementById('form-status');
      var btn = form.querySelector('button[type=submit]');
      if (btn) btn.disabled = true;
      if (status) status.textContent = 'Sending…';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (r) {
          if (r.ok) { location.href = 'thanks.html'; return; }
          return r.json().then(function (d) { throw new Error((d.errors || []).map(function (e) { return e.message; }).join(', ') || 'Send failed'); });
        })
        .catch(function (err) {
          if (btn) btn.disabled = false;
          if (status) status.textContent = 'Sorry, the message could not be sent (' + err.message + '). Please email or call the Post.';
        });
    });
  }

  // Footer year
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var longMonths = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function parseDate(s) { // "YYYY-MM-DD" -> local Date at midnight
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  // News: list (data-news="N") or single story (news.html?story=id)
  var newsTargets = document.querySelectorAll('[data-news]');
  var storyTarget = document.querySelector('[data-story]');
  if (newsTargets.length || storyTarget) {
    fetch('news.json', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var items = (data.news || []).slice().sort(function (a, b) { return parseDate(b.date) - parseDate(a.date); });
        var storyId = new URLSearchParams(location.search).get('story');

        if (storyTarget && storyId) {
          var n = items.filter(function (x) { return x.id === storyId; })[0];
          if (!n) { storyTarget.innerHTML = '<p class="no-events">That story could not be found.</p><p><a href="news.html">All news &rarr;</a></p>'; return; }
          var d = parseDate(n.date);
          document.title = n.title + ' – VFW Post 12248';
          // Give each story its own search description and official address
          var md = document.querySelector('meta[name="description"]');
          if (md && n.summary) md.setAttribute('content', n.summary);
          var canon = document.querySelector('link[rel="canonical"]');
          if (!canon) { canon = document.createElement('link'); canon.rel = 'canonical'; document.head.appendChild(canon); }
          canon.href = 'https://www.vfwpost12248.org/news?story=' + encodeURIComponent(n.id);
          var t = document.querySelector('.page-title h1'); if (t) t.textContent = n.title;
          var sub = document.querySelector('.page-title p'); if (sub) sub.textContent = longMonths[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
          storyTarget.innerHTML =
            (n.image ? '<figure class="figure" style="margin:0 0 24px"><img src="' + esc(n.image) + '" alt="' + esc(n.caption || '') + '" onerror="this.parentNode.style.display=\'none\'">' +
              (n.caption ? '<figcaption>' + esc(n.caption) + '</figcaption>' : '') + '</figure>' : '') +
            '<div class="story">' + (n.full || '<p>' + esc(n.summary || '') + '</p>') + '</div>' +
            '<p style="margin-top:28px"><a class="btn blue" href="news.html">&larr; All news</a></p>';
          newsTargets.forEach(function (x) { x.parentNode.removeChild(x); });
          return;
        }

        newsTargets.forEach(function (t) {
          var limit = parseInt(t.getAttribute('data-news'), 10) || 0;
          var list = limit ? items.slice(0, limit) : items;
          if (!list.length) { t.innerHTML = '<p class="no-events">No news posted yet.</p>'; return; }
          t.innerHTML = list.map(function (n) {
            var d = parseDate(n.date);
            var href = n.link ? n.link : 'news.html?story=' + encodeURIComponent(n.id || '');
            return '<article class="news-item">' +
              '<div class="news-date">' + longMonths[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() + '</div>' +
              '<h3><a href="' + esc(href) + '">' + esc(n.title) + '</a></h3>' +
              (n.summary ? '<p>' + esc(n.summary) + '</p>' : '') +
              '<p><a href="' + esc(href) + '">Read more &rarr;</a></p>' +
              '</article>';
          }).join('');
        });
      })
      .catch(function () {
        newsTargets.forEach(function (t) { t.innerHTML = '<p class="no-events">News could not be loaded.</p>'; });
        if (storyTarget) storyTarget.innerHTML = '<p class="no-events">News could not be loaded.</p>';
      });
  }

  // Events: load events.json into any element with data-events
  var targets = document.querySelectorAll('[data-events]');
  var scheduleTargets = document.querySelectorAll('[data-recurring]');
  if (!targets.length && !scheduleTargets.length) return;

  // Recurring events: turn a rule like "3rd Thursday" (monthly) or "Thursday" (weekly)
  // into real dates, from today through the next "showMonths" months (default 3).
  var dayNames = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
  var ordinals = { '1st': 1, 'first': 1, '2nd': 2, 'second': 2, '3rd': 3, 'third': 3, '4th': 4, 'fourth': 4, '5th': 5, 'fifth': 5, 'last': -1 };
  function ymd(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function expandRecurring(r) {
    var words = String(r.every || '').toLowerCase().trim().split(/\s+/);
    var weekday = dayNames.indexOf(words[words.length - 1]);
    if (weekday < 0) return [];
    var nth = words.length > 1 ? ordinals[words[0]] : 0; // 0 = weekly
    if (words.length > 1 && !nth) return [];
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var from = r.start ? parseDate(r.start) : today; if (from < today) from = today;
    var until = new Date(today.getFullYear(), today.getMonth() + (parseInt(r.showMonths, 10) || 3) + 1, 0);
    if (r.end && parseDate(r.end) < until) until = parseDate(r.end);
    var skip = r.skip || [];
    var dates = [];
    if (!nth) {
      var d = new Date(from); d.setDate(d.getDate() + ((weekday - d.getDay() + 7) % 7));
      for (; d <= until; d.setDate(d.getDate() + 7)) dates.push(new Date(d));
    } else {
      for (var m = new Date(from.getFullYear(), from.getMonth(), 1); m <= until; m.setMonth(m.getMonth() + 1)) {
        var x;
        if (nth > 0) {
          x = new Date(m.getFullYear(), m.getMonth(), 1);
          x.setDate(1 + ((weekday - x.getDay() + 7) % 7) + (nth - 1) * 7);
          if (x.getMonth() !== m.getMonth()) continue; // e.g. no 5th Thursday this month
        } else {
          x = new Date(m.getFullYear(), m.getMonth() + 1, 0);
          x.setDate(x.getDate() - ((x.getDay() - weekday + 7) % 7));
        }
        if (x >= from && x <= until) dates.push(x);
      }
    }
    return dates.filter(function (d) { return skip.indexOf(ymd(d)) < 0; }).map(function (d) {
      return { date: ymd(d), title: r.title, time: r.time, location: r.location, description: r.description, image: r.image };
    });
  }
  function renderSchedule(list, target) {
    if (!list.length) return; // keep whatever is written in the page
    target.innerHTML = list.map(function (r) {
      var every = String(r.every || '').trim();
      var when = r.schedule || (/\s/.test(every) ? every + ' of every month' : 'Every ' + every);
      return '<li><strong>' + esc(r.title) + '</strong> ' + esc(when + (r.time ? ', ' + r.time : '')) + '</li>';
    }).join('');
  }

  // Each event gets an id like "event-2026-12-14-charlotte-hall-veterans-home-support-donation-drive"
  // so the home page can link straight to it on the Events page.
  // Turn plain-text phone numbers like 301-645-8712 or (410) 535-0291 into tap-to-call links.
  function linkPhones(html) {
    return html.replace(/(\(?\b\d{3}\)?[-.\s]?\d{3}[-.]\d{4}\b)/g, function (m) {
      return '<a href="tel:+1' + m.replace(/\D/g, '') + '">' + m + '</a>';
    });
  }

  function eventId(e) {
    return 'event-' + e.date + '-' + String(e.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }

  function render(list, target) {
    var limit = parseInt(target.getAttribute('data-events'), 10) || 0;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var upcoming = list
      .filter(function (e) { return e.date && parseDate(e.endDate || e.date) >= today; })
      .sort(function (a, b) { return parseDate(a.date) - parseDate(b.date); });
    if (limit) upcoming = upcoming.slice(0, limit);

    if (!upcoming.length) {
      target.innerHTML = '<p class="no-events">No upcoming events posted yet. Check back soon, or call the Post.</p>';
      return;
    }
    target.innerHTML = upcoming.map(function (e) {
      var d = parseDate(e.date);
      var end = e.endDate ? parseDate(e.endDate) : null;
      var dayLabel = String(d.getDate());
      var monthLabel = months[d.getMonth()];
      if (end && end > d) {
        // Same month: "OCT" over "2–4". Across months: "OCT–NOV" over "30–1".
        dayLabel = d.getDate() + '\u2013' + end.getDate();
        if (end.getMonth() !== d.getMonth() || end.getFullYear() !== d.getFullYear()) {
          monthLabel = months[d.getMonth()] + '\u2013' + months[end.getMonth()];
        }
      }
      var meta = [];
      if (e.time) meta.push(e.time);
      if (e.location) meta.push(e.location);
      var id = eventId(e);
      var title = limit ? '<a href="events.html#' + id + '">' + esc(e.title) + '</a>' : esc(e.title);
      return '<article class="event"' + (limit ? '' : ' id="' + id + '"') + '>' +
        '<div class="date' + (end && end > d ? ' multi' : '') + '"><span class="m">' + monthLabel + '</span><span class="d">' + dayLabel + '</span></div>' +
        '<div><h3>' + title + '</h3>' +
        (meta.length ? '<div class="meta">' + esc(meta.join(' · ')) + '</div>' : '') +
        (e.description ? '<p>' + linkPhones(esc(e.description)).replace(/\n/g, '<br>') + '</p>' : '') + // \n in events.json = line break
        // Optional list of locations: name, address (\n between lines) and hours; the address links to Google Maps.
        (e.locations && e.locations.length && !limit ? '<div class="event-locs">' + e.locations.map(function (l) {
          var addr = String(l.address || '');
          var q = encodeURIComponent(((l.name ? l.name + ', ' : '') + addr).replace(/\n/g, ', '));
          return '<div class="event-loc">' +
            (l.name ? '<strong>' + esc(l.name) + '</strong>' : '') +
            (addr ? '<a href="https://www.google.com/maps/search/?api=1&amp;query=' + q + '" target="_blank" rel="noopener">' + esc(addr).replace(/\n/g, '<br>') + '</a>' : '') +
            (l.hours ? '<span class="hours">' + linkPhones(esc(l.hours)).replace(/\n/g, '<br>') + '</span>' : '') +
            '</div>';
        }).join('') + '</div>' : '') +
        // Optional photo or flyer: shown on the Events page only (not the home page box). Click opens full size.
        (e.image && !limit ? '<a class="event-img" href="' + esc(e.image) + '" target="_blank" rel="noopener">' +
          '<img src="' + esc(e.image) + '" alt="' + esc(e.imageAlt || e.title) + '" loading="lazy" onerror="this.parentNode.style.display=\'none\'"></a>' : '') +
        '</div></article>';
    }).join('');
  }

  fetch('events.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var recurring = data.recurring || [];
      var all = (data.events || []).slice();
      recurring.forEach(function (r) { all = all.concat(expandRecurring(r)); });
      targets.forEach(function (t) { render(all, t); });
      // Arrived from a home page link? Scroll to that event and highlight it briefly.
      var hash = decodeURIComponent(location.hash.slice(1));
      var hit = hash && document.getElementById(hash);
      if (hit) {
        var jump = function () { hit.scrollIntoView({ block: 'start' }); };
        jump();
        // Flyers above it can finish loading after the jump and push it down; jump again once they have.
        document.querySelectorAll('.event-img img').forEach(function (img) {
          if (!img.complete && img.compareDocumentPosition(hit) & Node.DOCUMENT_POSITION_FOLLOWING) {
            img.loading = 'eager';
            img.addEventListener('load', jump, { once: true });
          }
        });
        hit.classList.add('event-highlight');
        setTimeout(function () { hit.classList.remove('event-highlight'); }, 3000);
      }
      scheduleTargets.forEach(function (t) { renderSchedule(recurring, t); });
    })
    .catch(function () {
      targets.forEach(function (t) {
        t.innerHTML = '<p class="no-events">Events could not be loaded. Please call the Post for the latest schedule.</p>';
      });
    });
})();
