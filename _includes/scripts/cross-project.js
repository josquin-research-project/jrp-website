// Receiving-project selections; all assets remain owned by the home project.
function crossProjectEntry(id) {
  const exact = CROSS_PROJECT.works[id];
  if (exact) return exact;
  const members = Object.entries(CROSS_PROJECT.works).filter(([work]) =>
    work.replace(/(?<=\d)[a-z]$/, '') === id);
  if (!members.length) return null;
  // A conceptual work opens locally when any of its selected movements is Full.
  return members.find(([, entry]) => entry.display === 'Full')?.[1] || members[0][1];
}

function crossProjectWorkUrl(id) {
  const entry = crossProjectEntry(id);
  return entry?.display === 'Link' ? entry.url : '/work/?id=' + encodeURIComponent(id);
}

function crossProjectRedirect(id) {
  const entry = crossProjectEntry(id);
  if (entry?.display !== 'Link') return false;
  window.location.replace(entry.url);
  return true;
}

function crossProjectCandidates(source) {
  const assets = CROSS_PROJECT.assets;
  if (!assets?.ids?.length || !source) return null;
  const name = source.split('/').pop().split('?')[0];
  const id = assets.ids.slice().sort((a, b) => b.length - a.length).find(work =>
    name.startsWith(work + '-') || name === work + '.krn' || name === work + '.mp3' ||
    name === work + '.mei' || name === work + '.mid' || name === work + '.musicxml' ||
    name === work + '.mds');
  if (!id) return null;
  if (name.endsWith('.pdf')) {
    const key = assets.pdfs[name];
    return key ? [new URL(key, assets.base).href] : [];
  }
  const raw = source.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:tree|blob)\//,
    'https://raw.githubusercontent.com/$1/');
  const key = assets.sources[raw];
  // A named Humdrum source uses its canonical ID on R2, with its GitHub master as fallback.
  const isMaster = /^https:\/\/raw\.githubusercontent\.com\/.*\.krn$/.test(raw);
  let file = isMaster ? id + '.krn' : name;
  if (assets.project === '1520s' && /^.+-activity-(?:merged|separate)\.png$/.test(file)) {
    file = file.replace(/\.png$/, '-notitle.png');
  }
  const urls = [new URL(key || 'score-assets/' + file, assets.base).href];
  if (isMaster) urls.push(raw);
  return [...new Set(urls)].filter(url => !assets.blocked.includes(url));
}

function crossProjectPdfIndex() {
  const assets = CROSS_PROJECT.assets;
  return Object.fromEntries(Object.entries(assets.pdfs || {}).map(([name, key]) =>
    [name, key === null ? null : '../' + assets.project + '/' + key]));
}

function crossProjectAvailability() {
  return CROSS_PROJECT.assets.availability || {};
}

function crossProjectText(id) {
  const assets = CROSS_PROJECT.assets;
  return assets.texts?.[id] ? {path: assets.texts[id], base: assets.textBase} : null;
}
