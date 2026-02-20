const searchInput = document.getElementById('search');
const filterDiscipline = document.getElementById('filter-discipline');
const filterInstitute = document.getElementById('filter-institute');
const filterAvailability = document.getElementById('filter-availability');
const resultsEl = document.getElementById('results');
const summaryEl = document.getElementById('summary');

let courses = [];

function normalize(text) {
  if (!text) return '';
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function loadData() {
  return fetch('data/courses_plus_playlists.json')
    .then((res) => {
      if (res.ok) return res.json();
      return fetch('data/courses_enriched.json')
        .then((r) => {
          if (r.ok) return r.json();
          return fetch('data/courses_master.json').then((x) => x.json());
        });
    })
    .then((data) => {
      courses = data;
      hydrateFilters();
      render();
    })
    .catch(() => {
      resultsEl.innerHTML = '<div class="empty">No data found.</div>';
    });
}

function uniqueValues(items, fn) {
  const set = new Set();
  items.forEach((item) => {
    const value = fn(item);
    if (Array.isArray(value)) {
      value.forEach((v) => set.add(v));
    } else if (value) {
      set.add(value);
    }
  });
  return Array.from(set).sort();
}

function hydrateFilters() {
  const disciplines = uniqueValues(courses, (c) => c.disciplines || []);
  const institutes = uniqueValues(courses, (c) => c.institute || '');

  disciplines.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    filterDiscipline.appendChild(opt);
  });
  institutes.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    filterInstitute.appendChild(opt);
  });
}

function refreshInstituteOptions(filteredCourses) {
  const current = filterInstitute.value;
  const institutes = uniqueValues(filteredCourses, (c) => c.institute || '');
  filterInstitute.innerHTML = '<option value="">All Institutes</option>';
  institutes.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    filterInstitute.appendChild(opt);
  });
  if (current && institutes.includes(current)) {
    filterInstitute.value = current;
  }
}

function passesFilters(course) {
  const q = normalize(searchInput.value);
  const discipline = filterDiscipline.value;
  const institute = filterInstitute.value;
  const availability = filterAvailability.value;

  const isPlaylistOnly = course.source === 'playlist-only';
  if (!isPlaylistOnly) {
    if (discipline && !(course.disciplines || []).includes(discipline)) return false;
    if (institute && course.institute !== institute) return false;
  }
  if (availability === 'with' && !course.playlist_url) return false;
  if (availability === 'without' && course.playlist_url) return false;

  if (!q) return true;
  const hay = [
    course.course_name,
    course.sme_raw,
    (course.sme_list || []).join(' '),
    course.domain_raw,
    (course.disciplines || []).join(' '),
  ]
    .join(' ');
  return normalize(hay).includes(q);
}

function render() {
  const filtered = courses.filter(passesFilters);
  const filteredForInstitutes = courses.filter((course) => {
    if (course.source === 'playlist-only') return false;
    const discipline = filterDiscipline.value;
    if (discipline && !(course.disciplines || []).includes(discipline)) return false;
    return true;
  });
  refreshInstituteOptions(filteredForInstitutes);
  const playlistOnlyCount = filtered.filter((c) => c.source === 'playlist-only').length;
  const courseCount = filtered.length - playlistOnlyCount;
  summaryEl.textContent = `${courseCount} course runs shown` + (playlistOnlyCount ? ` · ${playlistOnlyCount} playlist-only` : '');
  if (!filtered.length) {
    resultsEl.innerHTML = '<div class="empty">No matching courses.</div>';
    return;
  }

  resultsEl.innerHTML = '';
  filtered.forEach((course) => {
    const card = document.createElement('div');
    card.className = 'card';

    const title = document.createElement('h3');
    title.textContent = course.course_name || 'Untitled';

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = `${course.institute || 'Unknown'} · ${course.term || 'Unknown term'} · ${course.ug_pg || 'UG/PG'}`;

    const tags = document.createElement('div');
    tags.className = 'tags';
    (course.disciplines || []).forEach((d) => {
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.textContent = d;
      tags.appendChild(tag);
    });
    if (course.source === 'playlist-only') {
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.textContent = 'Playlist only';
      tags.appendChild(tag);
    }

    const domain = document.createElement('div');
    domain.className = 'meta';
    domain.textContent = course.domain_raw || '';

    const sme = document.createElement('div');
    sme.className = 'meta';
    sme.textContent = course.sme_raw || '';

    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(tags);
    if (domain.textContent) card.appendChild(domain);
    if (sme.textContent) card.appendChild(sme);

    if (course.playlist_url) {
      const link = document.createElement('a');
      link.className = 'link';
      link.href = course.playlist_url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open playlist';
      card.appendChild(link);
    }

    resultsEl.appendChild(card);
  });
}

['input', 'change'].forEach((evt) => {
  searchInput.addEventListener(evt, render);
  filterDiscipline.addEventListener(evt, render);
  filterInstitute.addEventListener(evt, render);
  filterAvailability.addEventListener(evt, render);
});

loadData();
