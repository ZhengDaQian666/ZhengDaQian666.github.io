const visitorTotal = document.getElementById('visitor-total');
const visitorLocations = document.getElementById('visitor-locations');
const visitorDots = document.getElementById('visitor-dots');
const svgNS = 'http://www.w3.org/2000/svg';

function countryName(code) {
  try { return new Intl.DisplayNames(['en'], {type:'region'}).of(code) || code; }
  catch { return code; }
}

function renderLocations(data) {
  visitorTotal.textContent = Number(data.total || 0).toLocaleString();
  visitorLocations.replaceChildren();
  visitorDots.replaceChildren();
  const places = Array.isArray(data.places) ? data.places : [];
  if (!places.length) {
    const note = document.createElement('p');
    note.textContent = Number(data.total || 0) > 0 ? 'No country information is available for recorded visits yet.' : 'No visit locations yet. The map will fill as people visit.';
    visitorLocations.append(note);
    return;
  }
  for (const place of places) {
    const row = document.createElement('div');
    row.className = 'visitor-location';
    const label = document.createElement('span');
    const region = countryName(place.country);
    label.textContent = place.city && place.city !== 'Unknown' ? `${place.city}, ${region}` : region;
    const count = document.createElement('strong');
    count.textContent = Number(place.visits || 0).toLocaleString();
    row.append(label, count);
    visitorLocations.append(row);

    const lat = place.lat == null ? NaN : Number(place.lat);
    const lon = place.lon == null ? NaN : Number(place.lon);
    if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', ((lon + 180) / 360 * 1000).toFixed(1));
      dot.setAttribute('cy', ((90 - lat) / 180 * 500).toFixed(1));
      dot.setAttribute('r', String(Math.min(12, 5 + Math.sqrt(Number(place.visits || 1)))));
      const title = document.createElementNS(svgNS, 'title');
      title.textContent = `${label.textContent}: ${count.textContent} visits`;
      dot.append(title);
      visitorDots.append(dot);
    }
  }
}

async function loadVisitorMap() {
  if (!visitorTotal || !visitorLocations || !visitorDots) return;
  try {
    let shouldRecord = true;
    try {
      const previous = Number(sessionStorage.getItem('lintao-visit-at') || 0);
      shouldRecord = Date.now() - previous > 30 * 60 * 1000;
    } catch { /* Session storage may be disabled. */ }
    if (shouldRecord) {
      const record = await fetch('https://lintao-song-research.scalyknoll4.chatgpt.site/api/visit', {method:'POST', credentials:'omit', headers:{'content-type':'application/json'}, body:'{}'});
      if (record.ok) {
        try { sessionStorage.setItem('lintao-visit-at', String(Date.now())); } catch { /* Optional storage. */ }
      }
    }
    const response = await fetch('https://lintao-song-research.scalyknoll4.chatgpt.site/api/visitors', {credentials:'omit'});
    if (!response.ok) throw new Error('Visit map unavailable');
    renderLocations(await response.json());
  } catch {
    visitorTotal.textContent = '—';
    visitorLocations.textContent = 'Visit map is temporarily unavailable.';
  }
}

loadVisitorMap();
